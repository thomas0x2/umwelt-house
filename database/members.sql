-- People who sign up with the city they live in, so that what they post counts
-- towards an invitation. This is not the voter check in voters.sql, which stays
-- separate. Run after voters.sql and solutions.sql.
create table public.members (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 60),
  city text not null check (char_length(btrim(city)) between 1 and 80),
  joined_at timestamptz not null default now()
);
-- Marked by a reviewer. Nobody else sees it, not even the person.
create table public.candidates (
  member uuid primary key references public.members (id) on delete cascade,
  marked_at timestamptz not null default now()
);
alter table public.members enable row level security;
alter table public.candidates enable row level security;
create policy "members see themselves" on public.members for select to authenticated using (id = (select auth.uid()));
revoke all on public.members, public.candidates from anon, authenticated;
grant select on public.members to authenticated;

-- A better question counts on its own, without an answer.
alter table public.solutions alter column body drop not null;
-- Who posted it: a member, or somebody who left an email address. Reviewers only.
alter table public.solution_contacts alter column email drop not null;
alter table public.solution_contacts add column member uuid references public.members (id) on delete cascade;
alter table public.solution_contacts add check (email is not null or member is not null);
create index on public.solution_contacts (member);
drop policy "wizards read solution contacts" on public.solution_contacts;
create policy "reviewers read solution contacts" on public.solution_contacts for select to authenticated
  using ((select private.is_reviewer()));

-- Signed in: sign up, or change name and city.
create function public.sign_up(name text, city text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null) then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  insert into public.members (id, name, city) values (auth.uid(), btrim(sign_up.name), btrim(sign_up.city))
    on conflict (id) do update set name = excluded.name, city = excluded.city;
end $$;

-- Members post under their own name. Everybody else can still post without an account.
create or replace function public.send_solution(problem uuid, asked text, body text default null, sender text default null, email text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare made uuid; me public.members;
begin
  if (select count(*) from public.solutions s where s.sent_at > now() - interval '1 hour') >= 40 then
    raise exception 'Too many answers at once. Please try again in an hour.';
  end if;
  if not exists (select 1 from public.problems p where p.id = send_solution.problem and p.status in ('open', 'taken')) then
    raise exception 'This question is not open for answers';
  end if;
  select * into me from public.members m where m.id = auth.uid();
  insert into public.solutions (problem, asked, body, sender)
    values (send_solution.problem, btrim(send_solution.asked), nullif(btrim(send_solution.body), ''),
      coalesce(me.name, nullif(btrim(send_solution.sender), ''))) returning id into made;
  if me.id is not null then
    insert into public.solution_contacts (solution, member) values (made, me.id);
  elsif nullif(btrim(send_solution.email), '') is not null then
    insert into public.solution_contacts (solution, email) values (made, btrim(send_solution.email));
  end if;
end $$;

-- Reviewers: everyone who signed up, and who could become a wizard.
create function public.list_members() returns table (id uuid, name text, city text, email text, joined_at timestamptz, candidate boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_reviewer();
  return query select m.id, m.name, m.city, u.email::text, m.joined_at, c.member is not null
    from public.members m join auth.users u on u.id = m.id left join public.candidates c on c.member = m.id
    order by m.joined_at, m.id;
end $$;
create function public.mark_candidate(member uuid, is_candidate boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_reviewer();
  if is_candidate then
    insert into public.candidates (member) values (mark_candidate.member) on conflict do nothing;
  else
    delete from public.candidates c where c.member = mark_candidate.member;
  end if;
end $$;

revoke execute on function public.sign_up, public.list_members, public.mark_candidate from public, anon, authenticated;
grant execute on function public.sign_up, public.list_members, public.mark_candidate to authenticated;
