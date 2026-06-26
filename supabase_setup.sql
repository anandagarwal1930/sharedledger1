-- ============================================================
--  SharedLedger — Supabase Database Setup
--  Run this once in the Supabase SQL Editor
--  Dashboard → SQL Editor → New Query → paste → Run
-- ============================================================

-- People table
create table if not exists public.people (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

-- Transactions table
create table if not exists public.transactions (
  id         uuid primary key default gen_random_uuid(),
  type       text not null check (type in ('income', 'expense')),
  person     text not null,
  category   text not null,
  amount     numeric(12, 2) not null check (amount > 0),
  date       date not null,
  note       text default '',
  created_at timestamptz not null default now()
);

-- Indexes for faster queries
create index if not exists tx_person_idx on public.transactions(person);
create index if not exists tx_type_idx   on public.transactions(type);
create index if not exists tx_date_idx   on public.transactions(date);

-- Enable Row Level Security (open access via anon key)
alter table public.people       enable row level security;
alter table public.transactions enable row level security;

-- Allow all operations via the anon key (shared ledger — no auth)
create policy "allow_all_people"       on public.people       for all using (true) with check (true);
create policy "allow_all_transactions" on public.transactions for all using (true) with check (true);

-- Done!
select 'SharedLedger database ready ✓' as status;
