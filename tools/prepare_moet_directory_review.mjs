import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {parseMoetDirectoryCsv} from "../src/lib/moetDirectoryImport.ts";
import {officialMoetDirectorySource} from "../src/lib/institutionDiscovery.ts";

function option(name) {
  const index=process.argv.indexOf(name);
  return index>=0?process.argv[index+1]:null;
}
const input=option("--input");
const asOf=option("--as-of");
const output=option("--output");
const reviewedComplete=process.argv.includes("--reviewed-complete");
if(process.argv.slice(2).some(arg=>arg.startsWith("--")&&!["--input","--as-of","--output","--reviewed-complete"].includes(arg))) {
  throw new Error("Tham số không được hỗ trợ.");
}
if(!input||!asOf||!output||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(asOf)) {
  throw new Error("Cách dùng: node --experimental-strip-types tools/prepare_moet_directory_review.mjs --input <csv> --as-of YYYY-MM-DD --output <json> [--reviewed-complete]");
}
const parsed=parseMoetDirectoryCsv(readFileSync(resolve(input),"utf8"),officialMoetDirectorySource.reportedUnits);
if(reviewedComplete&&!parsed.countMatchesReported) {
  throw new Error("Không thể đánh dấu hoàn chỉnh: số dòng CSV không khớp tổng số đơn vị do cổng Bộ hiển thị.");
}
const manifest={
  schema:"cla-moet-directory-review-v1",
  source:officialMoetDirectorySource.url,
  sourceSnapshotDate:officialMoetDirectorySource.asOf,
  reportedUnits:parsed.reportedUnits,
  asOf,
  observedUnits:parsed.observedUnits,
  countMatchesReported:parsed.countMatchesReported,
  complete:reviewedComplete,
  reviewStatus:reviewedComplete?"OPERATOR_DECLARED_COMPLETE_NOT_INDEPENDENTLY_VERIFIED":"PENDING_OPERATOR_REVIEW",
  entries:parsed.entries,
  warnings:parsed.warnings,
};
const target=resolve(output);
mkdirSync(dirname(target),{recursive:true});
writeFileSync(target,JSON.stringify(manifest,null,2)+"\n");
process.stdout.write(JSON.stringify({
  output:target,reportedUnits:parsed.reportedUnits,observedUnits:parsed.observedUnits,
  countMatchesReported:parsed.countMatchesReported,complete:manifest.complete,
  warningCount:parsed.warnings.length,
  note:"Manifest review only. No institution/programme/cutoff data was written to the runtime registry.",
},null,2)+"\n");
