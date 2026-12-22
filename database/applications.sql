-- Applications for the one-month trial, sent in from join.html. They are personal,
-- so nobody can read them through the website, not even signed-in wizards. They are
-- read and sorted in the Supabase dashboard, where status and notes can be edited.
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  sent_at timestamptz not null default now(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  email text not null check (char_length(email) <= 120 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  field text not null check (char_length(btrim(field)) between 1 and 200),
  made text not null check (char_length(btrim(made)) between 1 and 1500),
  problem text check (char_length(problem) <= 1500),
  available text not null check (char_length(btrim(available)) between 1 and 200),
  status text not null default 'new' check (status in ('new', 'talking', 'yes', 'no')),
  notes text
);
create index on public.applications (sent_at);
comment on column public.applications.field is 'What do you do?';
comment on column public.applications.made is 'What have you made?';
comment on column public.applications.problem is 'Which question would you start with?';
comment on column public.applications.available is 'Which month in spring 2027 suits you?';
comment on column public.applications.status is 'new, talking, yes or no';

-- No policies and no rights: only the function below can add a row.
alter table public.applications enable row level security;
revoke all on public.applications from anon, authenticated;

create function public.send_application(name text, email text, field text, made text, available text, problem text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.applications a where a.sent_at > now() - interval '1 hour') >= 40 then
    raise exception 'Too many applications at once. Please try again in an hour.';
  end if;
  insert into public.applications (name, email, field, made, available, problem)
    values (btrim(send_application.name), btrim(send_application.email), btrim(send_application.field),
      btrim(send_application.made), btrim(send_application.available), nullif(btrim(send_application.problem), ''));
end $$;
revoke execute on function public.send_application from public, anon, authenticated;
grant execute on function public.send_application to anon, authenticated;
