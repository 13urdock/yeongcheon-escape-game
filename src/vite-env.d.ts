/// <reference types="vite/client" />

interface ImportMetaEnv {
  // 방명록 공유 저장소(Firestore). 둘 다 있으면 관람객끼리 메모가 공유되고, 없으면 이 폰에만 저장.
  readonly VITE_GUESTBOOK_FIRESTORE_PROJECT?: string;
  readonly VITE_GUESTBOOK_FIRESTORE_KEY?: string;
}
