import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, X } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatestampPill } from "@/components/DatestampPill";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { z } from "zod";

const MAX_NOTE = 1000;
const APP_VERSION = "1.0.0-beta";

type FeedbackType = "bug" | "idea" | "confusion" | "love";

const TYPES: { value: FeedbackType; emoji: string; label: string; sub: string }[] = [
  { value: "bug",        emoji: "🐛", label: "Bug",       sub: "Something broke" },
  { value: "idea",       emoji: "💡", label: "Idea",      sub: "What if PatioPro could…" },
  { value: "confusion",  emoji: "😕", label: "Confusion", sub: "I didn't understand…" },
  { value: "love",       emoji: "⭐️", label: "Love",      sub: "This worked great" },
];

const SCREEN_OPTIONS = [
  { value: "home",        label: "Home",         match: /^\/$/ },
  { value: "patio_detail",label: "Patio Detail", match: /^\/patio\// },
  { value: "report",      label: "Sun Report",   match: /^\/report/ },
  { value: "happy_hours", label: "Happy Hours",  match: /^\/happy-hours/ },
  { value: "saved",       label: "Saved Lists",  match: /^\/saved/ },
  { value: "onboarding",  label: "Onboarding",   match: /^\/onboarding/ },
  { value: "other",       label: "Other",        match: /.*/ },
];

function detectScreen(path: string): string {
  return SCREEN_OPTIONS.find((s) => s.match.test(path))?.value ?? "other";
}

const schema = z.object({
  type: z.enum(["bug", "idea", "confusion", "love"]),
  note: z.string().trim().min(1).max(MAX_NOTE),
  email: z.string().trim().email().max(320).optional().or(z.literal("")),
  screen: z.string().optional(),
});

export default function Feedback() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // The route the user opened feedback from (passed via state, or fallback to referrer-ish guess)
  const originRoute = useMemo<string>(() => {
    const fromState = (location.state as { from?: string } | null)?.from;
    return fromState ?? "/";
  }, [location.state]);

  const [type, setType] = useState<FeedbackType | null>(null);
  const [screen, setScreen] = useState<string>(detectScreen(originRoute));
  const [note, setNote] = useState("");
  const [email, setEmail] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  // Pre-fill email if logged in
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email && !email) setEmail(data.user.email);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!file) {
      setFilePreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const submitReady = !!type && note.trim().length > 0 && !submitting;

  async function handleSubmit() {
    if (!type) return;
    const parsed = schema.safeParse({ type, note, email, screen });
    if (!parsed.success) {
      toast({
        title: "Check your note",
        description: parsed.error.issues[0]?.message ?? "Invalid input",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      let screenshot_url: string | null = null;

      if (file) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error("Screenshot must be under 5MB");
        }
        if (!file.type.startsWith("image/")) {
          throw new Error("Screenshot must be an image");
        }
        const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
        const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("feedback-screenshots")
          .upload(path, file, { cacheControl: "3600", upsert: false });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage
          .from("feedback-screenshots")
          .getPublicUrl(path);
        screenshot_url = pub.publicUrl;
      }

      const { data: userRes } = await supabase.auth.getUser();

      const payload: Record<string, unknown> = {
        user_id: userRes.user?.id ?? null,
        type,
        screen: screen || null,
        note: note.trim(),
        email: email.trim() || null,
        screenshot_url,
        user_agent: navigator.userAgent.slice(0, 500),
        app_version: APP_VERSION,
        current_route: originRoute,
      };

      // `feedback` table not yet in generated types — cast through any
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from as any)("feedback").insert(payload);
      if (error) throw error;

      setDone(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not send feedback";
      toast({ title: "Couldn't send", description: msg, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setType(null);
    setNote("");
    setFile(null);
    setDone(false);
  }

  if (done) {
    return (
      <div className="min-h-screen" style={{ background: "#040A14" }}>
        <Header originRoute={originRoute} />
        <div className="px-5 pt-8 flex flex-col items-center text-center gap-4">
          <DatestampPill className="text-[12px] px-3 py-1">Sent</DatestampPill>
          <h1 className="font-display italic font-black text-[32px] leading-tight text-foreground">
            Got it. Thanks.
          </h1>
          <p className="font-serif text-[14px] text-muted-foreground max-w-[320px] leading-relaxed">
            We read every note. If you left an email and we have follow-up questions,
            we'll reach out within a few days.
          </p>
          <button
            onClick={reset}
            className="mt-4 px-5 h-11 label-caps font-bold border-2 transition-all"
            style={{
              borderColor: "#e8ff00",
              color: "#e8ff00",
              background: "rgba(232,255,0,0.06)",
              letterSpacing: "0.14em",
              fontSize: "12px",
            }}
          >
            SEND ANOTHER
          </button>
          <Link
            to="/"
            className="font-mono uppercase text-[11px] tracking-[0.14em] text-muted-foreground mt-2"
          >
            ← Back to map
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: "#040A14" }}>
      <Header originRoute={originRoute} />

      <div className="px-5 pt-5 flex flex-col gap-3">
        <DatestampPill>Beta Feedback</DatestampPill>
        <h1 className="font-display italic font-black text-[32px] leading-tight text-foreground">
          Help us out.
        </h1>
        <p className="font-serif text-[14px] text-muted-foreground leading-relaxed">
          You're testing PatioPro before it's public. Anything broken, weird, or
          missing — drop a note.
        </p>
      </div>

      <div className="px-5 pt-6 flex flex-col gap-6">
        {/* 1. Type cards */}
        <div className="flex flex-col gap-2">
          <p className="label-caps text-[11px] text-muted-foreground">What kind?</p>
          <div className="grid grid-cols-2 gap-3">
            {TYPES.map((t) => {
              const selected = type === t.value;
              return (
                <button
                  key={t.value}
                  onClick={() => setType(t.value)}
                  className={cn(
                    "flex flex-col items-center text-center px-3 py-4 border-2 transition-all",
                  )}
                  style={{
                    borderColor: selected ? "#e8ff00" : "rgba(255,255,255,0.07)",
                    background: selected ? "rgba(232,255,0,0.08)" : "#0D1829",
                    boxShadow: selected ? "3px 3px 0 rgba(232,255,0,0.4)" : "none",
                  }}
                >
                  <span className="text-[24px] leading-none mb-2">{t.emoji}</span>
                  <span className="font-display italic font-bold text-[16px] text-foreground leading-tight">
                    {t.label}
                  </span>
                  <span className="font-serif text-[11px] text-muted-foreground mt-1 leading-snug">
                    {t.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Screen */}
        <div className="flex flex-col gap-2">
          <p className="label-caps text-[11px] text-muted-foreground">
            Screen <span className="text-muted-foreground/60 normal-case tracking-normal">· Optional</span>
          </p>
          <Select value={screen} onValueChange={setScreen}>
            <SelectTrigger className="h-11 border-2 border-border bg-transparent">
              <SelectValue placeholder="Which screen?" />
            </SelectTrigger>
            <SelectContent>
              {SCREEN_OPTIONS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* 3. Note */}
        <div className="flex flex-col gap-2">
          <p className="label-caps text-[11px] text-muted-foreground">What happened?</p>
          <Textarea
            placeholder="as much detail as helps. screenshots welcome."
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, MAX_NOTE))}
            className="min-h-[140px] border-2 border-border bg-transparent placeholder:text-muted-foreground font-serif text-[14px]"
            maxLength={MAX_NOTE}
          />
          <p className="font-mono text-[10px] text-muted-foreground text-right">
            {note.length}/{MAX_NOTE}
          </p>
        </div>

        {/* 4. Screenshot */}
        <div className="flex flex-col gap-2">
          <p className="label-caps text-[11px] text-muted-foreground">
            Add a screenshot <span className="text-muted-foreground/60 normal-case tracking-normal">· Optional</span>
          </p>
          {file && filePreview ? (
            <div className="relative w-full">
              <img
                src={filePreview}
                alt="Screenshot preview"
                className="w-full max-h-[240px] object-contain border-2 border-border"
                style={{ background: "#0D1829" }}
              />
              <button
                onClick={() => setFile(null)}
                aria-label="Remove screenshot"
                className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center border-2"
                style={{ background: "#040A14", borderColor: "#e8ff00", color: "#e8ff00" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex flex-col items-center gap-1 py-5 transition-colors"
              style={{
                border: "2px dashed rgba(255,255,255,0.12)",
                background: "rgba(13,24,41,0.5)",
              }}
            >
              <Camera className="h-6 w-6 text-muted-foreground mb-1" />
              <span className="label-caps text-[11px] text-foreground">Add a screenshot</span>
              <span className="font-serif text-[12px] text-muted-foreground lowercase">
                drag & drop or tap
              </span>
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setFile(f);
              e.target.value = "";
            }}
          />
        </div>

        {/* 5. Email */}
        <div className="flex flex-col gap-2">
          <p className="label-caps text-[11px] text-muted-foreground">
            Email <span className="text-muted-foreground/60 normal-case tracking-normal">· Optional</span>
          </p>
          <p className="font-serif text-[12px] text-muted-foreground -mt-1">
            if we want to follow up
          </p>
          <Input
            type="email"
            inputMode="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={320}
            className="h-11 border-2 border-border bg-transparent placeholder:text-muted-foreground"
          />
          <p className="font-serif text-[11px] text-muted-foreground/80">
            we won't add you to any list.
          </p>
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={!submitReady}
          className={cn(
            "w-full h-[56px] label-caps font-bold border-2 mt-2",
            !submitReady && "cursor-not-allowed",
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
          {submitting ? "SENDING…" : submitReady ? "SEND IT →" : "PICK A TYPE TO SEND"}
        </button>
      </div>
    </div>
  );
}

function Header({ originRoute }: { originRoute: string }) {
  const navigate = useNavigate();
  return (
    <div
      className="sticky top-0 z-10 px-5 py-3 flex items-center justify-between"
      style={{ background: "#040A14", borderBottom: "1px solid rgba(255,255,255,0.07)" }}
    >
      <button
        onClick={() => navigate(originRoute)}
        className="flex items-center gap-1 label-caps text-[11px] text-muted-foreground"
        style={{ letterSpacing: "0.14em" }}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>
      <span className="font-mono uppercase text-[10px] tracking-[0.14em] text-muted-foreground">
        Beta · v1.0
      </span>
    </div>
  );
}
