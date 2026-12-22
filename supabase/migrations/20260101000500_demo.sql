-- A separate, clearly labelled workspace (is_demo = true) filled with invented data.
-- It goes through the same functions as real data, so totals obey the same rules.
create function public.create_demo_workspace() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_ws uuid; v_today date; v_customers uuid[]; v_cat uuid; v_inv uuid; v_total bigint; r record; i integer; v_issue date;
  v_services text[] := array['Brand identity design', 'Website maintenance', 'Social media campaign', 'Product photography', 'Landing page build', 'Consultation session', 'Packaging design', 'Event coverage'];
  v_prices bigint[] := array[35000000, 12000000, 18500000, 9500000, 27500000, 4500000, 16000000, 21000000];
begin
  select id into v_ws from public.workspaces where created_by = (select auth.uid()) and is_demo limit 1;
  if found and private.my_role(v_ws) is not null then return v_ws; end if;
  v_ws := public.create_workspace('Demo Creative Studio', 'Creative agency', 'hello@demo-studio.example', '+234 800 000 0000', 'NG', 'NGN', 'Africa/Lagos', true);
  v_today := private.today(v_ws);
  update public.workspace_settings set default_tax_rate = 7.5, default_payment_instructions = 'Demo only. Do not pay this invoice.', invoice_footer = 'Sample invoice from a demo workspace.' where workspace_id = v_ws;
  update public.workspaces set address = '1 Sample Street, Lagos' where id = v_ws;

  with ins as (
    insert into public.customers (workspace_id, name, email, phone, company, address, tags, notes, created_at)
    select v_ws, x.name, x.email, x.phone, x.company, 'Sample address, Nigeria', x.tags, 'Fictional customer for demonstration.', now() - x.age * interval '1 day'
    from (values
      ('Adaeze Sample', 'adaeze@example.com', '+234 800 000 0001', 'Sample Foods Ltd', array['retainer'], 170),
      ('Tunde Example', 'tunde@example.com', '+234 800 000 0002', 'Example Motors', array['retail'], 150),
      ('Zainab Demo', 'zainab@example.com', '+234 800 000 0003', 'Demo Interiors', array['design', 'vip'], 120),
      ('Chidi Placeholder', 'chidi@example.com', '+234 800 000 0004', 'Placeholder Events', array['events'], 95),
      ('Funmi Testcase', 'funmi@example.com', '+234 800 000 0005', 'Testcase Fashion', array['retail'], 60),
      ('Ibrahim Mock', 'ibrahim@example.com', '+234 800 000 0006', 'Mock Logistics', array['logistics'], 34),
      ('Ngozi Specimen', 'ngozi@example.com', '+234 800 000 0007', null, array['consulting'], 12)
    ) x (name, email, phone, company, tags, age) returning id, created_at)
  select array_agg(id order by created_at) into v_customers from ins;

  for i in 0..25 loop
    v_issue := v_today - (174 - i * 7);
    v_inv := public.save_invoice(v_ws, null, v_customers[1 + (i * 3) % least(7, 2 + i / 4)], v_issue, v_issue + 14,
      case when i % 5 = 0 then 'percent' else 'none' end::public.discount_type, case when i % 5 = 0 then 10 else 0 end, 7.5, 'Thank you for your business.', 'Demo only. Do not pay this invoice.',
      jsonb_build_array(
        jsonb_build_object('description', v_services[1 + i % 8], 'quantity', 1 + i % 2, 'unit_price', v_prices[1 + i % 8]),
        jsonb_build_object('description', v_services[1 + (i * 3 + 2) % 8], 'quantity', 1, 'unit_price', v_prices[1 + (i * 3 + 2) % 8] / 2)));
    continue when i = 25;
    perform public.mark_invoice_sent(v_inv);
    select total into v_total from public.invoices where id = v_inv;
    if i = 9 then perform public.cancel_invoice(v_inv);
    elsif i not in (17, 21, 23, 24) then
      perform public.record_payment(v_ws, v_inv, null, v_total, (array['bank_transfer', 'card', 'pos', 'cash']::public.payment_method[])[1 + i % 4], 'DEMO-' || (1000 + i), least(v_issue + 3 + (i * 5) % 14, v_today), null, gen_random_uuid());
    elsif i in (17, 23) then
      perform public.record_payment(v_ws, v_inv, null, v_total * 2 / 5, 'bank_transfer', 'DEMO-' || (1000 + i), least(v_issue + 5, v_today), 'Part payment', gen_random_uuid());
    end if;
  end loop;
  for i in 0..11 loop
    perform public.record_payment(v_ws, null, v_customers[1 + i % 7], 1500000 + (i * 7 % 5) * 850000, 'pos', 'DEMO-S' || i, v_today - i * 14, 'Walk-in sale', gen_random_uuid());
  end loop;

  for r in select * from (values
    ('Office rent', 'Rent & utilities', 15000000, 30, 6), ('Electricity and diesel', 'Rent & utilities', 6800000, 21, 8),
    ('Team salaries', 'Salaries & wages', 28000000, 30, 6), ('Design software', 'Software & internet', 3850000, 30, 6),
    ('Internet subscription', 'Software & internet', 2500000, 30, 6), ('Client site visits', 'Transport & travel', 1850000, 13, 13),
    ('Instagram ads', 'Marketing', 4500000, 24, 7), ('Printing and materials', 'Supplies & stock', 3300000, 17, 10),
    ('Bank transfer charges', 'Bank charges', 215000, 28, 6)) x (title, cat, amount, every, n)
  loop
    select id into v_cat from public.expense_categories where workspace_id = v_ws and name = r.cat;
    for i in 0..r.n - 1 loop
      insert into public.expenses (workspace_id, category_id, title, amount, spent_on, method)
      values (v_ws, v_cat, r.title, r.amount + (i * 37 % 11) * (r.amount / 60), v_today - 1 - char_length(r.title) % 9 - i * r.every, 'bank_transfer');
    end loop;
  end loop;
  -- seeding should not leave a pile of unread notifications
  delete from public.notifications where workspace_id = v_ws;
  -- and the history should read like a history: spread the main events out over past days
  delete from public.activity_logs where workspace_id = v_ws and entity_type in ('expense', 'payment');
  update public.activity_logs a set created_at = now() - (o.n * 17 - 14) * interval '1 hour'
  from (select id, row_number() over (order by id desc) n from public.activity_logs where workspace_id = v_ws) o where o.id = a.id;
  return v_ws;
end $$;
revoke all on function public.create_demo_workspace from public, anon;
grant execute on function public.create_demo_workspace to authenticated;
