import { Link } from "react-router-dom";
import type { HappyHourStatus } from "@/lib/happy-hour-status";

interface PatioRowProps {
  rank: number;
  name: string;
  score: number;
  neighborhood?: string | null;
  bestTime?: string | null;
  onClick?: () => void;
  to?: string;
  happyHour?: HappyHourStatus | null;
}

function scoreColor(score: number) {
  if (score >= 80) return "var(--sunny)";
  if (score >= 65) return "var(--mixed)";
  return "var(--shaded)";
}

function scoreGradient(score: number) {
  const c = scoreColor(score);
  return `linear-gradient(90deg, hsl(${c} / 0.45), hsl(${c}))`;
}

function HappyHourLine({ status }: { status: HappyHourStatus }) {
  if (status.state === "none") return null;

  const baseCls =
    "flex items-center gap-1 font-mono uppercase mt-[2px] leading-none";
  const baseStyle = { fontSize: 9, letterSpacing: "0.1em" } as const;

  if (status.state === "live") {
    return (
      <div className={baseCls} style={{ ...baseStyle, color: "#e8ff00" }}>
        <span
          className="inline-block rounded-full"
          style={{
            width: 5,
            height: 5,
            background: "#e8ff00",
            boxShadow: "0 0 6px rgba(232,255,0,0.7)",
            animation: "hh-pulse 2s ease-in-out infinite",
          }}
        />
        <span>🍻 LIVE · ENDS {status.endLabel}</span>
      </div>
    );
  }
  if (status.state === "soon") {
    return (
      <div className={baseCls} style={{ ...baseStyle, color: "#e8ff00" }}>
        <span>🍻 HAPPY HOUR IN {status.startsInMin}M</span>
      </div>
    );
  }
  return (
    <div className={baseCls} style={{ ...baseStyle, color: "#64748B" }}>
      <span>🍻 HAPPY HOUR {status.rangeLabel}</span>
    </div>
  );
}

export function PatioRow({
  rank,
  name,
  score,
  neighborhood,
  bestTime,
  onClick,
  to,
  happyHour,
}: PatioRowProps) {
  const inner = (
    <>
      <span className="font-mono text-[10px] text-muted-foreground w-3.5 text-center shrink-0">{rank}</span>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline mb-1 gap-2">
          <span className="font-display font-bold italic text-[15px] text-foreground truncate max-w-[72%]">
            {name}
          </span>
          <span
            className="font-display font-black italic text-[16px] shrink-0"
            style={{ color: `hsl(${scoreColor(score)})` }}
          >
            {score}
          </span>
        </div>
        <div
          className="h-[3px] rounded-full overflow-hidden mb-1"
          style={{ background: "hsl(var(--foreground) / 0.06)" }}
        >
          <div
            className="h-full rounded-full"
            style={{ width: `${Math.min(100, Math.max(0, score))}%`, background: scoreGradient(score) }}
          />
        </div>
        <div className="flex items-center gap-1.5 leading-[1.3]">
          <span className="label-caps text-[9px] text-muted-foreground">{neighborhood ?? "Halifax"}</span>
          {bestTime && (
            <>
              <span className="w-px h-2 bg-border" />
              <span className="font-mono text-[9px] text-muted-foreground">{bestTime}</span>
            </>
          )}
        </div>
        {happyHour && happyHour.state !== "none" && <HappyHourLine status={happyHour} />}
      </div>
    </>
  );

  const className =
    "w-full flex items-center gap-2.5 px-3.5 py-2.5 bg-transparent border-0 border-b border-border text-left hover:bg-white/[0.03] transition-colors";

  if (to) {
    return (
      <Link to={to} className={className}>
        {inner}
      </Link>
    );
  }
  return (
    <button onClick={onClick} className={className}>
      {inner}
    </button>
  );
}
