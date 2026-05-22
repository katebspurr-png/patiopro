import { MapPin, Sun, Clock, Cloud, Heart } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SunStatusBadge } from "./SunStatusBadge";
import { formatTimeAgo } from "@/lib/sun-status";
import { TIME_OF_DAY_LABELS, type PatioWithLiveScore } from "@/lib/live-sun-score";
import type { TimeOfDaySelection, ResolvedTimeOfDay } from "@/hooks/useTimeOfDay";
import { useWeather, getWeatherLabel } from "@/hooks/useWeather";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { cn } from "@/lib/utils";

interface PatioCardProps {
  patio: PatioWithLiveScore;
  onClick?: () => void;
  compact?: boolean;
  scoredFor?: TimeOfDaySelection;
  resolvedTime?: ResolvedTimeOfDay;
}

export function PatioCard({ patio, onClick, compact = false, scoredFor, resolvedTime }: PatioCardProps) {
  const displayTags = patio.tags?.slice(0, 2) || [];
  const { weather } = useWeather();
  const { favoriteIds } = useFavoriteIds();
  const isFav = favoriteIds.includes(patio.id);
  
  const displayScore = patio.sun_score_live;
  const displayReason = patio.sun_score_reason_live;
  const displayBestTime = patio.best_time_to_visit_live || patio.best_time_to_visit || 'Try midday on a clear day.';
  
  const scoreColor =
    displayScore >= 80 ? "text-sunny" : displayScore >= 65 ? "text-mixed" : "text-shaded";

  return (
    <Card
      className={cn(
        "cursor-pointer rounded-none border-white/[0.07] bg-card transition-all",
        "hover:border-primary/40 hover:shadow-acid-sm",
        compact ? "p-3" : "p-4"
      )}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3
            className={cn(
              "font-display italic font-black truncate flex items-center gap-1.5 leading-none",
              compact ? "text-lg" : "text-2xl"
            )}
          >
            {isFav && <Heart className="h-3.5 w-3.5 shrink-0 fill-primary text-primary" />}
            <span className="truncate">{patio.name}</span>
          </h3>
          {patio.neighborhood && (
            <div className="flex items-center gap-1 label-caps text-[11px] text-muted-foreground mt-1.5">
              <MapPin className="h-3 w-3 flex-shrink-0" />
              <span className="truncate">{patio.neighborhood}</span>
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span
            className={cn(
              "font-display italic font-black leading-none",
              scoreColor,
              compact ? "text-2xl" : "text-4xl"
            )}
          >
            {displayScore}
          </span>
          <SunStatusBadge
            status={patio.currentStatus}
            confidence={patio.confidence}
            size="sm"
          />
        </div>
      </div>

      
      <div className="mt-2 space-y-1">
        <p className="text-xs font-medium text-muted-foreground">
          {displayReason}
        </p>
        
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{displayBestTime}</span>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs text-muted-foreground/70">
            <Clock className="h-3 w-3" />
            {patio.lastReportTime
              ? formatTimeAgo(patio.lastReportTime)
              : "No recent reports"}
          </div>
          
          {scoredFor && (
            <span className="text-[10px] text-muted-foreground/60 italic">
              {scoredFor === "now" 
                ? `Scored for now (${TIME_OF_DAY_LABELS[resolvedTime || "midday"]})`
                : `Scored for ${TIME_OF_DAY_LABELS[scoredFor as ResolvedTimeOfDay]}`}
            </span>
          )}
        </div>
      </div>
      
      <div className="flex items-center justify-between mt-2">
        {displayTags.length > 0 && (
          <div className="flex gap-1">
            {displayTags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs px-1.5 py-0">
                {tag.replace("_", " ")}
              </Badge>
            ))}
          </div>
        )}
        {weather && (
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground ml-auto">
            <span>{getWeatherLabel(weather.weatherCode).emoji}</span>
            <span>{weather.temperature}°C</span>
            {weather.cloudCover > 0 && (
              <>
                <Cloud className="h-2.5 w-2.5" />
                <span>{weather.cloudCover}%</span>
              </>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}