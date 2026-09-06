-- ============================================
-- MORTAL TECH SCHOOL - DATABASE SCHEMA
-- ============================================

-- 1. USER PROFILES (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  avatar_url TEXT,
  google_id TEXT UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. COURSES
CREATE TABLE IF NOT EXISTS courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  price_inr DECIMAL(10, 2) NOT NULL,
  price_usd DECIMAL(10, 2),
  price_eur DECIMAL(10, 2),
  price_gbp DECIMAL(10, 2),
  price_ppp DECIMAL(10, 2),
  status TEXT DEFAULT 'published', -- published, draft, archived
  category TEXT, -- bootcamp, masterclass, vault, course
  total_modules INTEGER DEFAULT 0,
  total_lessons INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. MODULES (within courses)
CREATE TABLE IF NOT EXISTS modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  order_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. LESSONS (within modules)
CREATE TABLE IF NOT EXISTS lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT, -- HTML/Markdown content
  lesson_type TEXT DEFAULT 'video', -- video, text, interactive, quiz
  video_url TEXT,
  duration_minutes INTEGER,
  order_index INTEGER NOT NULL,
  status TEXT DEFAULT 'published',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. PURCHASES / ORDERS
CREATE TABLE IF NOT EXISTS purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR', -- INR, USD, EUR, GBP, PPP
  status TEXT DEFAULT 'pending', -- pending, completed, failed, refunded
  payment_method TEXT DEFAULT 'razorpay',
  purchased_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 6. ENROLLMENTS
CREATE TABLE IF NOT EXISTS enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  purchase_id UUID REFERENCES purchases(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'active', -- active, completed, archived
  enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  last_accessed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, course_id)
);

-- 7. LESSON PROGRESS (tracks user progress through lessons)
CREATE TABLE IF NOT EXISTS lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  is_completed BOOLEAN DEFAULT false,
  progress_percentage INTEGER DEFAULT 0, -- 0-100
  time_spent_minutes INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);

-- 8. CERTIFICATES
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  certificate_number TEXT UNIQUE NOT NULL, -- Format: MTS-2026-XXXXXX
  issued_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completion_date DATE,
  certificate_url TEXT,
  status TEXT DEFAULT 'issued', -- issued, revoked
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 9. COURSE ACCESS LOGS (audit trail)
CREATE TABLE IF NOT EXISTS access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
  action TEXT, -- view, complete, enroll
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================
-- INDEXES (for performance)
-- ============================================
CREATE INDEX idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX idx_enrollments_course_id ON enrollments(course_id);
CREATE INDEX idx_lesson_progress_user_id ON lesson_progress(user_id);
CREATE INDEX idx_lesson_progress_course_id ON lesson_progress(course_id);
CREATE INDEX idx_purchases_user_id ON purchases(user_id);
CREATE INDEX idx_purchases_razorpay_order ON purchases(razorpay_order_id);
CREATE INDEX idx_lessons_course_id ON lessons(course_id);
CREATE INDEX idx_lessons_module_id ON lessons(module_id);
CREATE INDEX idx_modules_course_id ON modules(course_id);
CREATE INDEX idx_certificates_user_id ON certificates(user_id);
CREATE INDEX idx_certificates_course_id ON certificates(course_id);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_logs ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can view/update their own profile
CREATE POLICY "Users can view own profile" ON profiles 
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles 
  FOR UPDATE USING (auth.uid() = id);

-- Courses: Anyone can view published courses
CREATE POLICY "Anyone can view published courses" ON courses 
  FOR SELECT USING (status = 'published');

-- Modules: Anyone can view modules of published courses
CREATE POLICY "Anyone can view modules" ON modules 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM courses 
      WHERE courses.id = modules.course_id 
      AND courses.status = 'published'
    )
  );

-- Lessons: Users can only view lessons of courses they're enrolled in OR if course is free
CREATE POLICY "Users can view enrolled course lessons" ON lessons 
  FOR SELECT USING (
    course_id IN (
      SELECT course_id FROM enrollments 
      WHERE user_id = auth.uid()
    )
  );

-- Purchases: Users can view their own purchases
CREATE POLICY "Users can view own purchases" ON purchases 
  FOR SELECT USING (user_id = auth.uid());

-- Enrollments: Users can view their own enrollments
CREATE POLICY "Users can view own enrollments" ON enrollments 
  FOR SELECT USING (user_id = auth.uid());

-- Lesson Progress: Users can view and update their own progress
CREATE POLICY "Users can view own lesson progress" ON lesson_progress 
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own lesson progress" ON lesson_progress 
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own lesson progress (update)" ON lesson_progress 
  FOR UPDATE USING (user_id = auth.uid());

-- Certificates: Users can view their own certificates
CREATE POLICY "Users can view own certificates" ON certificates 
  FOR SELECT USING (user_id = auth.uid());

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Function to update profile updated_at timestamp
CREATE OR REPLACE FUNCTION update_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_profiles_updated_at();

-- Function to calculate course progress when lesson is completed
CREATE OR REPLACE FUNCTION calculate_course_progress(p_user_id UUID, p_course_id UUID)
RETURNS TABLE(total_lessons INTEGER, completed_lessons INTEGER, progress_percentage NUMERIC) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(DISTINCT l.id)::INTEGER as total_lessons,
    COUNT(DISTINCT CASE WHEN lp.is_completed THEN l.id END)::INTEGER as completed_lessons,
    ROUND((COUNT(DISTINCT CASE WHEN lp.is_completed THEN l.id END)::NUMERIC / COUNT(DISTINCT l.id) * 100))::NUMERIC as progress_percentage
  FROM lessons l
  LEFT JOIN lesson_progress lp ON l.id = lp.lesson_id AND lp.user_id = p_user_id
  WHERE l.course_id = p_course_id;
END;
$$ LANGUAGE plpgsql;

-- Function to auto-create profile on user signup
CREATE OR REPLACE FUNCTION create_profile_on_signup()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'name', ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auth_user_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_profile_on_signup();

-- ============================================
-- SAMPLE DATA (for testing)
-- ============================================

-- Insert sample course
INSERT INTO courses (title, description, thumbnail_url, price_inr, category, total_modules, total_lessons, status)
VALUES (
  'Ethical & Unethical Hacking Bootcamp',
  'Master cybersecurity fundamentals, ethical & adversarial hacking, OSINT, networking, digital forensics and bug bounty.',
  'https://media-cdn.cosmofeed.com/chat/Create-a-premium-minimalist-course-cover-image-for--Ethical---Unethical-Hacking--Cybersecurity---Digital-Forensics-Bootcamp-2026-23-08-07-04-38.png',
  449,
  'bootcamp',
  12,
  131,
  'published'
) ON CONFLICT DO NOTHING;
