-- ELEVO FIT — MF Studio Fitness: new opening hours + single plan.
--
-- Data migration for the production organization (slug 'mauriciofs').
-- No-op on any database without that organization (local dev / seed).
-- Idempotent: safe to run more than once.
--
-- New weekly schedule (one bookable slot per window, as published by
-- the studio):
--   Mon–Fri: 05:00–06:00, 06:00–07:00, 08:00–12:00, 14:00–15:30, 18:00–21:00
--   Sat:     06:00–10:00
-- Single plan: "Plano Único", R$ 80,00/month, access to every slot.
--
-- Old slots are deleted when nothing ever referenced them; slots with
-- booking history are only deactivated (bookings.schedule_slot_id is ON
-- DELETE RESTRICT, and the history must stay intact). Upcoming RESERVED
-- bookings on a retired slot are moved to the new slot on the same day
-- that contains it, so nobody silently loses a reservation.
--
-- Every ACTIVE subscription is moved to the new plan the same way the
-- app's "Trocar plano" does it: the old one is CANCELLED with
-- end_date = today, a new ACTIVE one starts today at the new price.
-- Already-issued payments keep their original amount.

do $$
declare
  v_org uuid;
  v_tz text;
  v_today date;
  v_category uuid;
  v_plan uuid;
  v_limit integer;
  v_period text;
  v_capacity integer;
begin
  select id, timezone into v_org, v_tz
  from public.organizations
  where slug = 'mauriciofs';

  if v_org is null then
    raise notice 'MF Studio (slug mauriciofs) not found, skipping.';
    return;
  end if;

  v_today := (now() at time zone coalesce(v_tz, 'America/Sao_Paulo'))::date;

  -- 1. One schedule category for everything. Reuse the current active
  -- one (renamed) so its id, and every link to it, stays the same.
  select id into v_category
  from public.schedule_categories
  where organization_id = v_org and name = 'Geral';

  if v_category is null then
    select id into v_category
    from public.schedule_categories
    where organization_id = v_org and active
    order by created_at
    limit 1;

    if v_category is null then
      insert into public.schedule_categories (organization_id, name, description)
      values (v_org, 'Geral', 'Todos os horários do studio.')
      returning id into v_category;
    else
      update public.schedule_categories
      set name = 'Geral', description = 'Todos os horários do studio.', active = true
      where id = v_category;
    end if;
  end if;

  update public.schedule_categories
  set active = false
  where organization_id = v_org and id <> v_category and active;

  -- 2. Target slots.
  create temp table _target_slots (dow smallint, start_time time, end_time time) on commit drop;

  insert into _target_slots (dow, start_time, end_time)
  select d, w.start_time, w.end_time
  from generate_series(1, 5) as d
  cross join (values
    ('05:00'::time, '06:00'::time),
    ('06:00'::time, '07:00'::time),
    ('08:00'::time, '12:00'::time),
    ('14:00'::time, '15:30'::time),
    ('18:00'::time, '21:00'::time)
  ) as w (start_time, end_time);

  insert into _target_slots (dow, start_time, end_time)
  values (6, '06:00', '10:00');

  -- Same capacity the studio already uses on its slots; falls back to
  -- the organization's default for new organizations.
  select coalesce(
    (select max(capacity) from public.schedule_slots where organization_id = v_org and active),
    (select default_capacity from public.organization_settings where organization_id = v_org),
    10
  ) into v_capacity;

  insert into public.schedule_slots (organization_id, schedule_category_id, day_of_week, start_time, end_time, capacity)
  select v_org, v_category, t.dow, t.start_time, t.end_time, v_capacity
  from _target_slots t
  on conflict (organization_id, day_of_week, start_time, end_time)
  do update set active = true, schedule_category_id = excluded.schedule_category_id;

  -- 3. Move upcoming reservations off slots that are being retired.
  update public.bookings b
  set schedule_slot_id = n.id
  from public.schedule_slots o
  join public.schedule_slots n
    on n.organization_id = o.organization_id
   and n.day_of_week = o.day_of_week
   and n.start_time <= o.start_time
   and n.end_time >= o.end_time
   and n.id <> o.id
  join _target_slots nt
    on nt.dow = n.day_of_week and nt.start_time = n.start_time and nt.end_time = n.end_time
  where b.schedule_slot_id = o.id
    and o.organization_id = v_org
    and b.status = 'RESERVED'
    and b.date >= v_today
    and not exists (
      select 1 from _target_slots ot
      where ot.dow = o.day_of_week and ot.start_time = o.start_time and ot.end_time = o.end_time
    )
    and not exists (
      select 1 from public.bookings b2
      where b2.student_id = b.student_id
        and b2.schedule_slot_id = n.id
        and b2.date = b.date
        and b2.status = 'RESERVED'
    );

  -- 4. Retire every other slot: delete if never used, else deactivate.
  delete from public.schedule_slots s
  where s.organization_id = v_org
    and not exists (
      select 1 from _target_slots t
      where t.dow = s.day_of_week and t.start_time = s.start_time and t.end_time = s.end_time
    )
    and not exists (select 1 from public.bookings b where b.schedule_slot_id = s.id);

  update public.schedule_slots s
  set active = false
  where s.organization_id = v_org
    and s.active
    and not exists (
      select 1 from _target_slots t
      where t.dow = s.day_of_week and t.start_time = s.start_time and t.end_time = s.end_time
    );

  -- 5. Single plan. Keeps the session limit the studio already uses.
  select session_limit, session_period into v_limit, v_period
  from public.plans
  where organization_id = v_org and active
  order by (name = 'Plano Único') desc, created_at desc
  limit 1;

  insert into public.plans (organization_id, name, description, price, billing_cycle, session_limit, session_period)
  values (
    v_org,
    'Plano Único',
    'Acesso a todos os horários. Horários previamente agendados, vagas limitadas.',
    80.00,
    'MONTHLY',
    coalesce(v_limit, 25),
    coalesce(v_period, 'MONTH')
  )
  on conflict (organization_id, name)
  do update set price = excluded.price, description = excluded.description, active = true
  returning id into v_plan;

  insert into public.plan_schedule_categories (plan_id, schedule_category_id)
  values (v_plan, v_category)
  on conflict (plan_id, schedule_category_id) do nothing;

  update public.plans
  set active = false
  where organization_id = v_org and id <> v_plan and active;

  -- 6. Move every active subscription to the new plan.
  create temp table _moved_subscriptions on commit drop as
  select id, student_id, billing_day
  from public.subscriptions
  where organization_id = v_org and status = 'ACTIVE' and plan_id <> v_plan;

  update public.subscriptions s
  set status = 'CANCELLED', end_date = greatest(v_today, s.start_date)
  where s.id in (select id from _moved_subscriptions);

  insert into public.subscriptions (organization_id, student_id, plan_id, start_date, status, price, billing_day)
  select v_org, m.student_id, v_plan, v_today, 'ACTIVE', 80.00, m.billing_day
  from _moved_subscriptions m;
end $$;
