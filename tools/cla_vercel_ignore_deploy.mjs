const protectedBranch = "cp110-astryx-cla-design-foundation";
const branch = process.env.VERCEL_GIT_COMMIT_REF ?? "";

if (branch === protectedBranch) {
  console.log("CP110 work branch: skip Vercel build; deployment is not authorized.");
  process.exit(0);
}

console.log(`Branch "${branch || "unknown"}" is not the protected CP110 work branch; continue normal Vercel build policy.`);
process.exit(1);
