-- Email addresses for the newsletter, sent in from the homepage. Nobody can read them
-- through the website, and the page never learns whether an address is already here.
-- Nothing is sent yet. Before the first letter goes out, a mail service has to send each
-- address a link holding its token; opening it sets confirmed_at. Letters go only to rows
-- with confirmed_at set and left_at empty, and each has a link that sets left_at.
create table public.newsletter (
  id uuid primary key default gen_random_uuid(),
  asked_at timestamptz not null default now(),
  email text not null unique check (char_length(email) <= 120 and email = lower(email)
    and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  token uuid not null unique default gen_random_uuid(),
  confirmed_at timestamptz,
  left_at timestamptz
);
create index on public.newsletter (asked_at);
comment on column public.newsletter.token is 'For the links that confirm and unsubscribe. Goes to this address only';
comment on column public.newsletter.confirmed_at is 'Empty until the owner of the address has confirmed it';
comment on column public.newsletter.left_at is 'When the person unsubscribed';

-- No policies and no rights: only the function below can add a row.
alter table public.newsletter enable row level security;
revoke all on public.newsletter from anon, authenticated;

-- "website" is a field that people don't see. Programs that fill in every field give
-- themselves away with it, and are told that all went well.
create function public.join_newsletter(address text, website text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if website <> '' then
    return;
  end if;
  if (select count(*) from public.newsletter n where n.asked_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many people at once. Please try again in an hour.';
  end if;
  -- An address that is already here changes nothing. One that had left has to confirm again.
  insert into public.newsletter as n (email) values (lower(btrim(address)))
    on conflict (email) do update set asked_at = now(), token = gen_random_uuid(), confirmed_at = null, left_at = null
    where n.left_at is not null;
end $$;
revoke execute on function public.join_newsletter from public, anon, authenticated;
grant execute on function public.join_newsletter to anon, authenticated;
