-- ============================================================
-- LAST — Supabase Schema v2 (passend zu components/App.jsx)
-- Im Supabase SQL Editor ausführen.
-- ============================================================
create extension if not exists "pgcrypto";

create table profiles (
  id           uuid primary key references auth.users on delete cascade,
  display_name text,
  rest_default int not null default 90,
  bar_weight   numeric(5,2) not null default 20,
  created_at   timestamptz not null default now()
);

-- owner = null  -> globale Bibliothek (Seed-Daten aus EXERCISES)
-- owner gesetzt -> eigene Übung des Nutzers
create table exercises (
  id         uuid primary key default gen_random_uuid(),
  owner      uuid references auth.users on delete cascade,
  slug       text not null,
  name       text not null,
  equipment  text not null check (equipment in ('barbell','dumbbell','machine','cable','bodyweight','kettlebell','band','none')),
  category   text not null check (category in ('compound','isolation','mobility','stretch')),
  metric     text not null default 'weight_reps' check (metric in ('weight_reps','reps','duration')),
  increment  numeric(5,2) not null default 2.5,
  primary_muscles   text[] not null default '{}',
  secondary_muscles text[] not null default '{}',
  steps      text[] not null default '{}',
  tips       text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (owner, slug)
);
create index on exercises (owner);
create index on exercises using gin (primary_muscles);

create table routines (
  id         uuid primary key default gen_random_uuid(),
  owner      uuid not null references auth.users on delete cascade,
  name       text not null,
  note       text,
  position   int not null default 0,
  created_at timestamptz not null default now()
);

create table routine_items (
  id           uuid primary key default gen_random_uuid(),
  routine_id   uuid not null references routines on delete cascade,
  exercise_id  uuid not null references exercises on delete restrict,
  position     int not null,
  target_sets  int not null default 3,
  target_value int not null default 10,   -- Wiederholungen ODER Sekunden, je nach exercise.metric
  rest_seconds int
);
create index on routine_items (routine_id, position);

create table sessions (
  id         uuid primary key default gen_random_uuid(),
  owner      uuid not null references auth.users on delete cascade,
  routine_id uuid references routines on delete set null,
  name       text not null,
  started_at timestamptz not null default now(),
  ended_at   timestamptz
);
create index on sessions (owner, started_at desc);

create table session_sets (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references sessions on delete cascade,
  exercise_id  uuid not null references exercises on delete restrict,
  ex_position  int not null,
  set_index    int not null,
  weight       numeric(6,2) not null default 0,
  value        int not null default 0,     -- Wiederholungen ODER Sekunden
  completed    boolean not null default false,
  completed_at timestamptz,
  unique (session_id, ex_position, set_index)
);
create index on session_sets (session_id);
create index on session_sets (exercise_id, completed_at desc);

-- PRs als View — entspricht derivePRs() im Frontend
create view personal_records as
select
  s.owner, ss.exercise_id,
  max(ss.weight) as top_weight,
  max(ss.weight * ss.value) as top_volume,
  count(*) as set_count
from session_sets ss
join sessions s on s.id = ss.session_id
where ss.completed
group by s.owner, ss.exercise_id;

alter table profiles enable row level security;
alter table exercises enable row level security;
alter table routines enable row level security;
alter table routine_items enable row level security;
alter table sessions enable row level security;
alter table session_sets enable row level security;

create policy "eigenes Profil" on profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "Bibliothek lesen" on exercises for select using (owner is null or owner = auth.uid());
create policy "eigene Übungen schreiben" on exercises for all using (owner = auth.uid()) with check (owner = auth.uid());
create policy "eigene Routinen" on routines for all using (owner = auth.uid()) with check (owner = auth.uid());
create policy "eigene Routine-Einträge" on routine_items for all
  using (exists (select 1 from routines r where r.id = routine_id and r.owner = auth.uid()))
  with check (exists (select 1 from routines r where r.id = routine_id and r.owner = auth.uid()));
create policy "eigene Sessions" on sessions for all using (owner = auth.uid()) with check (owner = auth.uid());
create policy "eigene Sätze" on session_sets for all
  using (exists (select 1 from sessions s where s.id = session_id and s.owner = auth.uid()))
  with check (exists (select 1 from sessions s where s.id = session_id and s.owner = auth.uid()));

create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name) values (new.id, new.raw_user_meta_data->>'name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
