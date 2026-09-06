<<<<<<< HEAD
# Mortal Tech School - Learning Platform

## 🎓 Overview

Mortal Tech School has been upgraded from a static course website into a **complete production-ready online learning platform** with:

- ✅ User authentication (Google OAuth)
- ✅ Payment processing (Razorpay)
- ✅ Course enrollment & management
- ✅ Learning workspace with video/content support
- ✅ Progress tracking & persistence
- ✅ Professional certificate generation
- ✅ Mobile-responsive design
- ✅ Enterprise-grade security (RLS, server-side verification)

## 📁 Project Structure

```
Website/
├── index.html                 # Main landing page (update needed)
├── auth/
│   └── callback.html         # Google OAuth callback handler
├── dashboard/
│   └── index.html            # Student My Learning dashboard
├── learning/
│   └── index.html            # Course learning workspace
├── certificates/
│   └── index.html            # Certificate viewer & download
├── database/
│   └── schema.sql            # Supabase database schema (500+ lines)
├── backend/
│   ├── server.js             # Express API server
│   ├── package.json          # Node dependencies
│   └── .env.example          # Environment variables template
├── frontend/
│   └── lib/
│       ├── supabase.js       # Supabase client & API wrapper (400+ lines)
│       ├── auth-ui.js        # Authentication UI components (200+ lines)
│       ├── payment-flow.js   # Payment & enrollment flow (250+ lines)
│       └── homepage-integration.js # Homepage integration
├── SETUP_GUIDE.md            # Complete deployment guide
└── README.md                 # This file
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Supabase account
- Google Cloud OAuth credentials
- Razorpay account

### 1. Environment Setup

```bash
# Backend configuration
cp backend/.env.example backend/.env
# Edit backend/.env with your credentials

# Install backend dependencies
cd backend
npm install
```

### 2. Database Setup

1. Go to Supabase Dashboard → SQL Editor
2. Copy content of `database/schema.sql`
3. Paste and execute in SQL Editor
4. Verify tables created

### 3. Start Backend

```bash
cd backend
npm run dev
# Server runs on http://localhost:5000
```

### 4. Integrate Frontend

Add to index.html `<head>`:

```html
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

Add before closing `</body>` in index.html:

```html
<script type="module">
  import { initializeHomepage } from './frontend/lib/homepage-integration.js';
  
  // Auto-initialize on page load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeHomepage);
  } else {
    initializeHomepage();
  }
</script>
```

## 🔄 User Experience Flow

### New User
```
Homepage
  ↓
Browse Courses
  ↓
Click "Enroll Now"
  ↓
Redirected to Google Sign-In (if not authenticated)
  ↓
Payment via Razorpay
  ↓
Backend verification
  ↓
Auto-enrollment
  ↓
Student Dashboard
  ↓
Start First Lesson
```

### Returning User
```
Homepage
  ↓
System detects logged-in session
  ↓
Show "Continue Learning" button
  ↓
Click to dashboard
  ↓
Resume from last accessed lesson
  ↓
Progress auto-saved to Supabase
```

### Course Completion
```
Mark last lesson complete
  ↓
Course marked 100% complete
  ↓
Unlock certificate
  ↓
Download/Share certificate
  ↓
Certificate ID can be publicly verified
```

## 🛠️ API Endpoints

### Payment Verification
```
POST /api/verify-payment
- Verifies Razorpay signature
- Creates enrollment record
- Returns redirect URL to course
```

### Payment Status
```
GET /api/payment-status/:orderId
- Check pending payment status
- Returns enrollment info
```

### Profile Management
```
POST /api/auth/create-profile
- Create/update user profile
- Called after OAuth signup
```

### Lesson Completion
```
POST /api/lessons/:lessonId/mark-complete
- Mark lesson as complete
- Updates progress
- Returns course progress
```

## 🔐 Security Features

### 1. Row Level Security (RLS)
- All tables protected with RLS policies
- Users can only access their own data
- Enrolled users only see course content

### 2. Server-Side Payment Verification
- Payment signature verified on backend
- HMAC-SHA256 validation
- Double-check with Razorpay
- No client-side trust for payments

### 3. Environment Variables
- All secrets in backend .env only
- Frontend never sees service role keys
- Google Client Secret never in frontend code

### 4. Protected Routes
- Dashboard requires authentication
- Learning workspace requires enrollment
- Certificates require course completion

### 5. Authorization Checks
- Ownership verification on all operations
- Course access validated against enrollment
- Progress updates verified server-side

## 📊 Database Schema

### Core Tables
- **profiles** - User accounts
- **courses** - Course information
- **modules** - Course modules
- **lessons** - Individual lessons
- **enrollments** - User course enrollments
- **purchases** - Payment records
- **lesson_progress** - Lesson completion tracking
- **certificates** - Issued certificates

See `database/schema.sql` for complete schema with indexes and functions.

## 📱 Pages & Routes

| Route | Description | Auth Required |
|-------|-------------|----------------|
| `/` | Homepage | No |
| `/dashboard` | My Learning | Yes |
| `/learning/:courseId` | Learning Workspace | Yes + Enrolled |
| `/certificates/:courseId` | Certificate View | Yes + Completed |
| `/auth/callback` | OAuth Callback | No (system) |
| `/profile` | User Profile | Yes |
| `/settings` | Account Settings | Yes |

## 🎨 UI Components

### Smart CTAs
Course buttons dynamically change based on state:
- Not purchased: **"Enroll Now"**
- Purchased + in progress: **"Continue Learning →"**
- Purchased + completed: **"View Certificate"**

### Navigation
- **Logged Out**: Home | Courses | Login
- **Logged In**: Home | Courses | My Learning | Profile Dropdown

### Learning Sidebar
- Expandable module structure
- Lesson progress indicators
- Current lesson highlighting
- Locked/completed lesson states

## 🧪 Testing

### Test Credentials
- Razorpay Test Mode: Use test payment gateway
- Test Cards:
  - Visa: 4111 1111 1111 1111
  - CVV: 111 (any date)
  - Name: TEST USER

### Test Flow
1. Go to homepage
2. Click "Enroll Now" on any course
3. Sign in with Google
4. Use test Razorpay card
5. Complete payment
6. Verify enrollment in dashboard
7. Start lesson
8. Mark lesson complete
9. Check progress update

## 📦 Deployment

### Backend Deployment (e.g., Heroku)
```bash
cd backend
git push heroku main
```

Environment variables must be set in deployment platform dashboard.

### Frontend Deployment (e.g., Vercel)
```bash
vercel deploy --prod
```

Update `MTS_CONFIG` with production URLs.

## 📚 Additional Documentation

- `SETUP_GUIDE.md` - Complete setup & deployment guide
- `database/schema.sql` - Database documentation
- Supabase Docs: https://supabase.com/docs
- Razorpay Docs: https://razorpay.com/docs

## 🐛 Troubleshooting

### Authentication Issues
- Verify Google OAuth credentials
- Check redirect URIs match exactly
- Clear browser cache

### Payment Verification Fails
- Check Razorpay keys
- Verify backend is running
- Check network tab for API errors

### Course Not Loading
- Verify course exists in database
- Check user is enrolled
- Review browser console for errors

## 🔧 Customization

### Adding a New Course
```sql
INSERT INTO courses (title, description, price_inr, status) 
VALUES ('New Course', 'Description', 499, 'published');
```

### Adding Course Modules/Lessons
```sql
INSERT INTO modules (course_id, title, order_index) 
VALUES ('<course_id>', 'Module 1', 1);

INSERT INTO lessons (module_id, course_id, title, content, order_index)
VALUES ('<module_id>', '<course_id>', 'Lesson 1', 'Content...', 1);
```

### Updating Pricing
```sql
UPDATE courses 
SET price_inr = 599, price_usd = 7.99
WHERE id = '<course_id>';
```

## 📈 Analytics

Progress can be tracked via:
- Lesson completion rates
- Course completion rates
- Time spent per lesson
- User engagement metrics

(Tracking implementation left for future enhancement)

## 🤝 Support

For issues or questions:
1. Check SETUP_GUIDE.md
2. Review browser console for errors
3. Check backend logs: `npm run dev`
4. Verify database tables in Supabase

## 📝 License

© 2026 Mortal Tech School. All rights reserved.

## ✨ Features Summary

- [x] Google OAuth authentication
- [x] Razorpay payment integration
- [x] Course enrollment system
- [x] Student dashboard
- [x] Video lesson player
- [x] Progress tracking
- [x] Certificate generation
- [x] Mobile responsive
- [x] Server-side security
- [x] RLS policies
- [x] Smart CTAs
- [x] Payment verification
- [ ] Course analytics (future)
- [ ] Live support chat (future)
- [ ] Gamification/badges (future)
- [ ] Community forum (future)

---

**Status**: Production-Ready ✅
**Last Updated**: 2026
**Maintainer**: Mortal Tech School
=======
# Html-test
>>>>>>> 13c81fbd3ef222604b805fe2a7053f0fbc9f11f8
