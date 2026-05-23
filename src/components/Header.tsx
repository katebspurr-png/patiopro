import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Menu, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { useUserRole } from "@/hooks/useUserRole";
import { DatestampPill } from "./DatestampPill";
import { useWeather, getWeatherLabel, getWeatherNote, getWeatherLeadColor } from "@/hooks/useWeather";
import { HourlyForecast } from "./HourlyForecast";
import { useSavedLists } from "@/hooks/useSavedLists";


function formatLiveTime(d: Date) {
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? "pm" : "am";
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2, "0")}${ampm}`;
}

function formatSunset(iso?: string) {
  if (!iso) return null;
  const d = new Date(iso);
  let h = d.getHours();
  const m = d.getMinutes();
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2, "0")}`;
}

/** Shorten weather labels to fit dense pill */
function shortenWeatherLabel(label: string): string {
  const map: Record<string, string> = {
    "clear sky": "CLEAR",
    "mainly clear": "CLEAR",
    "partly cloudy": "CLOUDY",
    "overcast": "OVERCAST",
    "fog": "FOG",
    "rime fog": "FOG",
    "light drizzle": "DRIZZLE",
    "drizzle": "DRIZZLE",
    "heavy drizzle": "DRIZZLE",
    "light rain": "RAIN",
    "rain": "RAIN",
    "heavy rain": "RAIN",
    "freezing rain": "FREEZING",
    "heavy freezing rain": "FREEZING",
    "light snow": "SNOW",
    "snow": "SNOW",
    "heavy snow": "SNOW",
    "snow grains": "SNOW",
    "light showers": "SHOWERS",
    "showers": "SHOWERS",
    "heavy showers": "SHOWERS",
    "snow showers": "SNOW",
    "heavy snow showers": "SNOW",
    "thunderstorm": "STORM",
    "thunderstorm w/ hail": "STORM",
    "thunderstorm w/ heavy hail": "STORM",
  };
  return map[label.toLowerCase()] || label.toUpperCase();
}

export function Header() {
  const { isAdmin } = useUserRole();
  const { data: savedLists = [] } = useSavedLists();
  const savedCount = savedLists.length;

  const { weather } = useWeather();
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());
  const [pillOpen, setPillOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Mount on open, unmount after close animation
  useEffect(() => {
    if (menuOpen) {
      setMenuMounted(true);
    } else if (menuMounted) {
      const t = setTimeout(() => setMenuMounted(false), 200);
      return () => clearTimeout(t);
    }
  }, [menuOpen, menuMounted]);

  // Lock body scroll while open
  useEffect(() => {
    if (!menuMounted) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [menuMounted]);

  const closeAndNavigate = (to: string) => {
    setMenuOpen(false);
    setTimeout(() => navigate(to), 200);
  };

  const weatherLabel = weather ? getWeatherLabel(weather.weatherCode).label : undefined;
  const weatherNote = weather ? getWeatherNote(weather) : undefined;
  const leadColor = weather ? getWeatherLeadColor(weather) : "rgba(255,255,255,0.07)";
  const sunset = formatSunset(weather?.sunset);

  return (
    <header
      className="sticky top-0 z-50 w-full bg-sidebar"
      style={{ borderBottom: "3px double hsl(var(--primary) / 0.18)" }}
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-2.5 pb-2">
        <div className="flex flex-col gap-1 min-w-0">
          <DatestampPill>Halifax Now · Patios</DatestampPill>
          <Link to="/" className="font-display italic font-black text-[20px] text-foreground leading-none mt-1">
            PatioPro
          </Link>
          {weatherNote && (
            <span className="flex items-center gap-2 mt-1.5 font-display italic leading-none" style={{ color: "#e8ff00", fontSize: 16, fontWeight: 700 }}>
              <span
                className="inline-block rounded-full shrink-0"
                style={{ width: 7, height: 7, background: "#e8ff00", boxShadow: "0 0 6px #e8ff00" }}
              />
              {weatherNote}
            </span>
          )}
        </div>

        <div className="flex items-start gap-2">
          <span className="font-display italic font-black text-[26px] text-primary leading-[0.9]">
            {formatLiveTime(now)}
          </span>





          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-foreground hover:bg-white/10 -mr-1"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>

          {menuMounted && createPortal(
            <>
              {/* Backdrop */}
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-[9998] transition-opacity"
                style={{
                  background: "rgba(0,0,0,0.6)",
                  opacity: menuOpen ? 1 : 0,
                  transitionDuration: menuOpen ? "300ms" : "200ms",
                  transitionTimingFunction: menuOpen ? "ease-out" : "ease-in",
                }}
              />

              {/* Panel */}
              <aside
                className="fixed top-0 right-0 z-[9999] h-screen w-[280px] flex flex-col"
                style={{
                  background: "#040A14",
                  borderLeft: "1px solid rgba(255,255,255,0.07)",
                  padding: "60px 0 24px",
                  transform: menuOpen ? "translateX(0)" : "translateX(100%)",
                  transition: `transform ${menuOpen ? "300ms ease-out" : "200ms ease-in"}`,
                }}
              >
                {/* Header row */}
                <div className="flex items-center justify-between px-6 pb-4">
                  <DatestampPill>Menu</DatestampPill>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    aria-label="Close"
                    className="font-mono text-muted-foreground hover:text-foreground transition-colors"
                    style={{ fontSize: 16, lineHeight: 1, padding: 4 }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Nav items */}
                <nav className="flex flex-col overflow-y-auto">
                  {([
                    { to: "/saved", title: "Saved Patios", sub: "Your collections", badge: savedCount > 0 ? `${savedCount} ${savedCount === 1 ? "list" : "lists"}` : undefined },
                    { to: "/report", title: "Sun Report", sub: "Drop a quick update" },
                    { to: "/happy-hours", title: "Happy Hours", sub: "Live deals on patios" },
                    { to: "/about", title: "About PatioPro", sub: "How sun scores work" },
                    { to: "/beta-notes", title: "Beta release notes", sub: "What's working, what's coming" },
                    { to: "/feedback", title: "Send Feedback", sub: "Help shape PatioPro", beta: true },
                    { to: "/settings", title: "Settings", sub: "Notifications, location, account" },
                    ...(isAdmin ? [{ to: "/admin", title: "Admin", sub: "Manage patios" }] : []),
                  ] as Array<{ to: string; title: string; sub: string; beta?: boolean; badge?: string }>).map((item) => (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => closeAndNavigate(item.to)}
                      className="group block w-full text-left transition-colors hover:bg-[rgba(232,255,0,0.04)]"
                      style={{
                        padding: "16px 24px",
                        borderBottom: "1px solid rgba(255,255,255,0.07)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-display italic font-bold text-[20px] text-foreground leading-tight group-hover:text-primary transition-colors">
                          {item.title}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {item.badge && (
                            <span
                              className="font-mono uppercase"
                              style={{
                                fontSize: "10px",
                                letterSpacing: "0.14em",
                                color: "#64748B",
                              }}
                            >
                              {item.badge}
                            </span>
                          )}
                          {item.beta && (
                            <span
                              className="font-mono uppercase"
                              style={{
                                fontSize: "9px",
                                letterSpacing: "0.14em",
                                padding: "2px 6px",
                                background: "rgba(232,255,0,0.2)",
                                color: "#e8ff00",
                              }}
                            >
                              Beta
                            </span>
                          )}
                        </div>
                      </div>
                      <div
                        className="font-sans-ui uppercase mt-1"
                        style={{
                          fontSize: 10,
                          letterSpacing: "0.1em",
                          color: "#64748B",
                        }}
                      >
                        {item.sub}
                      </div>
                    </button>
                  ))}

                </nav>

                {/* Footer */}
                <div className="mt-auto px-6 pt-8 flex flex-col gap-2">
                  <span className="font-mono uppercase text-[10px] tracking-[0.14em] text-muted-foreground">
                    Halifax Now · Patios
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground/60">v1.0</span>
                  <a
                    href="https://halifax-now.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 self-start"
                  >
                    <DatestampPill>← halifax-now.com</DatestampPill>
                  </a>
                </div>
              </aside>
            </>,
            document.body
          )}

        </div>
      </div>

      {weather && (
        <div className="px-4 pb-2">
          <button
            type="button"
            onClick={() => setPillOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-left transition-colors hover:bg-white/5"
            style={{
              background: "#040A14",
              border: "1px solid rgba(255,255,255,0.07)",
              borderLeft: `3px solid ${leadColor}`,
              padding: "8px 12px",
            }}
            aria-expanded={pillOpen}
          >
            <span
              className="font-mono text-[10px] sm:text-[11px] tracking-[0.06em] text-muted-foreground flex items-center gap-0 flex-1 min-w-0 overflow-x-auto whitespace-nowrap scrollbar-hide"
              style={{ fontFeatureSettings: '"tnum"' }}
            >
              <span className="text-foreground">{weather.temperature}°</span>
              <span className="mx-0.5 opacity-60">·</span>
              <span className="uppercase">{shortenWeatherLabel(weatherLabel || "")}</span>
              <span className="mx-0.5 opacity-60">·</span>
              <span>{weather.windSpeed} KM/H</span>
              <span className="mx-0.5 opacity-60">·</span>
              <span>UV {Math.round(weather.uvIndex)}</span>
              {sunset && (
                <>
                  <span className="mx-0.5 opacity-60">·</span>
                  <span>SUNSET {sunset}</span>
                </>
              )}
            </span>
            <ChevronDown
              className="h-3.5 w-3.5 text-muted-foreground shrink-0 transition-transform"
              style={{ transform: pillOpen ? "rotate(180deg)" : "rotate(0deg)" }}
            />
          </button>

          {pillOpen && (
            <div
              style={{
                background: "#040A14",
                border: "1px solid rgba(255,255,255,0.07)",
                borderTop: "none",
              }}
            >
              <HourlyForecast />
            </div>
          )}
        </div>
      )}
    </header>
  );
}

