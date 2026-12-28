import type { BriefSection } from "@/types/domain";

export interface HealthResponse {
  status: "ok";
  service: string;
  environment: string;
  version: string;
  timestamp: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ProjectStatus = "draft" | "in_review" | "aligned" | "archived";

export interface ProjectRecord {
  id: string;
  owner_id: string;
  name: string;
  original_request: string;
  source_file_name: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface BriefRecord {
  id: string;
  project_id: string;
  owner_id: string;
  title: string;
  sections: BriefSection[];
  current_version: number;
  created_at: string;
  updated_at: string;
}

export interface BriefVersionRecord {
  id: string;
  brief_id: string;
  project_id: string;
  version_number: number;
  title: string;
  sections: BriefSection[];
  change_note: string;
  created_at: string;
}

export type DecisionType = "decision" | "approval" | "scope_change";
export type HistoryEventType =
  | "project_created"
  | "brief_saved"
  | "decision"
  | "approval"
  | "scope_change";

export interface HistoryRecord {
  id: string;
  project_id: string;
  event_type: HistoryEventType;
  title: string;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type FindingClassificationApi = "CONFIRMED" | "UNCLEAR" | "MISSING" | "INFERRED";
export type QuestionPriorityApi = "critical" | "important" | "optional";

export interface AnalysisFindingApi {
  title: string;
  category: string;
  explanation: string;
  source_quote: string | null;
  classification: FindingClassificationApi;
  clarification_question: string;
  confidence_estimate: number;
}

export interface AmbiguityFlagApi {
  phrase: string;
  reason: string;
  suggested_clarification: string;
}

export interface ClarificationQuestionApi {
  priority: QuestionPriorityApi;
  category: string;
  question: string;
  rationale: string;
}

export interface BriefAnalysisRecordApi {
  id: string | null;
  project_id: string;
  original_brief: string;
  provider: string;
  model: string;
  summary: string;
  findings: AnalysisFindingApi[];
  ambiguities: AmbiguityFlagApi[];
  questions: ClarificationQuestionApi[];
  generated_brief: BriefSection[];
  created_at: string | null;
  persisted: boolean;
  persistence_note: string | null;
}

export type ComplexityLevelApi = "Low" | "Medium" | "High";
export type AssumptionDecisionStatusApi =
  | "pending"
  | "accepted"
  | "rejected"
  | "needs_clarification";

export interface MultiverseInterpretationApi {
  id: string;
  label: string;
  title: string;
  explanation: string;
  source_phrases: string[];
  assumptions: string[];
  deliverables: string[];
  features_included: string[];
  features_excluded: string[];
  dependencies: string[];
  responsibilities: string;
  complexity: ComplexityLevelApi;
  unresolved_questions: string[];
  risk_if_wrong: string;
}

export interface AssumptionDecisionApi {
  id?: string | null;
  run_id?: string | null;
  interpretation_id: string;
  assumption_text: string;
  status: AssumptionDecisionStatusApi;
  comment: string;
  updated_at?: string | null;
}

export interface MultiverseRunRecordApi {
  id: string | null;
  project_id: string;
  source_brief: string;
  provider: string;
  model: string;
  comparison_summary: string;
  key_differences: string[];
  interpretations: MultiverseInterpretationApi[];
  selected_interpretation_id: string | null;
  assumption_decisions: AssumptionDecisionApi[];
  created_at: string | null;
  persisted: boolean;
  persistence_note: string | null;
}

export type AssumptionPriorityApi = "Critical" | "High" | "Medium" | "Low";
export type AssumptionBasisApi = "explicit" | "inferred";
export type SilentAssumptionStatusApi =
  | "unresolved"
  | "accepted"
  | "rejected"
  | "needs_clarification";

export interface SilentAssumptionRecordApi {
  id: string | null;
  project_id: string;
  title: string;
  category: string;
  explanation: string;
  source_phrase: string | null;
  why_assumed: string;
  basis: AssumptionBasisApi;
  consequences_if_wrong: string;
  priority: AssumptionPriorityApi;
  clarification_question: string;
  status: SilentAssumptionStatusApi;
  comment: string;
  provider: string;
  model: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface DetectAssumptionsResponseApi {
  provider: string;
  model: string;
  duplicates_removed: number;
  persisted: boolean;
  persistence_note: string | null;
  assumptions: SilentAssumptionRecordApi[];
}

export interface AssumptionDecisionHistoryApi {
  id: string | null;
  assumption_id: string;
  previous_status: string;
  new_status: SilentAssumptionStatusApi;
  comment: string;
  created_at: string | null;
}
