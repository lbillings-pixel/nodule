// Your drawer: stones made and kept on this device (IndexedDB). Nothing leaves it.
import type { MadeStone } from "./stones";

const DB = "nodule";
const STORE = "drawer";
/** Kept stones' 3D volumes (ADR 0026 s.2), apart from the stones so that listing the
 * drawer never reads them (a few MB each). */
const VOLUMES = "volumes";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 2);
    // version 1 had the drawer only: make whichever store is missing
    r.onupgradeneeded = () => {
      for (const [name, keyPath] of [[STORE, "id"], [VOLUMES, "id"]] as const)
        if (!r.result.objectStoreNames.contains(name)) r.result.createObjectStore(name, { keyPath });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>, store = STORE): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    t.onerror = () => {
      db.close();
      reject(t.error);
    };
    t.onabort = () => {
      db.close();
      reject(t.error ?? new Error("aborted"));
    };
  });
}

/** A stored 3D volume: its voxels gzipped, with the generator that drew them. */
export interface StoredVolume {
  id: string;
  format: 2;
  generator: string; // the generator bundle's name (it carries the source's hash)
  meta: { id: string; dims: [number, number, number]; voxel_mm: number; cut_index: number; summary: string; face_map: [number, number, number, number] };
  rgba: Blob; // gzip
  t: Blob; // gzip
}

export const drawer = {
  keep: (s: MadeStone): Promise<IDBValidKey> => tx("readwrite", (st) => st.put({ ...s, made_at: s.made_at ?? Date.now() })),
  get: (id: string): Promise<MadeStone | undefined> => tx("readonly", (st) => st.get(id) as IDBRequest<MadeStone | undefined>),
  /** Take a stone out, with its 3D volume. */
  async remove(id: string): Promise<undefined> {
    await tx("readwrite", (st) => st.delete(id), VOLUMES).catch(() => undefined);
    return tx("readwrite", (st) => st.delete(id));
  },
  /** How many stones are kept (without reading their pictures). */
  count: (): Promise<number> => tx("readonly", (st) => st.count()),
  async list(): Promise<MadeStone[]> {
    const all = await tx("readonly", (st) => st.getAll() as IDBRequest<MadeStone[]>);
    return all.sort((a, b) => (b.made_at ?? 0) - (a.made_at ?? 0));
  },
  keepVolume: (v: StoredVolume): Promise<IDBValidKey> => tx("readwrite", (st) => st.put(v), VOLUMES),
  getVolume: (id: string): Promise<StoredVolume | undefined> => tx("readonly", (st) => st.get(id) as IDBRequest<StoredVolume | undefined>, VOLUMES),
};

/** The stone made last in this session, before it is kept (so its page can show it). */
export const session = new Map<string, MadeStone>();
