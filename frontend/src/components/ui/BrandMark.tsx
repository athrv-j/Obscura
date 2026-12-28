import { Link } from "react-router-dom";

interface BrandMarkProps {
  to?: string;
  size?: "sm" | "md";
  inverted?: boolean;
}

export function BrandMark({ to = "/", size = "md", inverted = false }: BrandMarkProps) {
  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      {/* Crisp amber dot-matrix square icon echoing Futura's top-left mark */}
      <svg
        width={size === "sm" ? 18 : 22}
        height={size === "sm" ? 18 : 22}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="21"
          height="21"
          rx="3"
          fill={inverted ? "#111111" : "#F5A623"}
          fillOpacity={inverted ? "1" : "0.18"}
          stroke="#F5A623"
          strokeWidth="1.5"
        />
        <g fill="#D98A00">
          <rect x="6" y="6" width="3" height="3" rx="0.6" />
          <rect x="10.5" y="6" width="3" height="3" rx="0.6" />
          <rect x="15" y="6" width="3" height="3" rx="0.6" />
          <rect x="6" y="10.5" width="3" height="3" rx="0.6" />
          <rect x="10.5" y="10.5" width="3" height="3" rx="0.6" fill="#070707" />
          <rect x="15" y="10.5" width="3" height="3" rx="0.6" />
          <rect x="6" y="15" width="3" height="3" rx="0.6" />
          <rect x="10.5" y="15" width="3" height="3" rx="0.6" />
          <rect x="15" y="15" width="3" height="3" rx="0.6" />
        </g>
      </svg>
      <span
        className={`font-display font-semibold tracking-wordmark ${
          inverted ? "text-canvas" : "text-ink"
        } ${size === "sm" ? "text-base" : "text-lg"}`}
      >
        OBSCURA
      </span>
    </span>
  );

  if (!to) return content;
  return (
    <Link to={to} className="inline-flex items-center transition-opacity hover:opacity-85">
      {content}
    </Link>
  );
}
