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

## Import the complete Ministry portal snapshot

Save every page of the official directory as HTML, ensuring the saved pages collectively contain every source row. Then run:

    node tools/import_moet_admission_units.mjs --input ./moet-page-1.html --input ./moet-page-2.html --as-of 2026-11-25 --reported-total 405 --out ./moet-admission-units.json

The importer:
- reads local saved HTML only; it does not call the live site;
- extracts the published code and name from table rows;
- preserves repeated codes and flags them for manual review;
- does not infer education level, parent, or campus relationships;
- leaves completeness PARTIAL by default.

Only after independently checking that all pages were captured and the parsed row count equals the official total should the operator add --assert-complete. Even then, SOURCE_COMPLETE means complete for that specific portal snapshot only, not complete coverage of every institution in Vietnam.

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
