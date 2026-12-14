/** Build provenance is included only when the build pipeline supplies an exact Git commit. */
const candidate = import.meta.env.VITE_CLA_GIT_COMMIT ?? "";
export const CLA_BUILD_COMMIT_HASH: string | null =
  /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(candidate) ? candidate.toLowerCase() : null;
