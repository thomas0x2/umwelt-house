#!/bin/bash
# Runs schema.sql, applications.sql, voters.sql, solutions.sql, members.sql and newsletter.sql in a throwaway PostgreSQL that imitates Supabase's roles, and
# tries what each group may and may not do.
cd "$(dirname "$0")" && D=$(mktemp -d) && chmod 755 $D && cp schema.sql applications.sql voters.sql solutions.sql members.sql newsletter.sql $D && chown -R postgres $D
B=$(ls -d /usr/lib/postgresql/*/bin | tail -1)
as() { su postgres -s /bin/bash -c "$1"; }
as "$B/initdb -D $D/db -A trust >/dev/null && $B/pg_ctl -D $D/db -o '-k $D -p 5499 -h \"\"' -w -l $D/log start >/dev/null"
trap 'as "$B/pg_ctl -D $D/db -m immediate stop >/dev/null"; rm -rf "$D"' EXIT
q() { psql -h $D -p 5499 -U postgres -qAt -v ON_ERROR_STOP=1 "$@" 2>&1; }
q <<'S' || exit 1
create role anon; create role authenticated; create schema auth; grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
insert into auth.users select ('00000000-0000-0000-0000-00000000000' || n)::uuid, 'p' || n || '@example.com', now() from generate_series(1, 4) n;
S
q <<'S' || exit 1
create role service_role; create schema storage; grant usage on schema storage to authenticated, anon;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (bucket_id text, name text, primary key (bucket_id, name));
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:1] $$;
alter table storage.objects enable row level security;
grant select, insert, update, delete on storage.objects to anon, authenticated;
S
q -f $D/schema.sql && q -f $D/applications.sql && q -f $D/voters.sql && q -f $D/solutions.sql && q -f $D/members.sql && q -f $D/newsletter.sql || exit 1
q -c "insert into people (id,name,role,team,reviewer) values ('00000000-0000-0000-0000-000000000001','First Wizard','wizard',1,true),('00000000-0000-0000-0000-000000000002','Second Wizard','wizard',2,false)"
run() { q -c "set role $([ "$1" = 0 ] && echo anon || echo authenticated)" -c "set request.uid='$([ "$1" = 0 ] || echo 00000000-0000-0000-0000-00000000000$1)'" -c "$2"; }
bad=0
yes() { o=$(run "$2" "$3") && [ "$o" = "${4-$o}" ] && echo "ok   $1" || { echo "FAIL $1: $o"; bad=1; }; }
no() { o=$(run "$2" "$3") && { echo "FAIL $1 was allowed: $o"; bad=1; } || { [[ "$o" == *"$4"* ]] && echo "ok   $1" || { echo "FAIL $1: $o"; bad=1; }; }; }
P="(select id from problems where title='A')"
pid() { q -c "select id from problems where title='$1'"; }
yes 'anyone sends a problem' 0 "select send_problem('A','text','a nurse','n@example.com')"
yes 'and a second' 0 "select send_problem('B','text')"
A=$(pid A); BB=$(pid B)
no  'empty problem' 0 "select send_problem(' ','text')" 'violates check'
yes 'unchecked problems hidden from anyone' 0 "select count(*) from problems" 0
yes 'but not from wizards' 1 "select count(*) from problems" 2
no  'anyone reads contacts' 0 "select * from problem_contacts" 'permission denied'
yes 'signed-in person sees no contacts' 3 "select count(*) from problem_contacts" 0
yes 'wizard sees contacts' 1 "select email from problem_contacts" 'n@example.com'
no  'anyone checks a problem' 0 "select check_problem('$A',true)" 'permission denied'
no  'signed-in person checks a problem' 3 "select check_problem('$A',true)" 'Only integrators'
no  'vote before the check' 1 "select vote('$A',1)" 'not open'
yes 'wizard accepts A' 1 "select check_problem('$A',true)"
yes 'wizard accepts B' 1 "select check_problem('$BB',true)"
no  'anyone votes' 0 "select vote('$A',1)" 'permission denied'
no  'unknown person votes' 3 "select vote('$A',1)" 'Only verified'
T=00000000-0000-0000-0000-000000000003
no  'anyone asks to vote' 0 "select ask_to_vote('Real Person','x')" 'permission denied'
no  'upload before asking' 3 "insert into storage.objects values ('proofs','$T/a.jpg')" 'row-level security'
yes 'person 3 asks to vote' 3 "select ask_to_vote('Real Person','my page')"
yes 'and corrects it' 3 "select ask_to_vote('Real Person','my other page')"
yes 'uploads proof' 3 "insert into storage.objects values ('proofs','$T/a.jpg')"
no  'uploads into another folder' 3 "insert into storage.objects values ('proofs','00000000-0000-0000-0000-000000000004/a.jpg')" 'row-level security'
no  'anyone uploads' 0 "insert into storage.objects values ('proofs','$T/b.jpg')" 'row-level security'
yes 'four more files' 3 "insert into storage.objects values ('proofs','$T/b'); insert into storage.objects values ('proofs','$T/c'); insert into storage.objects values ('proofs','$T/d'); insert into storage.objects values ('proofs','$T/e')"
no  'but not a sixth' 3 "insert into storage.objects values ('proofs','$T/f')" 'row-level security'
yes 'applicant cannot open files' 3 "select count(*) from storage.objects" 0
yes 'nor can others' 4 "select count(*) from storage.objects" 0
yes 'nor anyone' 0 "select count(*) from storage.objects" 0
yes 'nobody deletes files' 1 "with d as (delete from storage.objects returning 1) select count(*) from d" 0
yes 'wizard opens files' 1 "select count(*) from storage.objects" 5
no  'waiting person votes' 3 "select vote('$A',1)" 'Only verified'
yes 'waiting person is not public' 0 "select count(*) from people where role='waiting'" 0
yes 'waiting person sees self' 3 "select role from people where id=auth.uid()" waiting
yes 'and the own request' 3 "select state from reviews" draft
yes 'but nobody elses' 4 "select count(id) from reviews" 0
no  'nor the note' 3 "select note from reviews" 'permission denied'
no  'anyone reads requests' 0 "select id from reviews" 'permission denied'
no  'applicant lists requests' 3 "select * from open_reviews()" 'Only reviewers'
no  'another wizard lists requests' 2 "select * from open_reviews()" 'Only reviewers'
yes 'another wizard cannot open files' 2 "select count(*) from storage.objects" 0
yes 'nor see who is waiting' 2 "select count(*) from people where role='waiting'" 0
no  'waiting person made wizard' 1 "select make_wizard('$T')" 'Only verified'
yes 'wizard sees no drafts' 1 "select count(*) from open_reviews()" 0
no  'promotes self' 3 "update people set role='wizard'" 'permission denied'
for f in "start_check('$T')" "finish_check('$T',null,'x')" "close_review('$T')" "approve_person('$T')" "stale_proofs()"; do
  no "wizard calls $f directly" 1 "select $f" 'permission denied'
done
svc() { q -c "set role service_role" -c "$1"; }
svc "select start_check('$T')" >/dev/null
no  'upload while it is read' 3 "insert into storage.objects values ('proofs','$T/a2')" 'row-level security'
no  'change while it is read' 3 "select ask_to_vote('Other Name','x')" 'already being looked at'
svc "select finish_check('$T','Which page?','no idea')" >/dev/null
yes 'applicant sees the question' 3 "select state||question from reviews" 'moreWhich page?'
svc "select start_check('$T')" >/dev/null; svc "select finish_check('$T',null,'looks fine')" >/dev/null
yes 'wizard sees the note' 1 "select state||note from open_reviews()" 'readylooks fine'
svc "select close_review('$T')" >/dev/null
[[ $(svc "select approve_person('$T')") == *'not deleted yet'* ]] && echo 'ok   no approval while files exist' || { echo FAIL files; bad=1; }
q -c "delete from storage.objects"; svc "select approve_person('$T')" >/dev/null
yes 'request is gone' 1 "select count(*) from open_reviews()" 0
no  'no uploads afterwards' 3 "insert into storage.objects values ('proofs','$T/z')" 'row-level security'
q -c "insert into storage.objects values ('proofs','stray/x')"
[ "$(svc "select * from stale_proofs()")" = 'stray|f' ] && echo 'ok   stray files are found' || { echo FAIL stray; bad=1; }
yes 'verified person votes' 3 "select vote('$A',1)"
yes 'and changes the vote' 3 "select vote('$A',-1)"
yes 'one vote, public, with name' 0 "select p.name, v.way from votes v join people p on p.id=v.person" 'Real Person|-1'
no  'double weight' 3 "select vote('$A',5)" 'violates check'
no  'inserts a vote directly' 3 "insert into votes values ('$A','00000000-0000-0000-0000-000000000001',1)" 'permission denied'
yes 'takes the vote back' 3 "select vote('$A',0)"
yes 'no votes left' 0 "select count(*) from votes" 0
no  'voter takes a problem' 3 "select take_problem('$A','Asked better')" 'Only integrators'
no  'team without its own question' 1 "select take_problem('$A',' ')" 'violates check'
no  'answer without its own question' 0 "select send_solution('$A','','x')" 'violates check'
yes 'team I takes A' 1 "select take_problem('$A','Asked better')"
no  'team I takes a second' 1 "select take_problem('$BB','Asked better')" 'already working'
no  'team II takes A too' 2 "select take_problem('$A','Asked better')" 'not open'
no  'vote on a taken problem' 3 "select vote('$A',1)" 'not open'
no  'team II publishes for team I' 2 "select publish_progress('$A','x')" 'not working on'
yes 'team I publishes week 1' 1 "select publish_progress('$A','first')"
yes 'puts it back' 1 "select put_back('$A')"
yes 'its question goes too' 0 "select count(asked) from problems" 0
yes 'takes it again' 1 "select take_problem('$A','Asked better')"
no  'solution to nothing' 0 "select send_solution('00000000-0000-0000-0000-000000000009','Why?','x')" 'not open for answers'
yes 'anyone posts a solution' 0 "select send_solution('$A','Why?','build it','Ada','ada@example.com')"
yes 'and a second' 3 "select send_solution('$BB','Why?','spam')"
yes 'unchecked solutions are hidden' 0 "select count(*) from solutions" 0
yes 'also from voters' 3 "select count(*) from solutions" 0
no  'anyone reads their emails' 0 "select * from solution_contacts" 'permission denied'
yes 'voters see no emails' 3 "select count(*) from solution_contacts" 0
yes 'wizards see them' 1 "select email from solution_contacts" 'ada@example.com'
no  'anyone checks a solution' 0 "select check_solution((select id from solutions limit 1),true)" 'permission denied'
no  'a voter checks a solution' 3 "select check_solution('$A',true)" 'Only integrators'
no  'anyone inserts a solution directly' 0 "insert into solutions (problem,asked,body,checked) values ('$A','x','x',true)" 'permission denied'
no  'anyone changes a solution' 3 "update solutions set checked=true" 'permission denied'
yes 'wizard accepts one' 1 "select check_solution((select id from solutions where body='build it'),true)"
yes 'wizard declines one' 1 "select check_solution((select id from solutions where body='spam'),false)"
no  'no second check' 1 "select check_solution((select id from solutions where body='build it'),false)" 'not waiting'
yes 'accepted solution is public' 0 "select string_agg(sender||asked||body, ',') from solutions" 'AdaWhy?build it'
no  'anyone signs up without signing in' 0 "select sign_up('Ada','Zürich')" 'permission denied'
no  'sign-up without a city' 4 "select sign_up('Bea',' ')" 'violates check'
yes 'person 4 signs up' 4 "select sign_up('Bea','Basel')"
yes 'and moves' 4 "select sign_up('Bea','Bern')"
yes 'sees only themselves' 4 "select string_agg(name||city, ',') from members" 'BeaBern'
yes 'others see nobody' 3 "select count(*) from members" 0
no  'anyone sees members' 0 "select * from members" 'permission denied'
no  'direct change' 4 "update members set city='x'" 'permission denied'
yes 'is not a voter by that' 0 "select count(*) from people where name='Bea'" 0
no  'and cannot vote' 4 "select vote('$BB',1)" 'Only verified'
yes 'posts a better question alone' 4 "select send_solution('$A','Better?',null,'Fake Name','fake@example.com')"
yes 'under their own name' 1 "select sender||(body is null) from solutions where asked='Better?'" 'Beatrue'
yes 'linked to them' 1 "select (member='00000000-0000-0000-0000-000000000004')::text||(email is null) from solution_contacts where member is not null" 'truetrue'
yes 'which plain wizards cannot see' 2 "select count(*) from solution_contacts" 0
no  'plain wizard lists members' 2 "select * from list_members()" 'Only reviewers'
no  'member marks themselves' 4 "select mark_candidate('00000000-0000-0000-0000-000000000004',true)" 'Only reviewers'
yes 'reviewer marks a candidate' 1 "select mark_candidate('00000000-0000-0000-0000-000000000004',true)"
yes 'reviewer sees city, email, mark' 1 "select name||city||email||candidate from list_members()" 'BeaBernp4@example.comtrue'
no  'the candidate cannot see it' 4 "select * from candidates" 'permission denied'
yes 'mark taken back' 1 "select mark_candidate('00000000-0000-0000-0000-000000000004',false)"
yes 'and gone' 1 "select candidate from list_members()" f
yes 'publishes the result' 1 "select publish_progress('$A','second',true)"
yes 'progress is public and kept' 0 "select string_agg(week||body||is_result, ',' order by week) from progress" '1firstfalse,2secondtrue'
no  'publishes after the end' 1 "select publish_progress('$A','x')" 'not working on'
no  'solution after the end' 0 "select send_solution('$A','Why?','x')" 'not open for answers'
yes 'team I is free again' 1 "select take_problem('$BB','Asked better')"
yes 'person 4 asks' 4 "select ask_to_vote('Late Person','x')"
q -c "update reviews set updated_at = now() - interval '31 days'"
[[ $(svc "select * from stale_proofs() where expired") == *'4|t' ]] && echo 'ok   old requests are found' || { echo FAIL old; bad=1; }
no  'voter joins a team' 3 "select join_team(1)" 'Only integrators'
no  'voter makes a wizard' 3 "select make_wizard('$T')" 'Only reviewers'
no  'plain wizard makes a wizard' 2 "select make_wizard('$T')" 'Only reviewers'
yes 'reviewer makes a voter a wizard' 1 "select make_wizard('$T')"
yes 'who can then join a team' 3 "select join_team(1)"
yes 'wizard changes team' 2 "select join_team(3)"
yes 'team changed' 0 "select team from people where name='Second Wizard'" 3
q -c "insert into problems (title,body) select 'spam','x' from generate_series(1,40)" >/dev/null
no  'flood of problems' 0 "select send_problem('C','x')" 'Too many'
q -c "insert into solutions (problem,asked,body) select '$BB','x','x' from generate_series(1,40)" >/dev/null
no  'flood of solutions' 0 "select send_solution('$BB','Why?','x')" 'Too many'
yes 'anyone applies' 0 "select send_application(' Ada ','ada@example.com','maths','a machine','January')"
no  'application without a real email' 0 "select send_application('Ada','ada','maths','x','now')" 'violates check'
no  'application without a name' 0 "select send_application(' ','a@example.com','maths','x','now')" 'violates check'
no  'anyone reads applications' 0 "select * from applications" 'permission denied'
no  'a wizard reads applications' 1 "select * from applications" 'permission denied'
no  'anyone inserts one directly' 0 "insert into applications (name,email,field,made,available,status) values ('A','a@b.ch','x','x','x','yes')" 'permission denied'
no  'anyone changes one' 0 "update applications set status='yes'" 'permission denied'
no  'anyone deletes one' 3 "delete from applications" 'permission denied'
[ "$(q -c "select name, status from applications")" = 'Ada|new' ] && echo 'ok   application stored' || { echo 'FAIL application stored'; bad=1; }
q -c "insert into applications (name,email,field,made,available) select 'spam','a@b.ch','x','x','x' from generate_series(1,40)" >/dev/null
no  'flood of applications' 0 "select send_application('B','b@example.com','x','x','x')" 'Too many'

# Newsletter
yes 'someone signs up' 0 "select join_newsletter(' Ada@Example.com ')" ''
yes 'the same address again looks no different' 0 "select join_newsletter('ada@example.com')" ''
yes 'a program that fills every field' 0 "select join_newsletter('bot@example.com', 'x')" ''
no  'a broken address' 0 "select join_newsletter('ada')" 'check'
no  'anyone reads the addresses' 0 "select * from newsletter" 'permission denied'
no  'an integrator reads the addresses' 1 "select * from newsletter" 'permission denied'
no  'anyone inserts one directly' 0 "insert into newsletter (email, confirmed_at) values ('a@b.ch', now())" 'permission denied'
no  'anyone deletes one' 3 "delete from newsletter" 'permission denied'
[ "$(q -c "select email, confirmed_at is null from newsletter")" = 'ada@example.com|t' ] && echo 'ok   one address stored, unconfirmed' || { echo 'FAIL address stored'; bad=1; }
q -c "update newsletter set confirmed_at = now()"; run 0 "select join_newsletter('ada@example.com')" >/dev/null
[ "$(q -c "select confirmed_at is not null from newsletter")" = t ] && echo 'ok   signing up again keeps the confirmation' || { echo 'FAIL confirmation kept'; bad=1; }
q -c "update newsletter set left_at = now()"; run 0 "select join_newsletter('ada@example.com')" >/dev/null
[ "$(q -c "select confirmed_at is null and left_at is null from newsletter")" = t ] && echo 'ok   coming back needs a new confirmation' || { echo 'FAIL coming back'; bad=1; }
q -c "insert into newsletter (email) select 'n' || i || '@b.ch' from generate_series(1,60) i"
no  'flood of addresses' 0 "select join_newsletter('b@example.com')" 'Too many'
[ $bad = 0 ] && echo 'ALL PASSED'; exit $bad
