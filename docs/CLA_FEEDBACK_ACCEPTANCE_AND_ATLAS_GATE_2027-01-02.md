# CLA feedback acceptance and ATLAS baseline — 2027-01-02

## ATLAS baseline evidence (local, user-reported)
Tested commit: 2bd61fa7b61f9bc52cf76b81bf66aedb0f13a515.
16/16 npm regression groups, 160 passing test invocations, no failures; four-source audit and identity worksheet succeeded; national review security gate static + emulator PASS; production build PASS (Vite 2.38s). Not evidence of a live deployment or full national coverage.
Reports: reports/admission/four-source-audit-2027-01-02T09-24-30-885Z/summary.json; reports/admission/identity-review-20270102-162431.csv; reports/security/firestore_emulator_national-review_gate.json. These are local paths supplied in transcript, not uploaded or committed by this document.
Snapshot: 2684 records (MOET 405, PUBLIC 382, QCVN2025 1717, HCM_GDNN 180), 413 name groups, 402 cross-source groups, 27 ambiguous groups, 1706 singleton records. Worksheet priorities P1 75, P2 903, P3 0, P4 1706. Nine SHA-256 inputs and offline/browser parity checked. Verified links and published records both 0, national denominator and distinct active count null. HCM reported 281, 101 missing. Last local CP153 resume 20261224-232343 failed verification at page 19; actual current source total and availability not rechecked. QCVN candidate extraction reported 1717 and no errors, not legal identity validation.

## Feedback acceptance gate (cross-cutting, no eighth batch)
Status: IMPLEMENTED means code/documented behavior exists, not device or user acceptance. OPEN means further implementation or evidence needed. Original 14 Figma screenshots not individually rechecked in current session; register below is reconstructed from existing acceptance document and recorded teacher feedback, not a verbatim complete transcript.

| ID | Feedback / acceptance criterion | Batch | Status and evidence |
|---|---|---|---|
| F01 | Expand CLA name, explain purpose, plain Vietnamese guide | 1,7 | IMPLEMENTED; CLA_FIGMA_FEEDBACK_ACCEPTANCE.md, CP136 tests; independent visual review OPEN |
| F02 | Opt out of guide with truthful account persistence, guided profile entry | 1,7 | IMPLEMENTED; StudentGuidedTour and cla-figma-feedback.test.cjs; account/device behavior OPEN |
| F03 | Ten concrete activity choices, max three new selections, optional filtering, preserve old choices | 1,2 | IMPLEMENTED; CP144/149 tests; actual user acceptance OPEN |
| F04 | Plain language for academic evidence, optional reflection, friendly errors, responsive controls | 1,7 | IMPLEMENTED; Figma acceptance doc and test; 360/390/768/1280 CSS pixels, keyboard, dark theme and mobile layout OPEN |
| F05 | Save incomplete profile without pretending a cloud save happened | 4,5 | OPEN; explicit consent, owner, validation, server acknowledgement and resume tests required |
| F06 | Reduce required profile inputs without manufacturing observations | 4 | OPEN; preserve explicit missingness, distinguish incomplete profile from valid engine input |
| F07 | Privacy of student and career data | 5,6 | OPEN final production, consent/guardian/legal review; no real student records in tests |
| T01 | Explain algorithms and each module's actual AI role | 2,5 | IMPLEMENTED initial registry; verify remaining legacy and Gemini paths |
| T02 | Explain where data comes from and why it is reliable | 3,6 | Partial; source audit baseline PASS, identity/source verification OPEN |
| T03 | Show calculation and why a career is suggested | 2,6 | ACMA formula, exact replay, sensitivity, contribution and 27/27 technical gates PASS; independent rubric/reference validity OPEN |
| T04 | Demonstrate accuracy and evaluation method versus alternatives | 6 | OPEN; real authorized independent reference, M0–M3, coverage, ties, uncertainty, no invented labels |
| T05 | Explain novelty versus other products | 6 | OPEN; competitor and claim–evidence matrix, no unsupported superiority claim |
| T06 | Demonstrate whole learning loop and practical benefit | 4,6,7 | Technical components exist; end-to-end, real outcome and static/adaptive evaluation OPEN |

Before final release: map all original feedback screenshots to stable IDs; record before/after screens and commit, acceptance criteria, device tests, consented independent usability checks and second-round feedback. Mark PASS only for observed evidence at exact version. No change to ACMA formulas, storage schemas, production rules or original 7-batch structure in this document.

## Next gate
Use pinned CP153 Python environment from README_CP153.md. Run fixture tests, then resume from the prior verified local report. Preserve prior evidence, respect HTTP errors, do not stage until all pages and counts reconcile and QCVN reparses exactly. If source totals change, require fresh crawl; do not silently mix snapshots. Do not publish or merge identities automatically. Preserve generated local worktree and untracked reports; no git add . or production deployment. Batch 3 baseline PASS, final exit still OPEN.
