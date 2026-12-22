-- The problem board. Reading goes through row level security; every change goes
-- through one of the functions below, which check who is asking.

create table public.teams (
  id smallint primary key,
  name text not null unique
);

-- One row for each person who asked to vote. Only verified people are public.
create table public.people (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 3 and 80),
  role text not null default 'waiting' check (role in ('waiting', 'voter', 'wizard')),
  team smallint references public.teams (id),
  asked_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by uuid references public.people (id) on delete set null,
  check (role <> 'waiting' or team is null)
);
-- How somebody shows that they exist. Wizards only.
create table public.people_private (
  id uuid primary key references public.people (id) on delete cascade,
  email text not null,
  proof text not null check (char_length(btrim(proof)) between 1 and 200)
);

create table public.problems (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  body text not null check (char_length(btrim(body)) between 1 and 1500),
  sender text check (char_length(sender) <= 60),
  status text not null default 'waiting' check (status in ('waiting', 'open', 'taken', 'done')),
  team smallint references public.teams (id),
  asked text check (char_length(btrim(asked)) between 1 and 160), -- how the team asks it
  sent_at timestamptz not null default now(),
  check ((status in ('taken', 'done')) = (team is not null)),
  check ((team is null) = (asked is null))
);
create unique index one_problem_per_team on public.problems (team) where status = 'taken';
create index on public.problems (sent_at);
-- The sender's email. Wizards only.
create table public.problem_contacts (
  problem uuid primary key references public.problems (id) on delete cascade,
  email text not null check (char_length(email) <= 120)
);

create table public.votes (
  problem uuid not null references public.problems (id) on delete cascade,
  person uuid not null references public.people (id) on delete cascade,
  way smallint not null check (way in (-1, 1)),
  voted_at timestamptz not null default now(),
  primary key (problem, person)
);
create index on public.votes (person);

create table public.progress (
  problem uuid not null references public.problems (id) on delete cascade,
  week smallint not null check (week > 0),
  team smallint not null references public.teams (id),
  body text not null check (char_length(btrim(body)) between 1 and 1500),
  is_result boolean not null default false,
  published_at timestamptz not null default now(),
  primary key (problem, week)
);
create index on public.progress (team);
create index on public.people (team);
create index on public.people (verified_by);

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create function private.is_wizard() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.people where id = (select auth.uid()) and role = 'wizard')
$$;
create function private.need_wizard() returns void
language plpgsql stable set search_path = '' as $$
begin
  if not private.is_wizard() then raise exception 'Only integrators can do this' using errcode = '42501'; end if;
end $$;
-- The caller's team, for the steps that a team takes.
create function private.my_team() returns smallint
language plpgsql stable security definer set search_path = '' as $$
declare mine smallint;
begin
  perform private.need_wizard();
  select team into mine from public.people where id = (select auth.uid());
  if mine is null then raise exception 'You are not in a team yet' using errcode = '42501'; end if;
  return mine;
end $$;

alter table public.teams enable row level security;
alter table public.people enable row level security;
alter table public.people_private enable row level security;
alter table public.problems enable row level security;
alter table public.problem_contacts enable row level security;
alter table public.votes enable row level security;
alter table public.progress enable row level security;

create policy "everyone reads teams" on public.teams for select using (true);
create policy "verified people are public" on public.people for select
  using (role <> 'waiting' or id = (select auth.uid()) or (select private.is_wizard()));
create policy "wizards read proofs" on public.people_private for select to authenticated using ((select private.is_wizard()));
create policy "checked problems are public" on public.problems for select
  using (status <> 'waiting' or (select private.is_wizard()));
create policy "wizards read contacts" on public.problem_contacts for select to authenticated using ((select private.is_wizard()));
create policy "votes are public" on public.votes for select using (true);
create policy "progress is public" on public.progress for select using (true);

-- Tables can only be read. New Supabase tables may otherwise be writable by default.
revoke all on public.teams, public.people, public.people_private, public.problems,
  public.problem_contacts, public.votes, public.progress from anon, authenticated;
grant select on public.teams, public.people, public.problems, public.votes, public.progress to anon, authenticated;
grant select on public.people_private, public.problem_contacts to authenticated;

-- Anyone: send in a problem. It waits until a wizard has checked it.
create function public.send_problem(title text, body text, sender text default null, email text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare made uuid;
begin
  if (select count(*) from public.problems p where p.sent_at > now() - interval '1 hour') >= 40 then
    raise exception 'Too many questions at once. Please try again in an hour.';
  end if;
  insert into public.problems (title, body, sender)
    values (btrim(send_problem.title), btrim(send_problem.body), nullif(btrim(send_problem.sender), '')) returning id into made;
  if nullif(btrim(send_problem.email), '') is not null then
    insert into public.problem_contacts values (made, btrim(send_problem.email));
  end if;
end $$;

-- Signed in: ask to become a voter.
create function public.ask_to_vote(name text, proof text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); mail text;
begin
  select u.email into mail from auth.users u where u.id = me and u.email_confirmed_at is not null;
  if mail is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  insert into public.people (id, name) values (me, btrim(ask_to_vote.name));
  insert into public.people_private values (me, mail, btrim(ask_to_vote.proof));
end $$;

-- Verified people: vote for (1), against (-1) or take the vote back (0).
create function public.vote(problem uuid, way int) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.people p where p.id = me and p.role in ('voter', 'wizard')) then
    raise exception 'Only verified people can vote' using errcode = '42501';
  end if;
  perform 1 from public.problems p where p.id = vote.problem and p.status = 'open' for share;
  if not found then raise exception 'This question is not open for votes'; end if;
  if vote.way = 0 then
    delete from public.votes v where v.problem = vote.problem and v.person = me;
  else
    insert into public.votes (problem, person, way) values (vote.problem, me, vote.way)
      on conflict on constraint votes_pkey do update set way = excluded.way, voted_at = now();
  end if;
end $$;

-- Wizards: check people and problems.
create function public.check_person(person uuid, is_real boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_wizard();
  if is_real then
    update public.people p set role = 'voter', verified_at = now(), verified_by = auth.uid()
      where p.id = check_person.person and p.role = 'waiting';
  else
    delete from public.people p where p.id = check_person.person and p.role = 'waiting';
  end if;
  if not found then raise exception 'This person is not waiting for a check'; end if;
end $$;
create function public.check_problem(problem uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_wizard();
  if accept then
    update public.problems p set status = 'open' where p.id = check_problem.problem and p.status = 'waiting';
  else
    delete from public.problems p where p.id = check_problem.problem and p.status = 'waiting';
  end if;
  if not found then raise exception 'This question is not waiting for a check'; end if;
end $$;

-- Wizards: choose a problem, put it back, publish the week. Whoever works on a
-- question first says how they would ask it.
create function public.take_problem(problem uuid, asked text) returns void
language plpgsql security definer set search_path = '' as $$
declare mine smallint := private.my_team();
begin
  update public.problems p set status = 'taken', team = mine, asked = btrim(take_problem.asked) where p.id = take_problem.problem and p.status = 'open';
  if not found then raise exception 'This question is not open'; end if;
exception when unique_violation then
  raise exception 'Your team is already working on a question';
end $$;
create function public.put_back(problem uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare mine smallint := private.my_team();
begin
  update public.problems p set status = 'open', team = null, asked = null
    where p.id = put_back.problem and p.status = 'taken' and p.team = mine;
  if not found then raise exception 'Your team is not working on this question'; end if;
end $$;
create function public.publish_progress(problem uuid, body text, is_result boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare mine smallint := private.my_team();
begin
  perform 1 from public.problems p where p.id = publish_progress.problem and p.status = 'taken' and p.team = mine for update;
  if not found then raise exception 'Your team is not working on this question'; end if;
  insert into public.progress (problem, week, team, body, is_result)
    select publish_progress.problem, coalesce(max(g.week), 0) + 1, mine, btrim(publish_progress.body), publish_progress.is_result
    from public.progress g where g.problem = publish_progress.problem;
  if publish_progress.is_result then
    update public.problems p set status = 'done' where p.id = publish_progress.problem;
  end if;
end $$;

-- Wizards: teams mix every week, so each wizard says which one they are in.
create function public.join_team(team int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_wizard();
  update public.people p set team = join_team.team where p.id = auth.uid();
end $$;

revoke execute on all functions in schema private from public;
grant execute on function private.is_wizard() to anon, authenticated;
revoke execute on function public.send_problem, public.ask_to_vote, public.vote, public.check_person,
  public.check_problem, public.take_problem, public.put_back, public.publish_progress, public.join_team from public, anon, authenticated;
grant execute on function public.send_problem to anon, authenticated;
grant execute on function public.ask_to_vote, public.vote, public.check_person, public.check_problem,
  public.take_problem, public.put_back, public.publish_progress, public.join_team to authenticated;

insert into public.teams values (1, 'I'), (2, 'II'), (3, 'III');
