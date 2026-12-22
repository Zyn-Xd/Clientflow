-- Permissions, grants and Row Level Security.
-- The role -> permission matrix is mirrored in src/lib/permissions.ts (UI only);
-- tests/integration/permissions.test.ts asserts that the two agree.

create function private.role_can(p_role public.member_role, p_permission text) returns boolean
language sql immutable set search_path = '' as $$
  select case p_role
    when 'owner' then true
    when 'admin' then p_permission <> 'workspace.own'
    when 'manager' then p_permission = any (array[
      'customers.view', 'customers.write', 'customers.archive',
      'invoices.view', 'invoices.write', 'invoices.cancel',
      'payments.view', 'payments.write', 'expenses.view', 'expenses.write',
      'reports.view', 'activity.view', 'team.view'])
    when 'staff' then p_permission = any (array[
      'customers.view', 'customers.write', 'invoices.view', 'invoices.write', 'team.view'])
    else false
  end
$$;

-- Security definer so policies on workspace_members do not recurse.
create function private.my_role(p_workspace uuid) returns public.member_role
language sql stable security definer set search_path = '' as $$
  select role from public.workspace_members
  where workspace_id = p_workspace and user_id = (select auth.uid())
$$;

create function private.my_workspaces(p_permission text default null) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select workspace_id from public.workspace_members
  where user_id = (select auth.uid())
    and (p_permission is null or private.role_can(role, p_permission))
$$;

create function private.my_colleagues() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.user_id from public.workspace_members m
  where m.workspace_id in (select private.my_workspaces())
$$;

create function private.require(p_workspace uuid, p_permission text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not coalesce(private.role_can(private.my_role(p_workspace), p_permission), false) then
    raise exception 'You do not have permission to do that.' using errcode = '42501';
  end if;
end $$;

-- Start from zero and grant only what the app uses.
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
revoke all on schema private from public;
revoke all on all functions in schema private from public;
grant usage on schema private to authenticated, service_role;
grant execute on function private.role_can, private.my_role, private.my_workspaces, private.my_colleagues, private.require
  to authenticated, service_role;

grant select on public.profiles, public.workspaces, public.workspace_members, public.workspace_settings,
  public.customers, public.invoices, public.invoice_items, public.payments, public.expense_categories,
  public.expenses, public.notifications, public.activity_logs to authenticated;
-- token_hash is deliberately not readable
grant select (id, workspace_id, email, role, invited_by, expires_at, accepted_at, revoked_at, created_at)
  on public.invitations to authenticated;

-- Column-level write grants: identifiers, tenancy and audit columns are never client-writable.
grant update (full_name, avatar_path) on public.profiles to authenticated;
grant update (name, business_type, email, phone, address, country, currency, timezone, logo_path, checklist_dismissed_at)
  on public.workspaces to authenticated;
grant update (invoice_prefix, next_invoice_number, default_due_days, default_tax_rate, default_payment_instructions,
  invoice_footer, flutterwave_subaccount_id) on public.workspace_settings to authenticated;
grant update (muted_types, email_notifications) on public.workspace_members to authenticated;
grant insert (workspace_id, name, email, phone, company, address, notes, tags) on public.customers to authenticated;
grant update (name, email, phone, company, address, notes, tags, archived_at) on public.customers to authenticated;
grant insert (workspace_id, name) on public.expense_categories to authenticated;
grant insert (id, workspace_id, category_id, title, description, amount, method, spent_on, receipt_path) on public.expenses to authenticated;
grant update (category_id, title, description, amount, method, spent_on, receipt_path, archived_at) on public.expenses to authenticated;
grant update (read_at) on public.notifications to authenticated;
-- invoices, invoice_items, payments, invitations and roles change only through functions.

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
alter table private.rate_limits enable row level security;

create policy "read self and colleagues" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or id in (select private.my_colleagues()));
create policy "update self" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "members read" on public.workspaces for select to authenticated
  using (id in (select private.my_workspaces()));
create policy "settings managers update" on public.workspaces for update to authenticated
  using (id in (select private.my_workspaces('settings.manage')))
  with check (id in (select private.my_workspaces('settings.manage')));

create policy "members read" on public.workspace_members for select to authenticated
  using (workspace_id in (select private.my_workspaces()));
create policy "update own preferences" on public.workspace_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "members read" on public.workspace_settings for select to authenticated
  using (workspace_id in (select private.my_workspaces()));
create policy "settings managers update" on public.workspace_settings for update to authenticated
  using (workspace_id in (select private.my_workspaces('settings.manage')))
  with check (workspace_id in (select private.my_workspaces('settings.manage')));

create policy "team managers read" on public.invitations for select to authenticated
  using (workspace_id in (select private.my_workspaces('team.manage')));

create policy "read" on public.customers for select to authenticated
  using (workspace_id in (select private.my_workspaces('customers.view')));
create policy "create" on public.customers for insert to authenticated
  with check (workspace_id in (select private.my_workspaces('customers.write')));
create policy "update" on public.customers for update to authenticated
  using (workspace_id in (select private.my_workspaces('customers.write')))
  with check (workspace_id in (select private.my_workspaces('customers.write')));

create policy "read" on public.invoices for select to authenticated
  using (workspace_id in (select private.my_workspaces('invoices.view')));
create policy "read" on public.invoice_items for select to authenticated
  using (workspace_id in (select private.my_workspaces('invoices.view')));
create policy "read" on public.payments for select to authenticated
  using (workspace_id in (select private.my_workspaces('payments.view')));

create policy "read" on public.expense_categories for select to authenticated
  using (workspace_id in (select private.my_workspaces('expenses.view')));
create policy "create" on public.expense_categories for insert to authenticated
  with check (workspace_id in (select private.my_workspaces('expenses.write')));

create policy "read" on public.expenses for select to authenticated
  using (workspace_id in (select private.my_workspaces('expenses.view')));
create policy "create" on public.expenses for insert to authenticated
  with check (workspace_id in (select private.my_workspaces('expenses.write')));
create policy "update" on public.expenses for update to authenticated
  using (workspace_id in (select private.my_workspaces('expenses.write')))
  with check (workspace_id in (select private.my_workspaces('expenses.write')));

create policy "read own" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "mark own" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "read" on public.activity_logs for select to authenticated
  using (workspace_id in (select private.my_workspaces('activity.view')));

-- Views run with the caller's rights, so RLS on the base tables still applies.
create view public.invoice_overview with (security_invoker = true) as
select i.id, i.workspace_id, i.customer_id, i.number, i.currency, i.issue_date, i.due_date,
  i.subtotal, i.discount_amount, i.tax_amount, i.total, i.amount_paid,
  case when i.status = 'cancelled' then 0 else greatest(i.total - i.amount_paid, 0) end as balance,
  i.created_at, i.sent_at, i.paid_at,
  c.name as customer_name, c.email as customer_email,
  -- "overdue" is derived from the due date in the workspace timezone, never stored
  case when i.status in ('sent', 'partially_paid') and i.due_date < (now() at time zone w.timezone)::date
    then 'overdue' else i.status::text end as status
from public.invoices i
join public.workspaces w on w.id = i.workspace_id
join public.customers c on c.id = i.customer_id;

create view public.customer_overview with (security_invoker = true) as
select c.id, c.workspace_id, c.name, c.email, c.phone, c.company, c.tags, c.archived_at, c.created_at,
  coalesce((select sum(p.amount) from public.payments p
    where p.workspace_id = c.workspace_id and p.customer_id = c.id and p.status = 'successful'), 0)::bigint as total_purchases,
  coalesce((select sum(greatest(i.total - i.amount_paid, 0)) from public.invoices i
    where i.workspace_id = c.workspace_id and i.customer_id = c.id and i.status in ('sent', 'partially_paid')), 0)::bigint as outstanding
from public.customers c;

create view public.payment_overview with (security_invoker = true) as
select p.id, p.workspace_id, p.customer_id, p.invoice_id, p.amount, p.currency, p.method, p.source, p.status,
  p.reference, p.paid_on, p.notes, p.created_at, p.provider, p.provider_transaction_id, p.voided_at, p.void_reason, p.created_by,
  c.name as customer_name, i.number as invoice_number
from public.payments p
left join public.customers c on c.id = p.customer_id
left join public.invoices i on i.id = p.invoice_id;

revoke all on public.invoice_overview, public.customer_overview, public.payment_overview from public, anon, authenticated;
grant select on public.invoice_overview, public.customer_overview, public.payment_overview to authenticated, service_role;
