#!/bin/bash
# Runs schema.sql and applications.sql in a throwaway PostgreSQL that imitates Supabase's roles, and
# tries what each group may and may not do.
cd "$(dirname "$0")" && D=$(mktemp -d) && chmod 755 $D && cp schema.sql applications.sql $D && chown -R postgres $D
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
q -f $D/schema.sql && q -f $D/applications.sql || exit 1
q -c "insert into people (id,name,role,team) values ('00000000-0000-0000-0000-000000000001','First Wizard','wizard',1),('00000000-0000-0000-0000-000000000002','Second Wizard','wizard',2)"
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
no  'signed-in person checks a problem' 3 "select check_problem('$A',true)" 'Only wizards'
no  'vote before the check' 1 "select vote('$A',1)" 'not open'
yes 'wizard accepts A' 1 "select check_problem('$A',true)"
yes 'wizard accepts B' 1 "select check_problem('$BB',true)"
no  'anyone votes' 0 "select vote('$A',1)" 'permission denied'
no  'unknown person votes' 3 "select vote('$A',1)" 'Only verified'
no  'anyone asks to vote' 0 "select ask_to_vote('Real Person','x')" 'permission denied'
yes 'person 3 asks to vote' 3 "select ask_to_vote('Real Person','page')"
no  'waiting person votes' 3 "select vote('$A',1)" 'Only verified'
yes 'waiting person is not public' 0 "select count(*) from people where role='waiting'" 0
yes 'waiting person sees self' 3 "select role from people where id=auth.uid()" waiting
no  'verifies self' 3 "select check_person('00000000-0000-0000-0000-000000000003',true)" 'Only wizards'
no  'promotes self' 3 "update people set role='wizard'" 'permission denied'
yes 'proof hidden' 3 "select count(*) from people_private" 0
yes 'wizard reads proof' 1 "select proof from people_private" page
yes 'wizard verifies' 1 "select check_person('00000000-0000-0000-0000-000000000003',true)"
yes 'verified person votes' 3 "select vote('$A',1)"
yes 'and changes the vote' 3 "select vote('$A',-1)"
yes 'one vote, public, with name' 0 "select p.name, v.way from votes v join people p on p.id=v.person" 'Real Person|-1'
no  'double weight' 3 "select vote('$A',5)" 'violates check'
no  'inserts a vote directly' 3 "insert into votes values ('$A','00000000-0000-0000-0000-000000000001',1)" 'permission denied'
yes 'takes the vote back' 3 "select vote('$A',0)"
yes 'no votes left' 0 "select count(*) from votes" 0
no  'voter takes a problem' 3 "select take_problem('$A')" 'Only wizards'
yes 'team I takes A' 1 "select take_problem('$A')"
no  'team I takes a second' 1 "select take_problem('$BB')" 'already working'
no  'team II takes A too' 2 "select take_problem('$A')" 'not open'
no  'vote on a taken problem' 3 "select vote('$A',1)" 'not open'
no  'team II publishes for team I' 2 "select publish_progress('$A','x')" 'not working on'
yes 'team I publishes week 1' 1 "select publish_progress('$A','first')"
yes 'puts it back' 1 "select put_back('$A')"
yes 'takes it again' 1 "select take_problem('$A')"
yes 'publishes the result' 1 "select publish_progress('$A','second',true)"
yes 'progress is public and kept' 0 "select string_agg(week||body||is_result, ',' order by week) from progress" '1firstfalse,2secondtrue'
no  'publishes after the end' 1 "select publish_progress('$A','x')" 'not working on'
yes 'team I is free again' 1 "select take_problem('$BB')"
yes 'person 4 asks' 4 "select ask_to_vote('Fake Person','x')"
yes 'wizard declines' 1 "select check_person('00000000-0000-0000-0000-000000000004',false)"
no  'voter joins a team' 3 "select join_team(1)" 'Only wizards'
yes 'wizard changes team' 2 "select join_team(3)"
yes 'team changed' 0 "select team from people where name='Second Wizard'" 3
q -c "insert into problems (title,body) select 'spam','x' from generate_series(1,40)" >/dev/null
no  'flood of problems' 0 "select send_problem('C','x')" 'Too many'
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
[ $bad = 0 ] && echo 'ALL PASSED'; exit $bad
