import { useEffect, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { toast } from "sonner";
import {
  accentHex,
  useAllListPatios,
  useSavedLists,
  useToggleListPatio,
} from "@/hooks/useSavedLists";
import { NewCollectionModal } from "./NewCollectionModal";

interface Props {
  open: boolean;
  onClose: () => void;
  patioId: string;
  patioName: string;
}

export function SaveToCollectionSheet({ open, onClose, patioId, patioName }: Props) {
  const { data: lists = [], isLoading, userId, authReady } = useSavedLists();
  const { data: allItems = [] } = useAllListPatios();
  const toggle = useToggleListPatio();
  const [newOpen, setNewOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (open) setMounted(true);
    else if (mounted) {
      const t = setTimeout(() => setMounted(false), 200);
      return () => clearTimeout(t);
    }
  }, [open, mounted]);

  useEffect(() => {
    if (!mounted) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mounted]);

  if (!mounted) return null;

  const itemsByList: Record<string, Set<string>> = {};
  for (const it of allItems) {
    if (!itemsByList[it.list_id]) itemsByList[it.list_id] = new Set();
    itemsByList[it.list_id].add(it.patio_id);
  }

  const countByList: Record<string, number> = {};
  for (const it of allItems) {
    countByList[it.list_id] = (countByList[it.list_id] ?? 0) + 1;
  }

  const handleToggle = async (listId: string, listName: string) => {
    const inList = itemsByList[listId]?.has(patioId) ?? false;
    try {
      await toggle.mutateAsync({ listId, patioId, add: !inList });
      if (!inList) {
        toast.success(`Saved to ${listName}`, { icon: <Check className="h-4 w-4" style={{ color: "#e8ff00" }} /> });
      } else {
        toast(`Removed from ${listName}`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update");
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[70] transition-opacity"
        style={{
          background: "rgba(0,0,0,0.6)",
          opacity: open ? 1 : 0,
          transitionDuration: open ? "300ms" : "200ms",
        }}
        onClick={onClose}
      />
      <div
        className="fixed left-0 right-0 bottom-0 z-[71] flex flex-col"
        style={{
          background: "#0D1829",
          borderTop: "2px solid rgba(255,255,255,0.07)",
          maxHeight: "75vh",
          transform: open ? "translateY(0)" : "translateY(100%)",
          transition: `transform ${open ? "300ms ease-out" : "200ms ease-in"}`,
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
        >
          <h3 className="font-display italic font-black text-[20px] text-foreground leading-tight truncate pr-3">
            Save {patioName} to…
          </h3>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground shrink-0"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {!authReady || isLoading ? (
            <div className="py-10 text-center font-mono text-[11px] text-muted-foreground uppercase tracking-[0.14em]">
              Loading…
            </div>
          ) : !userId ? (
            <div className="px-5 py-8">
              <p className="font-serif text-[14px] text-foreground">
                Sign in to build collections that sync across devices.
              </p>
            </div>
          ) : lists.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="font-serif italic text-[14px] text-muted-foreground mb-4">
                No collections yet. Make your first one.
              </p>
            </div>
          ) : (
            <div className="flex flex-col">
              {lists.map((l) => {
                const inList = itemsByList[l.id]?.has(patioId) ?? false;
                const count = countByList[l.id] ?? 0;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => handleToggle(l.id, l.name)}
                    disabled={toggle.isPending}
                    className="flex items-center gap-3 w-full px-5 py-4 text-left transition-colors hover:bg-[rgba(232,255,0,0.04)]"
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
                  >
                    <span
                      className="inline-block rounded-full shrink-0"
                      style={{ width: 10, height: 10, background: accentHex[l.accent_color] }}
                    />
                    <span className="flex-1 font-display italic font-bold text-[16px] text-foreground truncate">
                      {l.name}
                    </span>
                    <span
                      className="font-mono uppercase text-[10px] tracking-[0.14em]"
                      style={{ color: "#64748B" }}
                    >
                      {count} {count === 1 ? "spot" : "spots"}
                    </span>
                    <span
                      className="ml-1 inline-flex items-center justify-center shrink-0"
                      style={{
                        width: 22,
                        height: 22,
                        border: `1.5px solid ${inList ? "#e8ff00" : "rgba(255,255,255,0.2)"}`,
                        background: inList ? "rgba(232,255,0,0.16)" : "transparent",
                      }}
                    >
                      {inList && <Check className="h-3 w-3" style={{ color: "#e8ff00" }} />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {userId && (
          <div className="p-4" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
            <button
              type="button"
              onClick={() => setNewOpen(true)}
              className="w-full flex items-center justify-center gap-2 py-3 font-mono uppercase tracking-[0.14em] text-[12px]"
              style={{
                border: "2px dashed rgba(255,255,255,0.18)",
                color: "#e8ff00",
                background: "transparent",
              }}
            >
              <Plus className="h-4 w-4" />
              New collection
            </button>
          </div>
        )}
      </div>

      <NewCollectionModal
        open={newOpen}
        onClose={() => setNewOpen(false)}
      />
    </>
  );
}
