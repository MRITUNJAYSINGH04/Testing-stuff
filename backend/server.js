// ============================================
// BACKEND API - Payment & Enrollment Service
// ============================================

require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();

// Middleware
app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Initialize Supabase Admin Client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY // Use service role for backend operations
);

// ============================================
// PAYMENT VERIFICATION ENDPOINT
// ============================================

/**
 * POST /api/verify-payment
 * Verifies Razorpay payment signature and creates enrollment
 */
app.post('/api/verify-payment', async (req, res) => {
  try {
    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature,
      user_id,
      course_id,
      amount,
      currency
    } = req.body;

    // Validate required fields
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing payment verification data' 
      });
    }

    // ============================================
    // CRITICAL: Verify Razorpay Signature
    // ============================================
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    const isValidSignature = expectedSignature === razorpay_signature;

    if (!isValidSignature) {
      console.error('Invalid Razorpay signature:', {
        expected: expectedSignature,
        received: razorpay_signature
      });
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid payment signature' 
      });
    }

    // ============================================
    // CRITICAL: Verify with Razorpay API
    // ============================================
    // Optional: Make server-to-server call to Razorpay to double-check payment status
    // This is recommended for high-value transactions

    // ============================================
    // CREATE/UPDATE PURCHASE RECORD
    // ============================================
    const { data: existingPurchase, error: fetchError } = await supabase
      .from('purchases')
      .select('*')
      .eq('razorpay_order_id', razorpay_order_id)
      .single();

    if (!fetchError && existingPurchase) {
      // Purchase already exists - might be a duplicate verification
      if (existingPurchase.status === 'completed') {
        return res.json({ 
          success: true, 
          message: 'Payment already verified',
          enrollment_id: existingPurchase.id
        });
      }
    }

    // Create or update purchase
    const { data: purchase, error: purchaseError } = await supabase
      .from('purchases')
      .upsert({
        razorpay_order_id,
        razorpay_payment_id,
        user_id,
        course_id,
        amount,
        currency,
        status: 'completed',
        purchased_at: new Date().toISOString()
      }, { onConflict: 'razorpay_order_id' })
      .select()
      .single();

    if (purchaseError) {
      console.error('Error creating purchase:', purchaseError);
      return res.status(500).json({ 
        success: false, 
        error: 'Failed to record purchase' 
      });
    }

    // ============================================
    // CREATE ENROLLMENT
    // ============================================
    const { data: enrollment, error: enrollmentError } = await supabase
      .from('enrollments')
      .upsert({
        user_id,
        course_id,
        purchase_id: purchase.id,
        status: 'active',
        enrolled_at: new Date().toISOString()
      }, { onConflict: 'user_id,course_id' })
      .select()
      .single();

    if (enrollmentError) {
      console.error('Error creating enrollment:', enrollmentError);
      return res.status(500).json({ 
        success: false, 
        error: 'Failed to create enrollment' 
      });
    }

    // ============================================
    // GET FIRST LESSON TO AUTO-START
    // ============================================
    const { data: firstLesson } = await supabase
      .from('lessons')
      .select('id')
      .eq('course_id', course_id)
      .order('order_index', { ascending: true })
      .limit(1)
      .single();

    return res.json({
      success: true,
      message: 'Payment verified and enrollment created',
      purchase_id: purchase.id,
      enrollment_id: enrollment.id,
      first_lesson_id: firstLesson?.id,
      redirect_url: `/learning/${course_id}?lesson=${firstLesson?.id}`
    });

  } catch (error) {
    console.error('Payment verification error:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// ============================================
// GET PENDING PAYMENT STATUS
// ============================================

/**
 * GET /api/payment-status/:orderId
 * Check the status of a payment by Razorpay order ID
 */
app.get('/api/payment-status/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;

    const { data: purchase, error } = await supabase
      .from('purchases')
      .select('*')
      .eq('razorpay_order_id', orderId)
      .single();

    if (error || !purchase) {
      return res.status(404).json({ 
        success: false, 
        error: 'Payment record not found' 
      });
    }

    return res.json({
      success: true,
      status: purchase.status,
      purchase_id: purchase.id,
      enrollment_id: purchase.user_id && purchase.course_id ? 
        (await supabase
          .from('enrollments')
          .select('id')
          .eq('user_id', purchase.user_id)
          .eq('course_id', purchase.course_id)
          .single()).data?.id : null
    });

  } catch (error) {
    console.error('Error fetching payment status:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// ============================================
// CREATE USER & PROFILE (POST-OAUTH SIGNUP)
// ============================================

/**
 * POST /api/auth/create-profile
 * Create or update user profile after OAuth signup
 */
app.post('/api/auth/create-profile', async (req, res) => {
  try {
    const { 
      id, 
      email, 
      name, 
      avatar_url, 
      google_id 
    } = req.body;

    // Verify the user is authenticated
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        success: false, 
        error: 'Missing authorization header' 
      });
    }

    const token = authHeader.substring(7);
    
    // Verify token with Supabase
    const { data: { user }, error: verifyError } = await supabase.auth.getUser(token);
    if (verifyError || !user) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid token' 
      });
    }

    // Ensure the user is updating their own profile
    if (user.id !== id) {
      return res.status(403).json({ 
        success: false, 
        error: 'Unauthorized' 
      });
    }

    // Create or update profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id,
        email,
        name,
        avatar_url,
        google_id,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' })
      .select()
      .single();

    if (profileError) {
      return res.status(500).json({ 
        success: false, 
        error: 'Failed to create profile' 
      });
    }

    return res.json({
      success: true,
      profile
    });

  } catch (error) {
    console.error('Error creating profile:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// ============================================
// UPDATE LESSON PROGRESS
// ============================================

/**
 * POST /api/lessons/:lessonId/mark-complete
 * Mark a lesson as completed and update progress
 */
app.post('/api/lessons/:lessonId/mark-complete', async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { user_id, course_id, module_id } = req.body;

    // Get lesson to verify it exists
    const { data: lesson, error: lessonError } = await supabase
      .from('lessons')
      .select('*')
      .eq('id', lessonId)
      .single();

    if (lessonError || !lesson) {
      return res.status(404).json({ 
        success: false, 
        error: 'Lesson not found' 
      });
    }

    // Verify user is enrolled in course
    const { data: enrollment, error: enrollmentError } = await supabase
      .from('enrollments')
      .select('*')
      .eq('user_id', user_id)
      .eq('course_id', course_id)
      .single();

    if (enrollmentError || !enrollment) {
      return res.status(403).json({ 
        success: false, 
        error: 'User not enrolled in this course' 
      });
    }

    // Update lesson progress
    const { data: progress, error: progressError } = await supabase
      .from('lesson_progress')
      .upsert({
        user_id,
        lesson_id: lessonId,
        course_id,
        module_id,
        is_completed: true,
        progress_percentage: 100,
        completed_at: new Date().toISOString()
      }, { onConflict: 'user_id,lesson_id' })
      .select()
      .single();

    if (progressError) {
      console.error('Error updating progress:', progressError);
      return res.status(500).json({ 
        success: false, 
        error: 'Failed to update progress' 
      });
    }

    // Calculate updated course progress
    const { data: courseProgress } = await supabase.rpc(
      'calculate_course_progress',
      { p_user_id: user_id, p_course_id: course_id }
    );

    return res.json({
      success: true,
      progress,
      course_progress: courseProgress?.[0] || {}
    });

  } catch (error) {
    console.error('Error marking lesson complete:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// ============================================
// HEALTH CHECK
// ============================================
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============================================
// START SERVER
// ============================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Mortal Tech School API running on port ${PORT}`);
});

module.exports = app;
