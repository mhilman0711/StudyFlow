create table if not exists public.studyflow_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.studyflow_data enable row level security;

drop policy if exists "Users can read own study data" on public.studyflow_data;
create policy "Users can read own study data"
on public.studyflow_data for select
using (auth.uid() = user_id);

drop policy if exists "Users can insert own study data" on public.studyflow_data;
create policy "Users can insert own study data"
on public.studyflow_data for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own study data" on public.studyflow_data;
create policy "Users can update own study data"
on public.studyflow_data for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own study data" on public.studyflow_data;
create policy "Users can delete own study data"
on public.studyflow_data for delete
using (auth.uid() = user_id);

grant select, insert, update, delete on public.studyflow_data to authenticated;
