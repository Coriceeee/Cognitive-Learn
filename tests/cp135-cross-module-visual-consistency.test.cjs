const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

test("the cross-module visual contract loads after legacy module CSS", () => {
  const entry = read("src/styles.css");
  assert.ok(entry.indexOf("70-cla-visual-hierarchy.css") >= 0);
  assert.ok(entry.indexOf("71-cla-cross-module-consistency.css") > entry.indexOf("70-cla-visual-hierarchy.css"));
});

test("all primary workspaces use one font family and readable type scale", () => {
  const css = read("src/styles/71-cla-cross-module-consistency.css");
  for (const page of ["student-page", "profile-page", "lumen-page", "atlas-page", "orion-page", "pulse-page", "haven-page", "cla-evidentia-page"]) {
    assert.ok(css.includes("." + page), "missing typography scope for " + page);
  }
  assert.match(css, /font-family: var\(--cla-ui-font-family\) !important/);
  assert.match(css, /font-size: 15px !important/);
  assert.match(css, /font-size: 12px !important/);
});

test("all module headers use one logo size and one header rhythm", () => {
  const css = read("src/styles/71-cla-cross-module-consistency.css");
  for (const header of ["student-floating-header", "profile-floating-header", "lumen-floating-header", "atlas-floating-header", "orion-floating-header", "pulse-floating-header", "haven-floating-header", "cla-evidentia-header"]) {
    assert.ok(css.includes("." + header), "missing shared header rule for " + header);
  }
  assert.match(css, /--cla-ui-logo-width: 112px/);
  assert.match(css, /--cla-ui-logo-height: 38px/);
  assert.match(css, /min-height: var\(--cla-ui-header-height\)/);
  assert.match(css, /object-fit: contain !important/);
});

test("normal workspaces share one centered content rail and dense ORIGO pages retain their accepted width", () => {
  const css = read("src/styles/71-cla-cross-module-consistency.css");
  assert.match(css, /--cla-ui-content-width: 1360px/);
  assert.match(css, /max-width: var\(--cla-ui-content-width\) !important/);
  assert.match(css, /profile-page\.cla-origo-page > \.cla-origo-shell[\s\S]*?max-width: 1480px !important/);
  assert.match(css, /\.cla-transcript-page > \.profile-shell[\s\S]*?max-width: 1480px !important/);
});

test("logo and content rails scale together on tablet and mobile", () => {
  const css = read("src/styles/71-cla-cross-module-consistency.css");
  assert.match(css, /@media \(max-width: 760px\)/);
  assert.match(css, /--cla-ui-logo-width: 96px/);
  assert.match(css, /@media \(max-width: 520px\)/);
  assert.match(css, /--cla-ui-logo-width: 88px/);
});
