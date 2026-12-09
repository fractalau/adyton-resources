import { describe, expect, it } from "vitest";
import { archiveCutoff, parseNewsFeed, selectArchive } from "../../supabase/functions/fetch-rss/feed";

const item = (id: number, date: string) => `<item>
  <title>Adyton Gold &amp; Copper</title>
  <link>https://www.newsfilecorp.com/release/${id}/Adyton</link>
  <pubDate>${date}</pubDate>
  <description><![CDATA[Exploration update<img src="https://api.newsfilecorp.com/newsinfo/1/156" />]]></description>
</item>`;

describe("Newsfile RSS feed", () => {
  it("parses a single release, decodes entities and removes tracking images", () => {
    const result = parseNewsFeed(`<rss><channel>${item(320574, "Fri, 23 Oct 2026 06:00:00 -0400")}</channel></rss>`);
    expect(result).toEqual([{ title: "Adyton Gold & Copper", link: "https://www.newsfilecorp.com/release/320574/Adyton", pubDate: "Fri, 23 Oct 2026 06:00:00 -0400", excerpt: "Exploration update" }]);
  });

  it("deduplicates releases and sorts newest first", () => {
    const older = item(316123, "Fri, 25 Sep 2026 18:00:00 -0400");
    const newer = item(320574, "Fri, 23 Oct 2026 06:00:00 -0400");
    const result = parseNewsFeed(`<rss><channel>${older}${newer}${older}</channel></rss>`);
    expect(result.map(entry => entry.link)).toEqual(["https://www.newsfilecorp.com/release/320574/Adyton", "https://www.newsfilecorp.com/release/316123/Adyton"]);
  });

  it("rejects challenge pages and empty feeds instead of reporting success", () => {
    expect(() => parseNewsFeed("<html><body>Challenge</body></html>")).toThrow();
    expect(() => parseNewsFeed("<rss><channel></channel></rss>")).toThrow();
  });

  it("deduplicates the same release even when its title URL changes", () => {
    const original = item(320574, "Fri, 23 Oct 2026 06:00:00 -0400");
    const renamed = original.replace("/Adyton</link>", "/Updated-title</link>");
    expect(parseNewsFeed(`<rss><channel>${original}${renamed}</channel></rss>`)).toHaveLength(1);
  });

  it("includes releases dating back two years and excludes older and future releases", () => {
    const now = new Date("2026-12-09T07:18:00Z");
    const dates = ["2024-12-08T23:59:59Z", "2024-12-09T00:00:00Z", "2025-01-14T12:00:00Z", "2026-11-27T22:00:00Z", "2026-12-10T00:00:00Z"];
    const entries = dates.map((pubDate, i) => ({ title: `Release ${i}`, link: `https://www.newsfilecorp.com/release/${i + 1}/Adyton`, pubDate, excerpt: "" }));
    expect(selectArchive(entries, now).map(entry => entry.pubDate)).toEqual([
      "2026-11-27T22:00:00Z", "2025-01-14T12:00:00Z", "2024-12-09T00:00:00Z",
    ]);
    expect(archiveCutoff(now).toISOString()).toBe("2024-12-09T00:00:00.000Z");
  });

  it("clamps the two-year leap-day cutoff to February 28", () => {
    expect(archiveCutoff(new Date("2028-02-29T07:18:00Z")).toISOString()).toBe("2026-02-28T00:00:00.000Z");
  });
});