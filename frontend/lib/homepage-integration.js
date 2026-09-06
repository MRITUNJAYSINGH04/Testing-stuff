// ============================================
// MORTAL TECH SCHOOL - HOMEPAGE INTEGRATION
// ============================================
// This module integrates authentication, payments, and smart CTAs into the homepage

import {
  initializeAuth,
  handleGoogleSignIn,
  isEnrolledInCourse,
  getCurrentUserInfo,
  watchAuthState
} from '../frontend/lib/auth-ui.js';

import {
  initiateEnrollment,
  updateAllSmartCTAs
} from '../frontend/lib/payment-flow.js';

/**
 * Initialize homepage features
 */
export async function initializeHomepage() {
  try {
    console.log('Initializing Mortal Tech School homepage...');

    // 1. Initialize authentication
    await initializeAuth();

    // 2. Watch for auth state changes
    watchAuthState(async (event, session) => {
      console.log('Auth state changed:', event);
      // Update smart CTAs when auth state changes
      await updateAllSmartCTAs();
    });

    // 3. Set up course enrollment handlers
    setupEnrollmentHandlers();

    // 4. Update smart CTAs based on current enrollment status
    await updateAllSmartCTAs();

    // 5. Set up smooth navigation
    setupSmoothNavigation();

    console.log('✅ Homepage initialization complete');
  } catch (error) {
    console.error('Homepage initialization error:', error);
  }
}

/**
 * Set up enrollment button handlers for all courses
 */
function setupEnrollmentHandlers() {
  // Find all "Enroll Now" or course-related buttons
  const enrollButtons = document.querySelectorAll('[data-smart-cta], .course-route-btn');

  enrollButtons.forEach((button) => {
    // Skip if it's a navigation link
    if (button.tagName === 'A' && button.getAttribute('href')) {
      // Check if it's a link to a course detail page
      if (button.getAttribute('data-target')) {
        button.addEventListener('click', (e) => {
          const courseTarget = button.getAttribute('data-target');
          // Allow default navigation
        });
      }
      return;
    }

    // For actual enrollment buttons
    if (button.textContent.includes('Enroll Now')) {
      button.addEventListener('click', async (e) => {
        e.preventDefault();
        const courseId = button.dataset.courseId;
        const coursePrice = button.dataset.coursePrice;
        const courseName = button.dataset.courseName;

        if (courseId && coursePrice && courseName) {
          await initiateEnrollment(courseId, coursePrice, courseName);
        }
      });
    }
  });
}

/**
 * Set up smooth navigation with auth checks
 */
function setupSmoothNavigation() {
  const navLinks = document.querySelectorAll('a[href^="#"]');

  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');

      // Allow normal hash navigation
      if (href === '#' || href.startsWith('?')) {
        return;
      }

      // Smooth scroll
      const targetId = href.substring(1);
      const targetElement = document.getElementById(targetId);

      if (targetElement) {
        e.preventDefault();
        targetElement.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

/**
 * Enhance course cards with dynamic CTAs
 */
export async function enhanceCourseCards() {
  const courseCards = document.querySelectorAll('.course-card');

  for (const card of courseCards) {
    const button = card.querySelector('a, button[type="button"]');
    if (!button) continue;

    const originalText = button.textContent;
    const courseId = extractCourseId(card);

    if (courseId) {
      // Store course info on button
      button.dataset.courseId = courseId;
      button.dataset.smart Cta = 'true';

      // Get enrollment status
      const { user } = getCurrentUserInfo();
      if (user) {
        const isEnrolled = await isEnrolledInCourse(courseId);
        if (isEnrolled) {
          button.textContent = 'Continue Learning →';
          button.href = `/learning/${courseId}`;
          button.classList.add('cta-secondary');
        }
      }
    }
  }
}

/**
 * Extract course ID from course card
 */
function extractCourseId(cardElement) {
  // Try multiple methods to find course ID
  const dataTarget = cardElement.querySelector('[data-target]')?.dataset.target;
  if (dataTarget) {
    const courseMap = {
      'bootcamp': 'course-bootcamp',
      'osint': 'course-osint',
      'blackhat': 'course-blackhat',
      'android': 'course-android'
    };
    return courseMap[dataTarget] || dataTarget;
  }

  const href = cardElement.querySelector('a')?.getAttribute('href');
  if (href?.includes('course-')) {
    return href.match(/course-[\w-]+/)?.[0];
  }

  return null;
}

/**
 * Add authentication UI to navigation
 */
export function enhanceNavigation() {
  const nav = document.querySelector('nav');
  if (!nav) return;

  // The auth-ui module will handle updating the nav dynamically
  // Watch for changes and update as needed
  setInterval(async () => {
    const { user } = getCurrentUserInfo();
    const navButtons = nav.querySelectorAll('a.cta-glow, [data-target="bootcamp"]');

    navButtons.forEach((btn) => {
      if (user && btn.textContent.includes('Explore')) {
        btn.textContent = 'My Learning';
        btn.href = '/dashboard';
      } else if (!user && btn.textContent.includes('My Learning')) {
        btn.textContent = 'Explore Academy';
        btn.href = '#courses';
      }
    });
  }, 1000);
}

/**
 * Public API for external use
 */
export async function handleCourseEnrollment(courseId, coursePrice, courseName, currency = 'INR') {
  return initiateEnrollment(courseId, coursePrice, courseName, currency);
}

// ============================================
// Export initialization
// ============================================
export { initializeAuth, handleGoogleSignIn, watchAuthState };
