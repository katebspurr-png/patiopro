import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { MapPin, Phone, Globe, Instagram, Search } from "lucide-react";
import { Header } from "@/components/Header";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DatestampPill } from "@/components/DatestampPill";
import { EditorialHeading } from "@/components/EditorialHeading";
import { useHappyHours, type HappyHour } from "@/hooks/useHappyHours";
import { cn } from "@/lib/utils";

type TimeTab = "live" | "soon" | "all";

/** Parse a time string like "4:00 PM" or "16:00" to minutes-since-midnight. Returns null on failure. */
function parseTimeToMinutes(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, "");
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)?$/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  const ampm = m[3];
  if (ampm === "pm" && h < 12) h += 12;
  if (ampm === "am" && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** Returns [startMin, endMin] from time_range like "4:00 PM - 6:00 PM", "4-6pm", "3pm-6pm & 9pm-close" */
function parseTimeRange(range: string | null): [number, number] | null {
  if (!range) return null;
  // Take only the first sub-range if multiple are joined
  const firstRange = range.split(/&|,|\s+and\s+/i)[0].trim();
  const dashMatch = firstRange.match(/^(.+?)\s*[–-]\s*(.+?)$/);
  if (!dashMatch) return null;
  let [, leftRaw, rightRaw] = dashMatch;
  leftRaw = leftRaw.trim();
  rightRaw = rightRaw.trim().replace(/close/i, "11:59pm");
  const ampmRe = /(am|pm)/i;
  // If left has no am/pm but right does, inherit from right
  if (!ampmRe.test(leftRaw) && ampmRe.test(rightRaw)) {
    const m = rightRaw.match(ampmRe)!;
    leftRaw = leftRaw + m[1].toLowerCase();
  }
  const start = parseTimeToMinutes(leftRaw);
  let end = parseTimeToMinutes(rightRaw);
  if (start == null || end == null) return null;
  if (end <= start) end += 24 * 60; // wraps past midnight
  return [start, end];
}

function classifyHappyHour(hh: HappyHour, nowMin: number): TimeTab {
  const r = parseTimeRange(hh.time_range);
  if (!r) return "all";
  const [start, end] = r;
  const nm = nowMin;
  // Live: currently between start and end (account for wrap)
  if (nm >= start && nm < end) return "live";
  if (nm + 24 * 60 >= start && nm + 24 * 60 < end) return "live";
  // Starting Soon: starts within next 2h
  const delta = start - nm;
  if (delta >= 0 && delta <= 120) return "soon";
  return "all";
}

export default function HappyHours() {
  const { data: happyHours, isLoading } = useHappyHours();
  const [search, setSearch] = useState("");
  const [selectedHood, setSelectedHood] = useState<string | null>(null);
  const [tab, setTab] = useState<TimeTab>("live");

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const tabCounts = useMemo(() => {
    if (!happyHours) return { live: 0, soon: 0, all: 0 };
    return {
      live: happyHours.filter(h => classifyHappyHour(h, nowMin) === "live").length,
      soon: happyHours.filter(h => classifyHappyHour(h, nowMin) === "soon").length,
      all: happyHours.length,
    };
  }, [happyHours, nowMin]);

  const neighborhoods = useMemo(() => {
    if (!happyHours) return [];
    const hoods = new Set(happyHours.map(h => h.neighborhood).filter(Boolean) as string[]);
    return Array.from(hoods).sort();
  }, [happyHours]);

  const filtered = useMemo(() => {
    if (!happyHours) return [];
    return happyHours.filter(h => {
      const q = search.toLowerCase();
      const matchesSearch = !q ||
        h.venue_name.toLowerCase().includes(q) ||
        (h.details || "").toLowerCase().includes(q) ||
        (h.neighborhood || "").toLowerCase().includes(q);
      const matchesHood = !selectedHood || h.neighborhood === selectedHood;
      if (!matchesSearch || !matchesHood) return false;
      if (tab === "all") return true;
      return classifyHappyHour(h, nowMin) === tab;
    });
  }, [happyHours, search, selectedHood, tab, nowMin]);

  const tabs: { id: TimeTab; label: string }[] = [
    { id: "live", label: "Live Now" },
    { id: "soon", label: "Starting Soon" },
    { id: "all", label: "All Week" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="px-4 py-4 max-w-2xl mx-auto">
        <div className="mb-5">
          <DatestampPill className="mb-3">🍻 Halifax · Deals</DatestampPill>
          <EditorialHeading as="h1" white="Happy" acid="Hour." />
          <p className="font-mono text-[11px] text-muted-foreground mt-2 tracking-[0.1em]">
            {tab === "live" ? `${tabCounts.live} LIVE NOW` : tab === "soon" ? `${tabCounts.soon} STARTING SOON` : `${tabCounts.all} THIS WEEK`}
          </p>
          <p className="font-body text-[13px] text-muted-foreground mt-1">
            Deals on patios. Live now, sorted by sun.
          </p>
        </div>

        {/* Time tabs */}
        <div className="flex gap-5 border-b border-border mb-3">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "label-caps text-[12px] pb-2 -mb-px border-b-2 transition-colors",
                tab === t.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="search a venue, deal, neighborhood…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide">
          <Badge
            variant={selectedHood === null ? "default" : "outline"}
            className="cursor-pointer whitespace-nowrap shrink-0"
            onClick={() => setSelectedHood(null)}
          >
            All
          </Badge>
          {neighborhoods.map(hood => (
            <Badge
              key={hood}
              variant={selectedHood === hood ? "default" : "outline"}
              className="cursor-pointer whitespace-nowrap shrink-0"
              onClick={() => setSelectedHood(selectedHood === hood ? null : hood)}
            >
              {hood}
            </Badge>
          ))}
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Fetching deals...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground font-display italic font-bold text-lg">
              {tab === "live" ? "Nothing live yet." : "Nothing here."}
            </p>
            {tab === "live" && (
              <p className="text-muted-foreground text-sm mt-1">Most patios open their deals around 4pm.</p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {filtered.map((hh, idx) => {
              // alternate accent: acid / sky / mixed
              const accents = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--mixed))"];
              const accent = accents[idx % accents.length];
              const range = parseTimeRange(hh.time_range);
              const isLive = range ? (nowMin >= range[0] && nowMin < range[1]) : false;
              const minutesUntilStart = range ? range[0] - nowMin : null;
              const isStartingSoon =
                range !== null && minutesUntilStart !== null && minutesUntilStart > 0 && minutesUntilStart <= 120;

              // Indicator color: acid for sunny-ish (acid/sky accents), orange for mixed
              const liveDotColor = accent === "hsl(var(--mixed))" ? "#FB923C" : "#e8ff00";

              const cleanDays = hh.days && !hh.days.includes("VERIFY") ? hh.days : "";
              const cleanTime = hh.time_range && !hh.time_range.includes("VERIFY") ? hh.time_range : "";
              const cleanDetails =
                hh.details && !hh.details.startsWith("VERIFY") && !hh.details.startsWith("Check with")
                  ? hh.details
                      .replace(/VERIFY DETAILS -?\s*/i, "")
                      .replace(/VERIFY DAYS[^|]*\|\s*/i, "")
                  : "";

              return (
                <div
                  key={hh.id}
                  className="bg-card border border-border p-3.5 relative cursor-pointer"
                  style={{ borderLeft: `3px solid ${accent}` }}
                >
                  {/* Tab-specific indicator */}
                  {tab === "live" && isLive && (
                    <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
                      <span
                        className="w-[7px] h-[7px] rounded-full animate-pp-pulse"
                        style={{ background: liveDotColor, boxShadow: `0 0 6px ${liveDotColor}` }}
                      />
                      <span
                        className="label-caps text-[9px] font-bold"
                        style={{ color: liveDotColor }}
                      >
                        Live
                      </span>
                    </div>
                  )}
                  {tab === "soon" && isStartingSoon && (
                    <div className="absolute top-3.5 right-3.5">
                      <span
                        className="font-mono text-[10px] font-bold tracking-[0.1em]"
                        style={{ color: "#e8ff00" }}
                      >
                        STARTS IN {minutesUntilStart} MIN
                      </span>
                    </div>
                  )}
                  {tab === "all" && (cleanDays || cleanTime) && (
                    <div className="absolute top-3.5 right-3.5">
                      <span className="font-mono text-[10px] text-muted-foreground tracking-[0.08em]">
                        {[cleanDays, cleanTime].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                  )}

                  <h3
                    className="font-display italic font-black text-foreground mb-1 pr-24"
                    style={{ fontSize: "20px", lineHeight: 1.05 }}
                  >
                    {hh.patio_id ? (
                      <Link to={`/patio/${hh.patio_id}`} className="hover:text-primary transition-colors">
                        {hh.venue_name}
                      </Link>
                    ) : (
                      hh.venue_name
                    )}
                  </h3>

                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    {hh.neighborhood && (
                      <span
                        className="font-bold"
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          textTransform: "uppercase",
                          fontSize: "10px",
                          color: "#64748B",
                          letterSpacing: "0.12em",
                        }}
                      >
                        {hh.neighborhood}
                      </span>
                    )}
                    {tab !== "all" && (cleanDays || cleanTime) && (
                      <span
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          textTransform: "uppercase",
                          fontSize: "10px",
                          color: "#64748B",
                          letterSpacing: "0.12em",
                        }}
                      >
                        {[cleanDays, cleanTime].filter(Boolean).join(" · ")}
                      </span>
                    )}
                    {hh.needs_verification && (
                      <span
                        className="label-caps text-[9px] font-bold px-1.5 py-0.5 border"
                        style={{
                          borderColor: "hsl(var(--mixed) / 0.4)",
                          color: "hsl(var(--mixed))",
                        }}
                      >
                        Unverified
                      </span>
                    )}
                  </div>

                  {cleanDetails && (
                    <p
                      style={{
                        fontFamily: "'Source Serif 4', Georgia, serif",
                        fontSize: "14px",
                        color: "#CBD5E1",
                        lineHeight: 1.4,
                      }}
                    >
                      {cleanDetails}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs text-muted-foreground">
                    {hh.address && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {hh.address}
                      </span>
                    )}
                    {hh.phone && (
                      <a href={`tel:${hh.phone}`} className="flex items-center gap-1 hover:text-primary">
                        <Phone className="h-3 w-3" />
                        {hh.phone}
                      </a>
                    )}
                    {hh.website && hh.website.startsWith("http") && (
                      <a href={hh.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-primary">
                        <Globe className="h-3 w-3" />
                        Website
                      </a>
                    )}
                    {hh.instagram && (
                      <a
                        href={`https://instagram.com/${hh.instagram.replace("@", "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 hover:text-primary"
                      >
                        <Instagram className="h-3 w-3" />
                        {hh.instagram}
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
