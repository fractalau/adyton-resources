import { XMLParser } from "npm:fast-xml-parser@5.3.0";

export interface NewsItem {
  title: string;
  link: string;
  pubDate: string;
  excerpt: string;
}

// Include the entire calendar day exactly two years ago, in UTC.
export function archiveCutoff(now = new Date()): Date {
  const year = now.getUTCFullYear() - 2;
  const month = now.getUTCMonth();
  const day = Math.min(now.getUTCDate(), new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
  return new Date(Date.UTC(year, month, day));
}

export function selectArchive(items: NewsItem[], now = new Date()): NewsItem[] {
  const cutoff = archiveCutoff(now).getTime();
  return items
    .filter(item => Date.parse(item.pubDate) >= cutoff && Date.parse(item.pubDate) <= now.getTime())
    .sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate));
}

export function parseNewsFeed(xml: string): NewsItem[] {
  const parser = new XMLParser({ ignoreAttributes: true });
  const feed = parser.parse(xml);
  const entries = feed?.rss?.channel?.item;
  if (!entries) throw new Error("Newsfile returned no RSS releases");

  const seen = new Set<string>();
  const items: NewsItem[] = [];
  for (const entry of Array.isArray(entries) ? entries : [entries]) {
    const { title, link, pubDate } = entry;
    if (typeof title !== "string" || typeof link !== "string" || typeof pubDate !== "string") continue;
    if (!/^https:\/\/www\.newsfilecorp\.com\/release\/\d+(?:\/|$)/.test(link)) continue;
    const releaseId = link.match(/\/release\/(\d+)/)?.[1];
    if (!releaseId || !Number.isFinite(Date.parse(pubDate)) || seen.has(releaseId)) continue;
    seen.add(releaseId);
    const excerpt = String(entry.description ?? "")
      .replace(/<[^>]*>/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200);
    items.push({ title: title.trim(), link, pubDate, excerpt });
  }
  if (!items.length) throw new Error("Newsfile returned no valid releases");
  return items.sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate));
}