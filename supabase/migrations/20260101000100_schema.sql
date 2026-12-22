-- ClientFlow core schema.
-- Money is always stored as BIGINT minor units (kobo, cents). No floats.

create schema if not exists private;

create type public.member_role as enum ('owner', 'admin', 'manager', 'staff');
create type public.invoice_status as enum ('draft', 'sent', 'partially_paid', 'paid', 'cancelled');
create type public.discount_type as enum ('none', 'percent', 'fixed');
create type public.payment_method as enum ('bank_transfer', 'cash', 'card', 'pos', 'mobile_money', 'cheque', 'online', 'other');
create type public.payment_source as enum ('manual', 'provider');
create type public.payment_status as enum ('successful', 'voided');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text not null,
  avatar_path text check (avatar_path is null or avatar_path like id::text || '/%'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  business_type text not null default 'Other' check (char_length(business_type) <= 80),
  email text check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 40),
  address text check (char_length(address) <= 500),
  country text not null default 'NG' check (country ~ '^[A-Z]{2}$'),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'Africa/Lagos',
  logo_path text check (logo_path is null or logo_path like id::text || '/%'),
  is_demo boolean not null default false,
  checklist_dismissed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null,
  muted_types text[] not null default '{}',
  email_notifications boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members (user_id);
create unique index workspace_members_one_owner on public.workspace_members (workspace_id) where role = 'owner';

create table public.workspace_settings (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  invoice_prefix text not null default 'INV-' check (invoice_prefix ~ '^[A-Za-z0-9/_-]{0,12}$'),
  next_invoice_number integer not null default 1 check (next_invoice_number between 1 and 99999999),
  default_due_days integer not null default 14 check (default_due_days between 0 and 365),
  default_tax_rate numeric(5, 2) not null default 0 check (default_tax_rate between 0 and 100),
  default_payment_instructions text check (char_length(default_payment_instructions) <= 2000),
  invoice_footer text check (char_length(invoice_footer) <= 500),
  flutterwave_subaccount_id text check (flutterwave_subaccount_id ~ '^RS_[A-Za-z0-9]{8,80}$'),
  updated_at timestamptz not null default now()
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) <= 254),
  role public.member_role not null check (role <> 'owner'),
  token_hash text not null unique,
  invited_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index invitations_one_pending on public.invitations (workspace_id, email)
  where accepted_at is null and revoked_at is null;
create index invitations_email_idx on public.invitations (email);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 40),
  company text check (char_length(company) <= 120),
  address text check (char_length(address) <= 500),
  notes text check (char_length(notes) <= 4000),
  tags text[] not null default '{}' check (cardinality(tags) <= 12),
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- target for composite foreign keys: a child row can only reference a
  -- customer in its own workspace
  unique (workspace_id, id)
);
create index customers_ws_created_idx on public.customers (workspace_id, created_at desc);
create index customers_ws_name_idx on public.customers (workspace_id, lower(name));
create unique index customers_ws_email_active on public.customers (workspace_id, lower(email))
  where email is not null and archived_at is null;

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  customer_id uuid not null,
  number text not null,
  status public.invoice_status not null default 'draft',
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  issue_date date not null,
  due_date date not null,
  bill_to jsonb not null default '{}',
  discount_type public.discount_type not null default 'none',
  -- a percentage for 'percent'; minor units for 'fixed'
  discount_value numeric(16, 2) not null default 0 check (discount_value >= 0),
  tax_rate numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  subtotal bigint not null default 0 check (subtotal >= 0),
  discount_amount bigint not null default 0 check (discount_amount >= 0),
  tax_amount bigint not null default 0 check (tax_amount >= 0),
  total bigint not null default 0,
  amount_paid bigint not null default 0 check (amount_paid >= 0),
  notes text check (char_length(notes) <= 2000),
  payment_instructions text check (char_length(payment_instructions) <= 2000),
  footer text check (char_length(footer) <= 500),
  public_token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  sent_at timestamptz,
  paid_at timestamptz,
  cancelled_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, number),
  unique (workspace_id, id),
  foreign key (workspace_id, customer_id) references public.customers (workspace_id, id),
  check (due_date >= issue_date),
  check (discount_type <> 'percent' or discount_value <= 100),
  check (discount_amount <= subtotal),
  check (total = subtotal - discount_amount + tax_amount),
  check (total between 0 and 10000000000000)
);
create index invoices_ws_status_idx on public.invoices (workspace_id, status, due_date);
create index invoices_ws_issue_idx on public.invoices (workspace_id, issue_date desc);
create index invoices_customer_idx on public.invoices (workspace_id, customer_id);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  invoice_id uuid not null,
  position integer not null,
  description text not null check (char_length(btrim(description)) between 1 and 500),
  quantity numeric(12, 3) not null check (quantity > 0),
  unit_price bigint not null check (unit_price >= 0),
  amount bigint not null check (amount >= 0),
  unique (invoice_id, position),
  foreign key (workspace_id, invoice_id) references public.invoices (workspace_id, id) on delete cascade
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  customer_id uuid,
  invoice_id uuid,
  amount bigint not null check (amount between 1 and 10000000000000),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  method public.payment_method not null,
  source public.payment_source not null default 'manual',
  status public.payment_status not null default 'successful',
  reference text check (char_length(reference) <= 120),
  provider text,
  provider_transaction_id text,
  paid_on date not null,
  notes text check (char_length(notes) <= 1000),
  idempotency_key uuid not null default gen_random_uuid(),
  voided_at timestamptz,
  void_reason text check (char_length(void_reason) <= 300),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, idempotency_key),
  unique (provider, provider_transaction_id),
  foreign key (workspace_id, customer_id) references public.customers (workspace_id, id),
  foreign key (workspace_id, invoice_id) references public.invoices (workspace_id, id),
  -- a provider payment must carry provider evidence; a manual one must not claim any
  check ((source = 'provider') = (provider is not null and provider_transaction_id is not null))
);
create index payments_ws_date_idx on public.payments (workspace_id, paid_on desc);
create index payments_invoice_idx on public.payments (workspace_id, invoice_id);
create index payments_customer_idx on public.payments (workspace_id, customer_id);

-- One row per checkout started with the payment provider.
create table public.payment_attempts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  invoice_id uuid not null,
  tx_ref text not null unique,
  amount bigint not null check (amount > 0),
  currency text not null,
  status text not null default 'initiated' check (status in ('initiated', 'successful', 'failed', 'mismatch')),
  provider_transaction_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, invoice_id) references public.invoices (workspace_id, id) on delete cascade
);
create index payment_attempts_invoice_idx on public.payment_attempts (workspace_id, invoice_id);

create table public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (workspace_id, id)
);
create unique index expense_categories_ws_name on public.expense_categories (workspace_id, lower(name));

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  category_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text check (char_length(description) <= 2000),
  amount bigint not null check (amount between 1 and 10000000000000),
  method public.payment_method not null default 'bank_transfer',
  spent_on date not null,
  receipt_path text check (receipt_path is null or receipt_path like workspace_id::text || '/%'),
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, category_id) references public.expense_categories (workspace_id, id)
);
create index expenses_ws_date_idx on public.expenses (workspace_id, spent_on desc);
create index expenses_category_idx on public.expenses (workspace_id, category_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  user_id uuid not null,
  type text not null check (type in ('invoice_paid', 'payment_recorded', 'invoice_due', 'team', 'activity')),
  title text not null,
  body text,
  link text check (link is null or link like '/%'),
  dedupe_key text,
  read_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  -- leaving a workspace removes that member's notifications with it
  foreign key (workspace_id, user_id) references public.workspace_members (workspace_id, user_id) on delete cascade
);
create index notifications_user_idx on public.notifications (user_id, workspace_id, created_at desc);
create unique index notifications_dedupe on public.notifications (workspace_id, user_id, dedupe_key);

create table public.activity_logs (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  customer_id uuid,
  summary text not null,
  created_at timestamptz not null default now()
);
create index activity_logs_ws_idx on public.activity_logs (workspace_id, created_at desc);
create index activity_logs_entity_idx on public.activity_logs (workspace_id, entity_id);
create index activity_logs_customer_idx on public.activity_logs (workspace_id, customer_id);

-- Server-only tables (no policies, no grants to API roles).
create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_key text not null,
  event_type text not null,
  status text not null default 'received' check (status in ('received', 'processed', 'ignored', 'failed')),
  detail text,
  attempts integer not null default 1,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, event_key)
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 120),
  email text not null check (char_length(email) <= 254),
  message text not null check (char_length(message) <= 4000),
  created_at timestamptz not null default now()
);

create table private.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 1
);

-- updated_at maintenance
create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','workspaces','workspace_members','workspace_settings','invitations',
    'customers','invoices','payments','payment_attempts','expenses'] loop
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function private.touch_updated_at()', t);
  end loop;
end $$;

-- A profile exists for every auth user, and its email follows the auth email.
create function private.sync_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, lower(new.email), left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120))
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.sync_profile();
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function private.sync_profile();
