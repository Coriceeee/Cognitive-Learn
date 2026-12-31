const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const read=p=>fs.readFileSync(p,"utf8");
test("privacy notice is public and accessible before submitting login credentials",()=>{
 const notice=read("public/cla-privacy.html");
 const login=read("src/page/auth/LoginPage.tsx");
 assert.ok(login.indexOf('href="/cla-privacy.html"')<login.indexOf('<form className="login-form'));
 for(const text of ["Firebase Authentication","Gemini","dữ liệu giả lập","không đồng nghĩa đồng ý tham gia nghiên cứu","cognitivelearn.ai@gmail.com",'id="terms"'])assert.ok(notice.includes(text),text);
 assert.doesNotMatch(notice,/<script\b|<form\b|<iframe\b/i);
});
test("privacy rights remain linked without asserting disabled operations are available",()=>{
 const menu=read("src/components/common/UserMenu.tsx");
 const data=read("src/page/seed/StudentStorageStatusPage.tsx");
 assert.ok(menu.includes('href="/cla-privacy.html"'));
 assert.ok(menu.includes('href="/student/consent"'));
 assert.ok(menu.includes('href="/origo/data"'));
 assert.ok(data.includes('VITE_CLA_USER_DATA_EXPORT_ENABLED'));
 assert.ok(data.includes('VITE_CLA_ACCOUNT_ERASURE_ENABLED'));
 assert.ok(data.includes('href="/cla-privacy.html"'));
});
test("guided profile uses existing fields and requires review before the existing validated transaction",()=>{
 const profile=read("src/page/seed/StudentProfilePage.tsx");
 const home=read("src/page/seed/StudentPage.tsx");
 const css=read("src/styles/96-cla-privacy-guided-entry.css");
 assert.ok(home.includes('/origo/profile?guided=1'));
 for(const [i,id] of ["goals","curriculum","transcript","behavior","finance"].entries())assert.ok(profile.includes('id="cla-seed-section-'+id+'" className="profile-form-section cla-origo-section" hidden={profileStep !== null && profileStep !== '+i+'}'));
 assert.ok(profile.indexOf('if (profileStep !== null) {')<profile.indexOf('const numericInputError = validateSeedNumericInput(profile)'));
 assert.ok(profile.includes('onInvalidCapture'));
 assert.ok(profile.includes('await runTransaction(db'));
 assert.ok(profile.includes('verifySeedTransaction'));
 assert.ok(css.includes('[hidden]{display:none!important}'));
});


test("privacy and user-data lifecycle controls retain safe deployment defaults",()=>{
 const env=read(".env.example");
 const qa=read(".env.mvp-qa.example");
 const server=read("functions-privacy/.env.example");
 const firebase=JSON.parse(read("firebase.json"));
 const privacy=JSON.parse(read("firebase.privacy.json"));
 assert.match(env,/VITE_CLA_STUDENT_CONSENT_GATE=false/);
 assert.match(qa,/VITE_CLA_STUDENT_CONSENT_GATE=true/);
 assert.match(env,/VITE_CLA_USER_DATA_EXPORT_ENABLED=false/);
 assert.match(env,/VITE_CLA_ACCOUNT_ERASURE_ENABLED=false/);
 assert.match(server,/CLA_CONSENT_REVOCATION_ENABLED=false/);
 assert.match(server,/CLA_USER_DATA_EXPORT_ENABLED=false/);
 assert.match(server,/CLA_ACCOUNT_ERASURE_ENABLED=false/);
 assert.equal("functions" in firebase,false);
 assert.equal(privacy.functions.source,"functions-privacy");
 assert.match(read("docs/CLA_PRIVACY_UX_RELEASE_GATE.md"),/cannot create a new product-consent record/);
});
