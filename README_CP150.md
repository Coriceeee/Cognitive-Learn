# CP150 — Knowledge Base Audit (read-only)

Requires CP149 files already installed in Cognitive-Learn. Copy `src`, `tools`, `tests` into the project, preserving existing files. From project root:

```
node --test tests/cla-kb-audit-install.test.mjs
node tools/cla_install_kb_audit.mjs
npx tsc --noEmit
npm run build
```

Open Admin, select ATLAS, click Kiểm toán Knowledge Base (Admin). The panel is added to the existing AdminPage, with a link to `/admin?cluster=atlas-admission#atlas-kb-audit`. Existing status remains `partial`. Source metadata comes from `.github/admissions-source-baseline.json` via the CP149 classifier. Coverage is calculated by existing CP147 and national catalog helpers. No network fetch, Firestore write, source verification or publication occurs. After a legitimate source baseline update, run `node tools/cla_install_kb_audit.mjs --refresh` before building. The script checks known source anchors before modifying existing files, and is idempotent. Review `git diff` before committing. The installer tests use synthetic fixtures; full repository compilation and browser navigation need local validation. The panel does not verify active production Rules or implement shared approval/version history. No credentials or personal data should be copied into the baseline. Do not deploy Rules or publish incomplete data based on this panel.
