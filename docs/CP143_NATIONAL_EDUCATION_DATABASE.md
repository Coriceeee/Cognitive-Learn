# CP143 — CLA National Education Database

## Status

First implementation tranche: official admission-unit source snapshot, normalized lookup contract, and a repeatable import/validation tool.

This tranche is NOT the completed national school catalogue. It deliberately avoids claiming that the currently captured records represent every university, academy, college, or vocational education provider in Vietnam.

## Why two registers are required

### 1. Ministry admission-unit directory

Primary source: https://tuyensinh.moet.gov.vn/ts/thong-tin

The Ministry portal showed 405 admission units on 2026-11-25. The first 20 rows available in the reviewed source excerpt are preserved in src/data/nationalAdmissionUnits2026.ts.

The number 405 is a source-reported count of admission units. It is not a verified count of independent institutions and must not be used as a national denominator. A directory may contain universities, academies, campuses, branches, or other admission units.

The checked-in snapshot is marked PARTIAL. It contains 20/405 source rows. Ambiguous unit classifications remain UNKNOWN.

### 2. Vocational education provider directory

A separate source register is required for vocational colleges and other vocational education providers that may not appear in the higher-education admission-unit directory.

The vocational admission rules are separately governed by Circular 76/2026/TT-BGDDT, effective 2026-11-03:
https://vanban.chinhphu.vn/?docid=219555&orggroupid=4&pageid=27160

The vocational training occupation catalogue is separately governed by Circular 77/2026/TT-BGDDT, effective 2026-12-01:
https://vanban.chinhphu.vn/?classid=1&docid=219658&pageid=27160&typegroupid=6

These legal sources define separate vocational admission and training requirements. They are not themselves a complete provider census.

## Existing project baseline

The existing CP42 discovery feature contains a partial discovery index built from a Ministry survey attachment and a local reviewed admissions-source registry. Its own evidence report records 108 discovery entries, 32 linked local source-registry entries, 76 discovery-only entries, and no national denominator.

The existing 32-row admissions-source registry and historical cutoffs must remain separate from the national institution directory. A name in a discovery list does not prove that the institution currently offers a particular programme or admission method.

## Data model principles

1. Keep institution identity separate from admission-unit identity.
2. Preserve official unit codes exactly as published.
3. Do not infer a code from an acronym or institution name.
4. Do not merge a parent university, member school, campus, or branch based only on a similar name.
5. Store campuses and branches as separate source rows when the source lists them separately; use an explicit parent relationship only after verification.
6. Keep education level and unit kind UNKNOWN when the source does not establish them.
7. Store yearly admission programmes, methods, quotas, cutoffs, tuition, and scholarships as separate evidence-backed records.
8. Every admission fact needs a source URL, year, retrieval/review timestamps, scale, and verification status.
9. A source listing is not an admission fact. SOURCE_LISTED must never be presented as CURRENTLY_RECRUITING or ADMISSION_VERIFIED.
10. Never treat a source-reported row count as a national denominator.

## Import the Ministry portal snapshot

Primary source: https://tuyensinh.moet.gov.vn/ts/thong-tin

The portal reported 405 admission units on 2026-11-25. The checked-in source snapshot currently contains only 20 rows. Do not describe those 20 rows, the 99-name discovery survey, or the 32-row admissions-source registry as a complete national directory.

### Required source capture

1. Open the official Ministry directory and export or save the complete table as CSV. If the portal paginates, capture every page.
2. Retain the official columns `STT`, `Mã đơn vị`, and `Tên đơn vị`. Keep the source date and the retrieval date.
3. Do not build the CSV from search-engine snippets, a partial page, or names copied from a third-party list.
4. Run the review-only importer:

```powershell
npm run atlas:prepare:moet-directory -- --input .\\data\\admission_sources\\moet-directory.csv --as-of 2026-12-16 --output .\\data\\admission_sources\\moet-directory-review.json
```

The importer:
- accepts comma, semicolon, or tab-delimited CSV;
- requires the official code and name columns, and preserves official STT when present;
- preserves the exact case of published codes (the portal includes mixed-case values such as `dbdhss`);
- preserves repeated codes as separate rows, flags same-name repeats versus conflicting names, and never silently merges them;
- leaves every row unmapped (`localId: null`) until a human reviews an exact match;
- reports count mismatches, missing/repeated STT values, and duplicate-code review status;
- creates a versioned v2 review manifest with `complete: false` by default.

### Completeness and coverage review

Only after a human has checked the entire source capture may an operator re-run with `--reviewed-complete`. That declaration requires exactly the source-reported row count, an official STT on every row, continuous STT values, and no duplicate STT. Duplicate unit codes remain a separate pending human review even when the row sequence is complete.

Then run:

```powershell
node --experimental-strip-types .\\tools\\atlas_national_coverage.mjs --inventory .\\data\\admission_sources\\moet-directory-review.json
```

The report intentionally retains `nationalCoverage: null`. It reports matched and unmatched rows but does not claim national coverage based only on an operator declaration. A complete portal snapshot is complete only for that particular Ministry portal snapshot; it is not proof that every Vietnamese higher-education or vocational provider is represented.

## Next implementation gates

- Retrieve and reconcile every admission-unit row from the Ministry portal.
- Obtain a separate authoritative register for vocational education providers and colleges.
- Resolve institution, parent, branch, and campus identities with explicit evidence.
- Add province, ownership, legal operating status, official website, and institution-level identifiers only when sourced.
- Build a source review queue for each institution and admission year.
- Import programme-level data from official school admission plans.
- Integrate the unified catalogue into ATLAS search and recommendation without changing the existing student-owned Atlas workspace or writing shared catalogue data into student records.
- Add admin-only review and publication workflow after the source and security design is tested.

## Safety boundary

This tranche changes source code and static reference data only. It does not write to Firebase, change Firestore rules, call production services, or deploy Vercel.
