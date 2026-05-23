import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, X, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { useToast } from "@/hooks/use-toast";
import { DatestampPill } from "@/components/DatestampPill";

interface HappyHourRow {
  id: string;
  venue_name: string;
  neighborhood: string | null;
  days: string | null;
  start_time: string | null;
  end_time: string | null;
  deal: string | null;
  full_details: string | null;
  focus: string | null;
  price: string | null;
  vibe: string | null;
  status: string;
  needs_verification: boolean;
  is_active: boolean;
  patio_id: string | null;
  details: string | null;
  time_range: string | null;
  website: string | null;
  instagram: string | null;
  phone: string | null;
  address: string | null;
  updated_at: string;
  created_at: string;
}

type Filter = "tbc" | "needs_verification" | "confirmed" | "inactive" | "all";

const FIELDS: { key: keyof HappyHourRow; label: string; type?: "text" | "time" | "textarea" }[] = [
  { key: "venue_name", label: "Venue" },
  { key: "neighborhood", label: "Neighborhood" },
  { key: "days", label: "Days (e.g. Mon–Fri)" },
  { key: "start_time", label: "Start", type: "time" },
  { key: "end_time", label: "End", type: "time" },
  { key: "deal", label: "Short deal" },
  { key: "full_details", label: "Full details", type: "textarea" },
  { key: "focus", label: "Focus (e.g. cocktails)" },
  { key: "price", label: "Price ($, $$, $$$)" },
  { key: "vibe", label: "Vibe" },
  { key: "website", label: "Website" },
  { key: "instagram", label: "Instagram" },
];

export default function AdminHappyHours() {
  const { isAdmin, isLoading: roleLoading } = useUserRole();
  const { toast } = useToast();
  const [rows, setRows] = useState<HappyHourRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("tbc");
  const [openId, setOpenId] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, Partial<HappyHourRow>>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchRows = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("happy_hours")
      .select("*")
      .order("needs_verification", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(500);
    if (!error && data) setRows(data as unknown as HappyHourRow[]);
    setLoading(false);
  };

  useEffect(() => {
    if (isAdmin) fetchRows();
  }, [isAdmin]);

  const counts = useMemo(() => ({
    all: rows.length,
    tbc: rows.filter((r) => r.status === "tbc").length,
    needs_verification: rows.filter((r) => r.needs_verification).length,
    confirmed: rows.filter((r) => r.status === "confirmed" && r.is_active).length,
    inactive: rows.filter((r) => !r.is_active).length,
  }), [rows]);

  const filtered = useMemo(() => {
    switch (filter) {
      case "tbc": return rows.filter((r) => r.status === "tbc");
      case "needs_verification": return rows.filter((r) => r.needs_verification);
      case "confirmed": return rows.filter((r) => r.status === "confirmed" && r.is_active);
      case "inactive": return rows.filter((r) => !r.is_active);
      default: return rows;
    }
  }, [rows, filter]);

  const setField = (id: string, key: keyof HappyHourRow, value: string) => {
    setEdits((prev) => ({ ...prev, [id]: { ...prev[id], [key]: value === "" ? null : value } }));
  };

  const saveRow = async (row: HappyHourRow, patch: Partial<HappyHourRow>) => {
    setSavingId(row.id);
    const { error } = await supabase
      .from("happy_hours")
      .update(patch as never)
      .eq("id", row.id);
    setSavingId(null);
    if (error) {
      toast({ title: "Save failed", description: error.message, variant: "destructive" });
      return false;
    }
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, ...patch } : r)));
    setEdits((prev) => {
      const next = { ...prev };
      delete next[row.id];
      return next;
    });
    return true;
  };

  const handleApprove = async (row: HappyHourRow) => {
    const patch: Partial<HappyHourRow> = {
      ...edits[row.id],
      status: "confirmed",
      needs_verification: false,
      is_active: true,
    };
    const ok = await saveRow(row, patch);
    if (ok) toast({ title: "Approved", description: `${row.venue_name} marked as confirmed.` });
  };

  const handleReject = async (row: HappyHourRow) => {
    if (!confirm(`Reject and deactivate happy hour for ${row.venue_name}?`)) return;
    const ok = await saveRow(row, { is_active: false, needs_verification: false });
    if (ok) toast({ title: "Rejected", description: `${row.venue_name} hidden from the app.` });
  };

  const handleSaveOnly = async (row: HappyHourRow) => {
    const patch = edits[row.id];
    if (!patch || Object.keys(patch).length === 0) return;
    const ok = await saveRow(row, patch);
    if (ok) toast({ title: "Saved", description: `${row.venue_name} updated.` });
  };

  if (roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#040A14" }}>
        <span className="font-mono text-[11px] text-muted-foreground">checking access…</span>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3" style={{ background: "#040A14" }}>
        <h1 className="font-display italic font-black text-[24px]">Admins only.</h1>
        <Link to="/" className="font-mono uppercase text-[11px] text-muted-foreground tracking-[0.14em]">
          ← Back to map
        </Link>
      </div>
    );
  }

  const FILTERS: { key: Filter; label: string }[] = [
    { key: "tbc", label: "TBC" },
    { key: "needs_verification", label: "Needs review" },
    { key: "confirmed", label: "Confirmed" },
    { key: "inactive", label: "Inactive" },
    { key: "all", label: "All" },
  ];

  return (
    <div className="min-h-screen pb-16" style={{ background: "#040A14" }}>
      <div
        className="sticky top-0 z-10 px-5 py-3 flex items-center justify-between"
        style={{ background: "#040A14", borderBottom: "1px solid rgba(255,255,255,0.07)" }}
      >
        <Link
          to="/admin"
          className="flex items-center gap-1 label-caps text-[11px] text-muted-foreground"
          style={{ letterSpacing: "0.14em" }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Admin
        </Link>
        <span className="font-mono uppercase text-[10px] tracking-[0.14em] text-muted-foreground">
          Happy Hour Moderation
        </span>
      </div>

      <div className="px-5 pt-5 flex flex-col gap-3">
        <DatestampPill>Verification queue</DatestampPill>
        <h1 className="font-display italic font-black text-[32px] leading-tight text-foreground">
          Mod the deals.
        </h1>
        <p className="font-serif text-[14px] text-muted-foreground">
          Approve TBC venues once you have confirmed times. Edits save to the live app.
        </p>
      </div>

      <div className="px-5 mt-5 flex gap-2 overflow-x-auto no-scrollbar">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className="label-caps text-[11px] px-3 h-8 border-2 transition-all shrink-0"
              style={{
                borderColor: active ? "#e8ff00" : "rgba(255,255,255,0.07)",
                background: active ? "rgba(232,255,0,0.08)" : "transparent",
                color: active ? "#e8ff00" : "#64748B",
                boxShadow: active ? "3px 3px 0 rgba(232,255,0,0.4)" : "none",
                letterSpacing: "0.14em",
              }}
            >
              {f.label} · {counts[f.key]}
            </button>
          );
        })}
      </div>

      <div className="px-5 mt-6 flex flex-col gap-3">
        {loading && <span className="font-mono text-[11px] text-muted-foreground">loading…</span>}
        {!loading && filtered.length === 0 && (
          <span className="font-serif italic text-muted-foreground">Nothing here.</span>
        )}
        {filtered.map((r) => {
          const open = openId === r.id;
          const isTbc = r.status === "tbc";
          const accent = !r.is_active ? "#64748B" : isTbc ? "#FB923C" : r.needs_verification ? "#38BDF8" : "#e8ff00";
          const statusLabel = !r.is_active ? "Inactive" : isTbc ? "TBC" : r.needs_verification ? "Needs review" : "Confirmed";
          const dirty = !!edits[r.id] && Object.keys(edits[r.id]).length > 0;
          const get = (k: keyof HappyHourRow) => {
            const e = edits[r.id]?.[k];
            return (e !== undefined ? e : r[k]) ?? "";
          };
          return (
            <div
              key={r.id}
              className="p-4 border-2 transition-colors"
              style={{
                background: "#0D1829",
                borderColor: open ? "rgba(232,255,0,0.4)" : "rgba(255,255,255,0.07)",
              }}
            >
              <button
                onClick={() => setOpenId(open ? null : r.id)}
                className="w-full text-left flex items-start justify-between gap-3"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span
                      className="label-caps text-[10px] px-2 py-[3px] border-2"
                      style={{ borderColor: accent, color: accent, letterSpacing: "0.14em" }}
                    >
                      {statusLabel}
                    </span>
                    {r.neighborhood && (
                      <span className="font-mono uppercase text-[10px] tracking-[0.12em] text-muted-foreground">
                        {r.neighborhood}
                      </span>
                    )}
                    {!r.patio_id && (
                      <span className="font-mono uppercase text-[10px] tracking-[0.12em]" style={{ color: "#FB923C" }}>
                        no patio link
                      </span>
                    )}
                  </div>
                  <p className="font-display italic font-black text-[18px] text-foreground leading-tight">
                    {r.venue_name}
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground mt-1">
                    {r.days || "—"} · {r.start_time?.slice(0, 5) || "??"}–{r.end_time?.slice(0, 5) || "??"}
                  </p>
                </div>
              </button>

              {open && (
                <div className="mt-4 flex flex-col gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    {FIELDS.map(({ key, label, type }) => (
                      <label key={String(key)} className={`flex flex-col gap-1 ${type === "textarea" ? "col-span-2" : ""}`}>
                        <span className="label-caps text-[10px] text-muted-foreground" style={{ letterSpacing: "0.14em" }}>
                          {label}
                        </span>
                        {type === "textarea" ? (
                          <textarea
                            value={String(get(key))}
                            onChange={(e) => setField(r.id, key, e.target.value)}
                            rows={3}
                            className="font-mono text-[12px] bg-background border-2 px-2 py-1.5 text-foreground"
                            style={{ borderColor: "rgba(255,255,255,0.07)" }}
                          />
                        ) : (
                          <input
                            type={type === "time" ? "time" : "text"}
                            value={type === "time" ? String(get(key)).slice(0, 5) : String(get(key))}
                            onChange={(e) => setField(r.id, key, e.target.value)}
                            className="font-mono text-[12px] bg-background border-2 px-2 py-1.5 text-foreground"
                            style={{ borderColor: "rgba(255,255,255,0.07)" }}
                          />
                        )}
                      </label>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t" style={{ borderColor: "rgba(255,255,255,0.07)" }}>
                    <button
                      onClick={() => handleApprove(r)}
                      disabled={savingId === r.id}
                      className="label-caps text-[11px] px-3 h-9 border-2 flex items-center gap-1.5 disabled:opacity-50"
                      style={{
                        borderColor: "#e8ff00",
                        background: "rgba(232,255,0,0.08)",
                        color: "#e8ff00",
                        boxShadow: "3px 3px 0 rgba(232,255,0,0.4)",
                        letterSpacing: "0.14em",
                      }}
                    >
                      <Check className="h-3.5 w-3.5" /> Approve {dirty && "& save"}
                    </button>
                    {dirty && (
                      <button
                        onClick={() => handleSaveOnly(r)}
                        disabled={savingId === r.id}
                        className="label-caps text-[11px] px-3 h-9 border-2 flex items-center gap-1.5 disabled:opacity-50"
                        style={{
                          borderColor: "#38BDF8",
                          color: "#38BDF8",
                          letterSpacing: "0.14em",
                        }}
                      >
                        <Save className="h-3.5 w-3.5" /> Save only
                      </button>
                    )}
                    <button
                      onClick={() => handleReject(r)}
                      disabled={savingId === r.id}
                      className="label-caps text-[11px] px-3 h-9 border-2 flex items-center gap-1.5 disabled:opacity-50"
                      style={{
                        borderColor: "#64748B",
                        color: "#64748B",
                        letterSpacing: "0.14em",
                      }}
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                    <span className="font-mono text-[10px] text-muted-foreground ml-auto self-center">
                      updated {new Date(r.updated_at).toLocaleDateString("en-CA", { month: "short", day: "numeric" })}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
