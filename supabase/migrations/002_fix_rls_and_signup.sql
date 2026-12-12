-- =============================================================
-- 002 — Fix RLS + signup role escalation (Shiftak Pro)
--
-- Fixes applied by this migration:
--   1. Signup trigger no longer trusts raw_user_meta_data->>'role'.
--      Every new account is created as 'driver'.
--   2. Role checks use profiles.role via a SECURITY DEFINER helper
--      instead of auth.jwt() ->> 'role' (which is always the Postgres
--      role "authenticated" and never matches admin/super-admin).
--   3. The invalid profiles_update_own policy (OLD/NEW in WITH CHECK)
--      is replaced, and a trigger blocks role/email self-escalation.
--   4. RLS is (re)enabled and every policy is recreated idempotently,
--      so the migration also repairs databases where 001 aborted.
--   5. 'manager' is allowed in the profiles.role constraint.
--   6. register_subscriber() lets a signed-in driver create only their
--      own subscriber cache row with safe defaults.
--
-- Every policy is dropped and recreated, so this file is safe to re-run.
-- =============================================================

begin;

-- -------------------------------------------------------------
-- 0. Helper: current application role (from profiles, not the JWT)
-- -------------------------------------------------------------
create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = auth.uid()
$$;

revoke all on function public.current_app_role() from public;
grant execute on function public.current_app_role() to anon, authenticated, service_role;

-- -------------------------------------------------------------
-- 1. profiles.role constraint (adds the manager role used by the app)
-- -------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('driver', 'manager', 'admin', 'super-admin'));

-- -------------------------------------------------------------
-- 2. Signup trigger: never trust user-supplied metadata for role
-- -------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
begin
  v_full_name := left(
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    120
  );

  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(v_full_name, new.email),
    new.email,
    'driver'
  )
  on conflict (id) do nothing;

  -- Free 60-day trial. Never blocks signup if plans/schema are missing.
  begin
    insert into public.user_subscriptions (user_id, plan_id, status, start_date, end_date)
    select new.id, 'free', 'active', now(), now() + interval '60 days'
    where exists (select 1 from public.subscription_plans where id = 'free');
  exception when others then
    null;
  end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -------------------------------------------------------------
-- 3. Guards: users cannot promote themselves or hijack an email
-- -------------------------------------------------------------
create or replace function public.enforce_profile_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor text := coalesce(public.current_app_role(), '');
begin
  -- Service-side / SQL-editor context (service_role, migrations): RLS is
  -- already bypassed for these callers, so let trusted administration through.
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.role is distinct from old.role and v_actor <> 'super-admin' then
      raise exception 'only super-admin can change roles' using errcode = '42501';
    end if;

    if new.email is distinct from old.email and v_actor <> 'super-admin' then
      raise exception 'email is managed by authentication' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard
  before insert or update on public.profiles
  for each row execute function public.enforce_profile_guard();

-- -------------------------------------------------------------
-- 4. Signed-in drivers may register their own subscriber cache row.
--    (Subscribers remain read/write for admins; this only adds a safe
--    self-insert with fixed defaults.)
-- -------------------------------------------------------------
create or replace function public.register_subscriber()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_email text;
  v_name  text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select p.email, coalesce(nullif(btrim(p.full_name), ''), p.email)
    into v_email, v_name
  from public.profiles as p
  where p.id = v_uid;

  insert into public.subscribers (id, email, full_name, role, is_activated, registered_at, last_login)
  values (v_uid, v_email, coalesce(v_name, v_email), 'driver', false, now(), now())
  on conflict (id) do update set last_login = now();
end;
$$;

revoke all on function public.register_subscriber() from public;
grant execute on function public.register_subscriber() to authenticated, service_role;

-- -------------------------------------------------------------
-- 5. Enable RLS on every user-data table
-- -------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.vehicles             enable row level security;
alter table public.vehicle_health       enable row level security;
alter table public.shifts               enable row level security;
alter table public.rides                enable row level security;
alter table public.daily_earnings       enable row level security;
alter table public.expenses             enable row level security;
alter table public.maintenance_logs     enable row level security;
alter table public.notifications        enable row level security;
alter table public.user_subscriptions   enable row level security;
alter table public.subscribers          enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.subscription_requests enable row level security;
alter table public.change_requests      enable row level security;
alter table public.admin_audit_log      enable row level security;
alter table public.subscription_plans   enable row level security;
alter table public.admin_config         enable row level security;
alter table public.payment_gateways     enable row level security;

-- -------------------------------------------------------------
-- 6. Drop every existing policy on these tables (clean slate)
-- -------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = any (array[
        'profiles', 'vehicles', 'vehicle_health', 'shifts', 'rides',
        'daily_earnings', 'expenses', 'maintenance_logs', 'notifications',
        'user_subscriptions', 'subscribers', 'payment_transactions',
        'subscription_requests', 'change_requests', 'admin_audit_log',
        'subscription_plans', 'admin_config', 'payment_gateways'
      ])
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end;
$$;

-- -------------------------------------------------------------
-- 7. profiles
-- -------------------------------------------------------------
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_select_admin"
  on public.profiles for select
  using (public.current_app_role() in ('admin', 'super-admin'));

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id and role = 'driver');

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "profiles_update_super_admin"
  on public.profiles for update
  using (public.current_app_role() = 'super-admin')
  with check (public.current_app_role() = 'super-admin');

-- -------------------------------------------------------------
-- 8. Per-user data tables (own rows only)
-- -------------------------------------------------------------
create policy "vehicles_select_own"   on public.vehicles for select using (auth.uid() = user_id);
create policy "vehicles_insert_own"   on public.vehicles for insert with check (auth.uid() = user_id);
create policy "vehicles_update_own"   on public.vehicles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "vehicles_delete_own"   on public.vehicles for delete using (auth.uid() = user_id);

create policy "health_select_own"     on public.vehicle_health for select using (auth.uid() = user_id);
create policy "health_insert_own"     on public.vehicle_health for insert with check (auth.uid() = user_id);
create policy "health_update_own"     on public.vehicle_health for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "health_delete_own"     on public.vehicle_health for delete using (auth.uid() = user_id);

create policy "shifts_select_own"     on public.shifts for select using (auth.uid() = user_id);
create policy "shifts_insert_own"     on public.shifts for insert with check (auth.uid() = user_id);
create policy "shifts_update_own"     on public.shifts for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "shifts_delete_own"     on public.shifts for delete using (auth.uid() = user_id);

create policy "rides_select_own"      on public.rides for select using (auth.uid() = user_id);
create policy "rides_insert_own"      on public.rides for insert with check (auth.uid() = user_id);
create policy "rides_update_own"      on public.rides for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "rides_delete_own"      on public.rides for delete using (auth.uid() = user_id);

create policy "earnings_select_own"   on public.daily_earnings for select using (auth.uid() = user_id);
create policy "earnings_insert_own"   on public.daily_earnings for insert with check (auth.uid() = user_id);
create policy "earnings_update_own"   on public.daily_earnings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "earnings_delete_own"   on public.daily_earnings for delete using (auth.uid() = user_id);

create policy "expenses_select_own"   on public.expenses for select using (auth.uid() = user_id);
create policy "expenses_insert_own"   on public.expenses for insert with check (auth.uid() = user_id);
create policy "expenses_update_own"   on public.expenses for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "expenses_delete_own"   on public.expenses for delete using (auth.uid() = user_id);

create policy "maintenance_select_own" on public.maintenance_logs for select using (auth.uid() = user_id);
create policy "maintenance_insert_own" on public.maintenance_logs for insert with check (auth.uid() = user_id);
create policy "maintenance_update_own" on public.maintenance_logs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "maintenance_delete_own" on public.maintenance_logs for delete using (auth.uid() = user_id);

create policy "notifications_select_own" on public.notifications for select using (auth.uid() = user_id);
create policy "notifications_insert_own" on public.notifications for insert with check (auth.uid() = user_id);
create policy "notifications_update_own" on public.notifications for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notifications_delete_own" on public.notifications for delete using (auth.uid() = user_id);

create policy "subscriptions_select_own" on public.user_subscriptions for select using (auth.uid() = user_id);
create policy "subscriptions_insert_own" on public.user_subscriptions for insert with check (auth.uid() = user_id);
create policy "subscriptions_update_own" on public.user_subscriptions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- -------------------------------------------------------------
-- 9. subscribers (admin cache): owners read their row, admins manage all
-- -------------------------------------------------------------
create policy "subscribers_select_own"
  on public.subscribers for select
  using (id::text = auth.uid()::text);

create policy "subscribers_select_admin"
  on public.subscribers for select
  using (public.current_app_role() in ('admin', 'super-admin'));

create policy "subscribers_insert_admin"
  on public.subscribers for insert
  with check (public.current_app_role() in ('admin', 'super-admin'));

create policy "subscribers_update_admin"
  on public.subscribers for update
  using (public.current_app_role() in ('admin', 'super-admin'))
  with check (public.current_app_role() in ('admin', 'super-admin'));

create policy "subscribers_delete_admin"
  on public.subscribers for delete
  using (public.current_app_role() in ('admin', 'super-admin'));

-- -------------------------------------------------------------
-- 10. payments / requests / audit / config
-- -------------------------------------------------------------
create policy "payments_select_own"
  on public.payment_transactions for select
  using (auth.uid() = user_id);

create policy "payments_insert_own"
  on public.payment_transactions for insert
  with check (auth.uid() = user_id);

create policy "payments_select_admin"
  on public.payment_transactions for select
  using (public.current_app_role() in ('admin', 'super-admin'));

create policy "subscription_requests_select_own"
  on public.subscription_requests for select
  using (auth.uid() = user_id);

create policy "subscription_requests_insert_own"
  on public.subscription_requests for insert
  with check (auth.uid() = user_id);

create policy "subscription_requests_select_admin"
  on public.subscription_requests for select
  using (public.current_app_role() in ('admin', 'super-admin'));

create policy "subscription_requests_update_admin"
  on public.subscription_requests for update
  using (public.current_app_role() in ('admin', 'super-admin'))
  with check (public.current_app_role() in ('admin', 'super-admin'));

create policy "change_requests_select_own"
  on public.change_requests for select
  using (auth.uid() = subscriber_id);

create policy "change_requests_insert_own"
  on public.change_requests for insert
  with check (auth.uid() = subscriber_id);

create policy "change_requests_select_admin"
  on public.change_requests for select
  using (public.current_app_role() in ('admin', 'super-admin'));

create policy "change_requests_update_admin"
  on public.change_requests for update
  using (public.current_app_role() in ('admin', 'super-admin'))
  with check (public.current_app_role() in ('admin', 'super-admin'));

create policy "audit_log_select_admin"
  on public.admin_audit_log for select
  using (public.current_app_role() in ('admin', 'super-admin'));

create policy "audit_log_insert_admin"
  on public.admin_audit_log for insert
  with check (public.current_app_role() in ('admin', 'super-admin'));

create policy "plans_select_all"
  on public.subscription_plans for select
  using (true);

create policy "plans_write_super_admin"
  on public.subscription_plans for insert
  with check (public.current_app_role() = 'super-admin');

create policy "plans_update_super_admin"
  on public.subscription_plans for update
  using (public.current_app_role() = 'super-admin')
  with check (public.current_app_role() = 'super-admin');

create policy "plans_delete_super_admin"
  on public.subscription_plans for delete
  using (public.current_app_role() = 'super-admin');

create policy "admin_config_select_admin"
  on public.admin_config for select
  using (public.current_app_role() in ('admin', 'super-admin'));

create policy "admin_config_update_super_admin"
  on public.admin_config for update
  using (public.current_app_role() = 'super-admin')
  with check (public.current_app_role() = 'super-admin');

create policy "gateways_select_active"
  on public.payment_gateways for select
  using (is_active = true);

commit;
