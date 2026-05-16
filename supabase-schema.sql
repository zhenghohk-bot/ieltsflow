-- =============================================
-- IELTSFlow 数据库建表 SQL
-- 在 Supabase SQL Editor 中执行
-- =============================================

-- 1. user_settings
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'minimal' check (theme in ('minimal', 'pixel', 'night')),
  created_at timestamptz not null default now()
);
alter table public.user_settings enable row level security;
create policy "users can manage own settings"
  on public.user_settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. user_profiles
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  exam_date date,
  daily_hours numeric(3,1),
  weak_areas text[] default '{}',
  experience_level text check (experience_level in ('beginner', 'intermediate', 'advanced')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.user_profiles enable row level security;
create policy "users can manage own profile"
  on public.user_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. study_plans
create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_date date not null,
  subject text not null,
  task_description text not null,
  is_completed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.study_plans enable row level security;
create policy "users can manage own plans"
  on public.study_plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. daily_logs
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  plan_id uuid references public.study_plans(id) on delete set null,
  score numeric(3,1),
  duration_minutes integer,
  notes text,
  created_at timestamptz not null default now()
);
alter table public.daily_logs enable row level security;
create policy "users can manage own logs"
  on public.daily_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. wrong_questions
create table if not exists public.wrong_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text,
  question_type text,
  question_content text,
  correct_answer text,
  my_answer text,
  my_note text,
  ai_analysis text,
  screenshot_url text,
  source_label text,
  pending_vocab jsonb default '[]',
  created_at timestamptz not null default now()
);
alter table public.wrong_questions enable row level security;
create policy "users can manage own wrong questions"
  on public.wrong_questions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. writing_records
create table if not exists public.writing_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_type text check (task_type in ('task1', 'task2')),
  question text,
  content text,
  score_tr numeric(3,1),
  score_cc numeric(3,1),
  score_lr numeric(3,1),
  score_gra numeric(3,1),
  ai_feedback text,
  teacher_summary text,
  created_at timestamptz not null default now()
);
alter table public.writing_records enable row level security;
create policy "users can manage own writing records"
  on public.writing_records for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. chat_history
create table if not exists public.chat_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
alter table public.chat_history enable row level security;
create policy "users can manage own chat history"
  on public.chat_history for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================
-- Trigger：注册时自动创建 user_settings 和 user_profiles
-- =============================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.user_settings (user_id) values (new.id);
  insert into public.user_profiles (user_id) values (new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
