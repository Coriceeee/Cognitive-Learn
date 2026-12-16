# CP147 — National Admission Evidence Coverage and Review Queue

## Purpose

CP147 makes the admission-data gaps actionable. It does not claim that CLA already has a complete national admission database and it does not turn missing local records into claims that an institution does not offer a programme or has not published an admission plan.

The first tranche adds a deterministic coverage matrix for the 36-institution curated registry across 2024, 2025, 2026 and 2027, plus a per-institution source-review queue and explicit schema blockers.

## Current evidence baseline

The current curated registry is reviewed as of 2026-12-16. Its scope is 36 institutions, not a national census.

| Admission year | Institutions with a source | Method-reviewed institutions | Institutions with cutoff records | Institutions with programme records | Institutions with combination evidence |
|---|---:|---:|---:|---:|---:|
| 2026 | 36 | 21 | 17 | 19 | 9 |
| 2025 | 13 | 7 | 5 | Not tracked in the current pathway catalogue | Not tracked |
| 2024 | 12 | 8 | 3 | Not tracked in the current pathway catalogue | Not tracked |
| 2027 | No year-specific source rows in the local registry | Not assessed | Not assessed | Not tracked | Not tracked |

The 2027 state means **not found in the local CLA registry**. It is not proof that an institution has not published a 2027 plan. The queue therefore asks reviewers to check each institution's official portal.

The CP147 matrix contains 144 institution-year rows (36 institutions × 4 years). It records the current local state for official sources, methods, programmes, combinations, quotas and cutoffs. Tuition, scholarships and structured eligibility are reported separately as schema gaps because the existing admission data model does not yet represent them.

## What was implemented

- `src/lib/admissionEvidenceCoverage.ts` builds the 144-row coverage matrix.
- The queue distinguishes a verified method record from an official archive that still needs method-level review.
- Programme, combination and quota statuses are only assessed against the existing 2026 pathway catalogue.
- A missing cutoff means no cutoff row has been imported into CLA; it does not mean the institution has no cutoff.
- 2027 source checks use the institution's own official portal as the review destination.
- `tools/atlas_national_coverage.mjs` includes the new evidence matrix in `reports/evidence/cla_atlas_national_coverage.json`.
- `tests/cp147-national-admission-evidence-coverage.test.mjs` protects the counts and the missing-data semantics.
- The focused test is part of `npm test` and the GitHub Actions decision-roadmap workflow.

## Official source landscape and access constraints

### Ministry admission-unit directory

Primary source: https://tuyensinh.moet.gov.vn/ts/thong-tin

The Ministry portal showed 405 admission units on 2026-11-25. CLA currently checks in only 20 source rows. The 405 count is the source-reported number of admission units, not a count of independent schools and not a national denominator. A complete official CSV/export is still required before the remaining rows can be imported.

The review-only importer remains the required path:

```powershell
npm run atlas:prepare:moet-directory -- --input .\data\admission_sources\moet-directory.csv --as-of 2026-12-17 --output .\data\admission_sources\moet-directory-review.json
```

Do not build the missing rows from search snippets, third-party school lists, or guessed codes.

### Ministry open-data portal

Primary source: https://data.moet.gov.vn/

A fresh public-page review on 2026-12-17 confirms that the portal currently displays **0 published open datasets**, **5 data services** and **89 shared catalogues**. The public dataset page says that no datasets have been published. This is important: the portal's existence and its catalogue count do not provide a downloadable national school directory.

The listed data services are primarily integrations for the digital student-record database. Their published service specifications require an authorization token; the token is issued through the Ministry's integration process, and participating software providers/schools must register and have their server IP authorized. The portal explicitly states that it does not expose the actual connection address or credentials and does not open the connection merely because a user views the service description. CLA must not probe protected endpoints, reuse undocumented credentials, or put tokens in source control.

Consequently, the portal is a valid place to monitor for future open datasets and a possible formal data-sharing route, but it is **not currently a public source for the 405-row admission-unit export**. A catalogue API or service description is not the underlying institution data.

Reviewed public pages:
- Open-data landing page: https://data.moet.gov.vn/ (0 datasets; 5 services; 89 shared catalogues at review time).
- Published datasets page: https://data.moet.gov.vn/du-lieu-mo (no datasets available).
- Shared catalogues: https://data.moet.gov.vn/danh-muc-dung-chung (89 catalogues, not the admissions institution register).
- Data services: https://data.moet.gov.vn/dich-vu-du-lieu (service descriptions only; authorization required for protected integrations).
- Example service authorization specification: https://data.moet.gov.vn/dich-vu-du-lieu/tra-cuu-danh-sach-loai-danh-muc-dung-chung.

Do not attempt to use a protected integration endpoint without authorization, and do not place credentials or tokens in the repository.

### Vocational education

The vocational provider register must remain separate from the university and Ministry admission-unit register.

- Circular 76/2026/TT-BGDĐT governs vocational admission: https://vanban.chinhphu.vn/?docid=219555&orggroupid=4&pageid=27160
- Circular 77/2026/TT-BGDĐT defines the vocational occupation catalogue: https://vanban.chinhphu.vn/?classid=1&docid=219658&pageid=27160&typegroupid=6

The Ministry's specialized vocational database is a candidate authoritative source at https://gdnn.moet.gov.vn (the endpoint is referenced by a vocational college's official data-update plan); the current public access path and a complete downloadable provider export have not yet been verified. Obtain an authorized export or a public Ministry dataset before creating the provider register.

A public-policy update on system restructuring reported 234 public vocational education institutions as of 2026-10-27 and stated that restructuring was continuing: https://xaydungchinhsach.chinhphu.vn/tap-trung-trien-khai-thuc-hien-quyet-liet-viec-sap-xep-co-so-giao-duc-dai-hoc-giao-duc-nghe-nghiep-119261102110104149.htm. That figure is a dated count of public institutions only; it is not a complete count of public and private vocational providers.

### 2027 admission monitoring

The Ministry has begun the 2027 admissions planning and consultation cycle: https://dangcongsan.org.vn/tin-tuc-hoat-dong/hoi-nghi-trien-khai-cong-tac-tuyen-sinh-trinh-do-dai-hoc-cao-dang-nganh-giao-duc-mam-non-nam-2027.html. CLA should monitor official Ministry guidance and each institution's own admission portal. A 2027 record must not be copied from 2026 or inferred from a draft announcement.

## Evidence model requirements for the next tranche

Every admission fact must be stored at the correct grain:

- institution and admission unit;
- campus or delivery location, when explicitly published;
- admission year and programme/major code;
- admission method and its exact conditions;
- subject combination or aptitude route, preserving source terminology;
- published quota, marked as planned or final;
- cutoff by year, method, campus, programme and score scale;
- tuition by programme, academic year, fee type and payment schedule;
- scholarship by scheme, eligibility, value, quantity and deadline.

Every fact needs its official source URL, publication/effective date where available, retrieval date, human review date, source status and notes about exceptions. Do not compare cutoffs across different score scales or methods without an explicit, reviewed conversion rule.

## Next work gates

1. Obtain the complete official Ministry admission-unit export and preserve every source row, code and name.
2. Obtain an authoritative vocational-provider export through a public source or an authorized Ministry/Sở data-sharing route.
3. Resolve duplicate codes, parent institutions, member schools, campuses and branches with explicit source evidence.
4. Extend the 2026 programme and combination catalogue, then backfill 2024/2025 history without borrowing facts across years.
5. Add structured quota, tuition, scholarship and eligibility records.
6. Add a human review and publication workflow before any newly collected records become recommendation evidence.
7. Re-run the complete offline, Firestore emulator, TypeScript/build and browser acceptance gates.

## Safety boundary

CP147 changes static source-coverage code, tests and evidence reporting only. It does not write student data to Firestore, does not change Firestore Rules, does not call protected Ministry APIs, does not modify Firebase Hosting or Vercel configuration, and does not deploy production.
