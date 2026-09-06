#!/usr/bin/bash
# ============================================
# MORTAL TECH SCHOOL - SETUP & DEPLOYMENT GUIDE
# ============================================

## PREREQUISITES
- Node.js 18+ installed
- npm or yarn package manager
- Supabase account with project created
- Google Cloud Console OAuth credentials
- Razorpay account with API keys

## STEP 1: ENVIRONMENT CONFIGURATION

### 1.1 Backend Configuration
cp backend/.env.example backend/.env

# Edit backend/.env with your actual credentials:
# - SUPABASE_URL
# - SUPABASE_ANON_KEY
# - SUPABASE_SERVICE_ROLE_KEY
# - GOOGLE_CLIENT_SECRET (backend only - never in frontend!)
# - RAZORPAY_KEY_ID
# - RAZORPAY_KEY_SECRET

### 1.2 Frontend Configuration (in index.html or config.js)
# Add to index.html <head>:
```html
<script>
  window.MTS_CONFIG = {
    SUPABASE_URL: 'https://uobqastcncpeflahtgyz.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_hehK7-pgTqZxEPLq1lXXaw_VrFndzXp',
    API_URL: 'http://localhost:5000', // or production URL
    RAZORPAY_KEY_ID: 'your_razorpay_key_id',
    GOOGLE_CLIENT_ID: 'your_google_client_id.apps.googleusercontent.com'
  };
</script>
```

## STEP 2: SUPABASE DATABASE SETUP

### 2.1 Execute Database Schema
1. Go to Supabase Dashboard → SQL Editor
2. Copy entire content of `database/schema.sql`
3. Paste into SQL Editor
4. Click "RUN"
5. Verify all tables created

### 2.2 Configure Google OAuth in Supabase
1. Settings → Authentication → Providers
2. Enable "Google"
3. Add your Google Client ID and Client Secret
4. Add Redirect URLs:
   - http://localhost:3000/auth/callback
   - https://yourdomain.com/auth/callback

### 2.3 Test Database Connection
```sql
SELECT * FROM courses LIMIT 1;
```

## STEP 3: BACKEND SETUP

### 3.1 Install Dependencies
```bash
cd backend
npm install
```

### 3.2 Start Backend Server
```bash
npm run dev
```

Expected output:
```
🚀 Mortal Tech School API running on port 5000
```

### 3.3 Test Backend
```bash
curl http://localhost:5000/health
```

## STEP 4: FRONTEND INTEGRATION

### 4.1 Update index.html
Add these to the <head> section of index.html:

```html
<!-- Supabase Client -->
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

<!-- Configuration -->
<script>
  window.MTS_CONFIG = {
    SUPABASE_URL: 'https://uobqastcncpeflahtgyz.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_hehK7-pgTqZxEPLq1lXXaw_VrFndzXp',
    API_URL: 'http://localhost:5000',
    RAZORPAY_KEY_ID: 'your_razorpay_key_id',
    GOOGLE_CLIENT_ID: 'your_google_client_id.apps.googleusercontent.com'
  };
</script>
```

### 4.2 Add Integration Script
At the END of index.html body, before </body>:

```html
<script type="module">
  import { initializeHomepage } from './frontend/lib/homepage-integration.js';
  
  // Initialize when page loads
  document.addEventListener('DOMContentLoaded', () => {
    initializeHomepage();
  });
  
  // Also initialize immediately for module pages
  initializeHomepage();
</script>
```

### 4.3 Update Course Enrollment Buttons
For each course card in index.html, update the enrollment button:

FROM:
```html
<a href="#course-bootcamp" class="course-route-btn..." data-target="bootcamp">View Full Curriculum & Enroll</a>
```

TO:
```html
<button 
  class="course-route-btn cta-glow inline-flex items-center justify-center w-full rounded-full bg-cyan-400 text-black font-bold py-3.5 text-sm"
  data-smart-cta="true"
  data-course-id="bootcamp"
  data-course-price="449"
  data-course-name="Ethical & Unethical Hacking Bootcamp"
  onclick="window.MTS?.enrollCourse?.('bootcamp', 449, 'Ethical & Unethical Hacking Bootcamp')">
  Enroll Now - View Curriculum
</button>
```

## STEP 5: VERIFICATION CHECKLIST

### 5.1 Database
- [ ] All tables created in Supabase
- [ ] RLS policies enabled
- [ ] Sample course data inserted

### 5.2 Authentication
- [ ] Google OAuth credentials configured
- [ ] Redirect URIs added in Google Cloud Console
- [ ] Auth callback page accessible at /auth/callback.html

### 5.3 Backend
- [ ] Server running on port 5000
- [ ] /health endpoint responds
- [ ] /api/verify-payment endpoint accessible

### 5.4 Frontend
- [ ] Configuration values in MTS_CONFIG
- [ ] Supabase client loaded
- [ ] Homepage initialization script working
- [ ] Navigation auth buttons appear

### 5.5 Payment Flow
- [ ] Razorpay SDK loaded
- [ ] Razorpay key ID configured
- [ ] Test payment flow (use Razorpay test mode)

### 5.6 Course Learning
- [ ] Dashboard accessible at /dashboard
- [ ] Learning workspace at /learning/{courseId}
- [ ] Progress tracking works
- [ ] Certificate generation at /certificates/{courseId}

## STEP 6: TESTING WORKFLOW

### 6.1 New User Flow
1. Go to homepage
2. Click "Enroll Now"
3. Redirected to Google Sign-In
4. After sign-in, redirected to payment
5. Complete test payment with Razorpay
6. Auto-enrolled and redirected to learning
7. Start first lesson

### 6.2 Returning User Flow
1. Go to homepage
2. Click "Continue Learning"
3. Redirected to dashboard
4. Resume from last accessed lesson
5. Mark lessons complete
6. Track progress
7. Complete course
8. Generate certificate

### 6.3 Security Testing
- [ ] Unauthed users cannot access /learning
- [ ] Unauthed users cannot access /dashboard
- [ ] Payment verification works (backend checks)
- [ ] RLS policies prevent data theft
- [ ] Secrets not exposed in frontend code

## STEP 7: PRODUCTION DEPLOYMENT

### 7.1 Backend Deployment (Heroku, Railway, Render)
```bash
cd backend
git init
git add .
git commit -m "Initial commit"
git push heroku main
```

### 7.2 Frontend Deployment (Vercel, Netlify, GitHub Pages)
```bash
# Vercel
vercel deploy

# Netlify
netlify deploy --prod
```

### 7.3 Environment Variables (Production)
- Update SUPABASE_URL (use production project)
- Update BACKEND_URL to production server
- Update Google OAuth redirect URIs
- Update Razorpay keys (production mode)

### 7.4 Database Migrations
- Run schema.sql on production Supabase
- Verify RLS policies configured
- Test all endpoints

## TROUBLESHOOTING

### Issue: "Cannot read properties of undefined (reading 'getUser')"
- Check Supabase URL and key are correct
- Verify Supabase client is loaded before auth modules

### Issue: "Payment verification failed"
- Check Razorpay keys are correct
- Verify backend server is running
- Check network calls in browser DevTools

### Issue: "Cannot enroll in course"
- Verify user is authenticated
- Check course_id exists in database
- Verify RLS policies allow enrollment

### Issue: "Lesson content not loading"
- Check lesson exists in database
- Verify user is enrolled in course
- Check RLS policies for lessons table

## SUPPORT RESOURCES

- Supabase Docs: https://supabase.com/docs
- Razorpay Docs: https://razorpay.com/docs
- Google OAuth: https://developers.google.com/identity/protocols/oauth2
