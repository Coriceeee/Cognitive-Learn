import {before,after,beforeEach,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {collection,doc,setDoc,getDoc,getDocs,query,limit,serverTimestamp,updateDoc,deleteDoc} from 'firebase/firestore';
const PROJECT='demo-cla-national-review',H='a'.repeat(64),E='A'.repeat(20);
let env;
const db=u=>u?env.authenticatedContext(u).firestore():env.unauthenticatedContext().firestore();
const ref=(d,h=H,e=E)=>doc(d,'national_identity_reviews',h,'events',e);
const note=(over={})=>({schemaVersion:1,subjectHash:H,reviewerUid:'admin1',subjectLabel:'Synthetic public institution',recordCount:2,decision:'EVIDENCE_COLLECTED',evidenceUrl:'https://example.test/decision',note:'Synthetic evidence note.',createdAt:serverTimestamp(),...over});
before(async()=>{const host=process.env.FIRESTORE_EMULATOR_HOST??'';const m=/^(127\.0\.0\.1|localhost):(\d+)$/.exec(host);assert.ok(m&&Number(m[2])>=1024&&Number(m[2])<=65535,'Local emulator required');assert.equal(process.env.GCLOUD_PROJECT||process.env.GCP_PROJECT||PROJECT,PROJECT);env=await initializeTestEnvironment({projectId:PROJECT,firestore:{host:m[1],port:Number(m[2]),rules:readFileSync(new URL('../firestore.rules.CANDIDATE_NATIONAL_REVIEW',import.meta.url),'utf8')}});});
beforeEach(async()=>{await env.clearFirestore();await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await Promise.all([['admin1','admin',true],['admin2','admin',true],['student1','student',true],['inactive','admin',false]].map(([id,role,active])=>setDoc(doc(d,'users',id),{role,active})));});});
after(async()=>{await env?.cleanup();});
test('admin append and second admin read; bounded listing only',async()=>{await assertSucceeds(setDoc(ref(db('admin1')),note()));await assertSucceeds(getDoc(ref(db('admin2'))));const col=collection(db('admin2'),'national_identity_reviews',H,'events');await assertSucceeds(getDocs(query(col,limit(20))));await assertFails(getDocs(col));await assertFails(getDocs(query(col,limit(21))));});
test('student, anonymous and inactive admin cannot read or append',async()=>{await assertSucceeds(setDoc(ref(db('admin1')),note()));for(const u of [null,'student1','inactive']){const d=db(u);await assertFails(getDoc(ref(d)));await assertFails(setDoc(ref(d,H,'B'.repeat(20)),note({reviewerUid:u??'anonymous'})));await assertFails(getDocs(query(collection(d,'national_identity_reviews',H,'events'),limit(20))));}});
test('author, snapshot and event identifier bound; malformed and approval writes denied',async()=>{const d=db('admin1');for(const change of [{reviewerUid:'admin2'},{subjectHash:'b'.repeat(64)},{decision:'APPROVED'},{evidenceUrl:'http://example.test'},{evidenceUrl:'https://user@example.test/a'},{evidenceUrl:'https://example.test/?token=abc'},{recordCount:0},{note:'short'},{published:true},{createdAt:new Date(0)}])await assertFails(setDoc(ref(d),note(change)));await assertFails(setDoc(ref(d,'not-a-hash'),note({subjectHash:'not-a-hash'})));await assertFails(setDoc(ref(d,H,'short'),note()));});
test('immutable evidence notes and closed publication collection',async()=>{const d=db('admin1');await assertSucceeds(setDoc(ref(d),note()));await assertFails(updateDoc(ref(d),{note:'Modified evidence note.'}));await assertFails(deleteDoc(ref(d)));await assertFails(setDoc(doc(d,'national_verified_institutions','i1'),{name:'Fake'}));await assertFails(getDoc(doc(db('student1'),'national_verified_institutions','i1')));});

test('published catalogue only exposes active release to active student/admin; every client write denied',async()=>{
 const release='a'.repeat(64),old='b'.repeat(64);
 await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await Promise.all([
 setDoc(doc(d,'national_catalogue','current'),{releaseId:release,count:1}),
 setDoc(doc(d,'national_catalogue_releases',release,'institutions','i1'),{name:'Synthetic current'}),
 setDoc(doc(d,'national_catalogue_releases',old,'institutions','i1'),{name:'Synthetic old'})]);});
 for(const u of ['student1','admin1']){const d=db(u),p=doc(d,'national_catalogue','current'),c=collection(d,'national_catalogue_releases',release,'institutions');await assertSucceeds(getDoc(p));await assertSucceeds(getDoc(doc(c,'i1')));await assertSucceeds(getDocs(query(c,limit(25))));await assertFails(getDocs(c));await assertFails(getDocs(query(c,limit(26))));await assertFails(getDoc(doc(d,'national_catalogue_releases',old,'institutions','i1')));await assertFails(setDoc(p,{releaseId:old}));await assertFails(setDoc(doc(c,'fake'),{name:'Fake'}));await assertFails(deleteDoc(doc(c,'i1')));}
 for(const u of [null,'inactive']){const d=db(u);await assertFails(getDoc(doc(d,'national_catalogue','current')));await assertFails(getDoc(doc(d,'national_catalogue_releases',release,'institutions','i1')));}
});
