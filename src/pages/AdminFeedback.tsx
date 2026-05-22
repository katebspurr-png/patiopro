import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useUserRole } from "@/hooks/useUserRole";
import { DatestampPill } from "@/components/DatestampPill";
import { cn } from "@/lib/utils";

interface FeedbackRow {
  id: string;
  user_id: string | null;
  type: "bug" | "idea" | "confusion" | "love";
  screen: string | null;
  note: string;
  screenshot_url: string | null;
  email: string | null;
  user_agent: string | null;
  app_version: string | null;
  current_route: string | null;
  created_at: string;
}

const TYPE_META: Record<FeedbackRow["type"], { label: string; color: string; emoji: string }> = {
  bug:       { label: "Bug",       color: "#FB923C", emoji: "🐛" },
  idea:      { label: "Idea",      color: "#e8ff00", emoji: "💡" },
  confusion: { label: "Confusion", color: "#38BDF8", emoji: "😕" },
  love:      { label: "Love",      color: "#e8ff00", emoji: "⭐️" },
};

type Filter = "all" | FeedbackRow["type"];

export default function AdminFeedback() {
  const { isAdmin, isLoading: roleLoading } = useUserRole();
  const [rows, setRows] = useState<FeedbackRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      setLoading(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from as any)("feedback")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (!error && data) {
        const list = data as FeedbackRow[];
        setRows(list);
        // Resolve signed URLs for any stored object paths (legacy rows may hold full URLs)
        const paths = list
          .map((r) => r.screenshot_url)
          .filter((v): v is string => !!v && !/^https?:\/\//i.test(v));
        if (paths.length) {
          const { data: signed } = await supabase.storage
            .from("feedback-screenshots")
            .createSignedUrls(paths, 60 * 60);
          if (signed) {
            const map: Record<string, string> = {};
            signed.forEach((s, i) => {
              if (s.signedUrl) map[paths[i]] = s.signedUrl;
            });
            setSignedUrls(map);
          }
        }
      }
      setLoading(false);
    })();
  }, [isAdmin]);

  const resolveUrl = (v: string | null) =>
    !v ? null : /^https?:\/\//i.test(v) ? v : signedUrls[v] ?? null;

  const filtered = useMemo(
    () => (filter === "all" ? rows : rows.filter((r) => r.type === filter)),
    [rows, filter],
  );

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

  const counts = {
    all: rows.length,
    bug: rows.filter((r) => r.type === "bug").length,
    idea: rows.filter((r) => r.type === "idea").length,
    confusion: rows.filter((r) => r.type === "confusion").length,
    love: rows.filter((r) => r.type === "love").length,
  };

  return (
    <div className="min-h-screen pb-16" style={{ background: "#040A14" }}>
      {/* Header */}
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
          Beta Inbox
        </span>
      </div>

      <div className="px-5 pt-5 flex flex-col gap-3">
        <DatestampPill>Beta Feedback</DatestampPill>
        <h1 className="font-display italic font-black text-[32px] leading-tight text-foreground">
          The inbox.
        </h1>
      </div>

      {/* Filter tabs */}
      <div className="px-5 mt-5 flex gap-2 overflow-x-auto no-scrollbar">
        {(["all", "bug", "idea", "confusion", "love"] as Filter[]).map((f) => {
          const active = filter === f;
          const label = f === "all" ? "All" : TYPE_META[f].label;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="label-caps text-[11px] px-3 h-8 border-2 transition-all shrink-0"
              style={{
                borderColor: active ? "#e8ff00" : "rgba(255,255,255,0.07)",
                background: active ? "rgba(232,255,0,0.08)" : "transparent",
                color: active ? "#e8ff00" : "#94A3B8",
                boxShadow: active ? "3px 3px 0 rgba(232,255,0,0.4)" : "none",
                letterSpacing: "0.14em",
              }}
            >
              {label} · {counts[f]}
            </button>
          );
        })}
      </div>

      {/* Rows */}
      <div className="px-5 mt-6 flex flex-col gap-3">
        {loading && (
          <span className="font-mono text-[11px] text-muted-foreground">loading…</span>
        )}
        {!loading && filtered.length === 0 && (
          <span className="font-serif italic text-muted-foreground">Empty inbox.</span>
        )}
        {filtered.map((r) => {
          const meta = TYPE_META[r.type];
          const open = openId === r.id;
          return (
            <button
              key={r.id}
              onClick={() => setOpenId(open ? null : r.id)}
              className="text-left p-4 border-2 transition-colors"
              style={{
                background: "#0D1829",
                borderColor: open ? "rgba(232,255,0,0.4)" : "rgba(255,255,255,0.07)",
              }}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className="label-caps text-[10px] px-2 py-[3px] border-2"
                    style={{
                      borderColor: meta.color,
                      color: meta.color,
                      letterSpacing: "0.14em",
                    }}
                  >
                    {meta.emoji} {meta.label}
                  </span>
                  {r.screen && (
                    <span className="font-mono uppercase text-[10px] tracking-[0.12em] text-muted-foreground">
                      {r.screen}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                  {new Date(r.created_at).toLocaleString("en-CA", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p
                className={cn(
                  "font-serif text-[14px] text-foreground leading-snug",
                  !open && "line-clamp-2",
                )}
              >
                {r.note}
              </p>
              {open && (
                <div className="mt-3 flex flex-col gap-2">
                  {resolveUrl(r.screenshot_url) && (
                    <a href={resolveUrl(r.screenshot_url)!} target="_blank" rel="noreferrer" className="block">
                      <img
                        src={resolveUrl(r.screenshot_url)!}
                        alt="Screenshot"
                        className="max-h-[260px] object-contain border border-border"
                      />
                    </a>
                  )}
                  <div className="font-mono text-[10px] text-muted-foreground space-y-0.5">
                    {r.email && <div>EMAIL · {r.email}</div>}
                    {r.current_route && <div>ROUTE · {r.current_route}</div>}
                    {r.app_version && <div>VERSION · {r.app_version}</div>}
                    {r.user_agent && <div className="break-all">UA · {r.user_agent}</div>}
                  </div>
                </div>
              )}
              {!open && resolveUrl(r.screenshot_url) && (
                <div className="mt-2">
                  <img
                    src={resolveUrl(r.screenshot_url)!}
                    alt=""
                    className="h-12 w-12 object-cover border border-border"
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
