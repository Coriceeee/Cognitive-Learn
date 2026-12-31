import { vocationalMeta } from "./vocationalCP153/meta.ts";
import type { VocationalRecord, VocationalSource } from "./vocationalDirectoryCP153";

export type { VocationalRecord, VocationalSource } from "./vocationalDirectoryCP153";
export { vocationalMeta };

let rowsPromise: Promise<readonly VocationalRecord[]> | null = null;

async function loadRows(): Promise<readonly VocationalRecord[]> {
  const [part01, part02, part03, part04] = await Promise.all([
    import("./vocationalCP153/part-01.ts"),
    import("./vocationalCP153/part-02.ts"),
    import("./vocationalCP153/part-03.ts"),
    import("./vocationalCP153/part-04.ts"),
  ]);
  return [
    ...part01.vocationalRowsPart01,
    ...part02.vocationalRowsPart02,
    ...part03.vocationalRowsPart03,
    ...part04.vocationalRowsPart04,
  ];
}

/** Load the large CP153 source snapshot only when an Admin audit view needs it. */
export async function loadVocationalDirectoryCP153() {
  if (!rowsPromise) {
    rowsPromise = loadRows().catch(error => {
      rowsPromise = null;
      throw error;
    });
  }
  const vocationalRows = await rowsPromise;
  return { vocationalRows, vocationalMeta };
}
