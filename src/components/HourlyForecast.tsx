import { Sun } from "lucide-react";
import { useWeather, getWeatherLabel, type TimePeriodForecast } from "@/hooks/useWeather";
import { cn } from "@/lib/utils";

function SunChanceBar({ chance }: { chance: number }) {
  const color = chance >= 70
    ? "bg-primary"
    : chance >= 40
      ? "bg-primary/60"
      : chance >= 15
        ? "bg-muted-foreground/30"
        : "bg-muted-foreground/40";

  return (
    <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
      <div
        className={cn("h-full rounded-full transition-all", color)}
        style={{ width: `${Math.max(chance, 4)}%` }}
      />
    </div>
  );
}

function PeriodCard({ period, isNow }: { period: TimePeriodForecast; isNow: boolean }) {
  const { emoji } = getWeatherLabel(period.dominantWeatherCode);

  return (
    <div
      className={cn(
        "flex-1 rounded-lg border px-2 py-2 text-center transition-all",
        isNow ? "border-primary/40 bg-primary/10 shadow-sm" : "bg-card"
      )}
      title={`Cloud cover ${period.avgCloudCover}%${period.maxPrecip > 0 ? ` · ${period.maxPrecip}mm precip` : ""}`}
    >
      <div className="flex items-center justify-center gap-1">
        <p className="text-[10px] font-semibold uppercase tracking-wider">
          {isNow ? "NOW" : period.label}
        </p>
        <span className="text-sm leading-none">{emoji}</span>
      </div>
      <div className="flex items-center justify-center gap-1.5 mt-1">
        <span className="text-[13px] font-bold">{period.avgTemp}°</span>
        <span className="text-muted-foreground">·</span>
        <span className="flex items-center gap-0.5 text-[11px] text-primary font-medium">
          <Sun className="h-2.5 w-2.5" />
          {period.sunChance}%
        </span>
      </div>
      <div className="mt-1">
        <SunChanceBar chance={period.sunChance} />
      </div>
    </div>
  );
}


function getCurrentPeriod(): "morning" | "midday" | "afternoon" | null {
  const now = new Date();
  const h = new Date(now.toLocaleString("en-US", { timeZone: "America/Halifax" })).getHours();
  if (h >= 7 && h < 11) return "morning";
  if (h >= 11 && h < 14) return "midday";
  if (h >= 14 && h < 18) return "afternoon";
  return null;
}

export function HourlyForecast() {
  const { forecast, isLoading } = useWeather();

  if (isLoading || forecast.length === 0) return null;

  const currentPeriod = getCurrentPeriod();
  const hasAnyData = forecast.some(p => p.hours.length > 0);
  if (!hasAnyData) return null;

  return (
    <div className="px-4 py-3">
      <h3 className="text-[11px] font-bold uppercase tracking-wider mb-2 text-foreground">
        Sun forecast today
      </h3>
      <div className="flex gap-2">
        {forecast.map((period) => (
          <PeriodCard
            key={period.period}
            period={period}
            isNow={period.period === currentPeriod}
          />
        ))}
      </div>
    </div>
  );
}