-- Jalankan file ini LEBIH DULU (instalasi baru), lalu seed.sql.
-- (Database lama yang sudah berjalan: cukup jalankan migration_v2.sql.)

create table people (
  id serial primary key,
  name text not null unique,
  gender text not null check (gender in ('putra','putri')),
  sort_no int not null,
  is_scored boolean not null default true,  -- false = hanya ikut iuran, tidak dinilai
  is_active boolean not null default true   -- false = disembunyikan dari tampilan (data tetap tersimpan)
);

create table scores (
  person_id int not null references people(id) on delete cascade,
  month text not null,                      -- format 'YYYY-MM'
  p1 numeric(5,2) check (p1 between 0 and 100),
  p2 numeric(5,2) check (p2 between 0 and 100),
  p3 numeric(5,2) check (p3 between 0 and 100),
  p4 numeric(5,2) check (p4 between 0 and 100),
  p5 numeric(5,2) check (p5 between 0 and 100),
  updated_by text,
  updated_at timestamptz,
  primary key (person_id, month)
);

create table dues (
  person_id int not null references people(id) on delete cascade,
  month text not null,
  amount numeric,                           -- besar iuran bulan itu
  is_free boolean not null default false,   -- FREE (dibebaskan)
  paid_amount numeric,                      -- kolom "Lunas"
  paid_date date,                           -- kolom "Tgl"
  updated_by text,
  updated_at timestamptz,
  primary key (person_id, month)
);

create table admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null
);

create table audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  editor text not null,
  table_name text not null,
  person_name text,
  month text,
  field text not null,
  old_value text,
  new_value text
);
create index on audit_log (at desc);

-- Fungsi bantu ---------------------------------------------------------------
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;

create function public.editor_name() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select name from admins where user_id = auth.uid()),
                  auth.jwt() ->> 'email', 'sistem')
$$;

-- Cap siapa & kapan terakhir mengubah baris ----------------------------------
create function public.stamp_row() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_by := editor_name();
  new.updated_at := now();
  return new;
end $$;

-- Riwayat perubahan: satu baris log per kolom yang berubah -------------------
create function public.log_changes() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  k text; o jsonb := '{}'; n jsonb := '{}'; pname text;
begin
  if tg_op <> 'INSERT' then o := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new); end if;
  select name into pname from people
   where id = coalesce((n->>'person_id')::int, (o->>'person_id')::int);
  for k in select jsonb_object_keys(n || o) loop
    continue when k in ('person_id','month','updated_by','updated_at');
    continue when tg_op = 'INSERT' and k = 'is_free' and n->>k = 'false';
    if coalesce(o->>k,'') <> coalesce(n->>k,'') then
      insert into audit_log(editor, table_name, person_name, month, field, old_value, new_value)
      values (editor_name(), tg_table_name, pname,
              coalesce(n->>'month', o->>'month'), k, o->>k, n->>k);
    end if;
  end loop;
  return null;
end $$;

create trigger scores_stamp before insert or update on scores
  for each row execute function stamp_row();
create trigger dues_stamp before insert or update on dues
  for each row execute function stamp_row();
create trigger scores_log after insert or update or delete on scores
  for each row execute function log_changes();
create trigger dues_log after insert or update or delete on dues
  for each row execute function log_changes();

-- Hak akses: semua orang boleh LIHAT, hanya admin boleh UBAH ------------------
alter table people enable row level security;
alter table scores enable row level security;
alter table dues enable row level security;
alter table admins enable row level security;
alter table audit_log enable row level security;

create policy "baca semua" on people for select using (true);
create policy "baca semua" on scores for select using (true);
create policy "baca semua" on dues   for select using (true);
create policy "admin ubah" on people for all using (is_admin()) with check (is_admin());
create policy "admin ubah" on scores for all using (is_admin()) with check (is_admin());
create policy "admin ubah" on dues   for all using (is_admin()) with check (is_admin());

create policy "cek diri sendiri" on admins for select using (user_id = auth.uid());
create policy "admin lihat riwayat" on audit_log for select using (is_admin());
-- audit_log tidak punya policy tulis: hanya trigger yang bisa mengisi.

-- Fitur admin v2 -----------------------------------------------------------

create table if not exists indicators (
  point int primary key check (point between 1 and 5),
  aspect text not null,
  short text not null,
  description text not null
);
create table if not exists months (
  key text primary key check (key ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  has_scores boolean not null default true,
  has_dues boolean not null default true
);
create table if not exists settings (
  key text primary key,
  value text not null
);

insert into indicators(point, aspect, short, description) values
  (1,'Keaktifan','Keaktifan','Menghadiri setiap agenda Kosbaik'),
  (2,'Komunikasi','Komunikasi','Menjaga komunikasi baik dengan sesama supervisor, pengurus, dan penghuni'),
  (3,'Problem Solving','Solusi','Kemampuan memberikan solusi saat ada kendala di kos, menenangkan/memberikan pengertian kepada penghuni jika ada permasalahan/kerusakan pada fasilitas kos yang sulit ditangani'),
  (4,'Disiplin dan Tanggung Jawab','Disiplin','Datang tepat waktu ketika ada agenda Kosbaik, memastikan tata tertib di kos tetap terlaksana dengan baik, menjaga kebersihan kos'),
  (5,'Kreativitas dan Inovasi','Inovasi','Memiliki ide-ide untuk pengembangan Kosbaik dan kos yang diamanahi')
on conflict (point) do nothing;

insert into months(key, has_scores, has_dues)
select to_char(d,'YYYY-MM'), true, d >= date '2026-10-01'
from generate_series(date '2026-08-01', date '2027-07-01', interval '1 month') d
on conflict (key) do nothing;

insert into settings(key, value) values
  ('period_label','2026-2027'),
  ('default_amount','75000'),
  ('purposes', E'Listrik SPV\nAgenda Utama SPV')
on conflict (key) do nothing;

-- Riwayat perubahan: sekarang juga mencatat supervisor, poin, bulan, dan pengaturan
create or replace function public.log_changes() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  k text; o jsonb := '{}'; n jsonb := '{}'; pname text; mon text;
begin
  if tg_op <> 'INSERT' then o := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new); end if;

  if tg_table_name in ('scores','dues') then
    select name into pname from people
     where id = coalesce((n->>'person_id')::int, (o->>'person_id')::int);
    mon := coalesce(n->>'month', o->>'month');
    for k in select jsonb_object_keys(n || o) loop
      continue when k in ('person_id','month','updated_by','updated_at');
      continue when tg_op = 'INSERT' and k = 'is_free' and n->>k = 'false';
      if coalesce(o->>k,'') <> coalesce(n->>k,'') then
        insert into audit_log(editor, table_name, person_name, month, field, old_value, new_value)
        values (editor_name(), tg_table_name, pname, mon, k, o->>k, n->>k);
      end if;
    end loop;
  else
    pname := case tg_table_name
      when 'people' then coalesce(n->>'name', o->>'name')
      when 'indicators' then 'Poin ' || coalesce(n->>'point', o->>'point')
      else coalesce(n->>'key', o->>'key') end;
    if tg_op = 'INSERT' then
      insert into audit_log(editor, table_name, person_name, field, new_value)
      values (editor_name(), tg_table_name, pname, 'dibuat', pname);
    elsif tg_op = 'DELETE' then
      insert into audit_log(editor, table_name, person_name, field, old_value)
      values (editor_name(), tg_table_name, pname, 'dihapus', pname);
    else
      for k in select jsonb_object_keys(n) loop
        continue when k in ('id','point','key');
        if coalesce(o->>k,'') <> coalesce(n->>k,'') then
          insert into audit_log(editor, table_name, person_name, field, old_value, new_value)
          values (editor_name(), tg_table_name, pname, k, o->>k, n->>k);
        end if;
      end loop;
    end if;
  end if;
  return null;
end $$;

drop trigger if exists people_log on people;
create trigger people_log after insert or update or delete on people for each row execute function log_changes();
drop trigger if exists indicators_log on indicators;
create trigger indicators_log after insert or update or delete on indicators for each row execute function log_changes();
drop trigger if exists months_log on months;
create trigger months_log after insert or update or delete on months for each row execute function log_changes();
drop trigger if exists settings_log on settings;
create trigger settings_log after insert or update or delete on settings for each row execute function log_changes();

alter table indicators enable row level security;
alter table months enable row level security;
alter table settings enable row level security;
drop policy if exists "baca semua" on indicators; create policy "baca semua" on indicators for select using (true);
drop policy if exists "baca semua" on months;     create policy "baca semua" on months     for select using (true);
drop policy if exists "baca semua" on settings;   create policy "baca semua" on settings   for select using (true);
drop policy if exists "admin ubah" on indicators; create policy "admin ubah" on indicators for all using (is_admin()) with check (is_admin());
drop policy if exists "admin ubah" on months;     create policy "admin ubah" on months     for all using (is_admin()) with check (is_admin());
drop policy if exists "admin ubah" on settings;   create policy "admin ubah" on settings   for all using (is_admin()) with check (is_admin());

grant usage on schema public to anon, authenticated;
grant select on indicators, months, settings to anon, authenticated;
grant insert, update, delete on indicators, months, settings to authenticated;
grant usage on all sequences in schema public to authenticated;

-- Fitur v3: tanda juara / kuning / merah -------------------------------------
alter table scores add column if not exists mark text
  check (mark in ('juara1','juara2','juara3','kuning','merah'));

-- satu orang per juara per bulan (juara 1 tidak boleh dobel)
create unique index if not exists scores_juara_unique on scores (month, mark)
  where mark in ('juara1','juara2','juara3');

alter table settings disable trigger user;
insert into settings(key, value) values
  ('flag_yellow_label','Perlu perhatian'),
  ('flag_red_label','Kurang aktif')
on conflict (key) do nothing;
alter table settings enable trigger user;

