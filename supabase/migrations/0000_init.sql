create extension if not exists btree_gist with schema extensions;

create type public.user_role as enum ('manager','employee');
create type public.employment_type as enum ('full_time','part_time');

create table public.outlets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  latitude double precision not null,
  longitude double precision not null,
  radius_m int not null default 100 check (radius_m > 0),
  timezone text not null default 'Asia/Jakarta',
  late_tolerance_min int not null default 10 check (late_tolerance_min >= 0),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'employee',
  outlet_id uuid references public.outlets(id),
  employment_type public.employment_type,
  position text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id),
  outlet_id uuid not null references public.outlets(id),
  work_date date not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  note text,
  cancelled_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (ends_at - starts_at <= interval '16 hours'),
  exclude using gist (
    employee_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (cancelled_at is null)
);
create index on public.shifts (outlet_id, work_date);

create table public.attendances (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid not null unique references public.shifts(id),
  employee_id uuid not null references public.profiles(id),
  clock_in_at timestamptz not null,
  clock_out_at timestamptz,
  late_minutes int not null default 0,
  in_distance_m int,
  in_accuracy_m int,
  out_distance_m int,
  out_accuracy_m int,
  is_manual boolean not null default false,
  check (clock_out_at is null or clock_out_at > clock_in_at)
);
create index on public.attendances (employee_id, clock_in_at);

create table public.attendance_corrections (
  id uuid primary key default gen_random_uuid(),
  attendance_id uuid not null references public.attendances(id),
  changed_by uuid not null references public.profiles(id),
  old_data jsonb,
  new_data jsonb not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create function public.set_work_date() returns trigger
language plpgsql set search_path = '' as $$
begin
  select (new.starts_at at time zone o.timezone)::date into new.work_date
  from public.outlets o where o.id = new.outlet_id;
  return new;
end $$;

create trigger shifts_work_date before insert or update on public.shifts
for each row execute function public.set_work_date();

create function public.record_attendance(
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
  if p_accuracy > 150 then raise exception 'LOW_ACCURACY'; end if;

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

create function public.correct_attendance(
  p_manager uuid, p_shift uuid, p_in timestamptz, p_out timestamptz, p_reason text
) returns void
language plpgsql set search_path = '' as $$
declare
  s public.shifts;
  o public.outlets;
  a public.attendances;
  v_old jsonb;
  v_late int;
begin
  if not exists (select 1 from public.profiles
    where id = p_manager and role = 'manager' and is_active) then
    raise exception 'FORBIDDEN';
  end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'REASON_REQUIRED'; end if;
  select * into s from public.shifts where id = p_shift and cancelled_at is null;
  if not found then raise exception 'SHIFT_NOT_FOUND'; end if;
  select * into o from public.outlets where id = s.outlet_id;
  select to_jsonb(x) into v_old from public.attendances x where x.shift_id = p_shift;

  v_late := floor(extract(epoch from (p_in - s.starts_at)) / 60);
  if v_late <= o.late_tolerance_min then v_late := 0; end if;

  insert into public.attendances
    (shift_id, employee_id, clock_in_at, clock_out_at, late_minutes, is_manual)
  values (p_shift, s.employee_id, p_in, p_out, v_late, true)
  on conflict (shift_id) do update set
    clock_in_at = excluded.clock_in_at, clock_out_at = excluded.clock_out_at,
    late_minutes = excluded.late_minutes, is_manual = true
  returning * into a;

  insert into public.attendance_corrections
    (attendance_id, changed_by, old_data, new_data, reason)
  values (a.id, p_manager, v_old, to_jsonb(a), p_reason);
end $$;

revoke execute on function public.record_attendance from public, anon, authenticated;
revoke execute on function public.correct_attendance from public, anon, authenticated;
grant execute on function public.record_attendance to service_role;
grant execute on function public.correct_attendance to service_role;

create schema if not exists private;

create function private.my_role() returns public.user_role
language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = (select auth.uid()) and is_active $$;

grant usage on schema private to authenticated;
grant execute on function private.my_role() to authenticated;

alter table public.outlets enable row level security;
alter table public.profiles enable row level security;
alter table public.shifts enable row level security;
alter table public.attendances enable row level security;
alter table public.attendance_corrections enable row level security;

grant select on public.outlets, public.profiles, public.shifts,
  public.attendances, public.attendance_corrections to authenticated;
grant insert, update on public.outlets, public.shifts to authenticated;
grant all on public.outlets, public.profiles, public.shifts,
  public.attendances, public.attendance_corrections to service_role;

create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.my_role() = 'manager');
create policy outlets_read on public.outlets for select to authenticated
  using (private.my_role() is not null);
create policy outlets_manage on public.outlets for all to authenticated
  using (private.my_role() = 'manager') with check (private.my_role() = 'manager');
create policy shifts_read on public.shifts for select to authenticated
  using ((employee_id = (select auth.uid()) and private.my_role() is not null)
    or private.my_role() = 'manager');
create policy shifts_manage on public.shifts for all to authenticated
  using (private.my_role() = 'manager') with check (private.my_role() = 'manager');
create policy attendances_read on public.attendances for select to authenticated
  using ((employee_id = (select auth.uid()) and private.my_role() is not null)
    or private.my_role() = 'manager');
create policy corrections_read on public.attendance_corrections
  for select to authenticated using (private.my_role() = 'manager');

alter publication supabase_realtime add table public.attendances;
