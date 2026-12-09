import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { archiveCutoff, parseNewsFeed, selectArchive } from "./feed.ts";
import historicalReleases from "./archive.json" with { type: "json" };

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const FEED_URL = "https://feeds.newsfilecorp.com/company/7416";
let historySeeded = false;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const res = await fetch(FEED_URL, {
      headers: { Accept: "application/rss+xml, application/xml, text/xml" },
      signal: AbortSignal.timeout(15000),
    });
    if (res.status !== 200 || res.headers.get("x-amzn-waf-action")) {
      throw new Error(`Newsfile feed unavailable: ${res.status}`);
    }
    const liveItems = parseNewsFeed(await res.text());
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) throw new Error("News archive service is not configured");
    const database = createClient(url, key, { auth: { persistSession: false } });

    if (!historySeeded) {
      const { error } = await database.from("press_releases")
        .upsert(historicalReleases, { onConflict: "newsfile_id", ignoreDuplicates: true });
      if (error) throw error;
      historySeeded = true;
    }

    const releases = liveItems.map(item => ({
      newsfile_id: Number(item.link.match(/\/release\/(\d+)/)?.[1]),
      title: item.title,
      link: item.link,
      pub_date: new Date(item.pubDate).toISOString(),
      excerpt: item.excerpt,
    }));
    const { error: saveError } = await database.from("press_releases")
      .upsert(releases, { onConflict: "newsfile_id" });
    if (saveError) throw saveError;

    const now = new Date();
    const { data: archive, error: archiveError } = await database.from("press_releases")
      .select("title, link, pub_date, excerpt")
      .gte("pub_date", archiveCutoff(now).toISOString())
      .lte("pub_date", now.toISOString())
      .order("pub_date", { ascending: false });
    if (archiveError) throw archiveError;
    if (!archive?.length) throw new Error("Press release archive is empty");
    const items = selectArchive(archive.map(item => ({
      title: item.title, link: item.link, pubDate: item.pub_date, excerpt: item.excerpt,
    })), now);

    return new Response(JSON.stringify({ items }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("fetch-rss error:", error);
    return new Response(JSON.stringify({ error: "Failed to fetch news" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
