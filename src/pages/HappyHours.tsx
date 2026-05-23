import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { MapPin, Phone, Globe, Instagram, Search } from "lucide-react";
import { Header } from "@/components/Header";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DatestampPill } from "@/components/DatestampPill";
import { EditorialHeading } from "@/components/EditorialHeading";
import { useHappyHours, type HappyHour } from "@/hooks/useHappyHours";
import { getHappyHourStatus } from "@/lib/happy-hour-status";
import { cn } from "@/lib/utils";

type TimeTab = "live" | "soon" | "all" | "tbc";

function isLiveNow(hh: HappyHour, now: Date): boolean {
  return getHappyHourStatus(hh, now).state === "live";
}

function startsSoon(hh: HappyHour, now: Date): boolean {
  return getHappyHourStatus(hh, now).state === "soon";
}

export default function HappyHours() {
  const { data: happyHours, isLoading } = useHappyHours();
  const [search, setSearch] = useState("");
  const [selectedHood, setSelectedHood] = useState<string | null>(null);
  const [tab, setTab] = useState<TimeTab>("live");

  const now = new Date();

  const confirmed = useMemo(
    () => (happyHours ?? []).filter((h) => h.status !== "tbc"),
    [happyHours]
  );
  const tbcList = useMemo(
    () => (happyHours ?? []).filter((h) => h.status === "tbc"),
    [happyHours]
  );

  const tabCounts = useMemo(() => ({
    live: confirmed.filter((h) => isLiveNow(h, now)).length,
    soon: confirmed.filter((h) => startsSoon(h, now)).length,
    all: confirmed.length,
    tbc: tbcList.length,
  }), [confirmed, tbcList, now]);

  const neighborhoods = useMemo(() => {
    const hoods = new Set(confirmed.map((h) => h.neighborhood).filter(Boolean) as string[]);
    return Array.from(hoods).sort();
  }, [confirmed]);

  const filtered = useMemo(() => {
    const pool = tab === "tbc" ? tbcList : confirmed;
    return pool.filter((h) => {
      const q = search.toLowerCase();
      const matchesSearch = !q ||
        h.venue_name.toLowerCase().includes(q) ||
        (h.full_details || h.deal || "").toLowerCase().includes(q) ||
        (h.neighborhood || "").toLowerCase().includes(q);
      const matchesHood = !selectedHood || h.neighborhood === selectedHood;
      if (!matchesSearch || !matchesHood) return false;
      if (tab === "all" || tab === "tbc") return true;
      const st = getHappyHourStatus(h, now);
      return st.state === tab;
    });
  }, [confirmed, tbcList, search, selectedHood, tab, now]);

  const tabs: { id: TimeTab; label: string }[] = [
    { id: "live", label: "Live Now" },
    { id: "soon", label: "Starting Soon" },
    { id: "all", label: "All Week" },
    { id: "tbc", label: "Help Us Verify" },
  ];

  const subtitle =
    tab === "live" ? `${tabCounts.live} LIVE NOW`
    : tab === "soon" ? `${tabCounts.soon} STARTING SOON`
    : tab === "tbc" ? `${tabCounts.tbc} NEED INFO`
    : `${tabCounts.all} THIS WEEK`;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="px-4 py-4 max-w-2xl mx-auto">
        <div className="mb-5">
          <DatestampPill className="mb-3">🍻 Halifax · Deals</DatestampPill>
          <EditorialHeading as="h1" white="Happy" acid="Hour." />
          <p className="font-mono text-[11px] text-muted-foreground mt-2 tracking-[0.1em]">
            {subtitle}
          </p>
          <p className="font-body text-[13px] text-muted-foreground mt-1">
            {tab === "tbc"
              ? "Venues we know offer happy hour — times still to confirm. Got the scoop?"
              : "Deals on patios. Live now, sorted by sun."}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-5 border-b border-border mb-3 overflow-x-auto scrollbar-hide">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "label-caps text-[12px] pb-2 -mb-px border-b-2 transition-colors whitespace-nowrap",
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
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {tab !== "tbc" && (
          <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide">
            <Badge
              variant={selectedHood === null ? "default" : "outline"}
              className="cursor-pointer whitespace-nowrap shrink-0"
              onClick={() => setSelectedHood(null)}
            >
              All
            </Badge>
            {neighborhoods.map((hood) => (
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
        )}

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
            {filtered.map((hh, idx) => (
              <HappyHourCard key={hh.id} hh={hh} idx={idx} now={now} tab={tab} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function HappyHourCard({
  hh,
  idx,
  now,
  tab,
}: {
  hh: HappyHour;
  idx: number;
  now: Date;
  tab: TimeTab;
}) {
  const accents = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--mixed))"];
  const accent = accents[idx % accents.length];
  const liveDotColor = accent === "hsl(var(--mixed))" ? "#FB923C" : "#e8ff00";

  const isTbc = hh.status === "tbc";
  const status = getHappyHourStatus(hh, now);
  const isLive = status.state === "live";
  const isSoon = status.state === "soon";

  const cleanDays = hh.days && hh.days.toLowerCase() !== "tbc" ? hh.days : "";
  const rangeLabel = status.rangeLabel ?? "";
  const dealCopy = hh.full_details || hh.deal || hh.details || "";

  // Bottom row tags: focus | price | vibe
  const focusTags = (hh.focus || "")
    .split(/[|,&/]/)
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <div
      className="bg-card border border-border p-3.5 relative"
      style={{ borderLeft: `3px solid ${accent}` }}
    >
      {/* Top-right indicator */}
      {isLive && (
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
          <span
            className="w-[7px] h-[7px] rounded-full"
            style={{
              background: liveDotColor,
              boxShadow: `0 0 6px ${liveDotColor}`,
              animation: "hh-pulse 2s ease-in-out infinite",
            }}
          />
          <span
            className="font-mono text-[10px] font-bold tracking-[0.1em]"
            style={{ color: liveDotColor }}
          >
            LIVE · ENDS {status.endLabel}
          </span>
        </div>
      )}
      {isSoon && (
        <div className="absolute top-3.5 right-3.5">
          <span
            className="font-mono text-[10px] font-bold tracking-[0.1em]"
            style={{ color: "#e8ff00" }}
          >
            STARTS IN {status.startsInMin}M
          </span>
        </div>
      )}
      {!isLive && !isSoon && !isTbc && (cleanDays || rangeLabel) && (
        <div className="absolute top-3.5 right-3.5">
          <span className="font-mono text-[10px] text-muted-foreground tracking-[0.08em]">
            {[cleanDays?.toUpperCase(), rangeLabel].filter(Boolean).join(" · ")}
          </span>
        </div>
      )}
      {isTbc && (
        <div className="absolute top-3.5 right-3.5">
          <span
            className="font-mono text-[10px] font-bold tracking-[0.1em] px-1.5 py-0.5 border"
            style={{
              color: "hsl(var(--mixed))",
              borderColor: "hsl(var(--mixed) / 0.5)",
            }}
          >
            TBC
          </span>
        </div>
      )}

      {/* Venue name */}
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

      {/* Meta row */}
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        {hh.neighborhood && (
          <span className="label-caps text-[10px] text-muted-foreground" style={{ letterSpacing: "0.12em" }}>
            {hh.neighborhood}
          </span>
        )}
        {(cleanDays || rangeLabel) && !isTbc && (
          <span className="label-caps text-[10px] text-muted-foreground" style={{ letterSpacing: "0.12em" }}>
            · {[cleanDays?.toUpperCase(), rangeLabel].filter(Boolean).join(" · ")}
          </span>
        )}
      </div>

      {/* Deal copy */}
      {!isTbc && dealCopy && (
        <p
          style={{
            fontFamily: "'Source Serif 4', Georgia, serif",
            fontSize: "14px",
            color: "#CBD5E1",
            lineHeight: 1.4,
          }}
        >
          {dealCopy}
        </p>
      )}

      {/* Bottom row: focus · price · vibe */}
      {!isTbc && (focusTags.length > 0 || hh.price || hh.vibe) && (
        <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
          {focusTags.map((f) => (
            <span
              key={f}
              className="label-caps text-[10px] text-foreground/70"
              style={{ letterSpacing: "0.12em" }}
            >
              {f.toUpperCase()}
            </span>
          ))}
          {(focusTags.length > 0) && (hh.price || hh.vibe) && (
            <span className="text-muted-foreground/50 text-[10px]">·</span>
          )}
          {hh.price && (
            <span
              className="font-mono text-[10px] text-muted-foreground"
              style={{ letterSpacing: "0.08em" }}
            >
              {hh.price}
            </span>
          )}
          {hh.price && hh.vibe && (
            <span className="text-muted-foreground/50 text-[10px]">·</span>
          )}
          {hh.vibe && (
            <span
              className="label-caps text-[10px] text-muted-foreground"
              style={{ letterSpacing: "0.12em" }}
            >
              {hh.vibe.toUpperCase()}
            </span>
          )}
        </div>
      )}

      {/* TBC feedback hook */}
      {isTbc && (
        <Link
          to={`/feedback?screen=${encodeURIComponent("Happy Hours")}&note=${encodeURIComponent(`Happy hour times for ${hh.venue_name}:`)}`}
          className="block mt-1 font-mono text-[11px] tracking-[0.08em]"
          style={{ color: "#e8ff00" }}
        >
          → GOT INFO? HELP US FILL IT IN
        </Link>
      )}

      {/* Contact row */}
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
}
