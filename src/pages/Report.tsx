import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { usePatios } from "@/hooks/usePatios";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { z } from "zod";
import type { SunStatus, WindStatus, BusyStatus } from "@/types/patio";

const MAX_NOTES_LENGTH = 500;
const notesSchema = z.string().max(MAX_NOTES_LENGTH).optional();

type StatusOpt = {
  value: SunStatus;
  label: string;
  body: string;
  color: string; // hex for inline shadows
  colorVar: string; // hsl var name for borders / dots
};

const STATUS_OPTS: StatusOpt[] = [
  {
    value: "sunny",
    label: "Sunny",
    body: "Full sun on tables",
    color: "#e8ff00",
    colorVar: "var(--sunny)",
  },
  {
    value: "part_shade",
    label: "Mixed",
    body: "Some sun, some shade",
    color: "#FB923C",
    colorVar: "var(--mixed)",
  },
  {
    value: "shaded",
    label: "Shaded",
    body: "No direct sun",
    color: "#64748B",
    colorVar: "var(--shaded)",
  },
];

const WIND_OPTS: { value: WindStatus; label: string }[] = [
  { value: "calm", label: "Calm" },
  { value: "breezy", label: "Breezy" },
  { value: "windy", label: "Windy" },
];

const BUSY_OPTS: { value: BusyStatus; label: string }[] = [
  { value: "quiet", label: "Quiet" },
  { value: "medium", label: "Medium" },
  { value: "busy", label: "Busy" },
];

export default function Report() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPatioId = searchParams.get("patio");
  const { toast } = useToast();

  const { data: patios } = usePatios();

  const [patioId, setPatioId] = useState(preselectedPatioId || "");
  const [status, setStatus] = useState<SunStatus | null>(null);
  const [wind, setWind] = useState<WindStatus | null>(null);
  const [busy, setBusy] = useState<BusyStatus | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedOpt = STATUS_OPTS.find(o => o.value === status) ?? null;

  const handleSubmit = async () => {
    if (!patioId || !status) {
      toast({
        title: "Missing info",
        description: "Pick a patio and a sun status.",
        variant: "destructive",
      });
      return;
    }
    const trimmed = notes.trim();
    const r = notesSchema.safeParse(trimmed || undefined);
    if (!r.success) {
      toast({ title: "Invalid notes", description: r.error.errors[0]?.message ?? "", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from("sun_reports").insert({
      patio_id: patioId,
      status,
      wind,
      busy,
      notes: trimmed || null,
      is_anonymous: true,
    });
    setSubmitting(false);

    if (error) {
      toast({ title: "Error", description: "Couldn't post your report. Try again.", variant: "destructive" });
      return;
    }
    toast({ title: "Thanks!", description: "+2 pts — your report is live." });
    navigate(preselectedPatioId ? `/patio/${preselectedPatioId}` : "/");
  };

  const submitReady = !!patioId && !!status && !submitting;

  return (
    <div className="min-h-screen bg-background">
      {/* Header row */}
      <div className="sticky top-0 z-50 bg-sidebar border-b border-border">
        <div className="flex items-center justify-between px-4 py-3 max-w-lg mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1 text-primary label-caps text-xs"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-muted-foreground">
            +2 PTS ON SUBMIT
          </span>
        </div>
      </div>

      <div className="p-5 max-w-lg mx-auto space-y-7">
        {/* Stamp + title block */}
        <div>
          <span
            className="inline-block bg-primary text-primary-foreground font-mono uppercase leading-none -rotate-1"
            style={{ fontSize: "10px", padding: "3px 9px", letterSpacing: "0.1em" }}
          >
            New Sun Report
          </span>
          <h1
            className="font-display italic font-black text-foreground mt-3"
            style={{ fontSize: "32px", lineHeight: "1.02" }}
          >
            What do you see?
          </h1>
          <p className="font-body text-[14px] text-muted-foreground mt-2 leading-relaxed">
            Tell other Haligonians what the sun is doing right now.
          </p>
        </div>

        {/* Patio selector */}
        {!preselectedPatioId && (
          <div className="space-y-2">
            <p className="label-caps text-[11px] text-muted-foreground">Patio</p>
            <Select value={patioId} onValueChange={setPatioId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a patio..." />
              </SelectTrigger>
              <SelectContent>
                {patios?.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {preselectedPatioId && patios && (
          <Card className="p-3 bg-muted/50">
            <p className="font-display italic font-black text-[16px]">
              {patios.find(p => p.id === preselectedPatioId)?.name ?? "Selected patio"}
            </p>
          </Card>
        )}

        {/* Sun status — large stacked tap targets */}
        <div className="space-y-3">
          <p className="label-caps text-[11px] text-muted-foreground">How's the sun right now?</p>
          <div className="flex flex-col gap-2.5">
            {STATUS_OPTS.map(opt => {
              const sel = status === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setStatus(opt.value)}
                  className={cn(
                    "flex items-center gap-4 text-left px-4 py-4 transition-all",
                    "border-2"
                  )}
                  style={{
                    borderColor: sel ? opt.color : "hsl(var(--border))",
                    background: sel ? `${opt.color}1A` : "transparent",
                    boxShadow: sel ? `4px 4px 0 ${opt.color}66` : "none",
                  }}
                >
                  <span
                    className="shrink-0 rounded-full"
                    style={{
                      width: 14,
                      height: 14,
                      background: opt.color,
                      boxShadow: sel ? `0 0 12px ${opt.color}` : "none",
                    }}
                  />
                  <span className="flex-1 min-w-0">
                    <span
                      className="block font-display italic font-bold leading-tight"
                      style={{
                        fontSize: "18px",
                        color: sel ? opt.color : "hsl(var(--foreground))",
                      }}
                    >
                      {opt.label}
                    </span>
                    <span className="block font-body text-[13px] text-muted-foreground mt-0.5">
                      {opt.body}
                    </span>
                  </span>
                  {sel && (
                    <Check
                      className="h-5 w-5 shrink-0"
                      style={{ color: opt.color }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Wind */}
        <div className="space-y-2">
          <p className="label-caps text-[11px] text-muted-foreground">
            Wind <span className="text-muted-foreground/60 normal-case tracking-normal">· Optional</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {WIND_OPTS.map(o => (
              <PillButton
                key={o.value}
                selected={wind === o.value}
                onClick={() => setWind(wind === o.value ? null : o.value)}
              >
                {o.label}
              </PillButton>
            ))}
          </div>
        </div>

        {/* Busy */}
        <div className="space-y-2">
          <p className="label-caps text-[11px] text-muted-foreground">
            How busy <span className="text-muted-foreground/60 normal-case tracking-normal">· Optional</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {BUSY_OPTS.map(o => (
              <PillButton
                key={o.value}
                selected={busy === o.value}
                onClick={() => setBusy(busy === o.value ? null : o.value)}
              >
                {o.label}
              </PillButton>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-2">
          <p className="label-caps text-[11px] text-muted-foreground">
            Notes <span className="text-muted-foreground/60 normal-case tracking-normal">· Optional</span>
          </p>
          <Textarea
            placeholder="Anything else worth knowing right now?"
            value={notes}
            onChange={e => setNotes(e.target.value.slice(0, MAX_NOTES_LENGTH))}
            rows={3}
            maxLength={MAX_NOTES_LENGTH}
            className="border-2 border-border bg-transparent placeholder:text-muted-foreground"
          />
          <p className="font-mono text-[10px] text-muted-foreground text-right">
            {notes.length}/{MAX_NOTES_LENGTH}
          </p>
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={!submitReady}
          className={cn(
            "w-full h-[56px] label-caps font-bold border-2",
            !submitReady && "cursor-not-allowed"
          )}
          style={
            submitReady
              ? {
                  background: "#e8ff00",
                  color: "#000",
                  borderColor: "#e8ff00",
                  boxShadow: "4px 4px 0 rgba(232,255,0,0.4)",
                  letterSpacing: "0.14em",
                  fontSize: "13px",
                  transition: "all 0.2s ease",
                }
              : {
                  background: "transparent",
                  color: "#64748B",
                  borderColor: "rgba(255,255,255,0.07)",
                  boxShadow: "none",
                  letterSpacing: "0.14em",
                  fontSize: "13px",
                  transition: "all 0.2s ease",
                }
          }
        >
          {submitting
            ? "POSTING…"
            : submitReady
              ? "POST REPORT →"
              : "PICK A SUN STATUS"}
        </button>
      </div>
    </div>
  );
}

function PillButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-pill border px-4 py-1.5 label-caps text-[11px] transition-colors",
        selected
          ? "bg-primary text-primary-foreground border-primary"
          : "border-border text-foreground hover:border-primary/40"
      )}
    >
      {children}
    </button>
  );
}
