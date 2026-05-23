import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, MoreVertical, Trash2, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { DatestampPill } from "@/components/DatestampPill";
import { PatioRow } from "@/components/PatioRow";
import {
  accentHex,
  useDeleteList,
  useListPatios,
  useRenameList,
  useSavedList,
  useToggleListPatio,
} from "@/hooks/useSavedLists";
import { usePatios } from "@/hooks/usePatios";
import { useHappyHours } from "@/hooks/useHappyHours";
import { buildHappyHourStatusMap } from "@/lib/happy-hour-status";


export default function SavedList() {
  const { listId } = useParams<{ listId: string }>();
  const navigate = useNavigate();
  const { data: list, isLoading: listLoading } = useSavedList(listId);
  const { data: items, isLoading: itemsLoading } = useListPatios(listId);
  const { data: patios } = usePatios();
  const remove = useToggleListPatio();
  const deleteList = useDeleteList();
  const rename = useRenameList();
  const { data: happyHours } = useHappyHours();
  const happyHourStatusMap = useMemo(() => buildHappyHourStatusMap(happyHours), [happyHours]);


  const [menuOpen, setMenuOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [newName, setNewName] = useState("");

  const rows = useMemo(() => {
    if (!items || !patios) return [];
    const byId = new Map(patios.map((p) => [p.id, p]));
    return items
      .map((it) => byId.get(it.patio_id))
      .filter((p): p is NonNullable<typeof p> => !!p)
      .sort((a, b) => (b.sun_score ?? 0) - (a.sun_score ?? 0));
  }, [items, patios]);

  const loading = listLoading || itemsLoading;

  if (!loading && !list) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3" style={{ background: "#040A14" }}>
        <p className="font-display italic font-black text-[22px]">List not found.</p>
        <Link to="/saved" className="font-mono uppercase text-[11px] tracking-[0.14em] text-muted-foreground">
          ← Your lists
        </Link>
      </div>
    );
  }

  const accent = list ? accentHex[list.accent_color] : "#e8ff00";

  const handleDelete = async () => {
    if (!listId || !list) return;
    if (!confirm(`Delete "${list.name}"? Patios stay in the database; only the collection goes.`)) return;
    try {
      await deleteList.mutateAsync(listId);
      toast.success("Collection deleted");
      navigate("/saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't delete");
    }
  };

  const handleRename = async () => {
    if (!listId) return;
    const trimmed = newName.trim();
    if (!trimmed) return;
    try {
      await rename.mutateAsync({ listId, name: trimmed });
      toast.success("Renamed");
      setRenameOpen(false);
      setMenuOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't rename");
    }
  };

  const handleRemovePatio = async (patioId: string, name: string) => {
    if (!listId) return;
    try {
      await remove.mutateAsync({ listId, patioId, add: false });
      toast(`Removed ${name}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't remove");
    }
  };

  return (
    <div className="min-h-screen pb-16" style={{ background: "#040A14" }}>
      {/* Header */}
      <div
        className="sticky top-0 z-10 px-5 py-3 flex items-center justify-between"
        style={{ background: "#040A14", borderBottom: "1px solid rgba(255,255,255,0.07)" }}
      >
        <Link
          to="/saved"
          className="flex items-center gap-1 font-mono uppercase text-[11px] tracking-[0.14em] text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Lists
        </Link>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="p-1 text-muted-foreground hover:text-foreground"
            aria-label="More"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div
                className="absolute right-0 top-full mt-1 z-20 min-w-[160px]"
                style={{
                  background: "#0D1829",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
              >
                <button
                  onClick={() => {
                    setNewName(list?.name ?? "");
                    setRenameOpen(true);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-left font-mono uppercase text-[10px] tracking-[0.14em] text-foreground hover:bg-white/5"
                >
                  <Pencil className="h-3 w-3" /> Rename
                </button>
                <button
                  onClick={handleDelete}
                  className="w-full flex items-center gap-2 px-3 py-2 text-left font-mono uppercase text-[10px] tracking-[0.14em] hover:bg-white/5"
                  style={{ color: "#FB7185" }}
                >
                  <Trash2 className="h-3 w-3" /> Delete list
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="px-5 pt-5">
        <div className="flex items-center gap-2">
          <DatestampPill>Collection</DatestampPill>
          <span
            className="inline-block"
            style={{ width: 10, height: 10, borderRadius: "9999px", background: accent }}
          />
        </div>
        {loading ? (
          <div className="h-9 mt-2" />
        ) : (
          <>
            <h1
              className="font-display italic font-black text-[32px] leading-tight text-foreground mt-2"
            >
              {list!.name}
            </h1>
            <p
              className="font-mono uppercase text-[10px] tracking-[0.14em] mt-1"
              style={{ color: accent }}
            >
              {rows.length} {rows.length === 1 ? "spot" : "spots"}
            </p>
          </>
        )}
      </div>

      <div className="px-5 mt-6">
        {loading && (
          <div className="py-12 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Loading…
          </div>
        )}

        {!loading && rows.length === 0 && (
          <div
            className="p-5 text-center"
            style={{ background: "#0D1829", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <p className="font-display italic font-bold text-[20px] text-foreground mb-2">
              No patios in this list yet.
            </p>
            <Link
              to="/"
              className="inline-block font-mono uppercase tracking-[0.14em] text-[11px] mt-2"
              style={{ color: "#e8ff00" }}
            >
              Browse the map →
            </Link>
          </div>
        )}

        {!loading && rows.length > 0 && (
          <div style={{ background: "#0D1829", border: "1px solid rgba(255,255,255,0.07)" }}>
            {rows.map((p, i) => (
              <div key={p.id} className="relative group">
                <PatioRow
                  rank={i + 1}
                  name={p.name}
                  score={p.sun_score ?? 50}
                  neighborhood={p.neighborhood}
                  bestTime={p.best_time_to_visit}
                  happyHour={happyHourStatusMap[p.id]}
                  to={`/patio/${p.id}`}

                />
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    handleRemovePatio(p.id, p.name);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-foreground opacity-60 hover:opacity-100"
                  aria-label="Remove from list"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rename modal */}
      {renameOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center px-4"
          style={{ background: "rgba(0,0,0,0.7)" }}
          onClick={() => setRenameOpen(false)}
        >
          <div
            className="w-[320px] max-w-full"
            style={{
              background: "#0D1829",
              border: "2px solid rgba(255,255,255,0.07)",
              borderTop: "2px solid #e8ff00",
              padding: "24px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <DatestampPill>Rename</DatestampPill>
            <h2 className="font-display italic font-black text-[20px] text-foreground mt-2 leading-tight">
              New name.
            </h2>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              maxLength={40}
              className="w-full mt-4 px-3 py-2 font-serif text-[14px] text-foreground focus:outline-none"
              style={{ background: "#040A14", border: "1px solid rgba(255,255,255,0.07)" }}
              onKeyDown={(e) => e.key === "Enter" && handleRename()}
            />
            <div className="mt-5 flex flex-col gap-2">
              <button
                onClick={handleRename}
                disabled={!newName.trim() || rename.isPending}
                className="w-full font-mono uppercase tracking-[0.14em] text-[12px] py-3 disabled:opacity-50"
                style={{
                  background: "#e8ff00",
                  color: "#000",
                  border: "2px solid #e8ff00",
                  boxShadow: "4px 4px 0 rgba(232,255,0,0.4)",
                }}
              >
                Save
              </button>
              <button
                onClick={() => setRenameOpen(false)}
                className="w-full font-mono uppercase tracking-[0.14em] text-[11px] py-2 text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
