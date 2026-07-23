-- Ejecutar en el SQL Editor de Supabase
create table if not exists public.expenses (
  id uuid primary key,
  sync_id text not null,
  amount numeric not null,
  description text not null,
  category text not null,
  date text not null,
  created_at timestamptz not null default now()
);

create index if not exists expenses_sync_id_idx on public.expenses (sync_id);

alter table public.expenses enable row level security;

create policy "acceso por sync_id" on public.expenses
  for all using (true) with check (true);
