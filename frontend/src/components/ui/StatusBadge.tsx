import type { BriefItemStatus, FindingStatus } from "@/types/domain";

type BadgeVariant = FindingStatus | BriefItemStatus | "PLANNED";

interface StatusBadgeProps {
  status: BadgeVariant;
  className?: string;
}

const STYLES: Record<BadgeVariant, { dot: string; text: string; border: string; bg: string }> = {
  CONFIRMED: {
    dot: "bg-amber-brand-deep",
    text: "text-[#8A5400]",
    border: "border-amber-brand/60",
    bg: "bg-amber-brand/15",
  },
  Confirmed: {
    dot: "bg-amber-brand-deep",
    text: "text-[#8A5400]",
    border: "border-amber-brand/60",
    bg: "bg-amber-brand/15",
  },
  UNCLEAR: {
    dot: "bg-[#1D4ED8]",
    text: "text-[#1E40AF]",
    border: "border-[#1D4ED8]/35",
    bg: "bg-[#1D4ED8]/[0.08]",
  },
  Unclear: {
    dot: "bg-[#1D4ED8]",
    text: "text-[#1E40AF]",
    border: "border-[#1D4ED8]/35",
    bg: "bg-[#1D4ED8]/[0.08]",
  },
  MISSING: {
    dot: "bg-[#B4232C]",
    text: "text-[#912028]",
    border: "border-[#B4232C]/35",
    bg: "bg-[#B4232C]/[0.08]",
  },
  INFERRED: {
    dot: "bg-[#050505]",
    text: "text-[#1E1E1E]",
    border: "border-black/30",
    bg: "bg-black/[0.05]",
  },
  "To be confirmed": {
    dot: "bg-ink-dim",
    text: "text-ink-muted",
    border: "border-black/15",
    bg: "bg-black/[0.04]",
  },
  PLANNED: {
    dot: "bg-amber-brand",
    text: "text-ink-muted",
    border: "border-black/15",
    bg: "bg-black/[0.03]",
  },
};

export function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const style = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] ${style.border} ${style.bg} ${style.text} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
