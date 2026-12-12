-- =============================================================
-- Deliver Hero - Row Level Security (RLS) Policies
-- Generated from TABLE_MAPPINGS in supabase-storage.ts
-- =============================================================

-- Enable RLS on all user-data tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE change_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_config ENABLE ROW LEVEL SECURITY;

-- =============================================================
-- 1. profiles
-- =============================================================
-- Users can read their own profile; admins can read all
CREATE POLICY "profiles_select_own"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles_select_admin"
  ON profiles FOR SELECT
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

-- Users can update their own profile (but NOT role)
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND (OLD.role IS NOT DISTINCT FROM NEW.role)
  );

-- Super-admin can update any profile (including role)
CREATE POLICY "profiles_update_admin"
  ON profiles FOR UPDATE
  USING (auth.jwt() ->> 'role' = 'super-admin');

-- Insert is allowed during signup (auth.uid() = id)
CREATE POLICY "profiles_insert_own"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- =============================================================
-- 2. vehicles
-- =============================================================
CREATE POLICY "vehicles_select_own"
  ON vehicles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "vehicles_insert_own"
  ON vehicles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "vehicles_update_own"
  ON vehicles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "vehicles_delete_own"
  ON vehicles FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================
-- 3. vehicle_health
-- =============================================================
CREATE POLICY "health_select_own"
  ON vehicle_health FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "health_insert_own"
  ON vehicle_health FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "health_update_own"
  ON vehicle_health FOR UPDATE
  USING (auth.uid() = user_id);

-- =============================================================
-- 4. shifts
-- =============================================================
CREATE POLICY "shifts_select_own"
  ON shifts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "shifts_insert_own"
  ON shifts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "shifts_update_own"
  ON shifts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "shifts_delete_own"
  ON shifts FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================
-- 5. rides
-- =============================================================
CREATE POLICY "rides_select_own"
  ON rides FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "rides_insert_own"
  ON rides FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "rides_update_own"
  ON rides FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "rides_delete_own"
  ON rides FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================
-- 6. daily_earnings
-- =============================================================
CREATE POLICY "daily_earnings_select_own"
  ON daily_earnings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "daily_earnings_insert_own"
  ON daily_earnings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "daily_earnings_update_own"
  ON daily_earnings FOR UPDATE
  USING (auth.uid() = user_id);

-- =============================================================
-- 7. expenses
-- =============================================================
CREATE POLICY "expenses_select_own"
  ON expenses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "expenses_insert_own"
  ON expenses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "expenses_update_own"
  ON expenses FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "expenses_delete_own"
  ON expenses FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================
-- 8. maintenance_logs
-- =============================================================
CREATE POLICY "maintenance_logs_select_own"
  ON maintenance_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "maintenance_logs_insert_own"
  ON maintenance_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "maintenance_logs_update_own"
  ON maintenance_logs FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "maintenance_logs_delete_own"
  ON maintenance_logs FOR DELETE
  USING (auth.uid() = user_id);

-- =============================================================
-- 9. notifications
-- =============================================================
CREATE POLICY "notifications_select_own"
  ON notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "notifications_insert_own"
  ON notifications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "notifications_update_own"
  ON notifications FOR UPDATE
  USING (auth.uid() = user_id);

-- =============================================================
-- 10. user_subscriptions
-- =============================================================
CREATE POLICY "user_subscriptions_select_own"
  ON user_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "user_subscriptions_insert_own"
  ON user_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_subscriptions_update_own"
  ON user_subscriptions FOR UPDATE
  USING (auth.uid() = user_id);

-- =============================================================
-- 11. subscribers (admin/super-admin only for write)
-- =============================================================
CREATE POLICY "subscribers_select_admin"
  ON subscribers FOR SELECT
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

CREATE POLICY "subscribers_insert_admin"
  ON subscribers FOR INSERT
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

CREATE POLICY "subscribers_update_admin"
  ON subscribers FOR UPDATE
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

CREATE POLICY "subscribers_delete_admin"
  ON subscribers FOR DELETE
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

-- =============================================================
-- 12. payment_transactions
-- =============================================================
CREATE POLICY "payment_transactions_select_own"
  ON payment_transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "payment_transactions_insert_own"
  ON payment_transactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "payment_transactions_select_admin"
  ON payment_transactions FOR SELECT
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

-- =============================================================
-- 13. subscription_requests
-- =============================================================
-- Drivers can see only their own requests
CREATE POLICY "subscription_requests_select_own"
  ON subscription_requests FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "subscription_requests_insert_own"
  ON subscription_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Admin can see and update all
CREATE POLICY "subscription_requests_select_admin"
  ON subscription_requests FOR SELECT
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

CREATE POLICY "subscription_requests_update_admin"
  ON subscription_requests FOR UPDATE
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

-- =============================================================
-- 14. change_requests
-- =============================================================
CREATE POLICY "change_requests_select_own"
  ON change_requests FOR SELECT
  USING (auth.uid() = subscriber_id);

CREATE POLICY "change_requests_insert_own"
  ON change_requests FOR INSERT
  WITH CHECK (auth.uid() = subscriber_id);

CREATE POLICY "change_requests_select_admin"
  ON change_requests FOR SELECT
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

CREATE POLICY "change_requests_update_admin"
  ON change_requests FOR UPDATE
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

-- =============================================================
-- 15. admin_audit_log
-- =============================================================
CREATE POLICY "admin_audit_log_select_admin"
  ON admin_audit_log FOR SELECT
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

CREATE POLICY "admin_audit_log_insert_admin"
  ON admin_audit_log FOR INSERT
  WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

-- =============================================================
-- 16. subscription_plans (public read-only)
-- =============================================================
CREATE POLICY "subscription_plans_select_all"
  ON subscription_plans FOR SELECT
  USING (true);

CREATE POLICY "subscription_plans_insert_admin"
  ON subscription_plans FOR INSERT
  WITH CHECK (auth.jwt() ->> 'role' = 'super-admin');

CREATE POLICY "subscription_plans_update_admin"
  ON subscription_plans FOR UPDATE
  USING (auth.jwt() ->> 'role' = 'super-admin');

CREATE POLICY "subscription_plans_delete_admin"
  ON subscription_plans FOR DELETE
  USING (auth.jwt() ->> 'role' = 'super-admin');

-- =============================================================
-- 17. admin_config (super-admin only)
-- =============================================================
CREATE POLICY "admin_config_select_admin"
  ON admin_config FOR SELECT
  USING (auth.jwt() ->> 'role' IN ('admin', 'super-admin'));

CREATE POLICY "admin_config_update_super_admin"
  ON admin_config FOR UPDATE
  USING (auth.jwt() ->> 'role' = 'super-admin');

-- =============================================================
-- Helper: function to set role on signup trigger
-- =============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'role', 'driver')
  );
  RETURN NEW;
END;
$$;

-- Trigger the function every time a user is created
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================================
-- Indexes for performance
-- =============================================================
CREATE INDEX IF NOT EXISTS idx_vehicles_user_id ON vehicles(user_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_health_user_id ON vehicle_health(user_id);
CREATE INDEX IF NOT EXISTS idx_shifts_user_id ON shifts(user_id);
CREATE INDEX IF NOT EXISTS idx_shifts_date ON shifts(date);
CREATE INDEX IF NOT EXISTS idx_rides_user_id ON rides(user_id);
CREATE INDEX IF NOT EXISTS idx_rides_timestamp ON rides(ride_timestamp);
CREATE INDEX IF NOT EXISTS idx_daily_earnings_user_id ON daily_earnings(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_user_id ON expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_logs_user_id ON maintenance_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON user_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_requests_user_id ON subscription_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_change_requests_subscriber_id ON change_requests(subscriber_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id ON payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_admin_id ON admin_audit_log(admin_id);
