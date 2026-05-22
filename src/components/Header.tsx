import { useEffect, useState } from "react";
import { Menu, Shield, Beer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Link } from "react-router-dom";
import { useUserRole } from "@/hooks/useUserRole";
import { DatestampPill } from "./DatestampPill";
import { useWeather, getWeatherLabel } from "@/hooks/useWeather";

function formatLiveTime(d: Date) {
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? "pm" : "am";
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2, "0")}${ampm}`;
}

function formatMetaLine(d: Date, temp?: number, label?: string) {
  const day = d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
  const parts = [day];
  if (typeof temp === "number") parts.push(`${temp}°C`);
  if (label) parts.push(label.toUpperCase());
  return parts.join(" · ");
}

export function Header() {
  const { isAdmin } = useUserRole();
  const { weather } = useWeather();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const weatherLabel = weather ? getWeatherLabel(weather.weatherCode).label : undefined;

  return (
    <header
      className="sticky top-0 z-50 w-full bg-sidebar"
      style={{ borderBottom: "3px double hsl(var(--primary) / 0.18)" }}
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-2.5 pb-2">
        <div className="flex flex-col gap-1 min-w-0">
          <DatestampPill>Halifax Now · Patios</DatestampPill>
          <Link to="/" className="font-display italic font-black text-[20px] text-foreground leading-none mt-1">
            PatioPro<span className="text-primary">.</span>
          </Link>
        </div>

        <div className="flex items-start gap-2">
          <div className="flex flex-col items-end">
            <span className="font-display italic font-black text-[26px] text-primary leading-[0.9]">
              {formatLiveTime(now)}
            </span>
            <span className="label-caps text-[9px] text-muted-foreground mt-0.5 font-sans-ui">
              {formatMetaLine(now, weather?.temperature, weatherLabel)}
            </span>
          </div>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 text-foreground hover:bg-white/10 -mr-1">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-sidebar border-l border-border">
              <nav className="flex flex-col gap-4 mt-8">
                <Link
                  to="/"
                  className="font-display italic font-black text-2xl hover:text-primary transition-colors"
                >
                  Find Patios
                </Link>
                <Link
                  to="/happy-hours"
                  className="flex items-center gap-2 font-display italic font-black text-2xl hover:text-primary transition-colors"
                >
                  <Beer className="h-5 w-5" />
                  Happy Hours
                </Link>
                <Link
                  to="/report"
                  className="font-display italic font-black text-2xl hover:text-primary transition-colors"
                >
                  Submit a Report
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-2 font-display italic font-black text-2xl hover:text-primary transition-colors"
                  >
                    <Shield className="h-5 w-5" />
                    Admin
                  </Link>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
