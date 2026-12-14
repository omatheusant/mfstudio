-- ELEVO FIT — PROFESSOR: see the agenda and mark attendance, nothing else.
--
-- Studios now create staff accounts (Configurações → Equipe) for
-- employees who only need to follow the day's bookings. Until now a
-- PROFESSOR could also cancel any student's booking, both through
-- cancel_booking() and by updating `bookings` directly (RLS allowed it).
-- That is now OWNER/ADMIN only:
--
-- 1. cancel_booking(): the booking's own student or OWNER/ADMIN.
-- 2. mark_attendance() becomes SECURITY DEFINER. It already checks the
--    caller's role itself, and as definer it no longer depends on the
--    caller being allowed to UPDATE bookings through RLS.
-- 3. bookings UPDATE policy: the booking's own student or OWNER/ADMIN.
--    PROFESSOR keeps SELECT (the agenda roster) and checkins access.

create or replace function public.cancel_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_booking public.bookings;
  v_slot public.schedule_slots;
  v_org public.organizations;
  v_settings public.organization_settings;
  v_student public.students;
  v_start_at timestamptz;
  v_is_late boolean;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if v_booking is null then
    raise exception 'Reserva não encontrada.';
  end if;
  if v_booking.status <> 'RESERVED' then
    raise exception 'Esta reserva já foi cancelada ou concluída.';
  end if;

  select * into v_student from public.students where id = v_booking.student_id;

  if v_student.profile_id <> auth.uid()
     and not public.has_role_in_org(v_booking.organization_id, array['OWNER', 'ADMIN']) then
    raise exception 'Sem permissão para cancelar esta reserva.';
  end if;

  select * into v_slot from public.schedule_slots where id = v_booking.schedule_slot_id;
  select * into v_org from public.organizations where id = v_booking.organization_id;
  select * into v_settings from public.organization_settings where organization_id = v_booking.organization_id;

  v_start_at := (v_booking.date::text || ' ' || v_slot.start_time::text)::timestamp at time zone v_org.timezone;
  v_is_late := now() > (v_start_at - make_interval(mins => v_settings.cancellation_window_minutes));

  update public.bookings
  set
    status = case when v_is_late then 'CANCELLED_LATE' else 'CANCELLED' end,
    cancelled_at = now(),
    cancelled_by = auth.uid()
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;

create or replace function public.mark_attendance(p_booking_id uuid, p_status text)
returns public.checkins
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings;
  v_checkin public.checkins;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_status not in ('PRESENT', 'ABSENT') then
    raise exception 'Status de presença inválido.';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id;
  if v_booking is null then
    raise exception 'Reserva não encontrada.';
  end if;

  if not public.has_role_in_org(v_booking.organization_id, array['OWNER', 'ADMIN', 'PROFESSOR']) then
    raise exception 'Sem permissão para marcar presença.';
  end if;

  if v_booking.status in ('CANCELLED', 'CANCELLED_LATE') then
    raise exception 'Não é possível marcar presença em uma reserva cancelada.';
  end if;

  insert into public.checkins (organization_id, booking_id, student_id, status, checked_in_by)
  values (v_booking.organization_id, p_booking_id, v_booking.student_id, p_status, auth.uid())
  on conflict (booking_id) do update
    set status = excluded.status, checked_in_at = now(), checked_in_by = auth.uid()
  returning * into v_checkin;

  update public.bookings
  set status = case when p_status = 'PRESENT' then 'COMPLETED' else 'NO_SHOW' end
  where id = p_booking_id;

  return v_checkin;
end;
$$;

revoke execute on function public.mark_attendance(uuid, text) from public, anon;
grant execute on function public.mark_attendance(uuid, text) to authenticated;

drop policy if exists "bookings_update_self_or_staff" on public.bookings;
create policy "bookings_update_self_or_staff" on public.bookings
  for update
  using (
    public.student_belongs_to_current_user(student_id)
    or public.has_role_in_org(organization_id, array['OWNER', 'ADMIN'])
  )
  with check (
    public.student_belongs_to_current_user(student_id)
    or public.has_role_in_org(organization_id, array['OWNER', 'ADMIN'])
  );
