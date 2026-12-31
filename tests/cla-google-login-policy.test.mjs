import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {googleBrowserHints,sameOriginGoogleRedirect,googleLoginFlow,googleSignInGuidance,androidGoogleBrowserIntent,iosGoogleBrowserHandoff} from '../src/lib/googleLoginPolicy.ts';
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

test('Android browser handoff is fixed to CLA and never includes credentials or arbitrary redirects',()=>{
 const origin='https://cognitivelearn.ai.vn';
 const intent=androidGoogleBrowserIntent('Zalo Android',origin);
 assert.ok(intent.startsWith('intent://cognitivelearn.ai.vn/#Intent;'));
 assert.ok(intent.includes('package=com.android.chrome;'));
 assert.ok(intent.includes('S.browser_fallback_url='+encodeURIComponent(origin+'/')));
 for(const ua of ['Zalo iPhone','Mozilla Android Chrome','Zalo Desktop'])assert.equal(androidGoogleBrowserIntent(ua,origin),null);
 for(const url of ['https://evil.example','http://cognitivelearn.ai.vn','https://cognitivelearn.ai.vn.evil.example'])assert.equal(androidGoogleBrowserIntent('Zalo Android',url),null);
});

test('iOS handoff is user-initiated through Zalo only and fixed to the canonical public homepage',()=>{
 const origin='https://cognitivelearn.ai.vn';
 assert.equal(iosGoogleBrowserHandoff('Zalo iPhone',origin),'x-safari-https://cognitivelearn.ai.vn/');
 assert.equal(iosGoogleBrowserHandoff('Zalo Macintosh',origin,5),'x-safari-https://cognitivelearn.ai.vn/');
 for(const ua of ['Zalo Android','Safari iPhone','FBAN iPhone','Zalo Macintosh'])assert.equal(iosGoogleBrowserHandoff(ua,origin),null);
 for(const url of ['https://evil.example','http://cognitivelearn.ai.vn','https://cognitivelearn.ai.vn.evil.example'])assert.equal(iosGoogleBrowserHandoff('Zalo iPhone',url),null);
});
