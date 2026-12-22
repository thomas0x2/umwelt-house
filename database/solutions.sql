-- Solutions that anyone can post to a problem on the board. Run after schema.sql.
create table public.solutions (
  id uuid primary key default gen_random_uuid(),
  problem uuid not null references public.problems (id) on delete cascade,
  asked text not null check (char_length(btrim(asked)) between 1 and 160), -- the better question it answers
  body text not null check (char_length(btrim(body)) between 1 and 3000),
  sender text check (char_length(sender) <= 60),
  checked boolean not null default false,
  sent_at timestamptz not null default now()
);
create index on public.solutions (problem);
create index on public.solutions (sent_at);
-- The sender's email, for an invitation. Wizards only.
create table public.solution_contacts (
  solution uuid primary key references public.solutions (id) on delete cascade,
  email text not null check (char_length(email) <= 120)
);

alter table public.solutions enable row level security;
alter table public.solution_contacts enable row level security;
create policy "checked solutions are public" on public.solutions for select
  using (checked or (select private.is_wizard()));
create policy "wizards read solution contacts" on public.solution_contacts for select to authenticated
  using ((select private.is_wizard()));
revoke all on public.solutions, public.solution_contacts from anon, authenticated;
grant select on public.solutions to anon, authenticated;
grant select on public.solution_contacts to authenticated;

-- Anyone: post a solution. It waits until a wizard has checked it.
create function public.send_solution(problem uuid, asked text, body text, sender text default null, email text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare made uuid;
begin
  if (select count(*) from public.solutions s where s.sent_at > now() - interval '1 hour') >= 40 then
    raise exception 'Too many answers at once. Please try again in an hour.';
  end if;
  if not exists (select 1 from public.problems p where p.id = send_solution.problem and p.status in ('open', 'taken')) then
    raise exception 'This question is not open for answers';
  end if;
  insert into public.solutions (problem, asked, body, sender)
    values (send_solution.problem, btrim(send_solution.asked), btrim(send_solution.body), nullif(btrim(send_solution.sender), '')) returning id into made;
  if nullif(btrim(send_solution.email), '') is not null then
    insert into public.solution_contacts values (made, btrim(send_solution.email));
  end if;
end $$;

-- Wizards: put a solution on the board, or delete it with its email.
create function public.check_solution(solution uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_wizard();
  if accept then
    update public.solutions s set checked = true where s.id = check_solution.solution and not s.checked;
  else
    delete from public.solutions s where s.id = check_solution.solution and not s.checked;
  end if;
  if not found then raise exception 'This answer is not waiting for a check'; end if;
end $$;

revoke execute on function public.send_solution, public.check_solution from public, anon, authenticated;
grant execute on function public.send_solution to anon, authenticated;
grant execute on function public.check_solution to authenticated;
