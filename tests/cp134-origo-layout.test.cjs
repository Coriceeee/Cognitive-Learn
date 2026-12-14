const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const css = fs.readFileSync(path.join(root, "src/styles/63-cla-origo-workspace.css"), "utf8");
const page = fs.readFileSync(path.join(root, "src/page/origo/OrigoPage.tsx"), "utf8");
const sharedUi = fs.readFileSync(path.join(root, "src/styles/24-cla-subpages-ui.css"), "utf8");

test("ORIGO dashboard shell is centered and uses the available desktop width", () => {
  assert.match(page, /<main className="profile-page cla-origo-page">/);
  assert.match(page, /<section className="profile-shell cla-origo-shell">/);
  assert.match(css, /\.cla-origo-shell\s*\{[\s\S]*?width:\s*min\(100%,\s*1480px\)/);
  assert.match(css, /max-width:\s*1480px/);
  assert.match(css, /margin-inline:\s*auto/);
  assert.match(css, /box-sizing:\s*border-box/);
});

test("ORIGO dashboard retains responsive summary, next-step and status-card layouts", () => {
  assert.match(css, /@media \(max-width: 860px\)/);
  assert.match(css, /@media \(max-width: 680px\)/);
  assert.match(css, /\.cla-origo-summary\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\)/s);
  assert.match(css, /\.cla-origo-status-grid\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\)/s);
});


test("ORIGO dashboard inherits the same Inter typography as the other CLA workspaces", () => {
  assert.match(sharedUi, /\.atlas-page,\s*\.lumen-page,\s*\.orion-page,\s*\.pulse-page,\s*\.haven-page,\s*\.cla-study-abroad-page,\s*\.cla-origo-page\s*\{[\s\S]*?font-family:\s*Inter/);
  assert.match(sharedUi, /\.cla-study-abroad-page button,\s*\.cla-origo-page button\s*\{\s*font-family:\s*inherit/);
});
