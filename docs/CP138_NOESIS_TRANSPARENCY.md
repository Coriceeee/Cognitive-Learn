# CP138 — NOESIS Transparency & Scientific Explainability

**Baseline:** `cp137-student-first-journey`  
**Branch:** `cp138-noesis-transparency`  
**Specification version:** `cla-noesis-transparency-v1`  
**Production mapping version:** `cla-cognitive-proxy-v2`  
**Research claim status:** `EXPERIMENTAL_PROXY_NOT_VALIDATED`

## 1. Objective

Make the difference explicit between:

1. the construct originally proposed in the CLA project;
2. the proxy fields the production website actually reads today;
3. the separate research-only instrument fields proposed by the Research Validation Master Protocol; and
4. evidence that would be required before a validity or reliability claim can be made.

CP138 is a transparency and governance increment. It does not change the numeric scoring behavior, student records, Firebase schema, access rules, admissions decisions, or deployment configuration.

## 2. Canonical definitions and production implementation

| Index | Original design meaning | Current production proxy |
|---|---|---|
| SCI — Self Coherence Index | Coherence between learning goal, plan and action | First valid value in `SCI/sci → actionConsistency → studyConsistency → planCompletionRate`. One field is used, not a three-part calculation. |
| MAS — Meaning Alignment Score | The project proposal describes motivation, persistence and tendency to abandon goals | First valid value in `MAS/mas → motivationLevel → motivation`. Production currently uses a self-reported motivation signal only. It does not fully measure meaning alignment, persistence or abandonment. |
| CSL — Cognitive Stability Level | Behavioral stability, focus and decision fluctuation | First valid value in `CSL/csl → learningStrategy`. Production currently uses self-reported learning strategy; this is not a direct measure of cognitive or behavioral stability. |
| CRI — Cognitive Reliability Index | Dependent composite of the three core proxies | Direct `CRI/cri` if present; otherwise `0.5 × SCI + 0.3 × MAS + 0.2 × CSL` when all three are available. It is not an independent psychometric reliability measure. |
| GVI — Goal Volatility Index | Descriptive goal-change signal | Direct `GVI/gvi`; otherwise `goalSwitchFrequency × 20`, then bounded to 0–100 and rounded. |
| BDI — Behavior Drift Index | Difference between compatible observations | Direct `BDI/bdi`; otherwise absolute difference between current and previous plan-completion rates. |
| FRI — Fatigue Risk Index | Experimental behavior signal | Direct `FRI/fri`; otherwise `0.6 × taskAbandonmentRate + 0.4 × contextSwitchRate`. It does not diagnose fatigue or health. |

For each named input, the adapter checks the profile, behavior object and cognitiveMetrics object in that order. Input-name precedence is the order shown above. The first valid numeric value is used.

**MAS terminology correction:** the canonical name is **Meaning Alignment Score**, as stated in the foundational project document. “Motivation & Action Stability” is not the canonical name. The live production field remains a motivation self-report proxy; correcting the name does not make that proxy a validated measurement of meaning alignment.

## 3. Production formulas and governance

### Core proxy formulas

- SCI, MAS and CSL use the first valid direct or fallback input described above. Values are bounded to 0–100 and rounded.
- GVI uses the goal-change frequency multiplier of 20 when a direct GVI value is absent.
- BDI uses the absolute difference between two plan-completion observations when a direct BDI value is absent.
- FRI uses weights 0.6 for task abandonment and 0.4 for context switching when a direct FRI value is absent.
- CRI uses weights 0.5 / 0.3 / 0.2 for SCI / MAS / CSL when a direct CRI value is absent and all three core values are available.

The weights are centralized as exported constants in `src/lib/cognitiveAdapter.ts`; their numeric values are unchanged by CP138.

### Overall composite

The current production overall score remains:

`0.30 × SCI + 0.25 × MAS + 0.20 × CSL + 0.25 × CRI`

It is rounded to an integer. If CRI is derived from SCI/MAS/CSL, the approximate effective weights before CRI rounding are:

- SCI: 0.425
- MAS: 0.325
- CSL: 0.250

This is not an independent four-factor model: CRI reuses the three core inputs, so their contribution is partly counted again. If CRI is stored directly, this expansion does not apply.

### Missing values and zero

The adapter retains a legacy numeric slot of zero for a missing dimension, but the dimension is marked unavailable and listed in `missingDimensions`. UI and calculation eligibility must use `availableDimensions`, not infer observation from the numeric slot. A genuine observed zero remains valid when the dimension is marked available. Missing must never be silently converted into an observed zero.

### Thresholds and uncertainty

The current code contains descriptive rule thresholds:

- SCI/MAS/CSL/CRI: GOOD ≥ 75; NORMAL ≥ 45 and < 75; RISK < 45.
- GVI/BDI/FRI: GOOD < 40; NORMAL ≥ 40 and < 60; RISK ≥ 60.
- Overall risk: HIGH if FRI or BDI ≥ 70; otherwise MEDIUM if either is ≥ 40; LOW only when both FRI and BDI are available and neither reaches 40; otherwise UNKNOWN.

These are existing implementation thresholds, not validated decision cutoffs. They are now disclosed in the NOESIS guide and must not be presented as clinical, psychological, admissions or high-stakes classifications. A single snapshot does not establish a trend; trend remains UNKNOWN until there are compatible observations. The engine currently assigns `confidenceScore = 0` as a placeholder; this is not a confidence estimate. The threshold values are defined in `src/lib/cognitiveAdapter.ts`, re-exported by `src/lib/noesisIndexSpecification.ts`, and consumed by the engine from the adapter so the disclosed values and implementation share one source.

## 4. Production versus research-only measurement

The Research Validation Master Protocol and CP24 research pipeline define separate instrument fields:

- SCI: `plan_completion_rate`, `action_consistency`, `goal_action_alignment`
- MAS: `motivation_self_report`, `task_persistence_rate`, `task_abandonment_rate`
- CSL: `behavior_consistency`, `goal_switch_rate`, `context_switch_rate`

These fields are not silently read by the production adapter. They require a documented instrument, appropriate consent/assent, de-identification and an approved research workflow. The research pipeline is not the production scoring formula: it reports descriptive equal-weight composites, reverse-orients negative indicators, requires at least 70% field coverage and a minimum event count (default 7), and withholds unavailable scores. For three required fields, the 70% rule means all three are needed.

Do not merge production proxy values and research instrument values, pool incompatible MAS definitions, or treat synthetic fixtures as empirical observations.

## 5. Validation boundary

The current status remains **EXPERIMENTAL_PROXY_NOT_VALIDATED**. CP138 does not establish:

- content, structural, convergent, discriminant or criterion validity;
- internal consistency, test–retest reliability, ICC or measurement error;
- calibrated reference norms or decision thresholds;
- external validity in Vietnamese upper-secondary students;
- predictive validity or causal impact of CLA.

The Master Protocol's measurement gates remain mandatory. A formula explanation or passing software test is not psychometric evidence.

## 6. Code and evidence map

- `src/lib/noesisIndexSpecification.ts`: canonical design definitions, live proxy mapping, research-only fields, code provenance and disclosed thresholds.
- `src/lib/cognitiveAdapter.ts`: production input precedence, source details, missingness, and proxy derivations.
- `src/lib/cognitiveCompositeFormula.ts`: production overall composite weights.
- `src/lib/cognitiveExplanation.ts`: composite trace and mapping-version check.
- `src/engines/cognitive/cognitiveEngine.ts`: dimension labels, threshold behavior and trend/availability semantics.
- `src/page/lumen/components/LumenIndexGuide.tsx`: student-facing explanation of design intent, live proxy, research-only fields, formulas, thresholds and limitations.
- `research/cognitive_validation/README.md` and `research/cognitive_validation/validate.py`: separate research-only measurement pipeline.

## 7. Verification

Run on the authorized development environment:

```powershell
npm run test:cp138:noesis-transparency
npm run test:cp112:noesis-workspace
npm run check:layout
npm test
npm run build
```

The CP138 test is included in `npm test` and the GitHub Actions decision-roadmap workflow. CI passing confirms software contracts and build behavior only; it does not satisfy scientific validation gates.

## 8. Explicit non-goals

- No change to Firebase Auth, Firestore schema or Rules.
- No change to student profile or transcript data.
- No change to the numerical values of existing production formulas or weights.
- No change to ML models, prediction semantics, Gemini prompts or API.
- No admissions recommendation or automated high-stakes decision based on SCI/MAS/CSL.
- No merge to `main`, Vercel deployment or Firebase deployment in CP138.
