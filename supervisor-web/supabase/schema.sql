-- Jalankan file ini LEBIH DULU di Supabase (SQL Editor), lalu seed.sql.

create table people (
  id serial primary key,
  name text not null unique,
  gender text not null check (gender in ('putra','putri')),
  sort_no int not null,
  is_scored boolean not null default true   -- false = hanya ikut iuran, tidak dinilai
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
