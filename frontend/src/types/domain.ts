export type FindingStatus = "CONFIRMED" | "UNCLEAR" | "MISSING" | "INFERRED";

export interface BriefFinding {
  id: string;
  status: FindingStatus;
  category: string;
  title: string;
  detail: string;
  sourcePhrase?: string;
  prompt: string;
}

export interface RequestSegment {
  text: string;
  findingId?: string;
  status?: FindingStatus;
}

export type BriefItemStatus = "To be confirmed" | "Confirmed" | "Unclear";

export interface BriefItem {
  id: string;
  text: string;
  status: BriefItemStatus;
}

export interface BriefSection {
  id: string;
  title: string;
  description: string;
  items: BriefItem[];
}

export type HistoryEventType = "decision" | "approval" | "scope_change";

export interface HistoryEvent {
  id: string;
  type: HistoryEventType;
  title: string;
  summary: string;
  recordedAt: string;
  actor: string;
}
