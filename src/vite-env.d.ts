/// <reference types="vite/client" />

declare const __CLA_FIREBASE_QA__: boolean;

interface ImportMetaEnv {
  readonly VITE_CLA_GIT_COMMIT?: string;
  readonly VITE_CLA_NOESIS_EVIDENCE_ARCHIVE_ENABLED?: string;
  readonly VITE_CLA_USER_DATA_EXPORT_ENABLED?: string;
  readonly VITE_CLA_ACCOUNT_ERASURE_ENABLED?: string;
}
