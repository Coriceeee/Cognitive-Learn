import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { clearAtlasAspirationDraftOnOwnerChange } from './atlasAspirationDraftSession';

/** Module-lifetime auth observer: remains active after the ATLAS editor unmounts. */
let currentUid = auth.currentUser?.uid ?? null;
onAuthStateChanged(auth, user => {
  const nextUid = user?.uid ?? null;
  if (clearAtlasAspirationDraftOnOwnerChange(currentUid, nextUid)) currentUid = nextUid;
});
