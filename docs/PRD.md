# PRD ShiftBrew: Aplikasi Absensi Karyawan Coffee Shop

## 1. Ringkasan

ShiftBrew adalah aplikasi web untuk mengatur shift dan absensi karyawan coffee shop. Manajer menyusun jadwal, karyawan absen dari ponsel dengan validasi lokasi GPS, dan sistem menghitung keterlambatan.

**Masalah yang diselesaikan**

- Titip absen dan jam masuk yang dicatat manual.
- Jadwal shift tersebar di chat grup dan sering bentrok.
- Rekap jam kerja di akhir bulan memakan waktu.

**Ukuran keberhasilan**

- Karyawan menyelesaikan absen dalam waktu kurang dari 15 detik.
- Manajer melihat siapa yang belum datang dalam satu layar.
- Tidak ada shift tumpang tindih di database.
- Data absensi tidak bisa diubah langsung dari browser karyawan.

## 2. Pengguna dan hak akses

| Peran | Perangkat | Boleh melakukan |
| --- | --- | --- |
| Manajer | Desktop | Mengelola karyawan, outlet, jadwal, koreksi absensi, dan laporan di semua outlet |
| Karyawan | Ponsel | Melihat jadwal sendiri, absen masuk dan pulang, melihat riwayat sendiri |

Pendaftaran publik dimatikan. Akun hanya dibuat oleh manajer.

## 3. Ruang lingkup

**Versi 1 (MVP)**

- Login dan pembatasan halaman berdasarkan peran.
- Kelola outlet dan karyawan.
- Penjadwalan shift mingguan, termasuk shift lewat tengah malam.
- Absen masuk dan pulang dengan validasi lokasi GPS.
- Dashboard kehadiran hari ini secara real-time.
- Koreksi absensi dengan alasan dan jejak audit.
- Riwayat dan rekap jam kerja per periode, bisa diekspor ke CSV.

**Versi 2**

- Pengajuan izin dan cuti.
- Tukar shift antar karyawan dengan persetujuan manajer.
- Lembur dan estimasi gaji.

**Di luar lingkup:** absensi QR, pengenalan wajah, penggajian penuh, aplikasi native, dan mode offline.

## 4. Aturan bisnis

1. Semua waktu absen memakai jam server, bukan jam ponsel.
2. Waktu disimpan sebagai `timestamptz` dan ditampilkan sesuai zona waktu outlet.
3. Tanggal kerja mengikuti tanggal mulai shift. Shift 18.00-01.00 pada Senin dihitung sebagai Senin.
4. Absen masuk dibuka 60 menit sebelum shift sampai shift berakhir.
5. Toleransi terlambat default 10 menit. Jika lewat, menit terlambat dihitung penuh dari jam mulai. Contoh: shift 08.00, masuk 08.15, tercatat terlambat 15 menit.
6. Absen pulang ditutup 6 jam setelah shift berakhir. Setelah itu manajer harus mengoreksi.
7. Tanpa jadwal, karyawan tidak bisa absen.
8. Satu shift hanya punya satu catatan absensi.
9. Shift seorang karyawan tidak boleh tumpang tindih, dan durasinya maksimal 16 jam.
10. Shift yang sudah punya absensi tidak boleh diubah jamnya atau dibatalkan.
11. Radius default outlet 100 meter. Akurasi GPS lebih buruk dari 150 meter ditolak.

## 5. Alur aplikasi

### 5.1 Persiapan oleh manajer

1. Buat outlet dan isi koordinat, radius, zona waktu, dan toleransi.
2. Buat akun karyawan.
3. Susun shift mingguan. Sistem menolak jadwal yang bentrok.

### 5.2 Absen masuk

1. Karyawan login dan membuka halaman utama di ponsel.
2. Karyawan menekan **Absen Masuk** lalu mengizinkan akses lokasi.
3. Browser mengirim koordinat, akurasi, dan jenis aksi ke server.
4. Server memeriksa sesi dan mengambil ID karyawan dari sesi tersebut.
5. Fungsi database memeriksa karyawan aktif, mencari shift yang berlaku, lalu menghitung jarak ke outlet shift itu.
6. Jika lolos, absensi disimpan dan ponsel menampilkan jam serta status.

Absen pulang memakai alur yang sama lewat tombol **Absen Pulang**, dengan dialog konfirmasi agar tidak tertekan tanpa sengaja.

### 5.3 Koreksi

1. Manajer memilih shift di halaman absensi.
2. Mengisi jam masuk, jam pulang, dan alasan (wajib).
3. Sistem menyimpan perubahan beserta data lama dan barunya.

### 5.4 Status kehadiran

Status dihitung saat data dibaca, jadi tidak perlu cron job.

| Status | Kondisi |
| --- | --- |
| Terjadwal | Belum ada absensi, shift belum mulai |
| Belum datang | Belum ada absensi, shift sedang berjalan |
| Tidak hadir | Belum ada absensi, shift sudah selesai |
| Sedang bekerja | Sudah masuk, belum pulang |
| Selesai | Sudah masuk dan pulang |
| Lupa absen pulang | Belum pulang, sudah lewat 6 jam dari akhir shift |

Terlambat adalah penanda tambahan pada status sedang bekerja atau selesai.

## 6. Halaman

| Rute | Peran | Isi |
| --- | --- | --- |
| `/login` | Semua | Email dan password |
| `/home` | Karyawan | Shift hari ini, tombol absen, status lokasi, jadwal minggu ini |
| `/history` | Karyawan | Riwayat dan total jam |
| `/dashboard` | Manajer | Ringkasan hari ini, filter outlet |
| `/schedule` | Manajer | Jadwal mingguan |
| `/employees` | Manajer | Daftar, tambah, nonaktifkan |
| `/attendance` | Manajer | Tabel, koreksi, ekspor CSV |
| `/outlets` | Manajer | Lokasi dan aturan outlet |

## 7. Tech stack

| Kebutuhan | Pilihan | Catatan |
| --- | --- | --- |
| Framework | Next.js 16.5.x, App Router, TypeScript | Pakai patch terbaru. Next.js 16 memakai `proxy.ts`, bukan `middleware.ts` |
| Database dan auth | Supabase (PostgreSQL) | Paket `@supabase/supabase-js` dan `@supabase/ssr` |
| Styling dan UI | Tailwind CSS v4, shadcn/ui, lucide-react |  |
| Animasi | `motion` | Impor dari `motion/react` |
| Form dan validasi | react-hook-form, zod | Validasi ulang di server |
| Tanggal | date-fns, @date-fns/tz | Untuk zona waktu outlet |
| Lokasi | Geolocation API bawaan browser | Tanpa library, butuh HTTPS |
| Tabel dan grafik | TanStack Table, shadcn Chart |  |
| Notifikasi UI | Sonner |  |
| Real-time | Supabase Realtime | Untuk dashboard |
| Testing | Vitest, Playwright |  |
| Hosting | Vercel |  |

Tidak perlu ORM atau state management tambahan. Supabase client dengan tipe hasil generate sudah cukup.

## 8. Skema database

Relasi: satu outlet punya banyak profil dan shift. Satu karyawan punya banyak shift. Satu shift punya paling banyak satu absensi. Satu absensi punya banyak riwayat koreksi.

Simpan SQL berikut sebagai migration pertama di `supabase/migrations/`.

### 8.1 Tabel

```sql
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
```

### 8.2 Fungsi absensi

```sql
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
```

### 8.3 Keamanan (RLS dan grant)

```sql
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
```

Karyawan sengaja tidak diberi izin menulis ke tabel absensi. Semua penulisan lewat server setelah validasi.

## 9. Arsitektur dan keamanan

### 9.1 Validasi lokasi

- Lokasi diambil dengan `navigator.geolocation.getCurrentPosition`, memakai `enableHighAccuracy: true` dan `maximumAge: 0`.
- Jarak dihitung di database, bukan di browser.
- Outlet ditentukan dari shift karyawan, bukan dari input browser.
- Jika izin lokasi ditolak atau waktu habis, tampilkan cara mengaktifkannya dan tombol coba lagi.

### 9.2 Operasi server

| Operasi | Jenis | Akses |
| --- | --- | --- |
| `submitAttendance` | Server Action | Karyawan. ID karyawan diambil dari sesi, bukan dari input |
| `createEmployee`, `deactivateEmployee` | Server Action | Manajer, memakai secret key |
| `saveShift`, `cancelShift` | Server Action | Manajer |
| `correctAttendance` | Server Action | Manajer |

### 9.3 Struktur folder

```text
src/
  app/
    (auth)/login/
    (employee)/home, history/
    (manager)/dashboard, schedule, employees, attendance, outlets/
  components/ui/          komponen shadcn
  features/               attendance, shifts, employees, outlets
  lib/supabase/           client.ts, server.ts, admin.ts, proxy.ts
  lib/geolocation.ts
  lib/attendance-status.ts
  proxy.ts
supabase/migrations/
tests/
```

### 9.4 Environment variables

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
```

`SUPABASE_SECRET_KEY` tidak boleh memakai awalan `NEXT_PUBLIC_`.

### 9.5 Keterbatasan yang diketahui

GPS bisa dipalsukan dengan aplikasi atau alat developer di browser, dan akurasinya di dalam ruangan bisa buruk. Validasi radius hanya mengurangi kecurangan, jadi manajer tetap perlu memantau dashboard. Lokasi hanya diambil saat absen, yang disimpan hanya jarak dan akurasi, dan karyawan diberi tahu soal ini.

## 10. Desain dan kebutuhan non-fungsional

- Palet kopi hangat: espresso, krem, hijau untuk sukses, terracotta untuk peringatan,
  dan kuning tua untuk terlambat. Token warna didefinisikan di `globals.css` dengan
  OKLCH untuk kedua mode.
- Latar gradasi warna kopi tanpa foto, dibuat untuk mode terang dan gelap.
- Panel kaca buram: blur 12px, tepi terang tipis, highlight di bagian dalam, sudut 20px.
  Blur hanya dipakai di wadah utama dan navigasi (maks 2 permukaan kaca per layar),
  bukan di tiap baris daftar, agar ringan di ponsel. Latar solid dipakai jika
  pengguna memilih `prefers-reduced-transparency`.
- Tombol berbentuk pil. Kartu ber-radius 20px, input `rounded-xl`, badge `rounded-md`.
- Judul halaman besar dengan Manrope lewat `next/font`. Teks isi minimal 14px di ponsel.
- Kontras teks minimal 4.5:1 di kedua mode. Status tidak dibedakan hanya lewat warna.
- Manajer: sidebar kaca yang bisa dilipat, di ponsel menjadi drawer.
- Karyawan: mobile-first, navigasi bawah melayang, tombol absen besar.
- Komponen tetap berbasis shadcn/ui. Mode tema pakai `next-themes`, default ikut sistem.
- Animasi `motion`: transisi halaman fade dan blur, panel muncul berurutan, angka
  menghitung naik, indikator menu bergeser, dan perayaan saat absen berhasil.
  Animasi tidak boleh menunda klik dan menghormati `prefers-reduced-motion`.
- Setiap halaman punya keadaan loading, kosong, dan error.
- Pesan error berbahasa Indonesia. Contoh: `OUT_OF_RADIUS` menjadi “Kamu masih di luar area outlet”.
- Aplikasi bisa dipasang sebagai PWA lewat `app/manifest.ts`.

## 11. Tahapan dan kriteria selesai

| Fase | Pekerjaan | Selesai jika |
| --- | --- | --- |
| 0 | Setup Next.js, shadcn, Supabase, Vercel | Halaman kosong tampil di URL Vercel |
| 1 | Migration, auth, proteksi peran | Tiap peran hanya bisa membuka halamannya |
| 2 | Outlet dan karyawan | Manajer bisa membuat akun yang bisa login |
| 3 | Jadwal shift | Shift bentrok ditolak dan shift malam tampil benar |
| 4 | Absensi GPS | Absen dobel dan lokasi di luar radius ditolak |
| 5 | Dashboard, koreksi, CSV | Absen baru muncul tanpa refresh dan koreksi tercatat |
| 6 | Poles, test, seed, README | Demo bisa dicoba orang lain |

**Test wajib:** lokasi di luar radius, akurasi GPS buruk, absen dobel, shift bentrok, shift lewat tengah malam, batas toleransi 10 dan 11 menit, serta karyawan mencoba membaca data karyawan lain.

## 12. Setup dan deploy

1. Buat project Supabase, lalu jalankan migration.
2. Matikan pendaftaran publik di pengaturan Auth.
3. Buat user manajer pertama lewat dashboard Auth, lalu tambahkan barisnya di `profiles` dengan role `manager` lewat SQL Editor.
4. Generate tipe TypeScript dengan Supabase CLI.
5. Hubungkan repo GitHub ke Vercel dan isi environment variables.

Untuk demo, buat outlet khusus dengan radius 20000000 meter agar bisa dicoba dari mana saja, dan beri keterangan bahwa itu mode demo. Cek juga batas paket gratis: project Supabase gratis bisa dijeda jika lama tidak aktif, dan paket Hobby Vercel hanya untuk pemakaian non-komersial.

## 13. Panduan untuk OpenCode

Simpan dokumen ini sebagai `docs/PRD.md`. Skill antislop sudah terpasang dan installernya biasanya menulis penunjuk di `AGENTS.md`. Tambahkan aturan berikut di bawah isi yang sudah ada, jangan ditimpa.

```markdown
# Aturan proyek
- Baca docs/PRD.md sebelum mengerjakan apa pun.
- Kerjakan satu fase per sesi. Jangan menambah fitur di luar PRD.
- Sebelum menulis kode, jelaskan rencana dan file yang akan diubah.
- Next.js 16: pakai proxy.ts, dan await untuk cookies, params, searchParams.
- Supabase: pakai publishable dan secret key, bukan anon dan service_role key.
- Di server pakai getClaims(), jangan percaya getSession().
- File yang memakai secret key wajib mengimpor "server-only".
- Perubahan database hanya lewat file migration baru.
- Jangan mematikan RLS.
- TypeScript strict, tanpa any. Validasi input dengan zod.
- Teks UI berbahasa Indonesia.
- Pakai skill antislop saat membuat UI, teks, dan komentar kode.
- Absensi hanya memakai GPS. Jangan membuat fitur QR atau kiosk.
- Jalankan lint, typecheck, dan test sebelum menyatakan selesai.
```

