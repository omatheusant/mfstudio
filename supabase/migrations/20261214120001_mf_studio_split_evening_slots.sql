-- ELEVO FIT — MF Studio Fitness: split the 18:00–21:00 window.
--
-- Students read the single 18:00–21:00 slot as one class and thought it
-- was almost full. The studio asked for one slot per hour instead:
--   Mon–Fri: 18:00–19:00, 19:00–20:00, 20:00–21:00
-- Every other slot stays as set in 20261212120001.
--
-- Data migration for the production organization (slug 'mauriciofs').
-- No-op on any database without that organization (local dev / seed).
-- Idempotent: safe to run more than once.
--
-- Upcoming RESERVED bookings on 18:00–21:00 are moved to 18:00–19:00 on
-- the same day (decided with the studio: there is no way to know which
-- hour each student meant). The old slot is deleted if nothing ever
-- referenced it, otherwise only deactivated so history stays intact.

do $$
declare
  v_org uuid;
  v_tz text;
  v_today date;
begin
  select id, timezone into v_org, v_tz
  from public.organizations
  where slug = 'mauriciofs';

  if v_org is null then
    raise notice 'MF Studio (slug mauriciofs) not found, skipping.';
    return;
  end if;

  v_today := (now() at time zone coalesce(v_tz, 'America/Sao_Paulo'))::date;

  -- 1. New hourly slots, same category and capacity as the old window.
  insert into public.schedule_slots (organization_id, schedule_category_id, day_of_week, start_time, end_time, capacity)
  select o.organization_id, o.schedule_category_id, o.day_of_week, w.start_time, w.end_time, o.capacity
  from public.schedule_slots o
  cross join (values
    ('18:00'::time, '19:00'::time),
    ('19:00'::time, '20:00'::time),
    ('20:00'::time, '21:00'::time)
  ) as w (start_time, end_time)
  where o.organization_id = v_org
    and o.start_time = '18:00'
    and o.end_time = '21:00'
    and o.day_of_week between 1 and 5
  on conflict (organization_id, day_of_week, start_time, end_time)
  do update set active = true,
                schedule_category_id = excluded.schedule_category_id,
                capacity = excluded.capacity;

  -- 2. Move upcoming reservations to 18:00–19:00 on the same weekday.
  update public.bookings b
  set schedule_slot_id = n.id
  from public.schedule_slots o
  join public.schedule_slots n
    on n.organization_id = o.organization_id
   and n.day_of_week = o.day_of_week
   and n.start_time = '18:00'
   and n.end_time = '19:00'
  where b.schedule_slot_id = o.id
    and o.organization_id = v_org
    and o.start_time = '18:00'
    and o.end_time = '21:00'
    and b.status = 'RESERVED'
    and b.date >= v_today
    and not exists (
      select 1 from public.bookings b2
      where b2.student_id = b.student_id
        and b2.schedule_slot_id = n.id
        and b2.date = b.date
        and b2.status = 'RESERVED'
    );

  -- 3. Retire the 18:00–21:00 window: delete if never used, else deactivate.
  delete from public.schedule_slots s
  where s.organization_id = v_org
    and s.start_time = '18:00'
    and s.end_time = '21:00'
    and not exists (select 1 from public.bookings b where b.schedule_slot_id = s.id);

  update public.schedule_slots s
  set active = false
  where s.organization_id = v_org
    and s.start_time = '18:00'
    and s.end_time = '21:00'
    and s.active;
end $$;
