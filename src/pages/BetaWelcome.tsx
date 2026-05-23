import { useNavigate, useSearchParams } from "react-router-dom";

const BETA_FLAG = "patiopro.beta_welcome_seen";
const ONBOARDED_FLAG = "patiopro-onboarded-v1";

const WORKS = [
  "90+ patios across HRM tracked with live sun scores",
  "Hourly sun forecast for the next 8 hours",
  "Live weather, UV index, and sunset times",
  "Community sun reports — drop one yourself",
  "Happy hour deals (where confirmed)",
  "Save patios to your own collections",
];

const COMING = [
  "Sign-in accounts (your saved patios live in this browser for now)",
  "Push notifications for sun + happy hour alerts",
  "iOS native app via the App Store",
  "More happy hour data — 23 venues still need verification",
  "Real patio photos",
];

export default function BetaWelcome() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // /beta-notes mounts this as a re-view; /beta-welcome is first-launch
  const isReview = params.get("mode") === "review" || window.location.pathname === "/beta-notes";

  const handleCta = () => {
    if (isReview) {
      navigate(-1);
      return;
    }
    localStorage.setItem(BETA_FLAG, "1");
    if (localStorage.getItem(ONBOARDED_FLAG) === "1") {
      navigate("/", { replace: true });
    } else {
      navigate("/onboarding", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-background overflow-y-auto">
      <div className="max-w-[560px] mx-auto px-6 pt-10 pb-12 flex flex-col">
        {/* Stamp */}
        <div
          className="self-start label-caps text-[10px] font-bold mb-6"
          style={{
            background: "hsl(var(--primary))",
            color: "#000",
            padding: "3px 9px",
            transform: "rotate(-1deg)",
          }}
        >
          🌞 EARLY EDITION
        </div>

        <div className="label-caps text-[9px] text-muted-foreground mb-3">
          LAST UPDATED · MAY 2026
        </div>

        <h1 className="font-display italic font-black text-[48px] leading-[0.95] text-foreground mb-4">
          You're early.
        </h1>
        <p className="font-body text-[17px] leading-[1.5] text-muted-foreground mb-9">
          PatioPro is in beta — it works, but it's still being built. Here's what to expect.
        </p>

        {/* What works */}
        <div
          className="mb-5"
          style={{
            background: "hsl(var(--card))",
            border: "1px solid rgba(255,255,255,0.07)",
            padding: "18px 20px",
          }}
        >
          <div className="label-caps text-[10px] text-muted-foreground mb-3 font-bold">
            WHAT WORKS
          </div>
          <ul className="flex flex-col gap-2.5">
            {WORKS.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="text-primary font-bold leading-[1.5] shrink-0">✓</span>
                <span className="font-body text-[14px] leading-[1.45] text-foreground">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* What's coming */}
        <div
          className="mb-6"
          style={{
            background: "hsl(var(--card))",
            border: "1px solid rgba(255,255,255,0.07)",
            padding: "18px 20px",
          }}
        >
          <div className="label-caps text-[10px] text-muted-foreground mb-3 font-bold">
            WHAT'S COMING
          </div>
          <ul className="flex flex-col gap-2.5">
            {COMING.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="text-muted-foreground leading-[1.5] shrink-0">⏳</span>
                <span className="font-body text-[14px] leading-[1.45] text-foreground">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* The ask */}
        <div
          className="mb-8"
          style={{
            background: "hsl(var(--card))",
            borderLeft: "3px solid hsl(var(--primary))",
            padding: "16px",
          }}
        >
          <div className="label-caps text-[10px] text-primary mb-2 font-bold">
            WE WANT TO HEAR FROM YOU
          </div>
          <p className="font-body text-[15px] leading-[1.5] text-foreground">
            Anything broken, weird, missing, or just plain good — send us a note. The Send
            Feedback link is in the menu, or tap the floating ❓ button anywhere in the app.
          </p>
        </div>

        {/* CTA */}
        <button
          onClick={handleCta}
          className="w-full py-[15px] font-bold transition-transform active:translate-x-[2px] active:translate-y-[2px]"
          style={{
            background: "hsl(var(--primary))",
            color: "#000",
            border: "2px solid hsl(var(--primary))",
            boxShadow: "4px 4px 0 hsl(var(--primary) / 0.4)",
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: "13px",
            textTransform: "uppercase",
            letterSpacing: "0.14em",
          }}
        >
          {isReview ? "← BACK" : "LET'S GO →"}
        </button>

        {/* Footer */}
        <div className="mt-8 flex flex-col items-center gap-1.5">
          <div className="label-caps text-[10px] text-muted-foreground font-bold tracking-[0.18em]">
            BETA · v1.0
          </div>
          <div className="font-mono text-[9px] text-muted-foreground tracking-[0.14em] uppercase">
            BUILT WITH ❤ IN HALIFAX
          </div>
        </div>
      </div>
    </div>
  );
}
