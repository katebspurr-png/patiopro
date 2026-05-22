interface TodaysSunBarsProps {
  /** Sun score 0–100 — drives peak intensity */
  score: number;
}

/**
 * Editorial "Today's sun" mini bar chart.
 * 8 bars representing 10am→5pm. Acid for peak, mixed for shoulder, shaded for fading.
 * Pattern derives from score so visually consistent without needing per-hour real data.
 */
export function TodaysSunBars({ score }: TodaysSunBarsProps) {
  // Bar pattern (relative heights 0-1) — strong midday for high scores, flatter for low
  const peak = Math.min(1, Math.max(0.3, score / 100));
  const pattern = [0.55, 0.62, 0.88, 0.88, 0.78, 0.6, 0.38, 0.25].map(v => v * peak);
  const labels = ["10", "11", "12", "1", "2", "3", "4", "5"];

  function barColor(intensity: number) {
    if (intensity >= 0.7) return "hsl(var(--sunny))";
    if (intensity >= 0.5) return "hsl(var(--sunny) / 0.75)";
    if (intensity >= 0.35) return "hsl(var(--mixed) / 0.7)";
    return "hsl(var(--shaded) / 0.55)";
  }

  return (
    <div className="flex-1">
      <p className="label-caps text-[9px] text-muted-foreground mb-1.5">Today's sun</p>
      <div className="flex gap-[3px] items-end h-[42px]">
        {pattern.map((v, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div
              className="w-full rounded-[2px]"
              style={{ height: `${Math.max(8, v * 34)}px`, background: barColor(v) }}
            />
            <span className="text-[8px] text-muted-foreground font-mono">{labels[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
