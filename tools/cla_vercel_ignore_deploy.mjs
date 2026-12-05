// Keep main available for local QA until an explicit production release is authorized.
const protectedBranches = new Set([
  "main",
  "cp110-astryx-cla-design-foundation",
]);
const branch = process.env.VERCEL_GIT_COMMIT_REF ?? "";

if (protectedBranches.has(branch)) {
  console.log(`CLA branch "${branch}": skip Vercel build; deployment is not authorized.`);
  process.exit(0);
}

console.log(`Branch "${branch || "unknown"}" is not protected by the CLA no-deploy gate; continue normal Vercel build policy.`);
process.exit(1);
