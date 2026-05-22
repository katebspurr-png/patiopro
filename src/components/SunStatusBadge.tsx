import { cn } from "@/lib/utils";
import type { SunStatus, ConfidenceLevel } from "@/types/patio";

interface SunStatusBadgeProps {
  status: SunStatus | "unknown";
  confidence?: ConfidenceLevel;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const statusConfig = {
  sunny: {
    label: "Sunny",
    dot: "bg-sunny glow-acid",
    text: "text-sunny",
  },
  part_shade: {
    label: "Mixed",
    dot: "bg-mixed glow-mixed",
    text: "text-mixed",
  },
  shaded: {
    label: "Shaded",
    dot: "bg-shaded glow-shaded",
    text: "text-shaded",
  },
  unknown: {
    label: "Unknown",
    dot: "bg-muted-foreground",
    text: "text-muted-foreground",
  },
};

const sizeConfig = {
  sm: { dot: "h-1.5 w-1.5", text: "text-[10px]" },
  md: { dot: "h-2 w-2", text: "text-xs" },
  lg: { dot: "h-2.5 w-2.5", text: "text-sm" },
};

/**
 * Night Edition: glowing colored dot + uppercase Space Grotesk label.
 */
export function SunStatusBadge({
  status,
  confidence,
  size = "md",
  showLabel = true,
}: SunStatusBadgeProps) {
  const config = statusConfig[status];
  const s = sizeConfig[size];

  return (
    <div className="inline-flex items-center gap-2">
      <span className="inline-flex items-center gap-1.5">
        <span
          className={cn(
            "inline-block rounded-full",
            config.dot,
            s.dot,
            status === "sunny" && "animate-pp-pulse"
          )}
        />
        {showLabel && (
          <span
            className={cn(
              "label-caps font-semibold",
              config.text,
              s.text
            )}
          >
            {config.label}
          </span>
        )}
      </span>
      {confidence && (
        <span
          className={cn(
            "font-mono uppercase tracking-[0.1em]",
            s.text,
            confidence === "high" && "text-primary",
            confidence === "medium" && "text-mixed",
            confidence === "low" && "text-muted-foreground"
          )}
        >
          · {confidence === "high" ? "High" : confidence === "medium" ? "Med" : "Low"}
        </span>
      )}
    </div>
  );
}
