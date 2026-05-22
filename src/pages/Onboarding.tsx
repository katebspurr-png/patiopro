import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DatestampPill } from "@/components/DatestampPill";

const STORAGE_KEY = "patiopro-onboarded-v1";

interface Step {
  stamp: string;
  white: string;
  acid: string;
  body: string;
  pillsLabel?: string;
  pills?: string[];
  cta: string;
}

const STEPS: Step[] = [
  {
    stamp: "New Edition",
    white: "Find the sun.",
    acid: "in Halifax.",
    body:
      "PatioPro tracks every patio in the city so you always know where the sun is — right now, this evening, all weekend.",
    cta: "Start →",
  },
  {
    stamp: "Your taste",
    white: "When do you",
    acid: "patio?",
    body: "We'll rank picks for the part of the day you're most likely to go.",
    pillsLabel: "Pick one (or all)",
    pills: ["Morning", "Midday", "Afternoon", "Evening"],
    cta: "Next →",
  },
  {
    stamp: "How it works",
    white: "Reports from",
    acid: "the crowd.",
    body:
      "Anyone can drop a quick sun check while they're out. The more reports, the sharper the picks.",
    cta: "Let's go →",
  },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [selectedPills, setSelectedPills] = useState<string[]>(["Midday"]);

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) === "1") {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  const finish = () => {
    localStorage.setItem(STORAGE_KEY, "1");
    navigate("/", { replace: true });
  };

  const next = () => {
    if (step >= STEPS.length - 1) finish();
    else setStep(step + 1);
  };

  const togglePill = (label: string) => {
    setSelectedPills(prev =>
      prev.includes(label) ? prev.filter(p => p !== label) : [...prev, label]
    );
  };

  const s = STEPS[step];

  return (
    <div className="h-screen flex flex-col bg-background">
      <div className="flex justify-between items-center px-5 pt-4 pb-2">
        <DatestampPill>{s.stamp}</DatestampPill>
        <div className="flex gap-1.5">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className="h-[3px] rounded-[1px] transition-all"
              style={{
                width: i === step ? 22 : 8,
                background: i === step ? "hsl(var(--primary))" : "hsl(var(--foreground) / 0.15)",
              }}
            />
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center px-6 pb-8">
        <h1 className="font-display italic font-black text-[58px] leading-[0.88] text-foreground mb-1">
          {s.white}
        </h1>
        <h2 className="font-display italic font-black text-[58px] leading-[0.88] text-primary mb-6">
          {s.acid}
        </h2>
        <p className="font-body text-[16px] leading-[1.5] text-muted-foreground mb-7">
          {s.body}
        </p>

        {s.pills && (
          <>
            {s.pillsLabel && (
              <p className="label-caps text-[9px] text-muted-foreground mb-2.5">{s.pillsLabel}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {s.pills.map(p => {
                const on = selectedPills.includes(p);
                return (
                  <button
                    key={p}
                    onClick={() => togglePill(p)}
                    className="label-caps text-[12px] px-4 py-2.5 border-2 font-bold transition-all"
                    style={
                      on
                        ? {
                            borderColor: "hsl(var(--primary))",
                            background: "hsl(var(--primary) / 0.12)",
                            color: "hsl(var(--primary))",
                            boxShadow: "3px 3px 0 hsl(var(--primary) / 0.4)",
                          }
                        : {
                            borderColor: "hsl(var(--border))",
                            background: "transparent",
                            color: "hsl(var(--foreground))",
                          }
                    }
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="px-6 pb-7 flex flex-col gap-2.5">
        <button
          onClick={next}
          className="w-full py-[15px] border-2 border-primary bg-primary text-primary-foreground label-caps text-[13px] font-bold"
          style={{ boxShadow: "4px 4px 0 hsl(var(--primary) / 0.4)" }}
        >
          {s.cta}
        </button>
        {step < STEPS.length - 1 && (
          <button
            onClick={finish}
            className="w-full py-2.5 label-caps text-[11px] text-muted-foreground font-bold"
          >
            Skip for now
          </button>
        )}
      </div>

      <div className="flex justify-between px-5 pb-3.5 font-mono text-[9px] text-muted-foreground label-caps">
        <span>HALIFAX NOW · PATIOS</span>
        <span>{step + 1} of {STEPS.length}</span>
      </div>
    </div>
  );
}
