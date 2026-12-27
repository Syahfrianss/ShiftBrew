alter table public.outlets
  add column accuracy_threshold_m int not null default 150
  check (accuracy_threshold_m > 0);

create or replace function public.record_attendance(
  p_employee uuid, p_action text,
  p_lat double precision, p_lng double precision, p_accuracy double precision
) returns public.attendances
language plpgsql set search_path = '' as $$
declare
  o public.outlets;
  s public.shifts;
  a public.attendances;
  v_distance int;
  v_late int;
begin
  if not exists (select 1 from public.profiles
    where id = p_employee and role = 'employee' and is_active) then
    raise exception 'EMPLOYEE_INACTIVE';
  end if;
  if p_lat is null or p_lng is null or p_accuracy is null then
    raise exception 'LOCATION_REQUIRED';
  end if;

  if p_action = 'in' then
    select * into s from public.shifts
    where employee_id = p_employee and cancelled_at is null
      and now() >= starts_at - interval '60 minutes' and now() < ends_at
      and not exists (select 1 from public.attendances x where x.shift_id = shifts.id)
    order by starts_at limit 1;
    if not found then raise exception 'NO_ACTIVE_SHIFT'; end if;
  elsif p_action = 'out' then
    select sh.* into s from public.shifts sh
    join public.attendances att on att.shift_id = sh.id
    where att.employee_id = p_employee and att.clock_out_at is null
      and now() <= sh.ends_at + interval '6 hours'
    order by att.clock_in_at desc limit 1;
    if not found then raise exception 'NO_OPEN_ATTENDANCE'; end if;
  else
    raise exception 'INVALID_ACTION';
  end if;

  select * into o from public.outlets where id = s.outlet_id;

  if p_accuracy > o.accuracy_threshold_m then
    raise exception 'LOW_ACCURACY';
  end if;

  v_distance := round(2 * 6371000 * asin(sqrt(
    power(sin(radians(p_lat - o.latitude) / 2), 2) +
    cos(radians(o.latitude)) * cos(radians(p_lat)) *
    power(sin(radians(p_lng - o.longitude) / 2), 2))));

  if v_distance > o.radius_m + least(p_accuracy, 50) then
    raise exception 'OUT_OF_RADIUS';
  end if;

  if p_action = 'in' then
    v_late := floor(extract(epoch from (now() - s.starts_at)) / 60);
    if v_late <= o.late_tolerance_min then v_late := 0; end if;

    insert into public.attendances
      (shift_id, employee_id, clock_in_at, late_minutes, in_distance_m, in_accuracy_m)
    values (s.id, p_employee, now(), v_late, v_distance, round(p_accuracy))
    returning * into a;
  else
    update public.attendances
    set clock_out_at = now(), out_distance_m = v_distance,
        out_accuracy_m = round(p_accuracy)
    where shift_id = s.id and clock_out_at is null
    returning * into a;
    if not found then raise exception 'NO_OPEN_ATTENDANCE'; end if;
  end if;
  return a;
end $$;

revoke execute on function public.record_attendance from public, anon, authenticated;
grant execute on function public.record_attendance to service_role;
