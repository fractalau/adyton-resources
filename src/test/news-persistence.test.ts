import { describe, expect, it, vi } from "vitest";
import { saveNewReleases, type ReleaseRow } from "../../supabase/functions/fetch-rss/persistence";

const release = (id: number, title = `Release ${id}`): ReleaseRow => ({
  newsfile_id: id, title, link: `https://www.newsfilecorp.com/release/${id}/Adyton`,
  pub_date: "2026-12-23T06:00:00Z", excerpt: "Exploration update",
});

describe("insert-only press release retention", () => {
  it("saves new releases without updating existing records on repeated checks", async () => {
    const stored = new Map<number, ReleaseRow>([[1, release(1)]]);
    let inserts = 0;
    let updates = 0;
    const upsert = vi.fn(async (rows: ReleaseRow[], options: { onConflict: string; ignoreDuplicates: boolean }) => {
      for (const row of rows) {
        if (!stored.has(row.newsfile_id)) {
          stored.set(row.newsfile_id, row);
          inserts++;
        } else if (!options.ignoreDuplicates) {
          stored.set(row.newsfile_id, row);
          updates++;
        }
      }
      return { error: null };
    });
    const database = { from: vi.fn(() => ({ upsert })) };
    const feed = [release(1, "Changed upstream title"), release(2)];
    await saveNewReleases(database, feed);
    await saveNewReleases(database, feed);
    expect(database.from).toHaveBeenCalledWith("press_releases");
    expect(upsert).toHaveBeenCalledWith(feed, { onConflict: "newsfile_id", ignoreDuplicates: true });
    expect(inserts).toBe(1);
    expect(updates).toBe(0);
    expect(stored.get(1)).toEqual(release(1));
    expect(stored.get(2)).toEqual(release(2));
  });

  it("reports a save failure rather than silently losing a new release", async () => {
    const error = new Error("Archive unavailable");
    const database = { from: () => ({ upsert: async () => ({ error }) }) };
    await expect(saveNewReleases(database, [release(3)])).rejects.toThrow("Archive unavailable");
  });
});