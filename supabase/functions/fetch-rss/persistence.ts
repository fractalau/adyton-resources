export interface ReleaseRow {
  newsfile_id: number;
  title: string;
  link: string;
  pub_date: string;
  excerpt: string;
}

interface ArchiveDatabase {
  from(table: "press_releases"): {
    upsert(
      rows: ReleaseRow[],
      options: { onConflict: string; ignoreDuplicates: boolean },
    ): PromiseLike<{ error: unknown }>;
  };
}

// ON CONFLICT DO NOTHING also protects against simultaneous feed checks.
export async function saveNewReleases(database: ArchiveDatabase, rows: ReleaseRow[]) {
  if (!rows.length) return;
  const { error } = await database.from("press_releases").upsert(rows, {
    onConflict: "newsfile_id",
    ignoreDuplicates: true,
  });
  if (error) throw error;
}