# CP141 — National Institution Directory Import

## Current evidence boundary

- The Ministry admissions portal displayed **405 units** on 25 November 2026: https://tuyensinh.moet.gov.vn/ts/thong-tin
- CLA's existing 99-name discovery list comes from a partial survey transcription. It is not a national denominator and is not a complete college directory.
- The current admission-source registry contains 32 institutions. A name in the discovery list is not, by itself, a verified admission source.
- CLA does not yet contain an independently verified 405-row local snapshot. Do not describe national coverage as complete.

## Prepare a review manifest

1. Open the Ministry admissions directory and export its table to CSV with the columns `Mã đơn vị` and `Tên đơn vị`.
2. Keep the export date. The reference snapshot currently recorded by CLA is 2026-11-25.
3. Run:

```powershell
npm run atlas:prepare:moet-directory -- --input .\data\admission_sources\moet-directory.csv --as-of 2026-12-14 --output .\data\admission_sources\moet-directory-review.json
```

The parser:
- accepts comma, semicolon, or tab-delimited exports;
- validates required code/name fields and preserves the official `STT` row number when present;
- preserves duplicate codes as separate source rows, flags same-name repeats versus conflicting names, and never silently merges them;
- preserves the exact case of official unit codes (for example, `dbdhss` is published in lowercase);
- accepts hyphens inside official unit codes (for example, `YHB-THC`) while rejecting malformed separators;
- keeps duplicate-code rows unmapped until a human resolves the ambiguity; unique rows also start with `localId: null`;
- reports count mismatches, missing/repeated source row numbers and duplicate-code review status;
- creates a versioned v2 manifest with `complete: false` by default. `--reviewed-complete` requires the full reported count and continuous official STT values, but duplicate codes remain a separate pending review state.

## Review and coverage audit

After human review of all rows, code/name changes, campus duplicates and institution status, an operator may re-run with `--reviewed-complete`. This flag is an operator declaration only; it is not independent proof that the source is nationally exhaustive.

Manually map only exact, reviewed matches to CLA's existing registry using `localId`. Do not infer a match from similar names or parent institutions.

Then run:

```powershell
node --experimental-strip-types .\tools\atlas_national_coverage.mjs --inventory .\data\admission_sources\moet-directory-review.json
```

The report intentionally retains `nationalCoverage: null`. It shows matched and unmatched records but does not claim national coverage based only on a declared list.

## Separate programme-level ingestion

A verified institution directory does not imply that its majors, admission methods, combinations, quotas, cutoffs, tuition or conditions have been imported. Each programme record needs its own year-specific official source, review date and verification status.

For vocational-college programmes, crosswalk historical codes against **Thông tư 77/2026/TT-BGDĐT**, effective 1 December 2026:
https://baochinhphu.vn/danh-muc-nganh-nghe-dao-tao-trong-giao-duc-nghe-nghiep-102260928083810846.htm

Do not copy old college programme codes into the current registry without an explicit crosswalk.

## Release rule

Discovery records may be searchable with a clear `DISCOVERY_ONLY` label. Only reviewed registry records may be used as admission evidence. Missing or unpublished year data must remain missing; it must never be filled with historical cutoffs or inferred admission conditions.
