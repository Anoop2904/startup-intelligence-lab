do $$
declare
  existing_job record;
begin
  for existing_job in
    select jobid from cron.job
    where jobname = 'startup-intelligence-daily-discovery'
  loop
    perform cron.unschedule(existing_job.jobid);
  end loop;

  perform cron.schedule(
    'startup-intelligence-daily-discovery',
    '30 3 * * *',
    $job$
      select net.http_post(
        url := 'https://cxpmavjuqetrycdiskaj.supabase.co/functions/v1/daily-discovery',
        headers := jsonb_build_object(
          'Content-Type','application/json',
          'apikey','sb_publishable_1mByj1gCyzs5ucEq5mq90Q_xO_HADo7',
          'x-internal-runner-token',
            (select decrypted_secret from vault.decrypted_secrets where name='startup_lab_daily_discovery_token')
        ),
        body := jsonb_build_object('trigger','daily_cron','at',now()),
        timeout_milliseconds := 120000
      );
    $job$
  );
end $$;