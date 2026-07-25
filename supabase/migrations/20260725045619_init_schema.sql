-- Bugsy schema: problems, submissions, error diagnoses, and per-user scores.

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, holds the two tracked scores.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  solving_score integer not null default 0,
  debugging_score integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are viewable by owner"
  on public.profiles for select
  using (auth.uid() = id);

-- Recent Supabase CLI versions no longer auto-expose new tables to the
-- PostgREST roles, so table-level grants are required in addition to RLS
-- policies -- without this every request gets a blanket "permission denied"
-- regardless of the policies above. Only SELECT is granted here on purpose:
-- inserts/updates happen via SECURITY DEFINER trigger functions owned by the
-- migration role, which bypass grants (and RLS) for the table owner.
grant select on public.profiles to authenticated;

-- No update/insert/delete policies for regular users: profile rows are
-- created by the handle_new_user trigger and scores are only ever changed
-- by the SECURITY DEFINER trigger functions below, which run as the table
-- owner and bypass RLS. This stops a client from PATCHing their own score.

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, split_part(new.email, '@', 1));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- problems: static-ish practice problems, readable by anyone signed in.
-- ---------------------------------------------------------------------------
create table public.problems (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  points integer not null default 10,
  languages jsonb not null default '["javascript"]'::jsonb,
  starter_code jsonb not null default '{}'::jsonb,
  test_cases jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.problems enable row level security;

create policy "problems are viewable by authenticated users"
  on public.problems for select
  to authenticated
  using (true);

grant select on public.problems to authenticated;

-- ---------------------------------------------------------------------------
-- submissions: one row per run/submit attempt.
-- ---------------------------------------------------------------------------
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  problem_id uuid not null references public.problems (id) on delete cascade,
  language text not null,
  code text not null,
  status text not null check (status in ('passed', 'failed', 'error')),
  passed_count integer not null default 0,
  total_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.submissions enable row level security;

create policy "users can view own submissions"
  on public.submissions for select
  using (auth.uid() = user_id);

create policy "users can insert own submissions"
  on public.submissions for insert
  with check (auth.uid() = user_id);

grant select, insert on public.submissions to authenticated;

create index submissions_user_id_idx on public.submissions (user_id, created_at desc);
create index submissions_problem_id_idx on public.submissions (problem_id);

-- Award solving_score once per problem, the first time a user passes it.
create function public.handle_submission_scored()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  already_solved boolean;
  problem_points integer;
begin
  if new.status = 'passed' then
    select exists (
      select 1 from public.submissions
      where user_id = new.user_id
        and problem_id = new.problem_id
        and status = 'passed'
        and id <> new.id
    ) into already_solved;

    if not already_solved then
      select points into problem_points from public.problems where id = new.problem_id;

      update public.profiles
      set solving_score = solving_score + coalesce(problem_points, 10)
      where id = new.user_id;
    end if;
  end if;

  return new;
end;
$$;

create trigger on_submission_scored
  after insert on public.submissions
  for each row execute procedure public.handle_submission_scored();

-- ---------------------------------------------------------------------------
-- error_diagnoses: student's explanation of a failing submission, graded by
-- the local LLM. The real stderr is only revealed to the client after this
-- row exists (enforced in the API route, not by RLS, since the student is
-- always allowed to eventually read their own submission's error).
-- ---------------------------------------------------------------------------
create table public.error_diagnoses (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  actual_error text not null,
  student_explanation text not null,
  ai_feedback text not null,
  accuracy_score integer not null check (accuracy_score between 0 and 100),
  points_awarded integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.error_diagnoses enable row level security;

create policy "users can view own diagnoses"
  on public.error_diagnoses for select
  using (auth.uid() = user_id);

create policy "users can insert own diagnoses"
  on public.error_diagnoses for insert
  with check (auth.uid() = user_id);

grant select, insert on public.error_diagnoses to authenticated;

create index error_diagnoses_submission_id_idx on public.error_diagnoses (submission_id);
create index error_diagnoses_user_id_idx on public.error_diagnoses (user_id, created_at desc);

create function public.handle_diagnosis_scored()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set debugging_score = debugging_score + new.points_awarded
  where id = new.user_id;

  return new;
end;
$$;

create trigger on_diagnosis_scored
  after insert on public.error_diagnoses
  for each row execute procedure public.handle_diagnosis_scored();
