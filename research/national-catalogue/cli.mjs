// Deliberately emulator-only. Never invokes production Firebase.
import {readFileSync,writeFileSync} from 'node:fs';
import {compileRelease,sourceIndex,recordHash} from './release.mjs';
const args=process.argv.slice(2),cmd=args[0];
function check(ok,msg){if(!ok)throw Error(msg);}
if(cmd==='index'){
 check(args.length===2,'index OUTPUT.json');
 const rows=sourceIndex().map(r=>({...r,sha256:recordHash(r)}));
 writeFileSync(args[1],JSON.stringify(rows,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({sourceRecords:rows.length,approvalCount:0}));
}else if(cmd==='plan'||cmd==='apply-emulator'){
 check(args.length===3,cmd+' MANIFEST.json OUTPUT.json');
 const manifest=JSON.parse(readFileSync(args[1],'utf8'));
 const plan=compileRelease(manifest);
 writeFileSync(args[2],JSON.stringify(plan,null,2)+'\n',{flag:'wx'});
 if(cmd==='apply-emulator'){
  check(plan.mode==='SYNTHETIC'&&plan.count>0,'Only nonempty synthetic releases allowed in emulator writer');
  const host=process.env.FIRESTORE_EMULATOR_HOST??'',project='demo-cla-national-review';
  check(/^(127\.0\.0\.1|localhost):[0-9]{4,5}$/.test(host),'Explicit loopback emulator required');
  check(Number(host.split(':')[1])>=1024&&Number(host.split(':')[1])<=65535,'Invalid local port');
  check((process.env.GCLOUD_PROJECT??project)===project&&(process.env.GCP_PROJECT??project)===project,'Fixed demo project only');
  const {initializeApp,deleteApp,getFirestore}=await import('../../functions/nationalCatalogueAdmin.mjs');
  const app=initializeApp({projectId:project});
  try{
   const db=getFirestore(app);
   const root=db.collection('national_catalogue_releases').doc(plan.releaseId);
   const pointer=db.collection('national_catalogue').doc('current');
   // Deterministic ID, identical replays, no publication before all rows exist.
   for(let i=0;i<plan.rows.length;i+=400){
    const batch=db.batch();for(const r of plan.rows.slice(i,i+400))batch.set(root.collection('institutions').doc(r.id),r);await batch.commit();
   }
   const stored=await root.collection('institutions').get();
   const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
   const expected=new Map(plan.rows.map(r=>[r.id,JSON.stringify(canonical(r))]));
   check(stored.size===plan.count&&stored.docs.every(d=>expected.get(d.id)===JSON.stringify(canonical(d.data()))),'Release row content mismatch');
   await db.runTransaction(async tx=>{const before=await tx.get(pointer);const revision=before.exists?(before.data().revision??0)+1:1;tx.set(pointer,{schema:plan.schema,releaseId:plan.releaseId,count:plan.count,reviewedAsOf:plan.reviewedAsOf,mode:plan.mode,revision});});
   console.log('Synthetic release activated on isolated emulator only.');
  }finally{await deleteApp(app);}
 }
 console.log(JSON.stringify({mode:plan.mode,releaseId:plan.releaseId,count:plan.count,assignedSourceRecords:plan.assignedSourceRecords}));
}else throw Error('Commands: index OUTPUT, plan MANIFEST OUTPUT, apply-emulator MANIFEST OUTPUT');
