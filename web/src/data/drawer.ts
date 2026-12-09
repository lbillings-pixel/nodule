// Your drawer: stones made and kept on this device (IndexedDB). Nothing leaves it.
import type { MadeStone } from "./stones";

const DB = "nodule";
const STORE = "drawer";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    t.onerror = () => reject(t.error);
  });
}

export const drawer = {
  keep: (s: MadeStone): Promise<IDBValidKey> => tx("readwrite", (st) => st.put({ ...s, made_at: s.made_at ?? Date.now() })),
  get: (id: string): Promise<MadeStone | undefined> => tx("readonly", (st) => st.get(id) as IDBRequest<MadeStone | undefined>),
  remove: (id: string): Promise<undefined> => tx("readwrite", (st) => st.delete(id)),
  /** How many stones are kept (without reading their pictures). */
  count: (): Promise<number> => tx("readonly", (st) => st.count()),
  async list(): Promise<MadeStone[]> {
    const all = await tx("readonly", (st) => st.getAll() as IDBRequest<MadeStone[]>);
    return all.sort((a, b) => (b.made_at ?? 0) - (a.made_at ?? 0));
  },
};

/** The stone made last in this session, before it is kept (so its page can show it). */
export const session = new Map<string, MadeStone>();
