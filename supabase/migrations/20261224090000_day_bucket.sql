create table public.bucket_days (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  blocks jsonb not null default '[]'::jsonb check (jsonb_typeof(blocks) = 'array' and pg_column_size(blocks) < 100000),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
create table public.bucket_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  acts jsonb check (acts is null or jsonb_typeof(acts) = 'array'),
  ideal jsonb check (ideal is null or jsonb_typeof(ideal) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.bucket_days enable row level security;
alter table public.bucket_settings enable row level security;
revoke all on public.bucket_days, public.bucket_settings from anon;
grant select, insert, update, delete on public.bucket_days, public.bucket_settings to authenticated;
create policy "own days" on public.bucket_days for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own settings" on public.bucket_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
