# Structured Evidence V2 — sourced tuition preview
Base: 15986393955844fdc4ac8cc823acfe731ae02f0c. V1 source data unchanged.

- ATLAS links to PRONOIA using an exact public tuition record ID only. Invalid or repeated IDs do not select a record. Selecting a row requires explicit confirmation before computing a preview.
- Shared HAVEN/PRONOIA budget component reads the current budget, living, other costs, cap and stress assumption. It uses the existing annual VND engine with both aid amounts deliberately excluded (gross-cost scenario), not the aid or tuition values entered for a different plan.
- Selection and preview are transient; no Firestore schema/rules, autosave or existing checklist changes. Reload requires confirmation again. Source ID, reviewed date, status and engine version are visible; persistent Evidence Record integration is still open.
- Corrected double-escaped digit regex in budget input and draft validation by sharing a strict VND parser. Empty is not zero; integer 0 is valid. Draft validation still permits blank fields.
- All eight estimates are scoped to UIT cohort 2025, not 2027. No new data records or admission decisions. The three CP147 schema gaps remain partially addressed, not closed.
- Full repository regression/build, browser route, owner-scoped save/reload and production checks remain required.
