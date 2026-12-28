import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  overline?: string;
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  overline,
  title,
  description,
  action,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`border hairline bg-canvas-pure/80 ${
        compact ? "px-6 py-8" : "px-8 py-12 sm:px-10"
      }`}
    >
      {Icon && (
        <Icon className="mb-4 h-5 w-5 text-amber-brand-deep" strokeWidth={1.6} aria-hidden="true" />
      )}
      {overline && (
        <p className="font-mono text-[10px] uppercase tracking-editorial text-ink-dim">
          {overline}
        </p>
      )}
      <h3 className="mt-2 font-display text-2xl font-medium tracking-tight text-ink">
        {title}
      </h3>
      <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-ink-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
