import * as React from "react";

export type BrandMarkProps = {
  /** Pixel size of the mark (square). Defaults to 32. */
  size?: number;
  className?: string;
  /** When true, renders as a meaningful image with an accessible label. When false, decorative. */
  decorative?: boolean;
  title?: string;
};

/**
 * ChangeRadar brand mark: two overlapping documents with a radar scan motif.
 * Uses CSS variables so it adapts to light/dark themes automatically.
 */
export function BrandMark({
  size = 32,
  className,
  decorative = true,
  title = "ChangeRadar",
}: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : title}
      focusable="false"
      data-brand-mark="true"
    >
      {/* Back document */}
      <rect
        x="3.25"
        y="2.75"
        width="10.5"
        height="14"
        rx="1.75"
        fill="var(--card)"
        stroke="var(--muted-foreground)"
        strokeWidth="1.2"
        opacity="0.9"
      />
      {/* Back document lines */}
      <path
        d="M5.75 6h3.75M5.75 8.5h5M5.75 11h3"
        stroke="var(--muted-foreground)"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Front document */}
      <rect
        x="7.25"
        y="5.25"
        width="10.5"
        height="14"
        rx="1.75"
        fill="var(--card)"
        stroke="var(--foreground)"
        strokeWidth="1.2"
      />
      {/* Front document lines */}
      <path
        d="M9.75 8.75h4.5M9.75 11.25h5.25M9.75 13.75h3.25"
        stroke="var(--muted-foreground)"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Radar scan: concentric arcs */}
      <path
        d="M19.5 20.25a5 5 0 0 0-5-5"
        stroke="var(--primary)"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M17 20.25a2.5 2.5 0 0 0-2.5-2.5"
        stroke="var(--primary)"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      {/* Radar sweep line */}
      <path
        d="M14.5 20.25 11.1 16.85"
        stroke="var(--primary)"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.9"
      />
      {/* Radar center dot */}
      <circle cx="14.5" cy="20.25" r="1.05" fill="var(--primary)" />
      {/* Scan blip */}
      <circle cx="16.7" cy="16.9" r="0.7" fill="var(--primary)" opacity="0.75" />
    </svg>
  );
}
