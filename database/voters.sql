-- How somebody becomes a voter. Run after schema.sql.
-- They sign in, give their name and proof that they exist. An agent reads it and
-- asks for more or passes it on; a reviewer decides. The decision deletes the proof.
-- What stays is the name (people) and the email address (auth.users).

drop table public.people_private;
drop function public.check_person(uuid, boolean);
drop function public.ask_to_vote(text, text);
alter table public.people drop column verified_by, drop column verified_at, drop column asked_at;

-- Reviewers are the few wizards who may see proofs and applicants.
alter table public.people add column reviewer boolean not null default false check (role = 'wizard' or not reviewer);
create function private.is_reviewer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.people where id = (select auth.uid()) and reviewer)
$$;
create function private.need_reviewer() returns void
language plpgsql stable set search_path = '' as $$
begin
  if not private.is_reviewer() then raise exception 'Only reviewers can do this' using errcode = '42501'; end if;
end $$;
alter policy "verified people are public" on public.people
  using (role <> 'waiting' or id = (select auth.uid()) or (select private.is_reviewer()));
-- Wizards work in teams. They are picked from the voters, so they are verified too.
create function public.make_wizard(person uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_reviewer();
  update public.people p set role = 'wizard' where p.id = make_wizard.person and p.role = 'voter';
  if not found then raise exception 'Only verified people can become integrators'; end if;
end $$;

create table public.reviews (
  id uuid primary key references public.people (id) on delete cascade,
  email text not null,
  about text not null check (char_length(about) <= 1000),
  state text not null default 'draft' check (state in ('draft', 'checking', 'more', 'ready', 'closing')),
  question text,
  note text,
  runs smallint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
-- Applicants see where they stand, but not the agent's note.
grant select (id, about, state, question) on public.reviews to authenticated;
create policy "own review" on public.reviews for select to authenticated using (id = (select auth.uid()));

create function public.ask_to_vote(name text, about text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); mail text;
begin
  select u.email into mail from auth.users u where u.id = me and u.email_confirmed_at is not null;
  if mail is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  insert into public.people (id, name) values (me, btrim(ask_to_vote.name)) on conflict do nothing;
  if found then
    insert into public.reviews (id, email, about) values (me, mail, btrim(ask_to_vote.about));
    return;
  end if;
  update public.reviews r set about = btrim(ask_to_vote.about), updated_at = now()
    where r.id = me and r.state in ('draft', 'more');
  if not found then raise exception 'Your request is already being looked at'; end if;
  update public.people p set name = btrim(ask_to_vote.name) where p.id = me and p.role = 'waiting';
end $$;

-- Reviewers: everything that has been sent in and not decided.
create function public.open_reviews() returns setof public.reviews
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_reviewer();
  return query select * from public.reviews r where r.state <> 'draft' order by r.updated_at;
end $$;

/* The files. Only reviewers can open them, and only the function below deletes them. */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('proofs', 'proofs', false, 3145728, '{image/jpeg,image/png,image/webp,application/pdf}');

create function private.may_upload() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.reviews r where r.id = (select auth.uid()) and r.state in ('draft', 'more'))
    and (select count(*) from storage.objects o
         where o.bucket_id = 'proofs' and o.name like (select auth.uid())::text || '/%') < 5
$$;
create policy "applicants add proofs" on storage.objects for insert to authenticated
  with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = (select auth.uid())::text and private.may_upload());
create policy "reviewers open proofs" on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and (select private.is_reviewer()));

/* Steps of the function in verify-voter/, which runs with the secret key. */
create function public.start_check(person uuid) returns table (name text, about text, question text)
language plpgsql security definer set search_path = '' as $$
begin
  if (select coalesce(sum(r.runs), 0) from public.reviews r where r.updated_at > now() - interval '1 day') >= 100 then
    raise exception 'Too many requests today. Please try again tomorrow.';
  end if;
  update public.reviews r set state = 'checking', runs = r.runs + 1, updated_at = now()
    where r.id = start_check.person and r.state in ('draft', 'more');
  if not found then raise exception 'Your request is already being looked at'; end if;
  return query select p.name, r.about, r.question from public.people p join public.reviews r on r.id = p.id
    where p.id = start_check.person;
end $$;
-- After five rounds a person decides with what there is.
create function public.finish_check(person uuid, ask text, note text) returns void
language sql security definer set search_path = '' as $$
  update public.reviews r set updated_at = now(), note = finish_check.note,
    state = case when finish_check.ask is null or r.runs >= 5 then 'ready' else 'more' end,
    question = case when r.runs >= 5 then null else finish_check.ask end
  where r.id = finish_check.person and r.state = 'checking'
$$;
create function public.close_review(person uuid) returns boolean
language sql security definer set search_path = '' as $$
  with closed as (update public.reviews r set state = 'closing' where r.id = close_review.person and r.state <> 'draft' returning 1)
  select exists (select 1 from closed)
$$;
create function public.approve_person(person uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from storage.objects o where o.bucket_id = 'proofs' and o.name like person::text || '/%') then
    raise exception 'The proof is not deleted yet';
  end if;
  delete from public.reviews r where r.id = person and r.state = 'closing';
  if not found then raise exception 'This person is not waiting for a decision'; end if;
  update public.people p set role = 'voter' where p.id = person and p.role = 'waiting';
end $$;
-- Folders to delete: requests untouched for 30 days, and files without a request.
create function public.stale_proofs() returns table (person text, expired boolean)
language sql stable security definer set search_path = '' as $$
  select r.id::text, true from public.reviews r where r.updated_at < now() - interval '30 days'
  union
  select distinct split_part(o.name, '/', 1), false from storage.objects o
    where o.bucket_id = 'proofs' and not exists (select 1 from public.reviews r where r.id::text = split_part(o.name, '/', 1))
$$;

revoke execute on function public.ask_to_vote, public.open_reviews, public.start_check, public.finish_check,
  public.close_review, public.approve_person, public.stale_proofs, public.make_wizard, private.may_upload, private.is_reviewer, private.need_reviewer from public, anon, authenticated;
grant execute on function public.ask_to_vote, public.open_reviews, public.make_wizard, private.may_upload to authenticated;
grant execute on function private.is_reviewer to anon, authenticated;
grant execute on function public.start_check, public.finish_check, public.close_review, public.approve_person,
  public.stale_proofs to service_role;
