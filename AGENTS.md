# Project rules

- Retrieve live press releases from the publisher's dedicated RSS host rather than scraping its company page; the page can return a successful HTTP status containing a bot challenge instead of releases.
- Keep RSS parsing in the feed module and reject empty or invalid upstream responses so feed failures cannot masquerade as an empty archive.
- Persist publisher-verified historical releases and incoming RSS items in `public.press_releases`, keyed by Newsfile release ID; this preserves history beyond the publisher's ten-item feed without allowing visitor writes.
- Refresh the press release archive daily through the existing secured scheduler command, as well as on news requests; this retains incoming releases even without visitor traffic and keeps credentials out of source code.
- Serve a rolling two-calendar-year archive from `fetch-rss` and paginate it nine releases at a time with clamped page selection; this keeps the archive current and prevents empty pages as older releases age out.