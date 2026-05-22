import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Plus, Star } from "lucide-react";
import { DatestampPill } from "@/components/DatestampPill";
import { NewCollectionModal } from "@/components/NewCollectionModal";
import {
  accentHex,
  useAllListPatios,
  useSavedLists,
  type SavedList,
} from "@/hooks/useSavedLists";
import { usePatios } from "@/hooks/usePatios";
import type { Patio } from "@/types/patio";

function scoreColor(score: number) {
  if (score >= 80) return "#e8ff00";
  if (score >= 65) return "#FB923C";
  return "#94A3B8";
}

function ListCard({
  list,
  patios,
}: {
  list: SavedList;
  patios: Patio[];
}) {
  const accent = accentHex[list.accent_color];
  const count = patios.length;
  const preview = patios.slice(0, 3);
  const remaining = Math.max(0, count - preview.length);
  return (
    <Link
      to={`/saved/${list.id}`}
      className="block transition-colors"
      style={{
        background: "#0D1829",
        border: "2px solid rgba(255,255,255,0.07)",
        borderLeft: `3px solid ${accent}`,
        padding: "14px",
        marginBottom: "12px",
      }}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="font-display italic font-black text-[20px] text-foreground leading-tight truncate">
          {list.name}
        </h2>
        <span
          className="font-mono uppercase text-[10px] tracking-[0.14em] shrink-0"
          style={{ color: accent }}
        >
          {count} {count === 1 ? "spot" : "spots"}
        </span>
      </div>

      {count === 0 ? (
        <p className="font-mono uppercase text-[10px] tracking-[0.14em] text-muted-foreground">
          Empty list · tap to add
        </p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {preview.map((p) => (
            <div key={p.id} className="flex items-center gap-2.5">
              <span
                className="font-mono text-[12px] font-bold w-5 text-left shrink-0"
                style={{ color: scoreColor(p.sun_score ?? 50) }}
              >
                {p.sun_score ?? 50}
              </span>
              <span className="flex-1 font-display italic font-semibold text-[13px] text-foreground truncate">
                {p.name}
              </span>
              <span className="font-mono uppercase text-[9px] tracking-[0.12em] text-muted-foreground truncate max-w-[40%]">
                {p.neighborhood ?? "Halifax"}
              </span>
            </div>
          ))}
          {remaining > 0 && (
            <div className="font-mono uppercase text-[9px] tracking-[0.14em] text-muted-foreground/60 pl-7 mt-1">
              + {remaining} more
            </div>
          )}
        </div>
      )}
    </Link>
  );
}

export default function Saved() {
  const { data: lists, isLoading, userId, authReady } = useSavedLists();
  const { data: allItems } = useAllListPatios();
  const { data: patios } = usePatios();
  const [newOpen, setNewOpen] = useState(false);

  const patioById = useMemo(() => {
    const m = new Map<string, Patio>();
    (patios ?? []).forEach((p) => m.set(p.id, p));
    return m;
  }, [patios]);

  const itemsByList = useMemo(() => {
    const m: Record<string, Patio[]> = {};
    (allItems ?? []).forEach((it) => {
      const p = patioById.get(it.patio_id);
      if (!p) return;
      if (!m[it.list_id]) m[it.list_id] = [];
      m[it.list_id].push(p);
    });
    // sort each list by sun_score desc for preview consistency
    Object.values(m).forEach((arr) =>
      arr.sort((a, b) => (b.sun_score ?? 0) - (a.sun_score ?? 0)),
    );
    return m;
  }, [allItems, patioById]);

  const totalSaved = useMemo(() => {
    const set = new Set<string>();
    (allItems ?? []).forEach((it) => set.add(it.patio_id));
    return set.size;
  }, [allItems]);

  const loading = isLoading || !authReady;
  const showSignIn = authReady && !userId;
  const isEmpty = !loading && !showSignIn && (lists?.length ?? 0) === 0;

  return (
    <div className="min-h-screen pb-16" style={{ background: "#040A14" }}>
      {/* Header */}
      <div
        className="sticky top-0 z-10 px-5 py-3 flex items-center justify-between"
        style={{ background: "#040A14", borderBottom: "1px solid rgba(255,255,255,0.07)" }}
      >
        <Link
          to="/"
          className="flex items-center gap-1 font-mono uppercase text-[11px] tracking-[0.14em] text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Map
        </Link>
        <span className="font-mono uppercase text-[10px] tracking-[0.14em] text-muted-foreground">
          {totalSaved} saved {totalSaved === 1 ? "patio" : "patios"}
        </span>
      </div>

      <div className="px-5 pt-5">
        <div className="flex items-center gap-2">
          <DatestampPill>Your Lists</DatestampPill>
        </div>
        <h1 className="font-display italic font-black text-[32px] leading-tight text-foreground mt-2">
          Collections
        </h1>
      </div>

      <div className="px-5 mt-6">
        {loading && (
          <div className="py-12 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Loading…
          </div>
        )}

        {showSignIn && (
          <div
            className="p-5 text-center"
            style={{ background: "#0D1829", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <p className="font-display italic font-bold text-[20px] text-foreground mb-2">
              Sign in to collect.
            </p>
            <p className="font-serif text-[13px] text-muted-foreground leading-snug">
              Collections sync across devices once you're signed in.
            </p>
          </div>
        )}

        {isEmpty && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div
              className="flex items-center justify-center mb-5"
              style={{
                width: 48,
                height: 48,
                border: "2px dashed rgba(232,255,0,0.36)",
              }}
            >
              <Star className="h-5 w-5" style={{ color: "#e8ff00" }} />
            </div>
            <p className="font-display italic font-black text-[22px] text-foreground mb-2">
              No collections yet.
            </p>
            <p className="font-serif text-[14px] text-muted-foreground leading-snug mb-6 max-w-[260px]">
              Save patios you love. Group them however.
            </p>
            <button
              type="button"
              onClick={() => setNewOpen(true)}
              className="inline-flex items-center gap-2 py-3 px-5 font-mono uppercase tracking-[0.14em] text-[12px]"
              style={{
                background: "#e8ff00",
                color: "#000",
                border: "2px solid #e8ff00",
                boxShadow: "4px 4px 0 rgba(232,255,0,0.4)",
              }}
            >
              <Plus className="h-4 w-4" />
              New collection
            </button>
          </div>
        )}

        {!loading && !showSignIn && (lists?.length ?? 0) > 0 && (
          <>
            <div>
              {lists!.map((l) => (
                <ListCard
                  key={l.id}
                  list={l}
                  patios={itemsByList[l.id] ?? []}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setNewOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-3 font-mono uppercase tracking-[0.14em] text-[12px] mt-2 transition-colors hover:border-[#e8ff00]"
              style={{
                border: "2px dashed rgba(255,255,255,0.18)",
                color: "#e8ff00",
                background: "transparent",
              }}
            >
              <Plus className="h-4 w-4" />
              New collection
            </button>

            {/* Tip card */}
            <div
              className="mt-6 p-4"
              style={{ background: "#0D1829", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <span
                className="font-mono uppercase block mb-2"
                style={{ fontSize: 9, letterSpacing: "0.16em", color: "#e8ff00" }}
              >
                Tip
              </span>
              <p className="font-serif text-[13px] text-foreground leading-snug">
                Tap the heart on any patio to save it. Or build a list from a sunny day filter.
              </p>
            </div>
          </>
        )}
      </div>

      <NewCollectionModal open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}
