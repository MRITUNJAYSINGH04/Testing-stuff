# Mortal Tech School - Quick Start Implementation Guide

Your complete learning platform is ready. Follow these steps to activate it:

## Step 1: Database Setup (5 minutes)

1. **Go to Supabase Dashboard**: https://app.supabase.com
2. **Select your project** → **SQL Editor**
3. **Open and run**: `/database/schema.sql`
   - This creates 9 tables: profiles, courses, modules, lessons, enrollments, purchases, lesson_progress, certificates, access_logs
   - Automatically creates RLS policies and database functions
4. **Verify**: You should see all 9 tables in the Tables list

**What this does:**
- Creates database structure for users, courses, purchases, and progress
- Sets up security policies so users can only access their own data
- Enables real-time progress updates with PostgreSQL triggers

---

## Step 2: Backend Deployment (10 minutes)

### Option A: Deploy to Heroku (Easiest)
```bash
cd backend
heroku login
heroku create mortal-tech-api
git push heroku main
heroku config:set SUPABASE_URL=your_supabase_url
heroku config:set SUPABASE_KEY=your_supabase_key
heroku config:set RAZORPAY_SECRET=your_razorpay_secret
```

### Option B: Deploy to Railway
1. Go to https://railway.app
2. Connect GitHub repo
3. Set environment variables (see `backend/.env.example`)
4. Deploy

### Option C: Deploy to Render
1. Go to https://render.com
2. Create new Web Service
3. Connect repo
4. Set environment variables
5. Deploy

**Get your backend URL** after deployment (e.g., `https://mortal-tech-api.herokuapp.com`)

---

## Step 3: Frontend Configuration

### In `index.html` head section (add before `</head>`):

```html
<!-- Supabase Config -->
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script>
  window.MTS_CONFIG = {
    SUPABASE_URL: 'https://your-project.supabase.co',
    SUPABASE_ANON_KEY: 'your_anon_key',
    API_URL: 'https://your-backend-url.herokuapp.com',
    RAZORPAY_KEY_ID: 'your_razorpay_key_id'
  };
</script>
```

### In `index.html` before `</body>`:

```html
<!-- Initialize MTS Platform -->
<script type="module">
  import { initializeHomepage } from './frontend/lib/homepage-integration.js';
  document.addEventListener('DOMContentLoaded', () => {
    initializeHomepage();
  });
</script>
```

---

## Step 4: Update Course Buttons

Find all course "Enroll Now" buttons in `index.html` and replace with:

```html
<button class="enroll-btn" data-course-id="bootcamp-cybersecurity" data-price="4999">
  Enroll Now
</button>
```

The frontend automatically updates these buttons to:
- **Enroll Now** → New users
- **Continue Learning →** → Purchased users
- **Login to Continue →** → Logged out users with purchases

---

## Step 5: Test the System

### Test Flow 1: New User
1. Go to homepage
2. Click "Enroll Now" on bootcamp
3. Opens Razorpay checkout
4. **Use test card**: `4111 1111 1111 1111` (expires any future date, any CVV)
5. Completes payment
6. Prompts to sign in with Google
7. Creates account and enrolls
8. Redirects to learning workspace

### Test Flow 2: Returning User
1. Sign in with same Google account
2. Dashboard shows "My Learning"
3. Your course appears with progress
4. Click course → Resumes at last lesson watched

### Test Flow 3: Access Control
1. Try accessing `/learning?course=bootcamp` without enrolling
2. Should redirect to dashboard (403 Unauthorized)

---

## Environment Variables

### Backend (.env file)
```
PORT=3000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-service-role-key
RAZORPAY_SECRET=your-razorpay-secret-key
```

### Frontend (in index.html)
```javascript
window.MTS_CONFIG = {
  SUPABASE_URL: 'https://your-project.supabase.co',
  SUPABASE_ANON_KEY: 'your-anon-key',
  API_URL: 'https://your-backend-url',
  RAZORPAY_KEY_ID: 'your-razorpay-key-id'
}
```

---

## File Structure After Setup

```
Website/
├── index.html (homepage with login/enroll)
├── dashboard/index.html (My Learning)
├── learning/index.html (Study workspace)
├── certificates/index.html (View & download certs)
├── auth/callback.html (OAuth redirect)
├── frontend/
│   └── lib/
│       ├── supabase.js (database & auth)
│       ├── auth-ui.js (login/logout)
│       ├── payment-flow.js (Razorpay)
│       └── homepage-integration.js (main init)
├── backend/
│   ├── server.js (Express API)
│   └── .env (secrets)
└── database/
    └── schema.sql (PostgreSQL)
```

---

## Key Features Implemented

✅ **Google OAuth Authentication**
- One account per Google email
- Auto-creates Mortal Tech School account

✅ **Payment Processing**
- Razorpay checkout
- Server-side HMAC verification
- Automatic enrollment after payment

✅ **Learning Workspace**
- Video player with course modules
- Progress tracking per lesson
- Resumes at last watched lesson
- Sidebar with all modules and lessons

✅ **Progress Persistence**
- Saves all progress to Supabase
- Survives logout, refresh, device change
- Real-time syncing with database

✅ **Dashboard**
- "My Learning" page
- Shows all purchased courses
- Progress bars and completion dates
- "Continue Learning" button

✅ **Certificates**
- Auto-generates on 100% completion
- Professional design with course name
- Download as PNG/PDF
- Shareable verification link

✅ **Security**
- No credentials exposed in frontend
- Server-side payment verification
- Row-level security on all tables
- Only authenticated users can access their data

---

## Troubleshooting

### "Cannot read property 'signInWithProvider' of null"
- Check that `SUPABASE_URL` and `SUPABASE_ANON_KEY` are correct in config
- Verify Supabase project exists and is accessible

### "Payment failed to verify"
- Ensure backend environment variables are set correctly
- Check that Razorpay Secret key is correct
- Verify backend can connect to Supabase

### "User not enrolled" error
- Ensure database schema was executed
- Check that purchase was created in Supabase
- Verify RLS policies are in place

### "Cannot find course"
- Make sure course data exists in Supabase `courses` table
- Verify course ID format matches in URL

---

## Next Steps

1. ✅ Execute database schema
2. ✅ Deploy backend server
3. ✅ Add Supabase config to homepage
4. ✅ Test payment flow with test card
5. ✅ Deploy to production
6. ✅ Switch to production Razorpay keys
7. ✅ Update Google OAuth redirect URIs

---

## Support

If you encounter issues:
1. Check browser console for error messages
2. Check backend logs: `heroku logs --tail` (Heroku)
3. Check Supabase dashboard for data consistency
4. Verify all environment variables are set

All code is documented and ready for production use.
