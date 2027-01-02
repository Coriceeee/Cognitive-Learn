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


## Source audit extension (2027-01-02)

| Engine | Implementation | Actual method and scope |
|---|---|---|
| NOESIS | `src/lib/cognitiveAdapter.ts`, `src/engines/cognitive/cognitiveEngine.ts`, `src/lib/cognitiveCompositeFormula.ts` | cla-cognitive-proxy-v2; direct or first available proxy inputs, rounded; missing values stored as numeric zero with availability metadata, never evidence of observed zero |
| Prediction | `src/engines/prediction/predictionEngine.ts`, `predictionFeatures.ts`, `predictionValidation.ts` | Prediction Rule Engine v2.1.0-heuristic, NOT_CALIBRATED; weighted improvement up to 2 points, final score capped at 10; study hours excluded |
| Temporal | `src/lib/temporalStudentIntelligence.ts` | cla-temporal-v1; time-weighted EMA, 7-day half-life, >=3 distinct days and >=7-day span; max 10 recent records; >28-day gap or missing breaks series; descriptive only |
| Bayesian | `src/lib/bayesianFeedbackShadow.ts` | cla-bayes-weekly-shadow-v1; weekly Bernoulli event completion >=60%, Beta priors (1,1), (2,2), (1,2); requires >=3 regular weekly reports and reviewed trace; shadow only, unvalidated IID assumption |
| Allocation | `src/lib/studyTimeAllocation.ts` | orion-gap-diminishing-v1; maximize sum gap_i * log(1 + extra half-hour blocks_i), exact greedy marginal gain for discrete separable concave objective; not predicted learning gain |
| Pareto | `src/lib/scenarioDecision.ts` | orion-pareto-v1; maximize heuristic gain and feasibility, minimize hours, risk and hours caps are hard constraints, preserve equal options |
| Adaptive | `src/lib/adaptiveNextCycle.ts` | cla-adaptive-next-cycle-v1; reviewed, server-confirmed own history and >=2 reports; completion <60% or actual hours <75% of previous plan reduce workload cap; no score-delta-driven policy, no automatic assignment |
| Career explanation | `src/lib/careerExplanation.ts` | competition ranking, retain ties at top-three boundary, no display ranking with fewer than two comparable groups; weight comparison calls the same ACMA engine |
| Legacy career | `src/engines/career/careerEngine.ts` | calls legacy scoreCareer; has synthetic confidence formula and default substitutions; reachable UI/API call graph still pending (connector search returned no results) |

### NOESIS formula and naming reconciliation

SCI/sci, actionConsistency, studyConsistency, planCompletionRate in that priority; MAS/mas, motivationLevel, motivation; CSL/csl, learningStrategy. Direct saved values take precedence. GVI=min(100,20*monthly goal changes); BDI=abs(current completion-previous completion); FRI=.6*abandonment+.4*context switching; CRI=.5*SCI+.3*MAS+.2*CSL, unless direct valid values exist. Composite=round(.3*SCI+.25*MAS+.2*CSL+.25*CRI). If CRI is derived, effective weights before intermediate rounding are .425/.325/.25; CRI is not an independent measure. Keep production MAS name Meaning Alignment Score while documenting that Master Protocol's Motivation & Action Stability has broader proposed construct. No psychometric or calibrated confidence claim.

### Boundary hardening

Commits 494a691 and b1ea101 add fail-closed checks for explicit availableDimensions/missingDimensions at the direct prediction validation boundary, and regression cases for missing, contradictory, duplicate, malformed metadata and observed zero. Inputs without metadata retain the legacy numeric contract, so upstream provenance gates are still necessary. No scoring coefficients or model formula changed. Tests authored, not yet executed in this audit environment.

### Open verification

- Local call graph for legacy career, model consumers and Gemini handoff; connector code search yielded no matches, not proof of absence.
- Rerun all core regressions and build on synchronized HEAD. Earlier build in local log preceded fast-forward of 13 commits.
- Do not commit local generated dist/tsbuildinfo changes accidentally; preserve research data.
- Empirical ACMA validation, production deployment/runtime, independent rubric evidence and psychometrics remain unverified.
