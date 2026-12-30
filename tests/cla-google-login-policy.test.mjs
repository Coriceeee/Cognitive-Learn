import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {googleBrowserHints,sameOriginGoogleRedirect,googleLoginFlow,googleSignInGuidance} from '../src/lib/googleLoginPolicy.ts';
const live={protocol:'https:',host:'cognitivelearn.ai.vn',authDomain:'cognitivelearn.ai.vn',emulator:false};
test('mobile Safari and Android prefer same-origin redirect; desktop retains popup',()=>{
 for(const ua of ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/605.1','Mozilla/5.0 (Linux; Android 15) Chrome/130 Mobile'])assert.equal(googleLoginFlow({...googleBrowserHints(ua),redirectReady:sameOriginGoogleRedirect(live)}),'redirect');
 assert.equal(googleLoginFlow({...googleBrowserHints('Mozilla/5.0 (Macintosh) Safari',5),redirectReady:true}),'redirect');
 assert.equal(googleLoginFlow({...googleBrowserHints('Mozilla/5.0 (Macintosh) Safari',0),redirectReady:true}),'popup');
});
test('cross-domain, HTTP and emulator never enable redirect',()=>{
 for(const change of [{authDomain:'cognitive-learn-ai.firebaseapp.com'},{protocol:'http:'},{emulator:true},{host:'localhost:3000'}])assert.equal(sameOriginGoogleRedirect({...live,...change}),false);
 assert.equal(googleLoginFlow({mobile:true,embedded:false,redirectReady:false}),'popup');
 assert.equal(googleLoginFlow({mobile:true,embedded:false,redirectReady:false,explicitRedirect:true}),'redirect-unavailable');
});
test('known embedded browsers receive external browser guidance, even if redirect configured',()=>{
 for(const ua of ['Zalo iPhone','FBAN/FBIOS','Instagram Android','Android; wv)'])assert.equal(googleLoginFlow({...googleBrowserHints(ua),redirectReady:true,explicitRedirect:true}),'external-browser');
});
test('popup fallback is explicit and errors do not recommend disabling storage protections',()=>{
 assert.equal(googleLoginFlow({mobile:false,embedded:false,redirectReady:true,explicitRedirect:true}),'redirect');
 assert.match(googleSignInGuidance('auth/popup-blocked'),/chặn/);
 assert.match(googleSignInGuidance('auth/web-storage-unsupported'),/cùng một tab/);
 assert.equal(googleSignInGuidance('permission-denied'),null);
});
test('login handles return credential and preserves server role verification for both flows',()=>{
 const p=readFileSync('src/page/auth/LoginPage.tsx','utf8');
 assert.ok(p.includes('googleRedirectResult ??= getRedirectResult(auth)'));
 assert.ok(p.includes('await signInWithRedirect(auth, provider)'));
 assert.ok(p.includes('await finishGoogleLogin(credential.user)'));
 assert.ok(p.includes('await verifyAndRedirect(user.uid)'));
 assert.ok(p.includes('code === "auth/popup-blocked" && redirectReady'));
 assert.ok(p.includes('if (flow === "external-browser")'));
 assert.doesNotMatch(p,/\b(?:sessionStorage|localStorage|indexedDB)\b/);
 assert.match(p,/Firebase SDK owns OAuth state/);
});
