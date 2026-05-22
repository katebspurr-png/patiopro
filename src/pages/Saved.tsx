import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { DatestampPill } from "@/components/DatestampPill";
import { EditorialHeading } from "@/components/EditorialHeading";
import { PatioRow } from "@/components/PatioRow";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { usePatios } from "@/hooks/usePatios";

export default function Saved() {
  const { favoriteIds, isLoading: favLoading, isLoggedIn } = useFavoriteIds();
  const { data: patios, isLoading: patiosLoading } = usePatios();

  const saved = useMemo(() => {
    if (!patios) return [];
    const idSet = new Set(favoriteIds);
    return patios
      .filter((p) => idSet.has(p.id))
      .sort((a, b) => (b.sun_score ?? 0) - (a.sun_score ?? 0));
  }, [patios, favoriteIds]);

  const loading = favLoading || patiosLoading;

  return (
    <div className="min-h-screen" style={{ background: "#040A14" }}>
      <Header />
      <main className="pt-[140px] pb-20 px-4 max-w-2xl mx-auto">
        <div className="mb-4 flex items-center gap-2">
          <DatestampPill>Saved</DatestampPill>
          <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-[0.14em]">
            {saved.length} {saved.length === 1 ? "patio" : "patios"}
          </span>
        </div>
        <EditorialHeading as="h1" white="Your saved" acid="patios." className="mb-6" />

        {!isLoggedIn && (
          <div
            className="mb-4 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em]"
            style={{
              background: "#0D1829",
              border: "1px solid rgba(255,255,255,0.07)",
              borderLeft: "3px solid #e8ff00",
              color: "rgba(255,255,255,0.7)",
            }}
          >
            Saved on this device · sign in to sync
          </div>
        )}

        {loading ? (
          <div className="font-mono text-[11px] text-muted-foreground uppercase tracking-[0.14em] py-12 text-center">
            Loading…
          </div>
        ) : saved.length === 0 ? (
          <div
            className="px-5 py-10 text-center"
            style={{ background: "#0D1829", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <div className="font-display italic font-bold text-[22px] text-foreground mb-2">
              No saves yet.
            </div>
            <div className="font-serif text-[14px] text-muted-foreground mb-5 leading-snug">
              Tap the star on any patio to keep it here.
            </div>
            <Link
              to="/"
              className="inline-block font-mono uppercase tracking-[0.14em] text-[10px] px-4 py-2"
              style={{ background: "#e8ff00", color: "#080F1E" }}
            >
              Find a patio
            </Link>
          </div>
        ) : (
          <div style={{ background: "#0D1829", border: "1px solid rgba(255,255,255,0.07)" }}>
            {saved.map((p, i) => (
              <PatioRow
                key={p.id}
                rank={i + 1}
                name={p.name}
                score={p.sun_score ?? 50}
                neighborhood={p.neighborhood}
                bestTime={p.best_time_to_visit}
                to={`/patio/${p.id}`}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
