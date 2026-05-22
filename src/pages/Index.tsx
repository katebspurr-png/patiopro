import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Sun, Wind, Star, Heart, SlidersHorizontal, Search, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useHappyHours } from "@/hooks/useHappyHours";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { PatioMap } from "@/components/PatioMap";
import { PatioCard } from "@/components/PatioCard";
import { PatioRow } from "@/components/PatioRow";
import { Header } from "@/components/Header";
import { TimeOfDayToggle } from "@/components/TimeOfDayToggle";
import { BestRightNowPanel } from "@/components/BestRightNowPanel";
import { getWeatherLabel } from "@/hooks/useWeather";
import { usePatiosWithStatus } from "@/hooks/usePatios";
import { useTopPatioIds } from "@/hooks/useBestRightNow";
import { useTimeOfDay } from "@/hooks/useTimeOfDay";
import { useWeather } from "@/hooks/useWeather";
import { ALLOWED_TAGS } from "@/lib/sun-profile";
import { computeAllLiveScores, sortByLiveScore } from "@/lib/live-sun-score";

const TAG_LABELS: Record<string, string> = {
  waterfront: "🌊 Waterfront",
  dog_friendly: "🐕 Dog Friendly",
  heated: "🔥 Heated",
  beer_garden: "🍺 Beer Garden",
  rooftop: "🏙️ Rooftop",
  brunch: "🥞 Brunch",
  sheltered: "⛱️ Sheltered",
  courtyard: "🌿 Courtyard",
  patio_bar: "🍹 Patio Bar",
};

const Index = () => {
  const navigate = useNavigate();
  const [sunnyOnly, setSunnyOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [happyHourOnly, setHappyHourOnly] = useState(false);
  const [shelteredOnly, setShelteredOnly] = useState(false);
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [drawerExpanded, setDrawerExpanded] = useState(false);
  const [showBestRightNow, setShowBestRightNow] = useState(false);
  
  const { data: patios, isLoading, error } = usePatiosWithStatus();
  const topPatioIds = useTopPatioIds(3);
  const { selectedTime, setSelectedTime, resolvedTime } = useTimeOfDay();
  const { weather } = useWeather();
  const { favoriteIds } = useFavoriteIds();
  const { data: happyHours } = useHappyHours();

  const happyHourMap = useMemo(() => {
    const byPatioId: Record<string, string> = {};
    const byName: Record<string, string> = {};
    happyHours?.forEach(hh => {
      const label = hh.time_range ? `Happy hour ${hh.time_range}` : "Happy hour";
      if (hh.patio_id) byPatioId[hh.patio_id] = label;
      byName[hh.venue_name.toLowerCase()] = label;
    });
    return { byPatioId, byName };
  }, [happyHours]);
  
  const neighborhoods = useMemo(() => {
    const uniqueNeighborhoods = new Set<string>();
    patios.forEach(p => {
      if (p.neighborhood) uniqueNeighborhoods.add(p.neighborhood);
    });
    return Array.from(uniqueNeighborhoods).sort();
  }, [patios]);

  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    ALLOWED_TAGS.forEach(tag => {
      counts[tag] = patios.filter(p => p.tags?.includes(tag)).length;
    });
    return counts;
  }, [patios]);

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };
  
  const patiosWithLiveScores = useMemo(() => {
    return computeAllLiveScores(patios, resolvedTime, weather);
  }, [patios, resolvedTime, weather]);
  
  const filteredPatios = useMemo(() => {
    let filtered = patiosWithLiveScores;
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(query) ||
        p.neighborhood?.toLowerCase().includes(query) ||
        p.tags?.some(tag => tag.toLowerCase().includes(query))
      );
    }
    if (sunnyOnly) {
      filtered = filtered.filter(p => p.currentStatus === "sunny");
    }
    if (selectedNeighborhood !== "all") {
      filtered = filtered.filter(p => p.neighborhood === selectedNeighborhood);
    }
    if (selectedTags.length > 0) {
      filtered = filtered.filter(p => 
        selectedTags.every(tag => p.tags?.includes(tag))
      );
    }
    if (favoritesOnly && favoriteIds.length > 0) {
      filtered = filtered.filter(p => favoriteIds.includes(p.id));
    }
    if (happyHourOnly) {
      filtered = filtered.filter(p => 
        happyHourMap.byPatioId[p.id] || happyHourMap.byName[p.name.toLowerCase()]
      );
    }
    if (shelteredOnly) {
      filtered = filtered.filter(p => (p as any).wind_exposure === 'sheltered');
    }
    
    return sortByLiveScore(filtered);
  }, [patiosWithLiveScores, sunnyOnly, favoritesOnly, happyHourOnly, shelteredOnly, favoriteIds, selectedNeighborhood, searchQuery, selectedTags, happyHourMap]);

  const handlePatioSelect = (patioId: string) => {
    setShowBestRightNow(false);
    navigate(`/patio/${patioId}`);
  };

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <Header />
      
      {/* Map Container */}
      <div className="flex-1 relative">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full text-destructive">
            Error loading patios. Please try again.
          </div>
        ) : (
          <PatioMap 
            patios={filteredPatios} 
            onPatioClick={(id) => navigate(`/patio/${id}`)}
            highlightedIds={topPatioIds}
          />
        )}

        {/* Weather Pill — top left */}
        {weather && (
          <div className="absolute top-3 left-3 z-[1000] rounded-pill bg-card/90 backdrop-blur border border-primary/20 shadow-acid-sm px-3 py-1.5 flex items-center gap-2 text-xs text-foreground label-caps">
            <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0 glow-acid" />
            <span className="font-mono">{weather.temperature}°C</span>
            <span className="text-muted-foreground">·</span>
            <span>{getWeatherLabel(weather.weatherCode).label}</span>
            <span className="text-muted-foreground">·</span>
            <Wind className="h-3 w-3 text-muted-foreground" />
            <span className="font-mono">{weather.windSpeed}</span>
          </div>
        )}

        {/* Best Right Now — fixed above drawer */}
        <button
          onClick={() => setShowBestRightNow(true)}
          className="fixed right-4 z-[1002] h-9 w-9 rounded-full bg-card border border-border shadow-md flex items-center justify-center hover:bg-muted transition-all duration-300 ease-out"
          style={{ bottom: drawerExpanded ? 'calc(65vh + 12px)' : 'calc(260px + 12px)' }}
          title="Best Right Now"
        >
          <Star className="h-4 w-4 text-primary" />
        </button>

        {/* Bottom Drawer */}
        <div 
          className={`absolute bottom-0 left-0 right-0 z-[1001] rounded-t-2xl shadow-[0_-8px_32px_rgba(0,0,0,0.6)] border-t border-primary/30 transition-all duration-300 ease-out text-foreground bg-card ${
            drawerExpanded ? 'h-[65vh]' : 'h-[260px]'
          }`}
        >
          {/* Drag Handle */}
          <button
            onClick={() => setDrawerExpanded(!drawerExpanded)}
            className="w-full flex items-center justify-center gap-2 focus:outline-none pt-3 pb-2"
          >
            <div className="w-10 h-1.5 rounded-full bg-white/20" />
          </button>

          {/* Editorial drawer header */}
          <div className="flex justify-between items-baseline px-3.5 pb-1.5 border-b border-border">
            <span className="font-display italic font-black text-[18px] text-foreground">
              {drawerExpanded ? "All patios" : "Best right now"}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">
              {filteredPatios.length} {filteredPatios.length === 1 ? "patio" : "patios"}
            </span>
          </div>



          {drawerExpanded ? (
            /* Expanded state */
            <ScrollArea className="px-4 h-[calc(65vh-40px)]">
              <div className="space-y-3 pb-4">
                {/* Time of Day pill row */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                  {(["now", "morning", "midday", "afternoon", "evening"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setSelectedTime(t)}
                      className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        selectedTime === t
                          ? "bg-primary text-white"
                          : "bg-white/10 text-white/50 border border-white/10 hover:bg-white/15"
                      }`}
                    >
                      {t === "now" ? "Now" : t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>

                {/* Favorites + Tag chips in one row */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                  <button
                    onClick={() => setSunnyOnly(!sunnyOnly)}
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      sunnyOnly
                        ? "bg-primary text-white"
                        : "bg-white/10 text-white/50 border border-white/10 hover:bg-white/15"
                    }`}
                  >
                    Sunny Only
                  </button>
                  <button
                    onClick={() => setFavoritesOnly(!favoritesOnly)}
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      favoritesOnly
                        ? "bg-primary text-white"
                        : "bg-white/10 text-white/50 border border-white/10 hover:bg-white/15"
                    }`}
                  >
                    Favorites
                  </button>
                  <button
                    onClick={() => setHappyHourOnly(!happyHourOnly)}
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      happyHourOnly
                        ? "bg-primary text-white"
                        : "bg-white/10 text-white/50 border border-white/10 hover:bg-white/15"
                    }`}
                  >
                    Happy Hour
                  </button>
                  <button
                    onClick={() => setShelteredOnly(!shelteredOnly)}
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      shelteredOnly
                        ? "bg-primary text-white"
                        : "bg-white/10 text-white/50 border border-white/10 hover:bg-white/15"
                    }`}
                  >
                    Sheltered
                  </button>
                  {ALLOWED_TAGS.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                        selectedTags.includes(tag)
                          ? "bg-primary text-white"
                          : "bg-white/10 text-white/50 border border-white/10 hover:bg-white/15"
                      }`}
                    >
                      {(TAG_LABELS[tag] || tag).replace(/^[^\s]+\s/, '')}
                    </button>
                  ))}
                  {selectedTags.length > 0 && (
                    <button
                      onClick={() => setSelectedTags([])}
                      className="text-xs text-white/40 hover:text-white px-2 whitespace-nowrap shrink-0"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Compact patio list */}
                <div className="divide-y divide-white/10">
                  {filteredPatios.length === 0 ? (
                    <div className="text-center py-8 text-white/40 text-sm">
                      {sunnyOnly ? "No sunny patios right now" : "No patios found"}
                    </div>
                  ) : (
                    filteredPatios.map((patio, i) => (
                      <button
                        key={patio.id}
                        onClick={() => navigate(`/patio/${patio.id}`)}
                        className="w-full flex items-center gap-3 px-2 py-2 hover:bg-white/5 transition-colors text-left"
                      >
                        <span className="text-xs font-bold text-white/40 w-4 text-center">{i + 1}</span>
                        <span className="text-white font-bold text-xs px-2 py-0.5 min-w-[36px] text-center bg-primary rounded-lg">
                          {(patio as any).sun_score_live ?? patio.sun_score ?? "–"}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-[15px] font-bold text-white uppercase tracking-[0.03em] overflow-hidden text-ellipsis whitespace-nowrap">
                            {patio.name}
                            {(patio as any).wind_exposure === 'sheltered' && weather && weather.windSpeed > 20 && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-primary text-white leading-none">sheltered</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 truncate text-[11px] text-white/40 uppercase tracking-[0.05em]">
                            <span>{patio.neighborhood ?? "Unknown"} · {patio.sun_profile ?? "mixed"}</span>
                            {weather && weather.windSpeed > 0 && (
                              <span className="inline-flex items-center gap-0.5 shrink-0">
                                <Wind className={`h-2.5 w-2.5 ${weather.windSpeed > 20 ? 'text-primary' : 'text-white/40'}`} />
                                <span className={weather.windSpeed > 20 ? 'text-primary' : 'text-white/40'}>{weather.windSpeed}</span>
                              </span>
                            )}
                          </div>
                          {(happyHourMap.byPatioId[patio.id] || happyHourMap.byName[patio.name.toLowerCase()]) && (
                            <div className="text-[11px] text-white/30 truncate">
                              {happyHourMap.byPatioId[patio.id] || happyHourMap.byName[patio.name.toLowerCase()]}
                            </div>
                          )}
                        </div>
                        <span className="shrink-0 max-w-[100px] truncate text-right text-xs text-primary">
                          {patio.best_time_to_visit ?? "—"}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </ScrollArea>
          ) : (
            /* Collapsed state */
            <div className="px-4 space-y-2">

              {/* Neighborhood chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                <button
                  onClick={() => setSelectedNeighborhood("all")}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    selectedNeighborhood === "all"
                      ? "bg-primary text-white"
                      : "bg-white/10 text-white/50 border border-white/10 hover:bg-white/15"
                  }`}
                >
                  All
                </button>
                {neighborhoods.map((n) => (
                  <button
                    key={n}
                    onClick={() => setSelectedNeighborhood(n)}
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      selectedNeighborhood === n
                        ? "bg-primary text-white"
                        : "bg-white/10 text-white/50 border border-white/10 hover:bg-white/15"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              {/* Top 3 ranked patios */}
              <div className="divide-y divide-white/10">
                {filteredPatios.slice(0, 3).map((patio, i) => (
                  <button
                    key={patio.id}
                    onClick={() => navigate(`/patio/${patio.id}`)}
                    className="w-full flex items-center gap-3 px-2 py-2 hover:bg-white/5 transition-colors text-left"
                  >
                    <span className="text-xs font-bold text-white/40 w-4 text-center">{i + 1}</span>
                    <span className="text-white font-bold text-xs px-2 py-0.5 min-w-[36px] text-center bg-primary rounded-lg">
                      {(patio as any).sun_score_live ?? patio.sun_score ?? "–"}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[15px] font-bold text-white uppercase tracking-[0.03em] overflow-hidden text-ellipsis whitespace-nowrap">
                        {patio.name}
                        {(patio as any).wind_exposure === 'sheltered' && weather && weather.windSpeed > 20 && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-primary text-white leading-none">sheltered</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 truncate text-[11px] text-white/40 uppercase tracking-[0.05em]">
                        <span>{patio.neighborhood ?? "Unknown"} · {patio.sun_profile ?? "mixed"}</span>
                        {weather && weather.windSpeed > 0 && (
                          <span className="inline-flex items-center gap-0.5 shrink-0">
                            <Wind className={`h-2.5 w-2.5 ${weather.windSpeed > 20 ? 'text-primary' : 'text-white/40'}`} />
                            <span className={weather.windSpeed > 20 ? 'text-primary' : 'text-white/40'}>{weather.windSpeed}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs text-primary">
                      {patio.best_time_to_visit ?? "—"}
                    </span>
                  </button>
                ))}
                {filteredPatios.length === 0 && (
                  <div className="text-center py-2 text-xs text-muted-foreground">No patios found</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Best Right Now Panel */}
        <BestRightNowPanel
          isOpen={showBestRightNow}
          onClose={() => setShowBestRightNow(false)}
          onPatioSelect={handlePatioSelect}
        />
      </div>
    </div>
  );
};

export default Index;
