export const RELEASES_PER_PAGE = 9;

export function paginateReleases<T>(items: T[], requestedPage: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / RELEASES_PER_PAGE));
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  return {
    page,
    totalPages,
    items: items.slice((page - 1) * RELEASES_PER_PAGE, page * RELEASES_PER_PAGE),
  };
}