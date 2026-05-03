-- ─────────────────────────────────────────────
-- WiFiPro SaaS - Supabase Schema
-- Run this in Supabase SQL Editor
-- ─────────────────────────────────────────────

-- 1. PROVIDERS (WiFi ISP businesses - your B2B clients)
create table if not exists providers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  owner text not null,
  email text not null,
  phone text,
  city text,
  plan text not null default 'trial' check (plan in ('trial','basic','pro','enterprise')),
  status text not null default 'trial' check (status in ('trial','active','expired','cancelled','suspended')),
  trial_end date default (current_date + interval '3 days'),
  ultramsg_instance text,
  ultramsg_token text,
  monthly_revenue integer default 0,
  created_at timestamptz default now(),
  last_active timestamptz default now()
);

-- 2. CUSTOMERS (end-users of each WiFi provider)
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid references providers(id) on delete cascade,
  name text not null,
  phone text not null,
  package_name text not null,
  package_price integer not null,
  expiry_date date not null,
  status text not null default 'active' check (status in ('active','suspended','expired')),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. PACKAGES (package templates per provider)
create table if not exists packages (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid references providers(id) on delete cascade,
  name text not null,
  price integer not null,
  speed_mbps integer,
  description text,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 4. MESSAGE LOGS (all WhatsApp messages sent)
create table if not exists message_logs (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid references providers(id) on delete cascade,
  customer_id uuid references customers(id) on delete cascade,
  customer_name text,
  phone text,
  message_type text not null check (message_type in ('7-day reminder','3-day reminder','1-day reminder','expiry notice','overdue warning','suspended notice','manual')),
  message_body text,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  error_message text,
  sent_at timestamptz default now()
);

-- ─── ROW LEVEL SECURITY ───────────────────────────────────

alter table providers enable row level security;
alter table customers enable row level security;
alter table packages enable row level security;
alter table message_logs enable row level security;

-- Providers: each provider sees only their own row
create policy "provider own row" on providers
  for all using (auth.uid() = user_id);

-- Customers: provider sees only their customers
create policy "provider own customers" on customers
  for all using (
    provider_id in (select id from providers where user_id = auth.uid())
  );

-- Packages: provider sees only their packages
create policy "provider own packages" on packages
  for all using (
    provider_id in (select id from providers where user_id = auth.uid())
  );

-- Message logs: provider sees only their logs
create policy "provider own logs" on message_logs
  for all using (
    provider_id in (select id from providers where user_id = auth.uid())
  );

-- ─── ADMIN POLICY ────────────────────────────────────────
-- Run this separately AFTER you sign up:
-- Replace <YOUR-UUID> with your actual user id from Supabase Auth → Users
--
-- create policy "admin full access providers" on providers
--   for all using (auth.uid() = '<YOUR-UUID>'::uuid);
-- create policy "admin full access customers" on customers
--   for all using (auth.uid() = '<YOUR-UUID>'::uuid);
-- create policy "admin full access logs" on message_logs
--   for all using (auth.uid() = '<YOUR-UUID>'::uuid);

-- ─── INDEXES ─────────────────────────────────────────────
create index if not exists idx_customers_provider on customers(provider_id);
create index if not exists idx_customers_expiry on customers(expiry_date);
create index if not exists idx_customers_status on customers(status);
create index if not exists idx_logs_provider on message_logs(provider_id);
create index if not exists idx_logs_sent_at on message_logs(sent_at);

-- ─── UPDATED_AT TRIGGER ───────────────────────────────────
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger customers_updated_at
  before update on customers
  for each row execute function update_updated_at();

-- ─── SEED DEFAULT PACKAGES (optional) ────────────────────
-- These get inserted when a new provider signs up (handled in app code)
