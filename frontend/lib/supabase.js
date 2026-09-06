// ============================================
// FRONTEND - Supabase Integration
// ============================================

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Initialize Supabase Client (using public anon key is safe for frontend)
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://uobqastcncpeflahtgyz.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_hehK7-pgTqZxEPLq1lXXaw_VrFndzXp';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// ============================================
// AUTHENTICATION FUNCTIONS
// ============================================

export async function signInWithGoogle() {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`
      }
    });

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Google sign-in error:', error);
    return { success: false, error: error.message };
  }
}

export async function signOut() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Sign out error:', error);
    return { success: false, error: error.message };
  }
}

export async function getCurrentUser() {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return { success: true, user };
  } catch (error) {
    console.error('Error getting current user:', error);
    return { success: false, error: error.message, user: null };
  }
}

export async function getProfile(userId) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return { success: true, profile: data };
  } catch (error) {
    console.error('Error getting profile:', error);
    return { success: false, error: error.message };
  }
}

export async function createProfile(userId, profileData) {
  try {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;

    const response = await fetch(`${API_URL}/api/auth/create-profile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`
      },
      body: JSON.stringify({
        id: userId,
        ...profileData
      })
    });

    const result = await response.json();
    if (!result.success) throw new Error(result.error);
    return { success: true, profile: result.profile };
  } catch (error) {
    console.error('Error creating profile:', error);
    return { success: false, error: error.message };
  }
}

// ============================================
// ENROLLMENT & PURCHASE FUNCTIONS
// ============================================

export async function getUserEnrollments(userId) {
  try {
    const { data, error } = await supabase
      .from('enrollments')
      .select(`
        *,
        courses(id, title, thumbnail_url, total_modules, total_lessons),
        purchases(id, status, purchased_at)
      `)
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('enrolled_at', { ascending: false });

    if (error) throw error;
    return { success: true, enrollments: data };
  } catch (error) {
    console.error('Error getting enrollments:', error);
    return { success: false, enrollments: [], error: error.message };
  }
}

export async function isUserEnrolledInCourse(userId, courseId) {
  try {
    const { data, error } = await supabase
      .from('enrollments')
      .select('id')
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .eq('status', 'active')
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return { success: true, isEnrolled: !!data };
  } catch (error) {
    console.error('Error checking enrollment:', error);
    return { success: false, isEnrolled: false };
  }
}

export async function getCourseProgress(userId, courseId) {
  try {
    const { data, error } = await supabase.rpc('calculate_course_progress', {
      p_user_id: userId,
      p_course_id: courseId
    });

    if (error) throw error;
    return { success: true, progress: data?.[0] || {} };
  } catch (error) {
    console.error('Error getting course progress:', error);
    return { success: false, progress: {} };
  }
}

// ============================================
// RAZORPAY PAYMENT FUNCTIONS
// ============================================

export async function initiateRazorpayPayment(courseId, coursePrice, currency = 'INR') {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('User not authenticated');

    // Get profile for name/email
    const { data: profile } = await supabase
      .from('profiles')
      .select('name, email')
      .eq('id', user.id)
      .single();

    return new Promise((resolve, reject) => {
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: Math.round(coursePrice * 100), // Convert to paise
        currency: currency,
        name: 'Mortal Tech School',
        description: `Course Enrollment - ${courseId}`,
        prefill: {
          name: profile?.name || '',
          email: profile?.email || user.email,
        },
        handler: async (response) => {
          // Handler is called on successful payment
          // But we still need backend verification
          const verificationResult = await verifyRazorpayPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            user_id: user.id,
            course_id: courseId,
            amount: coursePrice,
            currency: currency
          });

          if (verificationResult.success) {
            resolve(verificationResult);
          } else {
            reject(new Error(verificationResult.error));
          }
        },
        modal: {
          ondismiss: function() {
            reject(new Error('Payment cancelled'));
          }
        }
      };

      // Create Razorpay order on backend (to get order_id)
      // Then open checkout
      const rzp = new Razorpay(options);
      rzp.open();
    });
  } catch (error) {
    console.error('Error initiating Razorpay payment:', error);
    throw error;
  }
}

export async function verifyRazorpayPayment(paymentData) {
  try {
    const response = await fetch(`${API_URL}/api/verify-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(paymentData)
    });

    const result = await response.json();
    if (!result.success) throw new Error(result.error);
    return result;
  } catch (error) {
    console.error('Payment verification error:', error);
    return { success: false, error: error.message };
  }
}

export async function getPaymentStatus(orderId) {
  try {
    const response = await fetch(`${API_URL}/api/payment-status/${orderId}`);
    const result = await response.json();
    if (!result.success) throw new Error(result.error);
    return result;
  } catch (error) {
    console.error('Error getting payment status:', error);
    return { success: false, error: error.message };
  }
}

// ============================================
// COURSE & LESSON FUNCTIONS
// ============================================

export async function getCourse(courseId) {
  try {
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .single();

    if (error) throw error;
    return { success: true, course: data };
  } catch (error) {
    console.error('Error getting course:', error);
    return { success: false, course: null };
  }
}

export async function getCourseModules(courseId) {
  try {
    const { data, error } = await supabase
      .from('modules')
      .select(`
        *,
        lessons(id, title, order_index, duration_minutes)
      `)
      .eq('course_id', courseId)
      .order('order_index', { ascending: true });

    if (error) throw error;
    return { success: true, modules: data };
  } catch (error) {
    console.error('Error getting modules:', error);
    return { success: false, modules: [] };
  }
}

export async function getLesson(lessonId) {
  try {
    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .eq('id', lessonId)
      .single();

    if (error) throw error;
    return { success: true, lesson: data };
  } catch (error) {
    console.error('Error getting lesson:', error);
    return { success: false, lesson: null };
  }
}

export async function getLessonProgress(userId, lessonId) {
  try {
    const { data, error } = await supabase
      .from('lesson_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('lesson_id', lessonId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return { success: true, progress: data };
  } catch (error) {
    console.error('Error getting lesson progress:', error);
    return { success: false, progress: null };
  }
}

// ============================================
// PROGRESS TRACKING FUNCTIONS
// ============================================

export async function markLessonComplete(userId, lessonId, courseId, moduleId) {
  try {
    // Call backend to verify enrollment and mark complete
    const response = await fetch(`${API_URL}/api/lessons/${lessonId}/mark-complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: userId,
        course_id: courseId,
        module_id: moduleId
      })
    });

    const result = await response.json();
    if (!result.success) throw new Error(result.error);
    return result;
  } catch (error) {
    console.error('Error marking lesson complete:', error);
    return { success: false, error: error.message };
  }
}

export async function saveLastAccessedLesson(userId, courseId, lessonId) {
  try {
    const { error } = await supabase
      .from('enrollments')
      .update({
        last_accessed_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .eq('course_id', courseId);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error saving last accessed lesson:', error);
    return { success: false };
  }
}

// ============================================
// CERTIFICATE FUNCTIONS
// ============================================

export async function generateCertificateNumber() {
  const year = new Date().getFullYear();
  const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `MTS-${year}-${randomSuffix}`;
}

export async function issueCertificate(userId, courseId) {
  try {
    // Check if course is completed
    const { data: progress } = await supabase.rpc('calculate_course_progress', {
      p_user_id: userId,
      p_course_id: courseId
    });

    if (!progress?.[0] || progress[0].progress_percentage < 100) {
      return { success: false, error: 'Course not completed' };
    }

    // Check if certificate already exists
    const { data: existingCert } = await supabase
      .from('certificates')
      .select('id')
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .single();

    if (existingCert) {
      return { success: true, certificate: existingCert };
    }

    // Generate new certificate
    const certificateNumber = await generateCertificateNumber();
    const { data: certificate, error } = await supabase
      .from('certificates')
      .insert({
        user_id: userId,
        course_id: courseId,
        certificate_number: certificateNumber,
        completion_date: new Date().toISOString().split('T')[0]
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, certificate };
  } catch (error) {
    console.error('Error issuing certificate:', error);
    return { success: false, error: error.message };
  }
}

export async function getUserCertificates(userId) {
  try {
    const { data, error } = await supabase
      .from('certificates')
      .select(`
        *,
        courses(id, title)
      `)
      .eq('user_id', userId)
      .eq('status', 'issued')
      .order('issued_at', { ascending: false });

    if (error) throw error;
    return { success: true, certificates: data };
  } catch (error) {
    console.error('Error getting certificates:', error);
    return { success: false, certificates: [] };
  }
}

// ============================================
// REAL-TIME SUBSCRIPTIONS (optional)
// ============================================

export function subscribeToUserProgress(userId, courseId, callback) {
  return supabase
    .channel(`progress:${userId}:${courseId}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'lesson_progress',
      filter: `user_id=eq.${userId}`
    }, callback)
    .subscribe();
}
