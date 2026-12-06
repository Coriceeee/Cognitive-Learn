const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const login=read("src/page/auth/LoginPage.tsx");
const css=read("src/styles/68-cla-login-minimal-daylight.css");
const art=read("src/assets/cla-login-learning-orb.svg");

test("CP127: one primary heading and no duplicated explanatory panels",()=>{
 assert.equal((login.match(/<h1\\b/g)||[]).length,1);
 assert.equal((login.match(/<h2\\b/g)||[]).length,1);
 assert.doesNotMatch(login,/cla-login-role-note|cla-login-first-journey__steps|cla-login-module-strip|cla-login-auth__eyebrow/);
});
test("CP127: illustration is abstract and contains no people or text labels",()=>{
 assert.match(art,/graduation cap/);
 assert.match(art,/floating book tile/);
 assert.match(art,/chart tile/);
 assert.match(art,/target tile/);
 assert.doesNotMatch(art,/<text\\b|Student|person|human/);
});
test("CP127: layout adapts to narrow screens without fixed-height clipping",()=>{
 assert.match(css,/min-height:100svh/);
 assert.match(css,/overflow-x:clip/);
 assert.match(css,/grid-template-columns:minmax\\(0,1fr\\)/);
 assert.match(css,/max-width:520px/);
 assert.match(css,/prefers-reduced-motion/);
});
