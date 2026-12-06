const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const css=read("src/styles/68-cla-login-minimal-daylight.css");
const art=read("src/assets/cla-login-brain-hologram.svg");

test("CP127: one primary heading and no duplicated explanatory panels",()=>{
 assert.equal((login.match(/<h1\\b/g)||[]).length,1);
 assert.equal((login.match(/<h2\\b/g)||[]).length,1);
 assert.doesNotMatch(login,/cla-login-role-note|cla-login-first-journey__steps|cla-login-module-strip|cla-login-feature-pills/);
});
test("CP127: central illustration is a non-human holographic brain",()=>{
 assert.match(login,/cla-login-brain-hologram/);
 assert.match(art,/Holographic brain silhouette/);
 assert.match(art,/neural pathways/);
 assert.doesNotMatch(art,/<text\\b|graduation cap|Student|person|human/);
});
test("CP127: responsive layout preserves the centered illustration and card on mobile",()=>{
 assert.match(css,/min-height:100svh/);
 assert.match(css,/overflow-x:clip/);
 assert.match(css,/grid-template-columns:minmax\\(0,1fr\\)/);
 assert.match(css,/cla-login-brain-hologram/);
 assert.match(css,/max-width:520px/);
 assert.match(css,/prefers-reduced-motion/);
});
test("CP127: password eye glances sideways only when the password is visible",()=>{
 assert.match(login,/cla-password-eye is-visible/);
 assert.match(login,/!passwordVisible && <path className="cla-password-eye__slash"/);
 assert.match(css,/cla-password-eye\.is-visible \.cla-password-eye__pupil\\{transform:translateX\\(2\\.5px\\)\\}/);
});
