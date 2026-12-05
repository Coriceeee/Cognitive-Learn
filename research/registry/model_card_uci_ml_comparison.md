# Model Card — UCI/Hugging Face External Comparison

- **Evidence class:** E_EXTERNAL; secondary data for method feasibility only.
- **Source:** DElmazi/Student_Performance, immutable revision 85a4fba73197d748e4cfd445a5e9c2ed35ca4a21; original UCI Student Performance, DOI 10.24432/C5TG7T.
- **License:** CC BY 4.0; attribution retained in the source manifest and aggregate report.
- **Targets:** G3 final-period subject grade, analyzed separately for Mathematics and Portuguese.
- **Models:** last_G2 baseline; Ridge, Random Forest and XGBoost on academic-only (G1, G2, failures) and academic-plus-behavior (adds studytime, activities) features.
- **Split:** deterministic train/calibration/test split with grouping by identical predictor signatures. This is not participant-disjoint because no participant ID is provided.
- **Uncertainty:** split calibration residuals used for nominal 90% intervals; empirical holdout coverage is reported separately and is not guaranteed under domain shift.
- **Fixed settings:** no holdout tuning or model selection; fixed random seed and hyperparameters.
- **Not intended for:** Vietnamese THPT prediction, CLA student-level forecasts, admission chances, validating SCI/MAS/CSL, or estimating intervention effects.
- **Release policy:** raw files remain ephemeral and gitignored; aggregate artifact only; no automatic public UI export and no production model promotion.

- **Publication gate:** public UI export requires a PENDING review packet to be completed by an independent human reviewer, bound to the exact report SHA-256 and source hashes. A CLI flag alone is not approval.
