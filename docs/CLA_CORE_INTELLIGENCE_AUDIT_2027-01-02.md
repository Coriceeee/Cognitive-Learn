# CLA Core Intelligence — source audit

Date: 2027-01-02. Audited source: `1e2dddd18d09ad7fe6c3b6b258fc60107553fc56`. This is a partial source audit, not a runtime or empirical validation report.

## Algorithm registry (initial entries)

| Component | Source | Version / role | Evidence status |
|---|---|---|---|
| ACMA exploration | `src/lib/careerExploration.ts` | career-exploration-rubric-v2 | Source and UI integration contracts inspected; runtime not rerun |
| Legacy career scoring | `src/engines/career/careerScoring.ts` | legacy-career-normalized-v2 | Source inspected; production call graph pending |
| Career explanation | `src/lib/careerExplanation.ts` | Ranking and weight comparison | Test source inspected; implementation pending audit |
| ACMA replay | `research/acma/replay.mjs` | M0–M3 comparison | Test source inspected; empirical evidence not established |
| ACMA stress | `research/acma/stress.mjs` | Synthetic stress | Test source inspected; runtime not rerun |
| Cognitive trace | `src/lib/nexusCognitiveAudit.ts` | Read-only admin audit | Source inspected; proxy availability is WARN, not scientific PASS |

## ACMA exact scoring contract

Inputs: domain interest integer 0–4; school evidence with nonblank termId and termLabel, source student_transcripts or legacy, all mapped grades finite and within 0–10; explicitly chosen weight W within 0–100. Source metadata acceptance is not independent authentication of grades.

A = round2(10 × mean(mapped grades)); I = 25 × rating; S = round2(I × W/100 + A × (100-W)/100). Contributions individually rounded to two decimals. Both axes required even at endpoints W=0 or W=100. Missing is null; observed zero remains zero. No fixed mapping for education or creative; interest stays visible. Probability is null. Highest IDs preserve ties. Ranking display needs separate careerExplanation audit.

| Domain | Mapped subjects |
|---|---|
| technology | math, informatics |
| engineering | math, physics |
| health | biology, chemistry |
| business | math, civicEducation |
| humanities | literature, history |
| science | math, physics, chemistry |
| law | literature, civicEducation |
| education | none |
| creative | none |

Mapping is an exploratory CLA rubric, not independently validated occupational standards. Reflection activities, skills, values and conditions are not extra scoring features. SCI/MAS/CSL, finance and sensitive attributes are not ACMA ranking inputs.

## Hand calculation (synthetic)

Technology: math=8, informatics=10, interest=4, W=50. A=90, I=100, contributions 45 and 50, S=95. Matches expected value in `tests/cla-acma-production-replay.test.mjs`. This is arithmetic/source verification, not a newly executed test or career outcome.

## Risks and exit gates

- Legacy scoring maps GPA <=0 to 50 and missing cognitive weights to 50. Trace reachable callers before changing compatibility semantics; do not conflate with ACMA.
- Mapping provenance and independent reference evaluation remain open. Do not manufacture teacher labels. If unavailable, empirical ACMA validation is NOT EVALUABLE.
- NOESIS mapping/proxy definition and engine dependencies, prediction, Bayesian shadow, adaptation and all production consumers require further audit. MAS naming conflict across original documents must be resolved against actual implementation.
- Both Vercel statuses were success at audited SHA; push workflow query returned no runs. Neither establishes production E2E or research validity.
- Run existing career-decision, NOESIS, prediction and adaptive regression gates against a recorded local SHA. Preserve research data and avoid production Rules deployment.
- No runtime, formula or UI behavior changed by this documentation checkpoint.
