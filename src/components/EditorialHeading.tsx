import { cn } from "@/lib/utils";

interface EditorialHeadingProps {
  white: React.ReactNode;
  acid: React.ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
}

/**
 * Night Edition signature: two-line italic Playfair heading,
 * line 1 in foreground, line 2 in acid yellow.
 */
export function EditorialHeading({
  white,
  acid,
  as: Tag = "h1",
  className,
}: EditorialHeadingProps) {
  return (
    <Tag
      className={cn(
        "font-display italic font-black leading-[0.95] tracking-tight",
        Tag === "h1" && "text-4xl sm:text-5xl md:text-6xl",
        Tag === "h2" && "text-3xl sm:text-4xl",
        Tag === "h3" && "text-2xl sm:text-3xl",
        className
      )}
    >
      <span className="block text-foreground">{white}</span>
      <span className="block text-primary">{acid}</span>
    </Tag>
  );
}
