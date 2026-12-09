DO $$
DECLARE
  refresh_command text;
BEGIN
  SELECT replace(command, 'fetch-ticker-prices', 'fetch-rss')
    INTO refresh_command
    FROM cron.job
    WHERE jobname = 'refresh-ticker-prices';
  IF refresh_command IS NULL OR position('fetch-rss' in refresh_command) = 0 THEN
    RAISE EXCEPTION 'Existing secure refresh command is unavailable';
  END IF;
  PERFORM cron.schedule('archive-press-releases', '0 20 * * *', refresh_command);
END $$;