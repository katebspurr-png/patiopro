import { cn } from "@/lib/utils";

interface DatestampPillProps {
  children: React.ReactNode;
  className?: string;
  rotate?: boolean;
}

/**
 * Night Edition signature: rotated acid yellow pill with mono caps.
 * Used as a section stamp / dateline ("Halifax Now · Patios").
 */
export function DatestampPill({ children, className, rotate = true }: DatestampPillProps) {
  return (
    <span
      className={cn(
        "inline-block bg-primary text-primary-foreground font-mono uppercase",
        "text-[10px] tracking-[0.12em] px-2.5 py-[3px] leading-none",
        rotate && "-rotate-1",
        className
      )}
    >
      {children}
    </span>
  );
}
