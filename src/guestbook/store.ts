// guestbook/store.ts — 취하리 방명록 메모 저장소. 작성자 없이 내용 + 작성일만.
// Firestore(REST)로 관람객끼리 공유. 설정은 .env.local 또는 Firebase Hosting 의 init.json. 둘 다 없으면 이 기기 localStorage에만.
// 게임 세이브와 키가 달라서 새 게임/엔딩 후에도 메모는 남는다.

export interface GuestNote {
  id: string;
  text: string;
  createdAt: string;   // ISO 날짜
  crooked?: boolean;   // 이야기용 메모(삐뚤삐뚤한 글씨)
}

export interface GuestbookStore {
  shared: boolean;                       // 다른 관람객과 공유되는지 (hostingStore 는 연결 후 확정)
  list(): Promise<GuestNote[]>;          // 최신순
  add(text: string): Promise<GuestNote>;
}

export const NOTE_MAX = 120;
const LOCAL_KEY = 'yeongcheon_guestbook_v1';

// 입력 정리: 앞뒤 공백 제거, 연속 줄바꿈 줄이기, 길이 제한. 비면 null.
export function cleanNote(raw: string): string | null {
  const t = raw.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, NOTE_MAX);
  return t.length ? t : null;
}

// 2026-11-04 형태 → "2026.11.04"
export function formatNoteDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function localStore(storage: Pick<Storage, 'getItem' | 'setItem'> | null = safeStorage()): GuestbookStore {
  const read = (): GuestNote[] => {
    try { const v = JSON.parse(storage?.getItem(LOCAL_KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
  };
  return {
    shared: false,
    async list() { return read().sort((a, b) => b.createdAt.localeCompare(a.createdAt)); },
    async add(text) {
      const note: GuestNote = { id: newId(), text, createdAt: new Date().toISOString() };
      try { storage?.setItem(LOCAL_KEY, JSON.stringify([note, ...read()].slice(0, 500))); } catch { /* 저장 실패는 무시 */ }
      return note;
    },
  };
}

// Firestore REST (SDK 없이). 컬렉션 guestbook, 필드 text(string)·createdAt(timestamp).
// 보안 규칙에서 읽기 허용 + 생성은 text 길이 제한만 허용해야 함 (README 참고).
export function firestoreStore(projectId: string, apiKey: string, fetchFn: typeof fetch = fetch): GuestbookStore {
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  type Doc = { name: string; fields?: { text?: { stringValue?: string }; createdAt?: { timestampValue?: string } } };
  const toNote = (d: Doc): GuestNote => ({
    id: d.name.split('/').pop() ?? newId(),
    text: d.fields?.text?.stringValue ?? '',
    createdAt: d.fields?.createdAt?.timestampValue ?? '',
  });
  return {
    shared: true,
    async list() {
      const res = await fetchFn(`${base}:runQuery?key=${apiKey}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ structuredQuery: {
          from: [{ collectionId: 'guestbook' }],
          orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
          limit: 200,
        } }),
      });
      if (!res.ok) throw new Error(`guestbook list ${res.status}`);
      const rows = (await res.json()) as { document?: Doc }[];
      return rows.filter((r) => r.document).map((r) => toNote(r.document!)).filter((n) => n.text);
    },
    async add(text) {
      const createdAt = new Date().toISOString();
      const res = await fetchFn(`${base}/guestbook?key=${apiKey}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { text: { stringValue: text }, createdAt: { timestampValue: createdAt } } }),
      });
      if (!res.ok) throw new Error(`guestbook add ${res.status}`);
      return toNote((await res.json()) as Doc);
    },
  };
}

function safeStorage(): Storage | null {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

// 앱에서 쓸 저장소 하나 고르기.
// 1) .env.local 의 VITE_GUESTBOOK_FIRESTORE_* 가 있으면 그것
// 2) 없으면 Firebase Hosting 이 주는 /__/firebase/init.json (projectId·apiKey) — 배포본은 설정 없이 공유됨
// 3) 둘 다 없으면(로컬 dev 등) 이 기기 localStorage
export function defaultStore(fetchFn: typeof fetch = (...a) => fetch(...a)): GuestbookStore {
  const project = import.meta.env.VITE_GUESTBOOK_FIRESTORE_PROJECT;
  const key = import.meta.env.VITE_GUESTBOOK_FIRESTORE_KEY;
  if (project && key) return firestoreStore(project, key, fetchFn);
  return hostingStore(fetchFn);
}

// init.json 을 한 번 읽어서 Firestore 로 붙고, 못 읽으면 localStorage 로.
export function hostingStore(fetchFn: typeof fetch, local: GuestbookStore = localStore()): GuestbookStore {
  let resolved: Promise<GuestbookStore> | null = null;
  const pick = () => (resolved ??= fetchFn('/__/firebase/init.json')
    .then(async (res) => {
      if (!res.ok) return local;
      const cfg = (await res.json()) as { projectId?: string; apiKey?: string };
      return cfg.projectId && cfg.apiKey ? firestoreStore(cfg.projectId, cfg.apiKey, fetchFn) : local;
    })
    .catch(() => local));
  const store: GuestbookStore & { shared: boolean } = {
    shared: true, // 배포본 기준. 로컬로 떨어지면 아래에서 false 로 바뀜
    async list() { const s = await pick(); store.shared = s.shared; return s.list(); },
    async add(text) { const s = await pick(); store.shared = s.shared; return s.add(text); },
  };
  return store;
}
