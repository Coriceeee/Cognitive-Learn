import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {advisorDecisionStore as entryStore, createAdvisorDecisionStore} from '../src/lib/advisorDecisionStore.ts';
import {advisorDecisionStore as legacyStore} from '../src/lib/advisorDecisionContext.ts';
import {studentDecisionLedger} from '../src/lib/studentDecisionSnapshot.ts';

test('entry and advisor engine share the same account-scoped singleton',()=>{
 assert.equal(entryStore,legacyStore);
 const store=createAdvisorDecisionStore(()=> 'CURRENT');
 const record={data:{kind:'goal',value:{majorName:'A',universityName:'B',majorCode:'123',year:2026}},pin:{owner:'A'},createdAt:100};
 store.register(record);
 assert.ok(store.read('A','goal','/pronoia/inputs',101));
 assert.equal(store.read('B','goal','/pronoia/inputs',101),null);
 store.clear();
 assert.equal(store.read('A','goal','/pronoia/inputs',101),null);
 assert.ok(studentDecisionLedger);
});
test('startup state has no runtime import of career or admissions data',()=>{
 const main=readFileSync('src/main.tsx','utf8');
 const store=readFileSync('src/lib/advisorDecisionStore.ts','utf8');
 assert.ok(main.includes("from './lib/advisorDecisionStore';"));
 assert.ok(!main.includes("from './lib/advisorDecisionContext';"));
 assert.equal(store.split('\n').filter(l=>l.startsWith('import ')&&!l.startsWith('import type ')).length,1);
});
test('login uses the existing lighter full logo and retains the PNG master',()=>{
 const login=readFileSync('src/page/auth/LoginPage.tsx','utf8');
 assert.ok(login.includes('assets/logo cla.webp'));
 assert.ok(statSync('src/assets/logo cla.webp').size<statSync('src/assets/logo cla.png').size/10);
});
test('late login CSS is loaded only by the login entry, with original order preserved',()=>{
 const main=readFileSync('src/styles.css','utf8');
 const login=readFileSync('src/page/auth/LoginPage.tsx','utf8');
 const css=readFileSync('src/styles/login-polish.css','utf8');
 const paths=[...css.matchAll(/@import "([^"]+)";/g)].map(x=>x[1]);
 assert.deepEqual(paths.map(p=>Number(p.slice(2,4))),Array.from({length:16},(_,i)=>80+i));
 assert.ok(paths.every(p=>!main.includes('@import "./styles/'+p.slice(2)+'";')));
 assert.ok(login.includes('import "../../styles/login-polish.css";'));
});
