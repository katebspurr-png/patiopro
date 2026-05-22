interface AppIconProps {
  size?: number;
  variant?: "night" | "acid" | "paper";
  className?: string;
  /** Maskable padding (0..0.5). 0.2 = 20% safe-area padding. */
  padding?: number;
}

/**
 * PatioPro app icon.
 * Italic Playfair "P" with a small acid yellow sun replacing the period.
 *
 * Designed on a 1024×1024 canvas — scales cleanly to any output size,
 * including iOS asset catalog, PWA manifest, and favicons.
 */
export function AppIcon({
  size = 512,
  variant = "night",
  className,
  padding = 0,
}: AppIconProps) {
  const palette = {
    night: { bg: "#040A14", letter: "#ffffff", sun: "#e8ff00" },
    acid:  { bg: "#e8ff00", letter: "#080F1E", sun: "#080F1E" },
    paper: { bg: "#f4efe6", letter: "#080F1E", sun: "#e8ff00" },
  }[variant];

  const pad = 1024 * padding;
  const inner = 1024 - pad * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="PatioPro"
    >
      <rect width="1024" height="1024" fill={palette.bg} />
      <g transform={`translate(${pad}, ${pad}) scale(${inner / 1024})`}>
        <text
          x="512"
          y="760"
          textAnchor="middle"
          fontFamily="'Playfair Display', Georgia, serif"
          fontStyle="italic"
          fontWeight="900"
          fontSize="900"
          fill={palette.letter}
        >
          P
        </text>
        {/* Sun replacing the period — bottom-right of P */}
        <circle cx="720" cy="730" r="78" fill={palette.sun} />
      </g>
    </svg>
  );
}
