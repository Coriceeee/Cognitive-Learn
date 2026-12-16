# CP146 — ATLAS National Admission Directory Visibility

## Goal

Expose the Ministry's reviewed admission-unit snapshot inside the student-facing ATLAS discovery directory without merging it into the separate survey-name index or curated admissions-source registry.

## What changed

- The existing discovery directory continues to show the partial October 2026 survey-name index and curated admission-source registry.
- A separate, searchable section exposes the 20 checked-in rows from the Ministry admission portal snapshot.
- Ministry rows can be searched by exact official code or accent-insensitive institution name.
- Selecting a row only fills the existing public-source query. It does not submit a search, create an aspiration, write Firestore, or alter the student's profile.
- Every Ministry row remains `SOURCE_LISTED`; it is not represented as a verified admission method, programme, quota, cutoff, or active recruitment offer.
- The UI displays 20/405 and the source snapshot date. It does not calculate a national coverage percentage or denominator.

## Evidence layers must remain separate

| Layer | Current scope | Meaning |
|---|---:|---|
| Ministry admission-unit snapshot | 20/405 | Admission units listed by the Ministry portal; partial |
| Survey-name discovery index | 99 source names | Names from a partial survey attachment; not a national census |
| Curated admission-source registry | 36 institutions | Official admission entry points reviewed by CLA |
| Programme, method, combination and cutoff records | Year-specific | Separate facts requiring their own official evidence |

The same school may appear in more than one layer. Counts must not be added to claim national coverage.

## Acceptance checks

- Search by `C05`, `BKA`, and an accent-insensitive name.
- Preserve the official code exactly as published.
- Keep unknown classifications unknown.
- Display a clear source-listed warning.
- Keep the existing survey discovery search and explicit selection behaviour.
- No browser storage, Firestore writes, automatic aspiration creation, or production deployment.

## Remaining data blockers

1. Retrieve and review the remaining 385 rows from the Ministry portal snapshot; retain official STT, exact code and name.
2. Resolve duplicate codes, campuses, branches, parent institutions and status only with evidence.
3. Build a separate authoritative vocational-provider register; the Ministry admissions portal is not a complete vocational-provider census.
4. Import programme-level admission facts separately by school and year.
5. Keep national denominator null until scope and source completeness have been independently reviewed.

## Safety boundary

This CP changes the student-facing directory only. It does not change Firestore schema or Rules, does not write user data, does not change hosting configuration, and does not deploy production.
