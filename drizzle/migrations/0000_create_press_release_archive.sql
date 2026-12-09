CREATE TABLE public.press_releases (
  newsfile_id bigint PRIMARY KEY CHECK (newsfile_id > 0),
  title text NOT NULL CHECK (length(trim(title)) > 0),
  link text NOT NULL UNIQUE CHECK (link ~ '^https://www[.]newsfilecorp[.]com/release/[0-9]+(/|$)'),
  pub_date timestamptz NOT NULL,
  excerpt text NOT NULL DEFAULT ''
);
GRANT SELECT ON public.press_releases TO anon, authenticated;
GRANT ALL ON public.press_releases TO service_role;
ALTER TABLE public.press_releases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can read published press releases" ON public.press_releases FOR SELECT TO anon, authenticated USING (pub_date <= now());
CREATE INDEX press_releases_pub_date_idx ON public.press_releases (pub_date DESC);