```
╔════════════════════════════════════════════════════════════════════════════════╗
║                   MORTAL TECH SCHOOL - PLATFORM ARCHITECTURE                   ║
╚════════════════════════════════════════════════════════════════════════════════╝

┌──────────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND LAYER                                       │
├──────────────────────────────────────────────────────────────────────────────────┤
│                                                                                   │
│   ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐                 │
│   │  index.html     │  │  auth/          │  │  dashboard/     │                 │
│   │  (Homepage)     │  │  callback.html  │  │  index.html     │                 │
│   │                 │  │  (OAuth)        │  │  (My Learning)  │                 │
│   └────────┬────────┘  └────────┬────────┘  └────────┬────────┘                 │
│            │                    │                    │                           │
│   ┌────────▼─────────────────────▼────────────────────▼────────┐                │
│   │         FRONTEND JAVASCRIPT MODULES                        │                │
│   ├──────────────────────────────────────────────────────────┤                │
│   │  • supabase.js (Supabase wrapper)                        │                │
│   │  • auth-ui.js (Auth components)                          │                │
│   │  • payment-flow.js (Payment & enrollment)                │                │
│   │  • homepage-integration.js (Main init)                   │                │
│   └────────┬──────────────────────────────────────────────────┘                │
│            │                                                                     │
│   ┌────────▼──────────────────────────────────────────────────┐                │
│   │         SUPABASE CLIENT (JS SDK)                          │                │
│   ├──────────────────────────────────────────────────────────┤                │
│   │  • Real-time connection                                  │                │
│   │  • Auth state management                                 │                │
│   │  • Data subscriptions                                    │                │
│   └────────┬──────────────────────────────────────────────────┘                │
│            │                                                                     │
└────────────┼──────────────────────────────────────────────────────────────────────┘
             │
             │ HTTPS / WebSocket
             │
┌────────────▼──────────────────────────────────────────────────────────────────────┐
│                              BACKEND LAYER                                        │
├──────────────────────────────────────────────────────────────────────────────────┤
│                                                                                   │
│   ┌──────────────────────────────────────────────────────┐                      │
│   │         EXPRESS.JS API SERVER                        │                      │
│   ├──────────────────────────────────────────────────────┤                      │
│   │                                                       │                      │
│   │  POST /api/verify-payment                            │                      │
│   │  ├─ Validate Razorpay signature                      │                      │
│   │  ├─ Create purchase record                           │                      │
│   │  └─ Create enrollment                                │                      │
│   │                                                       │                      │
│   │  GET /api/payment-status/:orderId                    │                      │
│   │  ├─ Check payment status                             │                      │
│   │  └─ Return enrollment info                           │                      │
│   │                                                       │                      │
│   │  POST /api/auth/create-profile                       │                      │
│   │  ├─ Validate token                                   │                      │
│   │  └─ Create/update profile                            │                      │
│   │                                                       │                      │
│   │  POST /api/lessons/:id/mark-complete                 │                      │
│   │  ├─ Verify enrollment                                │                      │
│   │  ├─ Update progress                                  │                      │
│   │  └─ Calculate course progress                        │                      │
│   │                                                       │                      │
│   └──────────────────────────────────────────────────────┘                      │
│            │                                                                     │
└────────────┼──────────────────────────────────────────────────────────────────────┘
             │ SQL
             │
┌────────────▼──────────────────────────────────────────────────────────────────────┐
│                          SUPABASE BACKEND                                         │
├──────────────────────────────────────────────────────────────────────────────────┤
│                                                                                   │
│   ┌──────────────────────────────────────────────────────┐                      │
│   │      POSTGRESQL DATABASE                             │                      │
│   ├──────────────────────────────────────────────────────┤                      │
│   │                                                       │                      │
│   │  Tables:                                             │                      │
│   │  ├─ profiles (users)                                 │                      │
│   │  ├─ courses                                          │                      │
│   │  ├─ modules                                          │                      │
│   │  ├─ lessons                                          │                      │
│   │  ├─ enrollments                                      │                      │
│   │  ├─ purchases (payments)                             │                      │
│   │  ├─ lesson_progress                                  │                      │
│   │  ├─ certificates                                     │                      │
│   │  └─ access_logs (audit trail)                        │                      │
│   │                                                       │                      │
│   │  Security:                                           │                      │
│   │  ├─ Row Level Security (RLS) enabled                 │                      │
│   │  ├─ Policies per table                               │                      │
│   │  ├─ Auth.users integration                           │                      │
│   │  └─ Audit logging                                    │                      │
│   │                                                       │                      │
│   │  Functions:                                          │                      │
│   │  ├─ calculate_course_progress()                      │                      │
│   │  ├─ create_profile_on_signup()                       │                      │
│   │  └─ update timestamps                                │                      │
│   │                                                       │                      │
│   └──────────────────────────────────────────────────────┘                      │
│            │                                                                     │
│   ┌────────▼──────────────────────────────────────────────┐                    │
│   │      SUPABASE AUTHENTICATION                          │                    │
│   ├──────────────────────────────────────────────────────┤                    │
│   │  • Google OAuth provider                             │                    │
│   │  • JWT token management                              │                    │
│   │  • Session persistence                               │                    │
│   │  • Email verification                                │                    │
│   └──────────────────────────────────────────────────────┘                    │
│                                                                                │
└────────────────────────────────────────────────────────────────────────────────┘
             │
             │ API calls
             │
┌────────────▼──────────────────────────────────────────────────────────────────────┐
│                         EXTERNAL SERVICES                                         │
├──────────────────────────────────────────────────────────────────────────────────┤
│                                                                                   │
│  ┌─────────────────┐         ┌──────────────────┐       ┌─────────────────┐    │
│  │  RAZORPAY       │         │  GOOGLE CLOUD    │       │  CLOUDFLARE     │    │
│  │  (Payments)     │         │  (OAuth)         │       │  (DNS/CDN)      │    │
│  │                 │         │                  │       │                 │    │
│  │  • Checkout     │         │  • OAuth 2.0     │       │  • Cache        │    │
│  │  • Verification │         │  • User data     │       │  • Security     │    │
│  │  • Subscriptions│         │  • Sign-in       │       │  • Performance  │    │
│  └─────────────────┘         └──────────────────┘       └─────────────────┘    │
│                                                                                   │
└──────────────────────────────────────────────────────────────────────────────────┘

╔════════════════════════════════════════════════════════════════════════════════╗
║                             DATA FLOW DIAGRAMS                                 ║
╚════════════════════════════════════════════════════════════════════════════════╝

NEW USER FLOW:
═════════════

Homepage
   │ (1) Click "Enroll Now"
   ├──→ Check authentication
   │      │ Not logged in
   │      └──→ (2) Redirect to Google OAuth
   │             │
   │             └──→ Google Sign-In
   │                  │ (3) User signs in
   │                  │
   │                  └──→ (4) OAuth callback
   │                         │
   │                         └──→ Create profile in Supabase
   │                              │
   │                              └──→ Redirect back to enrollment
   │
   ├──→ (5) Open Razorpay checkout
   │         │
   │         ├──→ User fills payment form
   │         │
   │         └──→ (6) Submit payment
   │                  │ Payment processed
   │                  │
   │                  └──→ Razorpay returns receipt + signature
   │
   ├──→ (7) Send to backend for verification
   │         │
   │         └──→ Backend validates:
   │              ├─ Razorpay signature ✓
   │              ├─ Order ID ✓
   │              └─ Payment ID ✓
   │
   ├──→ (8) Create purchase record
   │         └──→ Supabase: INSERT INTO purchases
   │
   ├──→ (9) Create enrollment
   │         └──→ Supabase: INSERT INTO enrollments
   │
   └──→ (10) Redirect to course
            │
            └──→ Dashboard / First Lesson


RETURNING USER FLOW:
════════════════════

Homepage
   │ Supabase detects existing session
   │
   ├──→ Load user data
   │     └──→ Check enrollments
   │
   ├──→ Update navigation
   │     ├─ Hide "Enroll Now"
   │     └─ Show "Continue Learning"
   │
   ├──→ (1) Click "Continue Learning"
   │
   └──→ (2) Redirect to dashboard
          │
          ├──→ Query enrollments
          │     └──→ Get all courses user owns
          │
          ├──→ Calculate progress
          │     ├──→ Total lessons per course
          │     ├──→ Completed lessons
          │     └──→ Calculate percentage
          │
          └──→ Display "Continue" card
                └──→ Link to last accessed lesson


LESSON COMPLETION FLOW:
═══════════════════════

User viewing lesson
   │
   ├──→ (1) Click "Mark as Complete"
   │
   ├──→ (2) Send to backend
   │         │
   │         └──→ Verify:
   │              ├─ User authenticated ✓
   │              ├─ User enrolled in course ✓
   │              └─ Lesson exists ✓
   │
   ├──→ (3) Update Supabase
   │         │
   │         └──→ INSERT lesson_progress:
   │              ├─ user_id
   │              ├─ lesson_id
   │              ├─ is_completed = true
   │              └─ completed_at = now()
   │
   ├──→ (4) Calculate course progress
   │         │
   │         └──→ Run function:
   │              ├─ Count total lessons
   │              ├─ Count completed
   │              └─ Calculate percentage
   │
   └──→ (5) Return updated progress
            │
            ├──→ Display updated progress bar
            ├──→ Enable next lesson
            │
            └──→ If 100%:
                 ├─ Unlock certificate
                 └─ Show "Get Certificate" button


CERTIFICATE GENERATION:
═══════════════════════

Course 100% complete
   │
   ├──→ (1) Query lesson_progress
   │         └──→ Count completed lessons = total
   │
   ├──→ (2) Verify course completion
   │         └──→ If progress == 100%:
   │
   ├──→ (3) Check existing certificate
   │         └──→ Don't create duplicate
   │
   ├──→ (4) Generate certificate number
   │         └──→ Format: MTS-2026-XXXXXX
   │
   ├──→ (5) Create certificate record
   │         └──→ INSERT INTO certificates:
   │              ├─ user_id
   │              ├─ course_id
   │              ├─ certificate_number
   │              └─ issued_at
   │
   └──→ (6) Display certificate
            └──→ Show canvas certificate
                 ├─ Student name
                 ├─ Course name
                 ├─ Certificate ID
                 └─ Download/Share options


╔════════════════════════════════════════════════════════════════════════════════╗
║                          SECURITY ARCHITECTURE                                 ║
╚════════════════════════════════════════════════════════════════════════════════╝

Frontend Access Control:
████████████████████████████████

1. PUBLIC (No auth needed):
   ├─ Homepage
   ├─ Course catalog
   └─ Login page

2. AUTHENTICATED (Login required):
   ├─ /dashboard
   ├─ /profile
   └─ /settings

3. PROTECTED (Enrollment required):
   ├─ /learning/:courseId
   └─ /certificates/:courseId

Database Access Control (RLS):
██████████████████████████████

profiles table:
  ├─ SELECT: Users can see their own profile
  └─ UPDATE: Users can update their own profile

courses table:
  └─ SELECT: Anyone can see published courses

lessons table:
  └─ SELECT: Only enrolled users can see lessons

enrollments table:
  └─ SELECT: Users can see their own enrollments

purchases table:
  └─ SELECT: Users can see their own purchases

lesson_progress table:
  ├─ SELECT: Users can view their own progress
  ├─ INSERT: Users can log their progress
  └─ UPDATE: Users can update their progress

Payment Security:
█████████████████

Razorpay signature verification:
  1. Frontend sends: order_id | payment_id | signature
  2. Backend computes: HMAC-SHA256(order_id + payment_id)
  3. Backend compares: computed_hash == received_signature
  4. Signature must match 100% or payment is rejected
  5. No server-side trust of frontend success callback

Enrollment verification:
  ├─ Payment must be verified first
  ├─ User must be authenticated
  ├─ Order must exist in database
  └─ Only then create enrollment

Secret Management:
██████████████████

❌ NEVER in Frontend:
  ├─ Razorpay Secret Key
  ├─ Supabase Service Role Key
  ├─ Google Client Secret
  └─ Database credentials

✅ ONLY in Backend (.env):
  ├─ RAZORPAY_KEY_SECRET
  ├─ SUPABASE_SERVICE_ROLE_KEY
  └─ GOOGLE_CLIENT_SECRET

✅ Public (safe in Frontend):
  ├─ SUPABASE_ANON_KEY (limited permissions)
  ├─ RAZORPAY_KEY_ID (public key)
  └─ GOOGLE_CLIENT_ID (public)


╔════════════════════════════════════════════════════════════════════════════════╗
║                          FILE ORGANIZATION                                     ║
╚════════════════════════════════════════════════════════════════════════════════╝

Website/
├── README.md                      (Overview & usage)
├── IMPLEMENTATION_SUMMARY.md      (This document)
├── SETUP_GUIDE.md                (Step-by-step setup)
├── INTEGRATION_GUIDE.html        (Code snippets)
│
├── index.html                    (Main homepage - needs 3 updates)
├── Test.html                     (Unchanged)
│
├── auth/
│   └── callback.html             (OAuth callback handler)
│
├── dashboard/
│   └── index.html                (My Learning page)
│
├── learning/
│   └── index.html                (Learning workspace)
│
├── certificates/
│   └── index.html                (Certificate viewer)
│
├── database/
│   └── schema.sql                (PostgreSQL schema - run in Supabase)
│
├── backend/
│   ├── server.js                 (Express API)
│   ├── package.json              (Dependencies)
│   └── .env.example              (Config template)
│
└── frontend/
    └── lib/
        ├── supabase.js           (Supabase wrapper)
        ├── auth-ui.js            (Auth components)
        ├── payment-flow.js       (Payment flow)
        └── homepage-integration.js (Main init)


╔════════════════════════════════════════════════════════════════════════════════╗
║                      DEPLOYMENT ARCHITECTURE                                   ║
╚════════════════════════════════════════════════════════════════════════════════╝

Production Setup:
═════════════════

┌─────────────────────────────────────────────────────────────────┐
│                    USERS (Global)                               │
└─────────────────────────────┬───────────────────────────────────┘
                              │
                 ┌────────────┴──────────┬──────────┐
                 │                       │          │
                 ▼                       ▼          ▼
        ┌──────────────────┐   ┌──────────────┐  ┌────────────┐
        │ Vercel/Netlify   │   │ Razorpay     │  │ Google     │
        │ (Frontend CDN)   │   │ (Payments)   │  │ OAuth      │
        │                  │   │              │  │            │
        │ • index.html     │   │ • Checkout   │  │ • Sign-in  │
        │ • dashboard      │   │ • Webhook    │  │ • Profile  │
        │ • learning       │   │              │  │            │
        │ • certificates   │   │              │  │            │
        │                  │   │              │  │            │
        └────────┬─────────┘   └──────┬───────┘  └────────────┘
                 │                    │
                 │ HTTPS              │
                 │ WebSocket          │
                 └────────┬───────────┘
                          │
                 ┌────────▼─────────────┐
                 │ Backend Server       │
                 │ (Heroku/Railway)     │
                 │                      │
                 │ • Express.js         │
                 │ • Payment verify     │
                 │ • Auth endpoints     │
                 │ • Progress tracking  │
                 │                      │
                 └────────┬─────────────┘
                          │
                          │ SQL
                          │
                 ┌────────▼─────────────┐
                 │ Supabase (Cloud DB)  │
                 │                      │
                 │ • PostgreSQL         │
                 │ • Real-time          │
                 │ • RLS policies       │
                 │ • Google Auth        │
                 │                      │
                 └──────────────────────┘


Load Balancing & Scalability:
═══════════════════════════════

CDN Layer:
  Vercel/Netlify → Global edge locations
                → Automatic SSL
                → Image optimization
                → Analytics

Backend:
  Heroku/Railway → Auto-scaling
                 → Load balancer
                 → Uptime monitoring
                 → Log aggregation

Database:
  Supabase → Multi-region backups
          → Automatic failover
          → Connection pooling
          → Query optimization


╔════════════════════════════════════════════════════════════════════════════════╗
║                       QUICK START CHECKLIST                                    ║
╚════════════════════════════════════════════════════════════════════════════════╝

□ Read: README.md
□ Read: SETUP_GUIDE.md
□ Prepare: Environment variables
□ Setup: Supabase (database schema)
□ Setup: Google OAuth credentials
□ Setup: Razorpay account
□ Test: Backend (npm run dev)
□ Test: API endpoints (curl)
□ Integrate: index.html (config + scripts)
□ Test: Frontend authentication
□ Test: Payment flow (Razorpay test)
□ Test: Course enrollment
□ Test: Progress tracking
□ Test: Certificate generation
□ Deploy: Backend
□ Deploy: Frontend
□ Test: Production flow
□ Monitor: Logs & errors
□ Launch: Go live! 🚀


═══════════════════════════════════════════════════════════════════════════════════

                        🎉 PLATFORM READY FOR LAUNCH! 🎉

═══════════════════════════════════════════════════════════════════════════════════
```

## Complete Architecture Summary

Your Mortal Tech School platform consists of:

1. **Frontend** (HTML + JS modules)
   - Homepage with smart CTAs
   - Authentication flow
   - Learning workspace
   - Dashboard
   - Certificates

2. **Backend** (Express.js API)
   - Payment verification
   - User management
   - Progress tracking
   - Enrollment creation

3. **Database** (PostgreSQL via Supabase)
   - 9 tables with RLS
   - Real-time sync
   - Automatic backups

4. **Authentication** (Google OAuth)
   - User sign-in
   - Profile creation
   - Session management

5. **Payments** (Razorpay)
   - Checkout
   - Verification
   - Enrollment trigger

All pieces are built and documented. Ready for deployment!
