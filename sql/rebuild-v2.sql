-- ============================================================
-- SCRIPT: RESET & REBUILD v2 — Shiftak Pro Cloud
-- الإصدار المحدّث مع role, is_onboarded, وتحسينات RLS
--
-- ملاحظة: هذا سكريبت إعادة البناء قد يهدم الإصلاحات لاحقاً.
-- بعد تشغيله نُطبّق ملف: supabase/migrations/002_fix_rls_and_signup.sql
-- ============================================================

-- 1. DROP ALL TABLES WITH CASCADE
DROP TABLE IF EXISTS rides CASCADE;
DROP TABLE IF EXISTS shifts CASCADE;
DROP TABLE IF EXISTS user_subscriptions CASCADE;
DROP TABLE IF EXISTS subscription_plans CASCADE;
DROP TABLE IF EXISTS payment_gateways CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS admin_config CASCADE;

-- 2. CREATE TABLES

-- 2a. profiles (linked to auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone TEXT,
  full_name TEXT,
  email TEXT,
  profile_image TEXT,
  role TEXT NOT NULL DEFAULT 'driver' CHECK (role IN ('driver','manager','admin','super-admin')),
  is_onboarded BOOLEAN NOT NULL DEFAULT false,
  push_token TEXT,
  push_token_updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2b. subscription_plans
CREATE TABLE subscription_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  duration_days INT NOT NULL DEFAULT 60,
  allowed_rides_per_day INT NOT NULL DEFAULT 9999,
  has_advanced_charts BOOLEAN NOT NULL DEFAULT false,
  has_backup BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2c. user_subscriptions
CREATE TABLE user_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES subscription_plans(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','cancelled','pending')),
  start_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  end_date TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_user_subscriptions_user_id ON user_subscriptions(user_id);

-- 2d. payment_gateways
CREATE TABLE payment_gateways (
  id TEXT PRIMARY KEY,
  provider_name TEXT NOT NULL,
  account_details TEXT NOT NULL,
  instructions TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2e. admin_config
CREATE TABLE admin_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2f. shifts
CREATE TABLE shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  start_time TEXT,
  end_time TEXT,
  total_earnings NUMERIC(10,2) DEFAULT 0,
  total_trips INT DEFAULT 0,
  status TEXT DEFAULT 'open' CHECK (status IN ('open','closed')),
  sync_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_shifts_user_id ON shifts(user_id);
CREATE INDEX idx_shifts_date ON shifts(date);

-- 2g. rides
CREATE TABLE rides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  shift_id UUID REFERENCES shifts(id) ON DELETE SET NULL,
  pickup TEXT,
  destination TEXT,
  fare NUMERIC(10,2) DEFAULT 0,
  status TEXT DEFAULT 'completed' CHECK (status IN ('completed','cancelled','pending')),
  sync_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_rides_user_id ON rides(user_id);
CREATE INDEX idx_rides_shift_id ON rides(shift_id);

-- 3. ENABLE ROW LEVEL SECURITY
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_gateways ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE rides ENABLE ROW LEVEL SECURITY;

-- 4. RLS POLICIES

-- 4a. profiles
CREATE POLICY "profiles_read_own" ON profiles
  FOR SELECT USING (auth.uid() = id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super-admin'));
CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- 4b. subscription_plans: public read
CREATE POLICY "plans_read_all" ON subscription_plans
  FOR SELECT USING (true);

-- 4c. user_subscriptions
CREATE POLICY "subscriptions_read_own" ON user_subscriptions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "subscriptions_insert_system" ON user_subscriptions
  FOR INSERT WITH CHECK (true);

-- 4d. payment_gateways: public read active
CREATE POLICY "gateways_read_active" ON payment_gateways
  FOR SELECT USING (is_active = true);

-- 4e. admin_config: public read
CREATE POLICY "config_read_all" ON admin_config
  FOR SELECT USING (true);

-- 4f. shifts: users can CRUD own shifts only
CREATE POLICY "shifts_read_own" ON shifts
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "shifts_insert_own" ON shifts
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "shifts_update_own" ON shifts
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "shifts_delete_own" ON shifts
  FOR DELETE USING (auth.uid() = user_id);

-- 4g. rides
CREATE POLICY "rides_read_own" ON rides
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "rides_insert_own" ON rides
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "rides_update_own" ON rides
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "rides_delete_own" ON rides
  FOR DELETE USING (auth.uid() = user_id);

-- 5. DEFAULT DATA

-- 5a. subscription plans
INSERT INTO subscription_plans (id, name, price, duration_days, allowed_rides_per_day, has_advanced_charts, has_backup)
VALUES
  ('free', 'Free Trial', 0, 60, 10, false, false),
  ('pro_monthly', 'Pro Monthly', 50, 30, 9999, true, true),
  ('pro_yearly', 'Pro Yearly', 480, 365, 9999, true, true)
ON CONFLICT (id) DO NOTHING;

-- 5b. payment gateways
INSERT INTO payment_gateways (id, provider_name, account_details, instructions, is_active)
VALUES
  ('instapay', 'InstaPay', '01115544288', 'حول المبلغ عبر InstaPay على الرقم أعلاه', true),
  ('vodafone_cash', 'Vodafone Cash', '01115544288', 'حول المبلغ عبر فودافون كاش على الرقم أعلاه', true)
ON CONFLICT (id) DO NOTHING;

-- 5c. admin config
INSERT INTO admin_config (key, value)
VALUES
  ('secure_pin', '9988'),
  ('latest_web_version', '1.0.0'),
  ('alert_email', 'mr.alaaali@gmail.com')
ON CONFLICT (key) DO NOTHING;

-- 6. TRIGGER: handle_new_user (مطوّر مع role و is_onboarded)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  user_role TEXT;
BEGIN
  -- all new accounts are created as driver (role is never taken from user metadata)
  user_role := 'driver';

  -- Insert profile row
  INSERT INTO public.profiles (id, phone, full_name, email, profile_image, role, is_onboarded)
  VALUES (
    NEW.id,
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'phone', '')), ''),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'full_name', '')), ''),
    NEW.email,
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', '')), ''),
    user_role,
    false
  );

  -- Grant free 60-day subscription
  INSERT INTO public.user_subscriptions (user_id, plan_id, status, start_date, end_date)
  VALUES (
    NEW.id,
    'free',
    'active',
    now(),
    CASE WHEN NEW.email = 'mr.alaaali@gmail.com'
      THEN now() + INTERVAL '10 years'
      ELSE now() + INTERVAL '60 days'
    END
  );

  RETURN NEW;
END;
$$;

-- Attach trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 7. GRANT USAGE
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
