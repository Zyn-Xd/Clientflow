-- Business operations. Every function that changes money, roles or membership is
-- SECURITY DEFINER, checks permission first, and locks the rows it depends on.
-- Messages raised with errcode P0001 are safe to show to users.

create function private.today(p_workspace uuid) returns date
language sql stable security definer set search_path = '' as $$
  select (now() at time zone timezone)::date from public.workspaces where id = p_workspace
$$;

create function private.log(p_workspace uuid, p_action text, p_entity_type text, p_entity_id uuid, p_summary text, p_customer uuid default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.activity_logs (workspace_id, actor_id, action, entity_type, entity_id, customer_id, summary)
  values (p_workspace, (select auth.uid()), p_action, p_entity_type, p_entity_id, p_customer, p_summary)
$$;

-- Fan out one in-app notification to each member who may see the subject and has not muted it.
create function private.notify(p_workspace uuid, p_type text, p_permission text, p_title text, p_body text, p_link text, p_dedupe text default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (workspace_id, user_id, type, title, body, link, dedupe_key)
  select m.workspace_id, m.user_id, p_type, p_title, p_body, p_link, p_dedupe
  from public.workspace_members m
  where m.workspace_id = p_workspace
    and private.role_can(m.role, p_permission)
    and not (p_type = any (m.muted_types))
  on conflict (workspace_id, user_id, dedupe_key) do nothing
$$;

-- "NGN 1,250.00" for messages. Currencies without minor units are listed explicitly
-- (keep in step with src/lib/money.ts).
create function private.money(p_amount bigint, p_currency text) returns text
language sql immutable set search_path = '' as $$
  select p_currency || ' ' || case when p_currency in ('XOF', 'XAF', 'RWF', 'UGX')
    then to_char(p_amount, 'FM999,999,999,999,990')
    else to_char(p_amount / 100.0, 'FM999,999,999,999,990.00') end
$$;

-- ---------------------------------------------------------------- guards

create function private.guard_workspace() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown timezone.' using errcode = 'P0001';
  end if;
  -- Amounts are not converted, so currency is fixed once money has been recorded.
  if tg_op = 'UPDATE' and new.currency <> old.currency and (
    exists (select 1 from public.invoices where workspace_id = new.id)
    or exists (select 1 from public.payments where workspace_id = new.id)
    or exists (select 1 from public.expenses where workspace_id = new.id)) then
    raise exception 'Currency cannot be changed after invoices, payments or expenses have been recorded.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger guard_workspace before insert or update of timezone, currency on public.workspaces
  for each row execute function private.guard_workspace();

create function private.guard_settings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.flutterwave_subaccount_id is distinct from old.flutterwave_subaccount_id
    and (select auth.uid()) is not null
    and private.my_role(new.workspace_id) is distinct from 'owner' then
    raise exception 'Only the workspace owner can change where online payments are settled.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger guard_settings before update on public.workspace_settings
  for each row execute function private.guard_settings();

create function private.on_customer_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.log(new.workspace_id, 'customer.created', 'customer', new.id, 'Added customer ' || new.name, new.id);
  elsif new.archived_at is distinct from old.archived_at then
    if (select auth.uid()) is not null then
      perform private.require(new.workspace_id, 'customers.archive');
    end if;
    perform private.log(new.workspace_id, case when new.archived_at is null then 'customer.restored' else 'customer.archived' end,
      'customer', new.id, case when new.archived_at is null then 'Restored customer ' else 'Archived customer ' end || new.name, new.id);
  else
    perform private.log(new.workspace_id, 'customer.updated', 'customer', new.id, 'Updated customer ' || new.name, new.id);
  end if;
  return null;
end $$;
create trigger on_customer_change after insert or update on public.customers
  for each row execute function private.on_customer_change();

create function private.on_expense_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_action text := 'updated';
begin
  if tg_op = 'INSERT' then v_action := 'recorded';
  elsif new.archived_at is distinct from old.archived_at then
    v_action := case when new.archived_at is null then 'restored' else 'archived' end;
  end if;
  perform private.log(new.workspace_id, 'expense.' || v_action, 'expense', new.id, initcap(v_action) || ' expense ' || new.title);
  return null;
end $$;
create trigger on_expense_change after insert or update on public.expenses
  for each row execute function private.on_expense_change();

-- ---------------------------------------------------------------- workspaces

create function public.create_workspace(
  p_name text, p_business_type text, p_email text, p_phone text, p_country text, p_currency text, p_timezone text,
  p_is_demo boolean default false
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid()); v_id uuid;
begin
  if v_user is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('create_workspace:' || v_user, 0));
  if (select count(*) from public.workspaces where created_by = v_user) >= 10 then
    raise exception 'You have reached the limit of 10 workspaces.' using errcode = 'P0001';
  end if;
  insert into public.workspaces (name, business_type, email, phone, country, currency, timezone, is_demo, created_by)
  values (btrim(p_name), p_business_type, nullif(lower(btrim(p_email)), ''), nullif(btrim(p_phone), ''), p_country, p_currency, p_timezone, p_is_demo, v_user)
  returning id into v_id;
  insert into public.workspace_members (workspace_id, user_id, role) values (v_id, v_user, 'owner');
  insert into public.workspace_settings (workspace_id) values (v_id);
  insert into public.expense_categories (workspace_id, name)
  select v_id, unnest(array['Rent & utilities', 'Salaries & wages', 'Supplies & stock', 'Transport & travel',
    'Marketing', 'Software & internet', 'Equipment', 'Bank charges', 'Taxes & fees', 'Other']);
  perform private.log(v_id, 'workspace.created', 'workspace', v_id, 'Created workspace ' || btrim(p_name));
  return v_id;
end $$;

-- ---------------------------------------------------------------- invoices

create function public.save_invoice(
  p_workspace uuid, p_invoice uuid, p_customer uuid, p_issue_date date, p_due_date date,
  p_discount_type public.discount_type, p_discount_value numeric, p_tax_rate numeric,
  p_notes text, p_payment_instructions text, p_items jsonb
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_inv public.invoices; v_customer public.customers; v_id uuid; v_number text; v_n integer; v_prefix text; v_footer text;
  v_subtotal bigint; v_discount bigint; v_tax bigint; v_bill_to jsonb;
begin
  perform private.require(p_workspace, 'invoices.write');
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 100 then
    raise exception 'An invoice needs between 1 and 100 line items.' using errcode = 'P0001';
  end if;
  select * into v_customer from public.customers where id = p_customer and workspace_id = p_workspace;
  if not found then raise exception 'Choose a customer from this workspace.' using errcode = 'P0001'; end if;

  if p_invoice is not null then
    select * into v_inv from public.invoices where id = p_invoice and workspace_id = p_workspace for update;
    if not found then raise exception 'Invoice not found.' using errcode = 'P0001'; end if;
    if v_inv.status not in ('draft', 'sent') or v_inv.amount_paid > 0 then
      raise exception 'Only draft or unpaid sent invoices can be edited.' using errcode = 'P0001';
    end if;
  end if;
  if v_customer.archived_at is not null and v_inv.customer_id is distinct from p_customer then
    raise exception 'That customer is archived. Restore them before creating an invoice.' using errcode = 'P0001';
  end if;

  -- The database is the authority on totals; the browser only previews them.
  select sum(round((e ->> 'quantity')::numeric(12, 3) * (e ->> 'unit_price')::bigint))::bigint into v_subtotal
  from jsonb_array_elements(p_items) e;
  v_discount := case p_discount_type
    when 'percent' then round(v_subtotal * p_discount_value / 100)
    when 'fixed' then round(p_discount_value) else 0 end;
  if v_discount > v_subtotal then
    raise exception 'The discount cannot be larger than the subtotal.' using errcode = 'P0001';
  end if;
  v_tax := round((v_subtotal - v_discount) * p_tax_rate / 100);
  v_bill_to := jsonb_strip_nulls(jsonb_build_object('name', v_customer.name, 'company', v_customer.company,
    'email', v_customer.email, 'phone', v_customer.phone, 'address', v_customer.address));

  if p_invoice is null then
    -- The row lock on settings serialises numbering within a workspace.
    select invoice_prefix, next_invoice_number, invoice_footer into v_prefix, v_n, v_footer
    from public.workspace_settings where workspace_id = p_workspace for update;
    loop
      v_number := v_prefix || lpad(v_n::text, greatest(4, length(v_n::text)), '0');
      exit when not exists (select 1 from public.invoices where workspace_id = p_workspace and number = v_number);
      v_n := v_n + 1;
    end loop;
    update public.workspace_settings set next_invoice_number = v_n + 1 where workspace_id = p_workspace;
    insert into public.invoices (workspace_id, customer_id, number, currency, issue_date, due_date, bill_to, discount_type,
      discount_value, tax_rate, subtotal, discount_amount, tax_amount, total, notes, payment_instructions, footer, created_by)
    values (p_workspace, p_customer, v_number, (select currency from public.workspaces where id = p_workspace), p_issue_date, p_due_date,
      v_bill_to, p_discount_type, p_discount_value, p_tax_rate, v_subtotal, v_discount, v_tax, v_subtotal - v_discount + v_tax,
      nullif(btrim(p_notes), ''), nullif(btrim(p_payment_instructions), ''), v_footer, (select auth.uid()))
    returning id into v_id;
    perform private.log(p_workspace, 'invoice.created', 'invoice', v_id, 'Created invoice ' || v_number, p_customer);
  else
    v_id := p_invoice; v_number := v_inv.number;
    if v_inv.status = 'sent' and v_subtotal - v_discount + v_tax = 0 then
      raise exception 'A sent invoice must have a total greater than zero.' using errcode = 'P0001';
    end if;
    update public.invoices set customer_id = p_customer, issue_date = p_issue_date, due_date = p_due_date, bill_to = v_bill_to,
      discount_type = p_discount_type, discount_value = p_discount_value, tax_rate = p_tax_rate, subtotal = v_subtotal,
      discount_amount = v_discount, tax_amount = v_tax, total = v_subtotal - v_discount + v_tax,
      notes = nullif(btrim(p_notes), ''), payment_instructions = nullif(btrim(p_payment_instructions), '')
    where id = v_id;
    delete from public.invoice_items where invoice_id = v_id;
    perform private.log(p_workspace, 'invoice.updated', 'invoice', v_id, 'Edited invoice ' || v_number, p_customer);
  end if;

  insert into public.invoice_items (workspace_id, invoice_id, position, description, quantity, unit_price, amount)
  select p_workspace, v_id, ord, btrim(e ->> 'description'), (e ->> 'quantity')::numeric(12, 3), (e ->> 'unit_price')::bigint,
    round((e ->> 'quantity')::numeric(12, 3) * (e ->> 'unit_price')::bigint)::bigint
  from jsonb_array_elements(p_items) with ordinality as t (e, ord);
  return v_id;
end $$;

create function public.mark_invoice_sent(p_invoice uuid, p_via text default 'manual') returns void
language plpgsql security definer set search_path = '' as $$
declare v_inv public.invoices;
begin
  select * into v_inv from public.invoices where id = p_invoice for update;
  -- same answer for "missing" and "someone else's"
  if not found or private.my_role(v_inv.workspace_id) is null then
    raise exception 'Invoice not found.' using errcode = 'P0001';
  end if;
  perform private.require(v_inv.workspace_id, 'invoices.write');
  if v_inv.status = 'cancelled' then raise exception 'This invoice was cancelled.' using errcode = 'P0001'; end if;
  if v_inv.total = 0 then raise exception 'Add at least one item with a price before sending.' using errcode = 'P0001'; end if;
  if v_inv.status = 'draft' then
    update public.invoices set status = 'sent', sent_at = now() where id = p_invoice;
  end if;
  perform private.log(v_inv.workspace_id, 'invoice.sent', 'invoice', p_invoice,
    case when p_via = 'email' then 'Emailed invoice ' else 'Marked as sent: invoice ' end || v_inv.number, v_inv.customer_id);
end $$;

create function public.cancel_invoice(p_invoice uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_inv public.invoices;
begin
  select * into v_inv from public.invoices where id = p_invoice for update;
  if not found or private.my_role(v_inv.workspace_id) is null then
    raise exception 'Invoice not found.' using errcode = 'P0001';
  end if;
  perform private.require(v_inv.workspace_id, 'invoices.cancel');
  if v_inv.status = 'cancelled' then return; end if;
  if v_inv.amount_paid > 0 then
    raise exception 'This invoice has payments. Void them before cancelling it.' using errcode = 'P0001';
  end if;
  update public.invoices set status = 'cancelled', cancelled_at = now() where id = p_invoice;
  perform private.log(v_inv.workspace_id, 'invoice.cancelled', 'invoice', p_invoice, 'Cancelled invoice ' || v_inv.number, v_inv.customer_id);
  perform private.notify(v_inv.workspace_id, 'activity', 'invoices.view', 'Invoice ' || v_inv.number || ' was cancelled', null, '/invoices/' || p_invoice);
end $$;

-- ---------------------------------------------------------------- payments

-- Recompute paid amount and status from the payment rows. Caller holds the invoice lock.
create function private.settle_invoice(p_invoice uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_paid bigint;
begin
  select coalesce(sum(amount), 0) into v_paid from public.payments where invoice_id = p_invoice and status = 'successful';
  update public.invoices set amount_paid = v_paid,
    status = case when status = 'cancelled' then status
      when v_paid >= total then 'paid'::public.invoice_status
      when v_paid > 0 then 'partially_paid'::public.invoice_status
      else 'sent'::public.invoice_status end,
    paid_at = case when v_paid >= total then coalesce(paid_at, now()) end
  where id = p_invoice;
end $$;

create function private.announce_payment(p_payment uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.payment_overview; v_inv public.invoices; v_amount text;
begin
  select * into v from public.payment_overview where id = p_payment;
  v_amount := private.money(v.amount, v.currency);
  if v.invoice_id is null then
    perform private.log(v.workspace_id, 'payment.recorded', 'payment', p_payment, 'Recorded sale of ' || v_amount, v.customer_id);
    perform private.notify(v.workspace_id, 'payment_recorded', 'payments.view', 'Sale recorded: ' || v_amount, v.customer_name, '/payments/' || p_payment, 'payment:' || p_payment);
    return;
  end if;
  select * into v_inv from public.invoices where id = v.invoice_id;
  perform private.log(v.workspace_id, 'payment.recorded', 'invoice', v.invoice_id,
    case v.source when 'provider' then 'Online payment of ' else 'Recorded payment of ' end || v_amount || ' on ' || v_inv.number, v.customer_id);
  if v_inv.status = 'paid' then
    perform private.notify(v.workspace_id, 'invoice_paid', 'payments.view', 'Invoice ' || v_inv.number || ' is paid',
      v.customer_name || ' paid ' || v_amount || case when v_inv.amount_paid > v_inv.total then
        ' (overpaid by ' || private.money(v_inv.amount_paid - v_inv.total, v.currency) || ')' else '' end,
      '/invoices/' || v.invoice_id, 'payment:' || p_payment);
  else
    perform private.notify(v.workspace_id, 'payment_recorded', 'payments.view', 'Payment received: ' || v_amount,
      v.customer_name || ' on invoice ' || v_inv.number || case when v_inv.status = 'cancelled' then ' (this invoice is cancelled)' else '' end,
      '/invoices/' || v.invoice_id, 'payment:' || p_payment);
  end if;
end $$;

create function public.record_payment(
  p_workspace uuid, p_invoice uuid, p_customer uuid, p_amount bigint, p_method public.payment_method,
  p_reference text, p_paid_on date, p_notes text, p_idempotency_key uuid
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_inv public.invoices; v_id uuid; v_customer uuid := p_customer;
begin
  perform private.require(p_workspace, 'payments.write');
  -- A retried submission returns the original payment instead of creating a second one.
  perform pg_advisory_xact_lock(hashtextextended(p_workspace::text || p_idempotency_key::text, 0));
  select id into v_id from public.payments where workspace_id = p_workspace and idempotency_key = p_idempotency_key;
  if found then return v_id; end if;

  if p_method = 'online' then
    raise exception 'Online payments are recorded automatically once the provider confirms them.' using errcode = 'P0001';
  end if;
  if p_paid_on > private.today(p_workspace) then
    raise exception 'The payment date cannot be in the future.' using errcode = 'P0001';
  end if;
  if p_invoice is not null then
    select * into v_inv from public.invoices where id = p_invoice and workspace_id = p_workspace for update;
    if not found then raise exception 'Invoice not found.' using errcode = 'P0001'; end if;
    if v_inv.status not in ('sent', 'partially_paid') then
      raise exception '%', case v_inv.status when 'draft' then 'Mark the invoice as sent before recording a payment.'
        when 'paid' then 'This invoice is already paid.' else 'This invoice was cancelled.' end using errcode = 'P0001';
    end if;
    if p_amount > v_inv.total - v_inv.amount_paid then
      raise exception 'That is more than the outstanding balance of %.', private.money(v_inv.total - v_inv.amount_paid, v_inv.currency) using errcode = 'P0001';
    end if;
    v_customer := v_inv.customer_id;
  end if;
  insert into public.payments (workspace_id, customer_id, invoice_id, amount, currency, method, reference, paid_on, notes, idempotency_key, created_by)
  values (p_workspace, v_customer, p_invoice, p_amount, (select currency from public.workspaces where id = p_workspace),
    p_method, nullif(btrim(p_reference), ''), p_paid_on, nullif(btrim(p_notes), ''), p_idempotency_key, (select auth.uid()))
  returning id into v_id;
  if p_invoice is not null then perform private.settle_invoice(p_invoice); end if;
  perform private.announce_payment(v_id);
  return v_id;
end $$;

-- Corrections keep the original row, so history is never rewritten.
create function public.void_payment(p_payment uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_pay public.payments;
begin
  select * into v_pay from public.payments where id = p_payment;
  if not found or private.my_role(v_pay.workspace_id) is null then
    raise exception 'Payment not found.' using errcode = 'P0001';
  end if;
  perform private.require(v_pay.workspace_id, 'payments.write');
  if v_pay.source = 'provider' then
    raise exception 'Provider-confirmed payments cannot be voided here. Refund them from your Flutterwave dashboard.' using errcode = 'P0001';
  end if;
  -- lock order is always invoice, then payment
  if v_pay.invoice_id is not null then perform 1 from public.invoices where id = v_pay.invoice_id for update; end if;
  update public.payments set status = 'voided', voided_at = now(), void_reason = nullif(btrim(p_reason), '')
  where id = p_payment and status = 'successful';
  if not found then raise exception 'This payment was already voided.' using errcode = 'P0001'; end if;
  if v_pay.invoice_id is not null then perform private.settle_invoice(v_pay.invoice_id); end if;
  perform private.log(v_pay.workspace_id, 'payment.voided', case when v_pay.invoice_id is null then 'payment' else 'invoice' end,
    coalesce(v_pay.invoice_id, p_payment), 'Voided payment of ' || private.money(v_pay.amount, v_pay.currency), v_pay.customer_id);
  perform private.notify(v_pay.workspace_id, 'activity', 'payments.view', 'Payment voided: ' || private.money(v_pay.amount, v_pay.currency),
    nullif(btrim(p_reason), ''), '/payments/' || p_payment);
end $$;

-- Called only by the server after it has verified the transaction with the provider.
create function public.confirm_provider_payment(
  p_tx_ref text, p_provider text, p_transaction_id text, p_amount bigint, p_currency text, p_reference text
) returns text language plpgsql security definer set search_path = '' as $$
declare v_att public.payment_attempts; v_inv public.invoices; v_id uuid;
begin
  select * into v_att from public.payment_attempts where tx_ref = p_tx_ref;
  if not found then return 'unknown_reference'; end if;
  -- every confirmation for this invoice queues here, so duplicates cannot race
  select * into v_inv from public.invoices where id = v_att.invoice_id for update;
  if exists (select 1 from public.payments where provider = p_provider and provider_transaction_id = p_transaction_id) then
    return 'duplicate';
  end if;
  if p_amount <> v_att.amount or p_currency <> v_att.currency then
    update public.payment_attempts set status = 'mismatch', provider_transaction_id = p_transaction_id where id = v_att.id;
    perform private.log(v_att.workspace_id, 'payment.mismatch', 'invoice', v_inv.id,
      'Online payment on ' || v_inv.number || ' did not match the expected amount and was not applied', v_inv.customer_id);
    perform private.notify(v_att.workspace_id, 'activity', 'payments.view', 'Online payment needs review',
      'A payment on invoice ' || v_inv.number || ' did not match the expected amount and was not applied.', '/invoices/' || v_inv.id, 'mismatch:' || p_transaction_id);
    return 'mismatch';
  end if;
  insert into public.payments (workspace_id, customer_id, invoice_id, amount, currency, method, source, provider, provider_transaction_id, reference, paid_on)
  values (v_att.workspace_id, v_inv.customer_id, v_inv.id, p_amount, p_currency, 'online', 'provider', p_provider, p_transaction_id,
    left(p_reference, 120), private.today(v_att.workspace_id))
  returning id into v_id;
  update public.payment_attempts set status = 'successful', provider_transaction_id = p_transaction_id where id = v_att.id;
  perform private.settle_invoice(v_inv.id);
  perform private.announce_payment(v_id);
  return 'recorded';
end $$;

-- What a customer with the share link can see. Drafts are never exposed.
create function public.get_public_invoice(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'number', i.number, 'status', case when i.status in ('sent', 'partially_paid') and i.due_date < private.today(i.workspace_id) then 'overdue' else i.status::text end,
    'currency', i.currency, 'issue_date', i.issue_date, 'due_date', i.due_date, 'bill_to', i.bill_to,
    'subtotal', i.subtotal, 'discount_amount', i.discount_amount, 'tax_rate', i.tax_rate, 'tax_amount', i.tax_amount,
    'total', i.total, 'amount_paid', i.amount_paid, 'notes', i.notes, 'payment_instructions', i.payment_instructions, 'footer', i.footer,
    'items', (select jsonb_agg(jsonb_build_object('description', t.description, 'quantity', t.quantity, 'unit_price', t.unit_price, 'amount', t.amount) order by t.position)
      from public.invoice_items t where t.invoice_id = i.id),
    'business', jsonb_build_object('name', w.name, 'email', w.email, 'phone', w.phone, 'address', w.address, 'logo_path', w.logo_path, 'is_demo', w.is_demo),
    'has_subaccount', s.flutterwave_subaccount_id is not null)
  from public.invoices i
  join public.workspaces w on w.id = i.workspace_id
  join public.workspace_settings s on s.workspace_id = i.workspace_id
  where i.public_token = p_token and i.status <> 'draft'
$$;

-- ---------------------------------------------------------------- team

create function private.assert_can_assign(p_workspace uuid, p_role public.member_role) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require(p_workspace, 'team.manage');
  if p_role = 'owner' then raise exception 'Use ownership transfer to change the owner.' using errcode = 'P0001'; end if;
  if p_role = 'admin' and private.my_role(p_workspace) <> 'owner' then
    raise exception 'Only the owner can grant or change the admin role.' using errcode = 'P0001';
  end if;
end $$;

create function public.create_invitation(p_workspace uuid, p_email text, p_role public.member_role, p_token_hash text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(btrim(p_email)); v_id uuid;
begin
  perform private.assert_can_assign(p_workspace, p_role);
  if exists (select 1 from public.workspace_members m join public.profiles p on p.id = m.user_id where m.workspace_id = p_workspace and p.email = v_email) then
    raise exception 'That person is already a member.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.invitations where workspace_id = p_workspace and accepted_at is null and revoked_at is null) >= 50 then
    raise exception 'Too many pending invitations. Revoke some first.' using errcode = 'P0001';
  end if;
  begin
    insert into public.invitations (workspace_id, email, role, token_hash, invited_by)
    values (p_workspace, v_email, p_role, p_token_hash, (select auth.uid())) returning id into v_id;
  exception when unique_violation then
    raise exception 'An invitation for that email is already pending.' using errcode = 'P0001';
  end;
  perform private.log(p_workspace, 'team.invited', 'invitation', v_id, 'Invited ' || v_email || ' as ' || p_role);
  return v_id;
end $$;

-- Issues a fresh link and expiry; the previous link stops working.
create function public.renew_invitation(p_invitation uuid, p_token_hash text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_inv public.invitations;
begin
  select * into v_inv from public.invitations where id = p_invitation and accepted_at is null and revoked_at is null for update;
  if not found or private.my_role(v_inv.workspace_id) is null then raise exception 'Invitation not found.' using errcode = 'P0001'; end if;
  perform private.assert_can_assign(v_inv.workspace_id, v_inv.role);
  update public.invitations set token_hash = p_token_hash, expires_at = now() + interval '7 days' where id = p_invitation;
end $$;

create function public.revoke_invitation(p_invitation uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_inv public.invitations;
begin
  select * into v_inv from public.invitations where id = p_invitation and accepted_at is null and revoked_at is null for update;
  if not found or private.my_role(v_inv.workspace_id) is null then raise exception 'Invitation not found.' using errcode = 'P0001'; end if;
  perform private.assert_can_assign(v_inv.workspace_id, v_inv.role);
  update public.invitations set revoked_at = now() where id = p_invitation;
  perform private.log(v_inv.workspace_id, 'team.invitation_revoked', 'invitation', p_invitation, 'Revoked the invitation for ' || v_inv.email);
end $$;

create function public.get_invitation(p_token_hash text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('workspace', w.name, 'role', i.role, 'email', i.email,
    'state', case when i.accepted_at is not null then 'accepted' when i.revoked_at is not null then 'revoked'
      when i.expires_at < now() then 'expired' else 'pending' end)
  from public.invitations i join public.workspaces w on w.id = i.workspace_id where i.token_hash = p_token_hash
$$;

-- Pending invitations addressed to the signed-in user's verified email.
create function public.my_invitations() returns table (id uuid, workspace_name text, role public.member_role, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.id, w.name, i.role, i.expires_at
  from public.invitations i join public.workspaces w on w.id = i.workspace_id
  join auth.users u on lower(u.email) = i.email
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null
    and i.accepted_at is null and i.revoked_at is null and i.expires_at > now()
$$;

create function public.accept_invitation(p_token_hash text default null, p_invitation uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_inv public.invitations; v_user uuid := (select auth.uid()); v_email text; v_name text;
begin
  select lower(email) into v_email from auth.users where id = v_user and email_confirmed_at is not null;
  if v_email is null then raise exception 'Sign in with a verified email first.' using errcode = '42501'; end if;
  select * into v_inv from public.invitations where (token_hash = p_token_hash or id = p_invitation) for update;
  -- the link alone is not enough: it must be opened by the person it was addressed to
  if not found or v_inv.email <> v_email then
    raise exception 'This invitation was sent to a different email address.' using errcode = 'P0001';
  end if;
  if v_inv.accepted_at is not null or v_inv.revoked_at is not null or v_inv.expires_at < now() then
    raise exception 'This invitation is no longer valid. Ask for a new one.' using errcode = 'P0001';
  end if;
  insert into public.workspace_members (workspace_id, user_id, role) values (v_inv.workspace_id, v_user, v_inv.role)
  on conflict (workspace_id, user_id) do nothing;
  update public.invitations set accepted_at = now() where id = v_inv.id;
  select coalesce(nullif(full_name, ''), email) into v_name from public.profiles where id = v_user;
  perform private.log(v_inv.workspace_id, 'team.joined', 'member', v_user, v_name || ' joined as ' || v_inv.role);
  perform private.notify(v_inv.workspace_id, 'team', 'team.manage', v_name || ' joined your team', 'Role: ' || v_inv.role, '/team', 'joined:' || v_inv.id);
  return v_inv.workspace_id;
end $$;

create function public.set_member_role(p_workspace uuid, p_user uuid, p_role public.member_role) returns void
language plpgsql security definer set search_path = '' as $$
declare v_old public.member_role; v_name text;
begin
  perform private.assert_can_assign(p_workspace, p_role);
  if p_user = (select auth.uid()) then raise exception 'You cannot change your own role.' using errcode = 'P0001'; end if;
  select m.role, coalesce(nullif(p.full_name, ''), p.email) into v_old, v_name
  from public.workspace_members m join public.profiles p on p.id = m.user_id
  where m.workspace_id = p_workspace and m.user_id = p_user for update of m;
  if not found then raise exception 'Member not found.' using errcode = 'P0001'; end if;
  perform private.assert_can_assign(p_workspace, v_old);
  update public.workspace_members set role = p_role where workspace_id = p_workspace and user_id = p_user;
  perform private.log(p_workspace, 'team.role_changed', 'member', p_user, v_name || ' changed from ' || v_old || ' to ' || p_role);
  perform private.notify(p_workspace, 'activity', 'team.manage', v_name || ' is now ' || p_role, 'Previously ' || v_old, '/team');
end $$;

create function public.remove_member(p_workspace uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_old public.member_role; v_name text; v_self boolean := p_user = (select auth.uid());
begin
  select m.role, coalesce(nullif(p.full_name, ''), p.email) into v_old, v_name
  from public.workspace_members m join public.profiles p on p.id = m.user_id
  where m.workspace_id = p_workspace and m.user_id = p_user for update of m;
  if not found or private.my_role(p_workspace) is null then raise exception 'Member not found.' using errcode = 'P0001'; end if;
  if v_old = 'owner' then raise exception 'The owner cannot be removed. Transfer ownership first.' using errcode = 'P0001'; end if;
  if not v_self then perform private.assert_can_assign(p_workspace, v_old); end if;
  delete from public.workspace_members where workspace_id = p_workspace and user_id = p_user;
  perform private.log(p_workspace, 'team.removed', 'member', p_user, v_name || case when v_self then ' left the workspace' else ' was removed from the team' end);
end $$;

create function public.transfer_ownership(p_workspace uuid, p_new_owner uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := (select auth.uid()); v_name text;
begin
  perform private.require(p_workspace, 'workspace.own');
  perform 1 from public.workspace_members where workspace_id = p_workspace and role = 'owner' and user_id = v_user for update;
  if not found then raise exception 'Only the owner can transfer ownership.' using errcode = '42501'; end if;
  select coalesce(nullif(p.full_name, ''), p.email) into v_name from public.workspace_members m join public.profiles p on p.id = m.user_id
  where m.workspace_id = p_workspace and m.user_id = p_new_owner and m.user_id <> v_user;
  if not found then raise exception 'Choose another member of this workspace.' using errcode = 'P0001'; end if;
  update public.workspace_members set role = 'admin' where workspace_id = p_workspace and user_id = v_user;
  update public.workspace_members set role = 'owner' where workspace_id = p_workspace and user_id = p_new_owner;
  perform private.log(p_workspace, 'team.ownership_transferred', 'member', p_new_owner, 'Ownership transferred to ' || v_name);
  perform private.notify(p_workspace, 'activity', 'team.view', v_name || ' is now the workspace owner', null, '/team');
end $$;

-- ---------------------------------------------------------------- notifications

create function private.sweep_due(p_workspace uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in
    select i.id, i.workspace_id, i.number, i.due_date, i.total - i.amount_paid as balance, i.currency, c.name,
      i.due_date < private.today(i.workspace_id) as overdue
    from public.invoices i join public.customers c on c.id = i.customer_id
    where i.status in ('sent', 'partially_paid') and i.due_date <= private.today(i.workspace_id) + 3
      and (p_workspace is null or i.workspace_id = p_workspace)
      -- one reminder per invoice, stage and due date
      and not exists (select 1 from public.notifications n where n.workspace_id = i.workspace_id
        and n.dedupe_key = case when i.due_date < private.today(i.workspace_id) then 'overdue:' else 'due:' end || i.id || ':' || i.due_date)
  loop
    perform private.notify(r.workspace_id, 'invoice_due', 'invoices.view',
      'Invoice ' || r.number || case when r.overdue then ' is overdue' else ' is due soon' end,
      r.name || ' owes ' || private.money(r.balance, r.currency) || ', due ' || to_char(r.due_date, 'DD Mon YYYY'),
      '/invoices/' || r.id, case when r.overdue then 'overdue:' else 'due:' end || r.id || ':' || r.due_date);
  end loop;
end $$;

create function public.refresh_due_notifications(p_workspace uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require(p_workspace, 'invoices.view');
  perform private.sweep_due(p_workspace);
end $$;

create function public.sweep_due_invoices() returns void
language sql security definer set search_path = '' as $$ select private.sweep_due(null) $$;

-- Hands each unsent notification to exactly one caller (at-most-once delivery).
create function public.claim_notification_emails(p_limit integer default 50)
returns table (email text, title text, body text, link text, workspace_name text)
language sql security definer set search_path = '' as $$
  with due as (
    select n.id from public.notifications n
    join public.workspace_members m on m.workspace_id = n.workspace_id and m.user_id = n.user_id
    where n.emailed_at is null and m.email_notifications and n.read_at is null and n.created_at > now() - interval '2 days'
    order by n.created_at limit p_limit for update of n skip locked
  ), claimed as (
    update public.notifications n set emailed_at = now() from due where n.id = due.id returning n.*
  )
  select p.email, c.title, c.body, c.link, w.name from claimed c
  join public.profiles p on p.id = c.user_id join public.workspaces w on w.id = c.workspace_id
$$;

create function public.hit_rate_limit(p_key text, p_max integer, p_window_seconds integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_hits integer;
begin
  if random() < 0.01 then delete from private.rate_limits where window_start < now() - interval '1 day'; end if;
  insert into private.rate_limits as r (key) values (p_key)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;

-- ---------------------------------------------------------------- analytics
-- Definitions (also shown in the UI):
--   revenue     = successful payments received in the period (cash basis)
--   expenses    = unarchived expenses dated in the period
--   net income  = revenue - expenses
--   outstanding = unpaid balance on all sent invoices as of today

create function public.workspace_metrics(p_workspace uuid, p_from date, p_to date) returns jsonb
language plpgsql stable set search_path = '' as $$
declare v_days integer := p_to - p_from + 1; v_bucket text; v_prev_from date; v_prev_to date := p_from - 1; v_result jsonb;
begin
  perform private.require(p_workspace, 'reports.view');
  if v_days not between 1 and 3660 then raise exception 'Choose a valid date range.' using errcode = 'P0001'; end if;
  v_prev_from := p_from - v_days;
  v_bucket := case when v_days <= 31 then 'day' when v_days <= 120 then 'week' else 'month' end;
  with pay as (select paid_on, amount from public.payments where workspace_id = p_workspace and status = 'successful' and paid_on between v_prev_from and p_to),
  exp as (select spent_on, amount, category_id from public.expenses where workspace_id = p_workspace and archived_at is null and spent_on between v_prev_from and p_to),
  inv as (select issue_date, total, amount_paid, status from public.invoice_overview where workspace_id = p_workspace and status not in ('draft', 'cancelled') and issue_date between p_from and p_to),
  open as (select balance, status from public.invoice_overview where workspace_id = p_workspace and status in ('sent', 'partially_paid', 'overdue')),
  buckets as (select b::date as b from generate_series(date_trunc(v_bucket, p_from::timestamp), p_to::timestamp, ('1 ' || v_bucket)::interval) b)
  select jsonb_build_object(
    'bucket', v_bucket,
    'revenue', (select coalesce(sum(amount), 0) from pay where paid_on >= p_from),
    'revenue_prev', (select coalesce(sum(amount), 0) from pay where paid_on <= v_prev_to),
    'expenses', (select coalesce(sum(amount), 0) from exp where spent_on >= p_from),
    'expenses_prev', (select coalesce(sum(amount), 0) from exp where spent_on <= v_prev_to),
    'outstanding', (select coalesce(sum(balance), 0) from open),
    'outstanding_count', (select count(*) from open),
    'overdue', (select coalesce(sum(balance), 0) from open where status = 'overdue'),
    'overdue_count', (select count(*) from open where status = 'overdue'),
    'invoiced', (select coalesce(sum(total), 0) from inv),
    'invoice_status', (select coalesce(jsonb_agg(x), '[]') from (select status, count(*) as count, sum(total) as total from inv group by status) x),
    'series', (select jsonb_agg(jsonb_build_object('date', b,
        'revenue', (select coalesce(sum(amount), 0) from pay where paid_on >= p_from and date_trunc(v_bucket, paid_on::timestamp)::date = b),
        'expenses', (select coalesce(sum(amount), 0) from exp where spent_on >= p_from and date_trunc(v_bucket, spent_on::timestamp)::date = b),
        'invoiced', (select coalesce(sum(total), 0) from inv where date_trunc(v_bucket, issue_date::timestamp)::date = b)) order by b) from buckets),
    'expense_categories', (select coalesce(jsonb_agg(x order by x.total desc), '[]') from (
        select c.name, sum(e.amount) as total from exp e join public.expense_categories c on c.id = e.category_id where e.spent_on >= p_from group by c.name) x)
  ) into v_result;
  return v_result;
end $$;

create function public.customer_report(p_workspace uuid, p_from date, p_to date)
returns table (id uuid, name text, company text, created_on date, invoiced bigint, paid bigint, payment_count bigint, outstanding bigint)
language plpgsql stable set search_path = '' as $$
begin
  perform private.require(p_workspace, 'reports.view');
  return query
  select c.id, c.name, c.company, (c.created_at at time zone w.timezone)::date,
    coalesce((select sum(i.total) from public.invoices i where i.workspace_id = c.workspace_id and i.customer_id = c.id and i.status not in ('draft', 'cancelled') and i.issue_date between p_from and p_to), 0)::bigint,
    coalesce((select sum(p.amount) from public.payments p where p.workspace_id = c.workspace_id and p.customer_id = c.id and p.status = 'successful' and p.paid_on between p_from and p_to), 0)::bigint,
    (select count(*) from public.payments p where p.workspace_id = c.workspace_id and p.customer_id = c.id and p.status = 'successful' and p.paid_on between p_from and p_to),
    o.outstanding
  from public.customers c join public.workspaces w on w.id = c.workspace_id join public.customer_overview o on o.id = c.id
  where c.workspace_id = p_workspace
  order by 6 desc, c.name;
end $$;

-- ---------------------------------------------------------------- execute rights

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.role_can, private.my_role, private.my_workspaces, private.my_colleagues, private.require to authenticated, service_role;

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.create_workspace, public.save_invoice, public.mark_invoice_sent, public.cancel_invoice,
  public.record_payment, public.void_payment, public.create_invitation, public.renew_invitation, public.revoke_invitation,
  public.my_invitations, public.accept_invitation, public.set_member_role, public.remove_member, public.transfer_ownership,
  public.refresh_due_notifications, public.workspace_metrics, public.customer_report to authenticated;
grant execute on function public.get_public_invoice, public.get_invitation to anon, authenticated;
grant execute on function public.confirm_provider_payment, public.sweep_due_invoices, public.claim_notification_emails, public.hit_rate_limit to service_role;
