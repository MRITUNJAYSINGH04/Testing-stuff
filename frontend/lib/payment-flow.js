// ============================================
// PAYMENT FLOW MANAGER
// ============================================

import {
  signInWithGoogle,
  initiateRazorpayPayment,
  getCurrentUserInfo
} from './supabase.js';

/**
 * Handle course enrollment flow
 * 1. Check auth status
 * 2. Initiate Razorpay payment
 * 3. Verify payment
 * 4. Redirect to learning
 */
export async function initiateEnrollment(courseId, coursePrice, courseName, currency = 'INR') {
  try {
    const { user } = getCurrentUserInfo();

    // Check if user is authenticated
    if (!user) {
      // Store pending purchase and redirect to Google Sign-In
      const pendingPurchase = { courseId, coursePrice, courseName, currency };
      sessionStorage.setItem('pendingPurchase', JSON.stringify(pendingPurchase));

      showPaymentFlow('Google Sign-In Required', 'Please sign in with Google to continue enrollment.');
      
      // Show sign-in button
      const signInBtn = document.createElement('button');
      signInBtn.className = 'mt-4 px-6 py-3 bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-bold rounded-full';
      signInBtn.textContent = 'Continue with Google';
      signInBtn.onclick = async () => {
        const result = await signInWithGoogle();
        if (result.success) {
          // User will be redirected to auth callback
        }
      };

      const flowElement = document.getElementById('paymentFlow');
      if (flowElement) {
        flowElement.appendChild(signInBtn);
      }
      return;
    }

    // User is authenticated, proceed with payment
    await processPayment(courseId, coursePrice, courseName, currency);

  } catch (error) {
    console.error('Enrollment error:', error);
    showPaymentError(error.message);
  }
}

/**
 * Process Razorpay payment
 */
async function processPayment(courseId, coursePrice, courseName, currency) {
  try {
    showPaymentFlow('Processing Payment', 'Opening Razorpay checkout...');

    const result = await initiateRazorpayPayment(courseId, coursePrice, currency);

    if (!result.success) {
      throw new Error(result.error);
    }

    // Payment successful, enrollment created
    showPaymentFlow('Success!', 'You have been successfully enrolled in the course.');

    // Store enrollment info
    sessionStorage.setItem('enrollmentSuccess', JSON.stringify({
      courseId,
      enrollmentId: result.enrollment_id,
      firstLessonId: result.first_lesson_id
    }));

    // Redirect to course after 2 seconds
    setTimeout(() => {
      window.location.href = result.redirect_url || `/learning/${courseId}`;
    }, 2000);

  } catch (error) {
    console.error('Payment processing error:', error);
    showPaymentError(error.message);
  }
}

/**
 * Show payment flow modal
 */
function showPaymentFlow(title, message) {
  let modal = document.getElementById('paymentFlow');

  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'paymentFlow';
    modal.className = 'fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="bg-black border border-cyan-500/50 rounded-2xl p-8 max-w-md w-full glass">
      <div class="text-center">
        <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-cyan-500/20 border border-cyan-500/50 flex items-center justify-center">
          <svg class="w-8 h-8 text-cyan-400 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
          </svg>
        </div>
        <h2 class="text-xl font-cyber text-white mb-2">${title}</h2>
        <p class="text-gray-400 text-sm">${message}</p>
      </div>
    </div>
  `;
}

/**
 * Show payment error
 */
function showPaymentError(message) {
  let modal = document.getElementById('paymentFlow');

  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'paymentFlow';
    modal.className = 'fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="bg-black border border-red-500/50 rounded-2xl p-8 max-w-md w-full glass">
      <div class="text-center">
        <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/20 border border-red-500/50 flex items-center justify-center">
          <span class="text-2xl">⚠️</span>
        </div>
        <h2 class="text-xl font-cyber text-white mb-2">Payment Failed</h2>
        <p class="text-gray-400 text-sm mb-6">${message}</p>
        <button 
          onclick="document.getElementById('paymentFlow')?.remove()" 
          class="px-6 py-2 bg-cyan-400 text-black rounded-lg font-bold hover:bg-cyan-300 transition"
        >
          Try Again
        </button>
      </div>
    </div>
  `;
}

/**
 * Handle payment cancellation
 */
export function handlePaymentCancellation() {
  const modal = document.getElementById('paymentFlow');
  if (modal) {
    modal.remove();
  }
  sessionStorage.removeItem('pendingPurchase');
}

/**
 * Track payment with multiple retries
 */
export async function trackPaymentWithRetry(orderId, maxRetries = 30, retryDelayMs = 1000) {
  let attempts = 0;

  while (attempts < maxRetries) {
    try {
      const response = await fetch(`/api/payment-status/${orderId}`);
      const result = await response.json();

      if (result.success && result.status === 'completed') {
        return { success: true, enrollment_id: result.enrollment_id };
      }

      attempts++;
      if (attempts < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, retryDelayMs));
      }
    } catch (error) {
      console.error('Payment tracking error:', error);
      attempts++;
    }
  }

  return { success: false, error: 'Payment verification timeout' };
}

/**
 * Smart CTA updater - Changes button text based on enrollment status
 */
export async function updateSmartCTA(courseId, buttonElement) {
  try {
    const { user } = getCurrentUserInfo();

    if (!user) {
      buttonElement.textContent = 'Enroll Now';
      buttonElement.className = buttonElement.className.replace('cta-secondary', 'cta-glow');
      return;
    }

    // Check enrollment status
    const enrollmentsResult = await import('./supabase.js').then(m => m.getUserEnrollments(user.id));
    
    if (!enrollmentsResult.success) {
      buttonElement.textContent = 'Enroll Now';
      return;
    }

    const isEnrolled = enrollmentsResult.enrollments.some(e => e.course_id === courseId);

    if (!isEnrolled) {
      buttonElement.textContent = 'Enroll Now';
      buttonElement.className = buttonElement.className.replace('cta-secondary', 'cta-glow');
    } else {
      // Check if completed
      const { data: courseProgress } = await import('./supabase.js').then(m => 
        m.supabase.rpc('calculate_course_progress', { p_user_id: user.id, p_course_id: courseId })
      );

      if (courseProgress?.[0]?.progress_percentage === 100) {
        buttonElement.textContent = 'View Course & Certificate';
        buttonElement.href = `/certificates/${courseId}`;
      } else {
        buttonElement.textContent = 'Continue Learning →';
        buttonElement.href = `/learning/${courseId}`;
      }
      buttonElement.className = buttonElement.className.replace('cta-glow', 'cta-secondary');
    }
  } catch (error) {
    console.error('Error updating smart CTA:', error);
  }
}

/**
 * Update all smart CTAs on page
 */
export async function updateAllSmartCTAs() {
  const courseButtons = document.querySelectorAll('[data-smart-cta]');
  for (const button of courseButtons) {
    const courseId = button.dataset.courseId;
    if (courseId) {
      await updateSmartCTA(courseId, button);
    }
  }
}
