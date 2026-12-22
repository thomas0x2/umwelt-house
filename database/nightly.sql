-- Every night at 03:00 UTC, verify-voter/ deletes proofs that nobody decided on
-- within 30 days and files that belong to no request. Run after deploying it.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('delete old proofs', '0 3 * * *', $$
  select net.http_post('https://favfavtsbjshnosxmsxz.supabase.co/functions/v1/verify-voter', '{"action":"sweep"}'::jsonb, timeout_milliseconds => 60000)
$$);
