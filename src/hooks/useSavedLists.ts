import { useCallback, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Local-storage Saved Collections (beta)
//
// TODO(auth-migration): When Supabase Auth ships post-beta, on first sign-in:
//   1. Read patiopro.collections.v1 from localStorage.
//   2. Batch-upsert into `saved_lists` + `saved_list_patios` (preserve order
//      via `added_at`, accent_color from `accent`).
//   3. On success, clear the localStorage key.
//   4. Show one-time toast: "We brought your X collections with you."
// ---------------------------------------------------------------------------

export type ListAccent = "acid" | "mixed" | "sky";

export const accentHex: Record<ListAccent, string> = {
  acid: "#e8ff00",
  mixed: "#FB923C",
  sky: "#38BDF8",
};

const STORAGE_KEY = "patiopro.collections.v1";
const STORAGE_VERSION = 1 as const;

export interface LocalCollection {
  id: string;
  name: string;
  accent: ListAccent;
  patioIds: string[];
  createdAt: string;
  updatedAt: string;
}

interface CollectionsStore {
  collections: LocalCollection[];
  version: typeof STORAGE_VERSION;
}

// Legacy-compat shape so existing components continue to compile.
export interface SavedList {
  id: string;
  name: string;
  accent_color: ListAccent;
  created_at: string;
  updated_at: string;
}

export interface SavedListPatio {
  list_id: string;
  patio_id: string;
  added_at: string;
}

function toSavedList(c: LocalCollection): SavedList {
  return {
    id: c.id,
    name: c.name,
    accent_color: c.accent,
    created_at: c.createdAt,
    updated_at: c.updatedAt,
  };
}

// ---- storage helpers -------------------------------------------------------

let storageWarned = false;

function safeRead(): CollectionsStore {
  if (typeof window === "undefined") return { collections: [], version: STORAGE_VERSION };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { collections: [], version: STORAGE_VERSION };
    const parsed = JSON.parse(raw) as Partial<CollectionsStore>;
    if (!parsed || !Array.isArray(parsed.collections)) {
      return { collections: [], version: STORAGE_VERSION };
    }
    return { collections: parsed.collections, version: STORAGE_VERSION };
  } catch {
    return { collections: [], version: STORAGE_VERSION };
  }
}

function safeWrite(store: CollectionsStore) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    if (!storageWarned) {
      storageWarned = true;
      toast("Saved Patios won't persist in private browsing.");
    }
  }
}

// ---- in-memory store with subscribers --------------------------------------

let state: CollectionsStore = safeRead();
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function setState(updater: (s: CollectionsStore) => CollectionsStore) {
  state = updater(state);
  safeWrite(state);
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

function getSnapshot() {
  return state;
}

function getServerSnapshot() {
  return { collections: [], version: STORAGE_VERSION } as CollectionsStore;
}

function useStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// ---- public hooks ----------------------------------------------------------

export function useSavedLists() {
  const s = useStore();
  // newest first (matches previous Supabase ordering)
  const data = [...s.collections]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map(toSavedList);
  return { data, isLoading: false } as const;
}

export function useSavedList(listId: string | undefined) {
  const s = useStore();
  const c = listId ? s.collections.find((x) => x.id === listId) : undefined;
  return { data: c ? toSavedList(c) : null, isLoading: false } as const;
}

export function useAllListPatios() {
  const s = useStore();
  const data: SavedListPatio[] = [];
  for (const c of s.collections) {
    c.patioIds.forEach((pid, idx) => {
      data.push({
        list_id: c.id,
        patio_id: pid,
        // synthesize a stable added_at so ordering is preserved
        added_at: new Date(
          new Date(c.createdAt).getTime() + idx
        ).toISOString(),
      });
    });
  }
  return { data, isLoading: false } as const;
}

export function useListPatios(listId: string | undefined) {
  const s = useStore();
  const c = listId ? s.collections.find((x) => x.id === listId) : undefined;
  const data: SavedListPatio[] = c
    ? c.patioIds.map((pid, idx) => ({
        list_id: c.id,
        patio_id: pid,
        added_at: new Date(new Date(c.createdAt).getTime() + idx).toISOString(),
      }))
    : [];
  return { data, isLoading: false } as const;
}

// ---- mutations: expose { mutateAsync, isPending } -------------------------

function useMut<TArgs, TRet>(fn: (a: TArgs) => Promise<TRet> | TRet) {
  const [isPending, setPending] = useState(false);
  const mutateAsync = useCallback(
    async (args: TArgs) => {
      setPending(true);
      try {
        const r = await fn(args);
        return r;
      } finally {
        setPending(false);
      }
    },
    [fn]
  );
  return { mutateAsync, isPending };
}

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `c_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function useCreateList() {
  return useMut(async ({ name, accent_color }: { name: string; accent_color: ListAccent }) => {
    const now = new Date().toISOString();
    const c: LocalCollection = {
      id: newId(),
      name,
      accent: accent_color,
      patioIds: [],
      createdAt: now,
      updatedAt: now,
    };
    setState((s) => ({ ...s, collections: [c, ...s.collections] }));
    return toSavedList(c);
  });
}

export function useDeleteList() {
  return useMut(async (listId: string) => {
    setState((s) => ({
      ...s,
      collections: s.collections.filter((c) => c.id !== listId),
    }));
  });
}

export function useRenameList() {
  return useMut(async ({ listId, name }: { listId: string; name: string }) => {
    setState((s) => ({
      ...s,
      collections: s.collections.map((c) =>
        c.id === listId ? { ...c, name, updatedAt: new Date().toISOString() } : c
      ),
    }));
  });
}

export function useUpdateListAccent() {
  return useMut(async ({ listId, accent }: { listId: string; accent: ListAccent }) => {
    setState((s) => ({
      ...s,
      collections: s.collections.map((c) =>
        c.id === listId ? { ...c, accent, updatedAt: new Date().toISOString() } : c
      ),
    }));
  });
}

export function useToggleListPatio() {
  return useMut(
    async ({ listId, patioId, add }: { listId: string; patioId: string; add: boolean }) => {
      setState((s) => ({
        ...s,
        collections: s.collections.map((c) => {
          if (c.id !== listId) return c;
          const has = c.patioIds.includes(patioId);
          let next = c.patioIds;
          if (add && !has) next = [...c.patioIds, patioId];
          else if (!add && has) next = c.patioIds.filter((p) => p !== patioId);
          else return c;
          return { ...c, patioIds: next, updatedAt: new Date().toISOString() };
        }),
      }));
    }
  );
}
