import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ChevronLeft, MapPin, Phone, Globe, Instagram, Clock, Navigation, Sun, Wind, Droplets, Heart } from "lucide-react";
import { DatestampPill } from "@/components/DatestampPill";
import { TodaysSunBars } from "@/components/TodaysSunBars";
import { useIsFavorite } from "@/hooks/useFavorites";
import { SaveToCollectionSheet } from "@/components/SaveToCollectionSheet";
import { useAllListPatios } from "@/hooks/useSavedLists";

import { Skeleton } from "@/components/ui/skeleton";
import { SunStatusBadge } from "@/components/SunStatusBadge";
import { ConfidenceLevelBadge } from "@/components/ConfidenceLevelBadge";
import { SunFeedbackWidget } from "@/components/SunFeedbackWidget";

import { usePatio, useSunReports } from "@/hooks/usePatios";
import { useHappyHourByPatioId } from "@/hooks/useHappyHours";
import { useAppSettings } from "@/hooks/useAppSettings";
import { calculateSunStatus, formatTimeAgo } from "@/lib/sun-status";
import { calculateSeasonalScore } from "@/lib/seasonal-adjustment";
import { cn } from "@/lib/utils";
import { useWeather, getWeatherLabel, getWindLabel, getUVLabel } from "@/hooks/useWeather";
import { computeLiveSunScore } from "@/lib/live-sun-score";
import { useTimeOfDay } from "@/hooks/useTimeOfDay";
import type { SunProfile } from "@/types/patio";
import type { ConfidenceLevel } from "@/types/app-settings";

export default function PatioDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const { data: patio, isLoading: patioLoading } = usePatio(id!);
  const { data: reports, isLoading: reportsLoading } = useSunReports(id);
  const { data: settings } = useAppSettings();
  const { weather } = useWeather(patio?.lat, patio?.lng);
  const { resolvedTime } = useTimeOfDay();
  const { isFavorite, isLoggedIn, toggle: toggleFavorite, isToggling } = useIsFavorite(id);
  const { data: happyHour } = useHappyHourByPatioId(id);
  const { data: allListItems } = useAllListPatios();
  const [saveSheetOpen, setSaveSheetOpen] = useState(false);
  const isInAnyList = !!(id && allListItems?.some((it) => it.patio_id === id));
  const heartFilled = isInAnyList || isFavorite;
  
  const isLoading = patioLoading || reportsLoading;
  
  const statusResult = patio && reports
    ? calculateSunStatus(reports, patio.sun_profile as SunProfile | null)
    : null;
  
  const seasonalResult = patio && settings?.enable_seasonal_adjustment
    ? calculateSeasonalScore(
        (patio as any).sun_score_base ?? patio.sun_score,
        patio.sun_profile as SunProfile | null
      )
    : null;
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <Skeleton className="h-8 w-32 mb-4" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }
  
  if (!patio) {
    return (
      <div className="min-h-screen bg-background p-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-primary text-sm font-medium">
          <ChevronLeft className="h-5 w-5" />
          Back
        </button>
        <p className="text-center text-muted-foreground mt-8">Not in our pages.</p>
      </div>
    );
  }
  
  const recentReports = reports?.slice(0, 10) || [];
  
  const displayScore = settings?.enable_seasonal_adjustment && seasonalResult
    ? seasonalResult.sunScoreTuned
    : (patio.sun_score ?? 50);
  
  const confidenceLevel = settings?.enable_confidence_level
    ? ((patio as any).confidence_level as ConfidenceLevel | null)
    : null;
  
  const sunnyVotes = (patio as any).sunny_votes ?? 0;
  const notSunnyVotes = (patio as any).not_sunny_votes ?? 0;
  const lastSunCheckAt = (patio as any).last_sun_check_at ?? null;
  const windExposure = (patio as any).wind_exposure as string | null;
  const windExposureLabel = windExposure === 'exposed' ? 'Exposed' : windExposure === 'sheltered' ? 'Sheltered' : 'Partial shelter';
  
  const liveResult = patio && statusResult
    ? computeLiveSunScore({ ...patio, ...statusResult } as any, resolvedTime, weather)
    : null;

  const iconBtnClass = "h-9 w-9 rounded-pill border border-border flex items-center justify-center hover:bg-primary/10 hover:border-primary/40 transition-colors";
  
  return (
    <div className="min-h-screen bg-background">
      {/* Header — sidebar tone with hairline */}
      <div className="sticky top-0 z-50 bg-sidebar border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-primary label-caps text-xs">
            <ChevronLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              className={iconBtnClass}
              onClick={() => setSaveSheetOpen(true)}
              title="Save to a collection"
            >
              <Heart
                className={cn("h-4 w-4 transition-colors")}
                style={
                  heartFilled
                    ? { color: "#e8ff00", fill: "#e8ff00" }
                    : undefined
                }
              />
            </button>
            {patio.address && (
              <button
                className={iconBtnClass}
                onClick={() => window.open(`https://maps.google.com/?q=${encodeURIComponent(patio.address!)}`, "_blank")}
                title="Directions"
              >
                <Navigation className="h-4 w-4 text-foreground" />
              </button>
            )}
            {patio.phone && (
              <button className={iconBtnClass} onClick={() => window.open(`tel:${patio.phone}`, "_self")} title="Call">
                <Phone className="h-4 w-4 text-foreground" />
              </button>
            )}
            {patio.website && (
              <button className={iconBtnClass} onClick={() => window.open(patio.website!, "_blank")} title="Website">
                <Globe className="h-4 w-4 text-foreground" />
              </button>
            )}
            {patio.instagram && (
              <button className={iconBtnClass} onClick={() => window.open(`https://instagram.com/${patio.instagram}`, "_blank")} title="Instagram">
                <Instagram className="h-4 w-4 text-foreground" />
              </button>
            )}
          </div>
        </div>
      </div>
      
      {/* Hero Section */}
      <div className="px-5 pt-6 pb-5 border-b border-border bg-card">
        <DatestampPill className="mb-3">
          {(patio.neighborhood ?? "Halifax").toUpperCase()} ·{" "}
          {displayScore >= 80 ? "SUNNY" : displayScore >= 65 ? "MIXED" : "SHADED"}
        </DatestampPill>
        <h1 className="font-display italic font-black leading-[0.95] text-[32px] sm:text-[40px] text-foreground">
          {patio.name}
        </h1>
        {patio.address && (
          <p className="text-[13px] label-caps text-muted-foreground mt-2">{patio.address}</p>
        )}

        {/* Arc score + Today's sun bars */}
        <div className="flex items-center gap-4 mt-5">
          <div
            className="relative shrink-0 flex flex-col items-center justify-center"
            style={{ width: 110, height: 110 }}
          >
            <svg width="110" height="110" viewBox="0 0 110 118" className="absolute inset-0">
              <defs>
                <linearGradient id="arcG" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="hsl(var(--primary))" />
                </linearGradient>
              </defs>
              <circle
                cx="55" cy="59" r="46" fill="none"
                stroke="hsl(var(--foreground) / 0.05)"
                strokeWidth="8"
                strokeDasharray="217 72"
                strokeLinecap="round"
                transform="rotate(135 55 59)"
              />
              <circle
                cx="55" cy="59" r="46" fill="none"
                stroke="url(#arcG)"
                strokeWidth="8"
                strokeDasharray={`${(displayScore / 100) * 217} 999`}
                strokeLinecap="round"
                transform="rotate(135 55 59)"
              />
            </svg>
            <div className="relative flex flex-col items-center pb-1">
              <span
                className="font-display italic font-black leading-none text-[36px]"
                style={{
                  color:
                    displayScore >= 80
                      ? "hsl(var(--sunny))"
                      : displayScore >= 65
                      ? "hsl(var(--mixed))"
                      : "hsl(var(--shaded))",
                }}
              >
                {displayScore}
              </span>
              <span className="label-caps text-[8px] text-muted-foreground mt-0.5">Sun score</span>
            </div>
            {liveResult?.wind_adjusted && (
              <Wind className="h-3.5 w-3.5 absolute top-0 right-0 text-primary" />
            )}
          </div>

          <TodaysSunBars score={displayScore} />
        </div>

        {/* Info strip — Best time / Profile */}
        <div className="flex mt-5 border border-border">
          <div className="flex-1 p-3 border-r border-border">
            <p className="label-caps text-[9px] text-muted-foreground mb-1">When it's good</p>
            <p className="font-display italic font-bold text-[14px] text-foreground leading-tight">
              {patio.best_time_to_visit || "Check recent visits"}
            </p>
          </div>
          <div className="flex-1 p-3">
            <p className="label-caps text-[9px] text-muted-foreground mb-1">Sun habit</p>
            <p className="font-display italic font-bold text-[14px] text-foreground leading-tight">
              {patio.sun_score_reason || patio.sun_notes || "—"}
            </p>
          </div>
        </div>

        {/* Live status + seasonal note */}
        <div className="flex items-center gap-3 mt-4">
          {statusResult && <SunStatusBadge status={statusResult.status} size="md" />}
          {settings?.enable_seasonal_adjustment && seasonalResult?.seasonalAdjustmentNotes && (
            <span className="font-mono text-[10px] text-muted-foreground">
              {seasonalResult.seasonalAdjustmentNotes}
            </span>
          )}
          {liveResult?.wind_adjusted && liveResult.wind_penalty !== 0 && (
            <span className="font-mono text-[10px] text-muted-foreground">
              {liveResult.wind_penalty > 0
                ? `Wind shelter +${liveResult.wind_penalty}`
                : `Wind penalty ${liveResult.wind_penalty}`}
            </span>
          )}
        </div>

        {/* Tags — outlined sky-blue pills, sit just under the status badge */}
        {patio.tags && patio.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {patio.tags.map((tag) => (
              <span
                key={tag}
                className="inline-block"
                style={{
                  border: "1px solid rgba(232,255,0,0.3)",
                  background: "rgba(232,255,0,0.08)",
                  color: "#38BDF8",
                  fontFamily: "'Space Grotesk', sans-serif",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  fontSize: "10px",
                  fontWeight: 700,
                  padding: "4px 10px",
                }}
              >
                {tag.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        )}

        {statusResult?.lastReportTime && (
          <p className="text-[11px] label-caps text-muted-foreground mt-3 font-mono">
            Last report · {formatTimeAgo(statusResult.lastReportTime)}
          </p>
        )}

      </div>


      {/* Crowd Sun Feedback */}
      {settings?.enable_crowd_sun_feedback && (
        <div className="px-5 py-4 border-b border-border">
          <SunFeedbackWidget
            patioId={patio.id}
            sunnyVotes={sunnyVotes}
            notSunnyVotes={notSunnyVotes}
            lastSunCheckAt={lastSunCheckAt}
          />
        </div>
      )}

      {/* (Lower hourly forecast block removed — inline bars next to arc are enough) */}

      {/* Current Weather */}
      {weather && (
        <div className="px-5 py-4 border-b border-border">
          <p className="text-[11px] uppercase tracking-wider font-bold mb-3 text-foreground">Current weather</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">{getWeatherLabel(weather.weatherCode).emoji}</span>
              <div>
                <p className="text-[14px] font-medium text-foreground/80">{getWeatherLabel(weather.weatherCode).label}</p>
                <p className="text-[13px] text-muted-foreground">{weather.temperature}°C (feels {weather.feelsLike}°C)</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Sun className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className={cn("text-[14px] font-medium", getUVLabel(weather.uvIndex).color)}>
                  UV {weather.uvIndex} — {getUVLabel(weather.uvIndex).label}
                </p>
                <p className="text-[13px] text-muted-foreground">Cloud cover {weather.cloudCover}%</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Wind className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-[14px] font-medium text-foreground/80">{getWindLabel(weather.windSpeed)}</p>
                <p className="text-[13px] text-muted-foreground">{weather.windSpeed} km/h</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Droplets className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-[14px] font-medium text-foreground/80">Humidity {weather.humidity}%</p>
                {weather.precipitation > 0 && (
                  <p className="text-[13px] text-muted-foreground">{weather.precipitation}mm precip</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Happy Hour */}
      {happyHour && happyHour.status !== "tbc" && (
        <Link
          to={`/happy-hours?venue=${encodeURIComponent(happyHour.venue_name)}`}
          className="block px-5 py-4 border-b border-border hover:bg-white/[0.02] transition-colors"
        >
          <p className="text-[11px] uppercase tracking-wider font-bold mb-2 text-foreground">🍻 Happy hour</p>
          <div className="bg-primary/10 rounded-lg px-4 py-3 space-y-1.5">
            <p className="text-[14px] font-medium text-foreground/80">
              {[happyHour.days, happyHour.time_range].filter(Boolean).join(" · ")}
            </p>
            {(happyHour.deal || happyHour.full_details || happyHour.details) && (
              <p className="text-[13px] text-muted-foreground">
                {happyHour.deal || happyHour.full_details || happyHour.details}
              </p>
            )}
            {happyHour.needs_verification && (
              <p className="text-[11px] text-muted-foreground italic mt-1">Details may have changed — check with the venue.</p>
            )}
          </div>
        </Link>
      )}

      <div className="px-5 py-4 border-b border-border space-y-3">
        {patio.address && (
          <div className="flex items-start gap-3">
            <div className="shrink-0 flex items-center justify-center w-8 h-8 bg-muted rounded-lg">
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{patio.address}</p>
              {patio.neighborhood && (
                <p className="text-xs text-muted-foreground">{patio.neighborhood}</p>
              )}
            </div>
          </div>
        )}
        {patio.hours && (
          <div className="flex items-center gap-3">
            <div className="shrink-0 flex items-center justify-center w-8 h-8 bg-muted rounded-lg">
              <Clock className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold text-foreground">{patio.hours}</p>
          </div>
        )}
        {patio.sun_notes && (
          <div className="flex items-start gap-3">
            <div className="shrink-0 flex items-center justify-center w-8 h-8 bg-muted rounded-lg">
              <Sun className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{patio.sun_notes}</p>
              <p className="text-xs text-muted-foreground">Sun profile</p>
            </div>
          </div>
        )}
        {/* Wind exposure row */}
        <div className="flex items-center gap-3">
          <div className="shrink-0 flex items-center justify-center w-8 h-8 bg-muted rounded-lg">
            <Wind className="h-4 w-4 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{windExposureLabel}</p>
            <p className="text-xs text-muted-foreground">Wind exposure</p>
          </div>
        </div>
      </div>

      {/* Tags moved up next to the status badge */}


      {/* Recent Reports */}
      <div className="px-5 py-4 border-b border-border">
        <p className="text-[11px] uppercase tracking-wider font-bold mb-3 text-foreground">From the crowd</p>
        {recentReports.length === 0 ? (
          <div className="flex flex-col items-center py-6">
            <Sun className="h-8 w-8 mb-2 text-primary" />
            <p className="text-sm text-muted-foreground">No reports yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Be the first set of eyes on this patio.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {recentReports.map((report) => (
              <div key={report.id} className="rounded-lg bg-muted p-3">
                <div className="flex items-center justify-between">
                  <SunStatusBadge status={report.status} size="sm" />
                  <span className="text-xs text-muted-foreground">
                    {formatTimeAgo(report.reported_at || report.created_at || "")}
                  </span>
                </div>
                {report.notes && (
                  <p className="text-[13px] text-foreground mt-1.5">{report.notes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CTA */}
      <div className="px-5 py-5">
        <button
          onClick={() => navigate(`/report?patio=${patio.id}`)}
          className="w-full label-caps font-bold h-[56px] border-2"
          style={{
            background: "#e8ff00",
            color: "#000",
            borderColor: "#e8ff00",
            boxShadow: "4px 4px 0 rgba(232,255,0,0.4)",
            letterSpacing: "0.14em",
            fontSize: "13px",
            transition: "all 0.2s ease",
          }}
        >
          DROP A SUN REPORT →
        </button>
      </div>

      <SaveToCollectionSheet
        open={saveSheetOpen}
        onClose={() => setSaveSheetOpen(false)}
        patioId={patio.id}
        patioName={patio.name}
      />
    </div>
  );
}