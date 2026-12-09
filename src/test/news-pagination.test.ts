import { describe, expect, it } from "vitest";
import { paginateReleases } from "../lib/news-pagination";

describe("Press release pagination", () => {
  const releases = Array.from({ length: 52 }, (_, i) => i + 1);

  it("makes every archive release accessible without duplicates across nine-item pages", () => {
    const pages = Array.from({ length: 6 }, (_, i) => paginateReleases(releases, i + 1));
    expect(pages[0].items).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(pages[5].items).toEqual([46, 47, 48, 49, 50, 51, 52]);
    expect(pages.flatMap(page => page.items)).toEqual(releases);
    expect(pages[0].totalPages).toBe(6);
  });

  it("clamps the selected page when the rolling archive shrinks", () => {
    expect(paginateReleases(releases.slice(0, 9), 6)).toEqual({ page: 1, totalPages: 1, items: [1, 2, 3, 4, 5, 6, 7, 8, 9] });
    expect(paginateReleases([], 2)).toEqual({ page: 1, totalPages: 1, items: [] });
  });
});