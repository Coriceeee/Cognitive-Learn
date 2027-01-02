import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../../lib/firebase';
import { ADMISSION_SESSION_YEAR, createAdmissionSession, sameAdmissionSession } from '../../../lib/admissionSessionState';
import type { AdmissionSessionInputs, AdmissionSessionOwner, AdmissionSessionRecord } from '../../../lib/admissionSessionState';

type Session = {owner: AdmissionSessionOwner; record: AdmissionSessionRecord | null};
type AdmissionSessionContextValue = {sessionKey:number; record:AdmissionSessionRecord | null;
  save:(values:AdmissionSessionInputs)=>boolean; clear:()=>boolean};
const AdmissionSessionContext = createContext<AdmissionSessionContextValue | null>(null);
export const useAdmissionSession = () => useContext(AdmissionSessionContext);

/** In-memory only, mounted under AccessGate. Never a server-verified profile or research record. */
export function AdmissionSessionProvider({children}:{children:ReactNode}) {
  const [session,setSession] = useState<Session | null>(null);
  const active = useRef<AdmissionSessionOwner | null>(null);
  const generation = useRef(0);
  useEffect(() => {
    let mounted = true;
    const invalidate = () => { active.current = null; generation.current += 1; if (mounted) setSession(null); };
    const stop = onAuthStateChanged(auth,user=>{
      if (!mounted || (user?.uid ?? null) !== (auth.currentUser?.uid ?? null)) return;
      invalidate();
      if (!user) return;
      const owner = {uid:user.uid,generation:generation.current};
      active.current = owner;
      setSession({owner,record:null});
    },()=>{if(mounted) invalidate();});
    return ()=>{mounted=false; invalidate(); stop();};
  },[]);
  const owner = session?.owner ?? null;
  const current = () => sameAdmissionSession(owner,active.current,auth.currentUser?.uid);
  const update = (record:AdmissionSessionRecord | null) => {
    if (!current()) return false;
    setSession(previous => previous && sameAdmissionSession(previous.owner,owner,auth.currentUser?.uid)
      && current() ? {...previous,record} : previous);
    return true;
  };
  const value: AdmissionSessionContextValue | null = session && current() ? {
    sessionKey:session.owner.generation, record:session.record,
    save: raw => {const record=createAdmissionSession(raw,ADMISSION_SESSION_YEAR); return record ? update(record) : false;},
    clear:()=>update(null),
  } : null;
  return <AdmissionSessionContext.Provider value={value}>{children}</AdmissionSessionContext.Provider>;
}
