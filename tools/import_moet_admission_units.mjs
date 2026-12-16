import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE_URL = "https://tuyensinh.moet.gov.vn/ts/thong-tin";
const SOURCE_LABEL = "Cổng thông tin tuyển sinh - Bộ Giáo dục và Đào tạo";

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function textFromCell(value) {
  return decodeEntities(
    value
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  ).replace(/\s+/g, " ").trim();
}

/**
 * Parse visible table rows from an HTML file saved from the official MOET portal.
 * This function does not fetch the internet and does not infer school codes.
 */
export function parseMoetDirectoryHtml(html) {
  const entries = [];
  const rows = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];

  for (const match of rows) {
    const cells = [...match[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)]
      .map((cell) => textFromCell(cell[1]));
    const hasLeadingSourceRow = /^\d+$/.test(cells[0] ?? "");
    const firstCandidateIndex = hasLeadingSourceRow ? 1 : 0;
    const codeIndex = cells.findIndex((cell, index) =>
      index >= firstCandidateIndex && /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(cell) && cell !== "STT",
    );
    if (codeIndex < 0 || !cells[codeIndex + 1]) continue;

    const rowNumber = hasLeadingSourceRow ? Number(cells[0]) : entries.length + 1;
    entries.push({
      sourceRow: rowNumber,
      code: cells[codeIndex],
      name: cells[codeIndex + 1],
      educationLevel: "UNKNOWN",
      unitKind: "UNKNOWN",
      parentCode: null,
      reviewStatus: "NEEDS_CLASSIFICATION",
    });
  }

  return entries;
}

export function buildMoetAdmissionSnapshot(entries, options) {
  const asOf = options.asOf;
  const reportedTotal = Number(options.reportedTotal);
  const retrievedAt = options.retrievedAt ?? new Date().toISOString();
  const assertComplete = options.assertComplete === true;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf ?? "")) {
    throw new Error("A valid --as-of date is required");
  }
  if (!Number.isInteger(reportedTotal) || reportedTotal < 1) {
    throw new Error("A positive --reported-total value is required");
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error("No official admission units were parsed");
  }

  const rowNumbers = new Set();
  for (const row of entries) {
    if (!Number.isInteger(row.sourceRow) || row.sourceRow < 1) {
      throw new Error("Invalid source row number");
    }
    if (rowNumbers.has(row.sourceRow)) {
      throw new Error("Duplicate source row number: " + row.sourceRow);
    }
    rowNumbers.add(row.sourceRow);
    if (typeof row.code !== "string" || row.code.length < 2 || row.code.length > 20 || !/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(row.code)) {
      throw new Error("Invalid official code at row " + row.sourceRow);
    }
    if (typeof row.name !== "string" || !row.name.trim()) {
      throw new Error("Missing official name at row " + row.sourceRow);
    }
  }

  if (assertComplete && entries.length !== reportedTotal) {
    throw new Error(
      "Cannot assert source completeness: parsed " + entries.length +
      " rows, source reports " + reportedTotal,
    );
  }
  if (assertComplete) {
    const sourceRows = new Set(entries.map((row) => row.sourceRow));
    const missingRows = [];
    for (let row = 1; row <= reportedTotal; row += 1) {
      if (!sourceRows.has(row)) missingRows.push(row);
    }
    if (missingRows.length) {
      throw new Error(
        "Cannot assert source completeness: missing source row numbers " +
        missingRows.slice(0, 20).join(", "),
      );
    }
  }

  const codeCounts = new Map();
  for (const row of entries) codeCounts.set(row.code, (codeCounts.get(row.code) ?? 0) + 1);
  const duplicateCodes = [...codeCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([code]) => code)
    .sort();

  return {
    schema: "cla-moet-admission-unit-snapshot-v1",
    source: SOURCE_URL,
    sourceLabel: SOURCE_LABEL,
    asOf,
    retrievedAt,
    sourceReportedTotal: reportedTotal,
    parsedRows: entries.length,
    completeness: assertComplete ? "SOURCE_COMPLETE" : "PARTIAL",
    completeForSource: assertComplete,
    nationalDenominator: null,
    duplicateCodes,
    entries,
    limitations: [
      "Source row count is not a national count of independent institutions.",
      "The source may list campuses, branches, faculties, or parent units separately.",
      "Education level and parent relationships remain UNKNOWN until reviewed.",
      "Admission-unit presence does not verify current programmes, quotas, methods, or cutoffs.",
      "This source does not replace a separate register of vocational education providers.",
    ],
  };
}

function readArguments(argv) {
  const inputs = [];
  const values = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--input") inputs.push(argv[++i]);
    else if (arg === "--out") values.out = argv[++i];
    else if (arg === "--as-of") values.asOf = argv[++i];
    else if (arg === "--reported-total") values.reportedTotal = argv[++i];
    else if (arg === "--assert-complete") values.assertComplete = true;
    else throw new Error("Unknown argument: " + arg);
  }
  if (!inputs.length || !values.out || !values.asOf || !values.reportedTotal) {
    throw new Error(
      "Usage: node tools/import_moet_admission_units.mjs " +
      "--input <saved-page.html> [--input <page-2.html>] " +
      "--as-of YYYY-MM-DD --reported-total 405 --out <snapshot.json> " +
      "[--assert-complete]",
    );
  }
  return { inputs, values };
}

export function importMoetDirectoryFiles(inputPaths, options) {
  const byRow = new Map();
  for (const inputPath of inputPaths) {
    const html = readFileSync(inputPath, "utf8");
    for (const row of parseMoetDirectoryHtml(html)) {
      const previous = byRow.get(row.sourceRow);
      if (previous && (previous.code !== row.code || previous.name !== row.name)) {
        throw new Error("Conflicting source row " + row.sourceRow + " across input files");
      }
      if (!previous) byRow.set(row.sourceRow, row);
    }
  }
  return buildMoetAdmissionSnapshot(
    [...byRow.values()].sort((a, b) => a.sourceRow - b.sourceRow),
    options,
  );
}

function main() {
  const { inputs, values } = readArguments(process.argv.slice(2));
  const snapshot = importMoetDirectoryFiles(inputs, values);
  const outputPath = resolve(values.out);
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
  console.log(
    "MOET directory snapshot: " + snapshot.parsedRows + "/" +
    snapshot.sourceReportedTotal + " rows; " + snapshot.completeness,
  );
  console.log("Output: " + outputPath);
  if (snapshot.duplicateCodes.length) {
    console.warn("Duplicate official codes require manual review: " + snapshot.duplicateCodes.join(", "));
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error("MOET DIRECTORY IMPORT FAILED:", error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
