// ============================================
// AUTHENTICATION UI MANAGER
// ============================================

import {
  supabase,
  signInWithGoogle,
  signOut,
  getCurrentUser,
  getProfile,
  getUserEnrollments
} from './supabase.js';

let currentUser = null;
let currentProfile = null;

/**
 * Initialize authentication state and UI
 */
export async function initializeAuth() {
  try {
    // Get current user
    const userResult = await getCurrentUser();
    currentUser = userResult.user;

    if (currentUser) {
      // Get profile
      const profileResult = await getProfile(currentUser.id);
      currentProfile = profileResult.profile;

      // Update UI to show logged-in state
      updateAuthUI(true);
    } else {
      // User is logged out
      updateAuthUI(false);
    }
  } catch (error) {
    console.error('Error initializing auth:', error);
  }
}

/**
 * Update navigation UI based on authentication state
 */
function updateAuthUI(isLoggedIn) {
  const desktopNav = document.querySelector('.hidden.lg\\:flex.space-x-6');
  const mobileNav = document.getElementById('mobileMenu');

  if (isLoggedIn && currentProfile) {
    // Replace login button with profile dropdown
    const exploreBtn = document.querySelector('[data-target="bootcamp"]');
    if (exploreBtn) {
      exploreBtn.textContent = 'My Learning';
      exploreBtn.href = '/dashboard';
      exploreBtn.className = exploreBtn.className.replace('cta-glow', '');
    }

    // Add profile dropdown in desktop nav
    if (desktopNav) {
      const profileDropdown = createProfileDropdown();
      desktopNav.insertBefore(profileDropdown, exploreBtn);
    }

    // Update mobile menu
    if (mobileNav) {
      const mobileExploreBtn = mobileNav.querySelector('[data-target="bootcamp"]');
      if (mobileExploreBtn) {
        mobileExploreBtn.textContent = 'My Learning';
        mobileExploreBtn.href = '/dashboard';
      }
    }
  } else {
    // Show login button
    const exploreBtn = document.querySelector('[data-target="bootcamp"]');
    if (exploreBtn) {
      exploreBtn.textContent = 'Explore Academy';
      exploreBtn.href = '#courses';
      exploreBtn.className += ' cta-glow';
    }
  }
}

/**
 * Create profile dropdown component
 */
function createProfileDropdown() {
  const container = document.createElement('div');
  container.className = 'relative group';

  const button = document.createElement('button');
  button.className = 'flex items-center gap-2 hover:text-cyan-400 transition py-2';
  button.innerHTML = `
    <img 
      src="${currentProfile?.avatar_url || 'https://via.placeholder.com/32'}" 
      alt="Profile" 
      class="w-8 h-8 rounded-full"
    >
    <span class="text-xs uppercase tracking-widest">${currentProfile?.name || 'Student'}</span>
  `;

  const dropdown = document.createElement('div');
  dropdown.className = 'absolute right-0 mt-2 w-48 bg-black/90 border border-cyan-500/40 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50';
  dropdown.innerHTML = `
    <a href="/my-learning" class="block px-4 py-2 text-sm hover:bg-cyan-500/20 hover:text-cyan-300 transition">
      📚 My Learning
    </a>
    <a href="/profile" class="block px-4 py-2 text-sm hover:bg-cyan-500/20 hover:text-cyan-300 transition border-t border-cyan-500/20">
      👤 Profile
    </a>
    <a href="/settings" class="block px-4 py-2 text-sm hover:bg-cyan-500/20 hover:text-cyan-300 transition border-t border-cyan-500/20">
      ⚙️ Settings
    </a>
    <button id="logoutBtn" class="w-full text-left px-4 py-2 text-sm hover:bg-red-500/20 hover:text-red-400 transition border-t border-cyan-500/20">
      🚪 Logout
    </button>
  `;

  container.appendChild(button);
  container.appendChild(dropdown);

  // Logout handler
  setTimeout(() => {
    const logoutBtn = dropdown.querySelector('#logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', handleLogout);
    }
  }, 0);

  return container;
}

/**
 * Handle Google sign-in
 */
export async function handleGoogleSignIn() {
  try {
    const result = await signInWithGoogle();
    if (!result.success) {
      throw new Error(result.error);
    }
  } catch (error) {
    console.error('Sign-in error:', error);
    showAuthError(error.message);
  }
}

/**
 * Handle logout
 */
export async function handleLogout() {
  try {
    const result = await signOut();
    if (!result.success) {
      throw new Error(result.error);
    }
    currentUser = null;
    currentProfile = null;
    updateAuthUI(false);
    window.location.href = '/';
  } catch (error) {
    console.error('Logout error:', error);
    showAuthError(error.message);
  }
}

/**
 * Check if user is enrolled in a course
 */
export async function isEnrolledInCourse(courseId) {
  if (!currentUser) return false;

  try {
    const enrollmentsResult = await getUserEnrollments(currentUser.id);
    if (!enrollmentsResult.success) return false;

    return enrollmentsResult.enrollments.some(e => e.course_id === courseId);
  } catch (error) {
    console.error('Error checking enrollment:', error);
    return false;
  }
}

/**
 * Show authentication error
 */
function showAuthError(message) {
  const toast = document.createElement('div');
  toast.className = 'fixed bottom-6 right-6 bg-red-500/20 border border-red-500/50 rounded-lg p-4 text-red-300 max-w-sm z-50 animate-pulse';
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.remove(), 5000);
}

/**
 * Watch auth state changes
 */
export function watchAuthState(callback) {
  return supabase.auth.onAuthStateChange(async (event, session) => {
    if (session) {
      currentUser = session.user;
      const profileResult = await getProfile(session.user.id);
      currentProfile = profileResult.profile;
      updateAuthUI(true);
    } else {
      currentUser = null;
      currentProfile = null;
      updateAuthUI(false);
    }
    callback?.(event, session);
  });
}

/**
 * Get current user info
 */
export function getCurrentUserInfo() {
  return { user: currentUser, profile: currentProfile };
}
