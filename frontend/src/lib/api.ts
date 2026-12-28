import { appConfig } from "@/lib/config";
import type {
  ApiErrorPayload,
  AssumptionDecisionApi,
  AssumptionDecisionHistoryApi,
  AssumptionDecisionStatusApi,
  BriefAnalysisRecordApi,
  BriefRecord,
  BriefVersionRecord,
  DetectAssumptionsResponseApi,
  HealthResponse,
  HistoryRecord,
  MultiverseRunRecordApi,
  ProjectRecord,
  SilentAssumptionRecordApi,
  SilentAssumptionStatusApi,
} from "@/types/api";
import type { BriefSection } from "@/types/domain";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code = "REQUEST_FAILED", details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  accessToken?: string | null;
}

function buildUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${appConfig.apiBaseUrl}${appConfig.apiPrefix}${normalizedPath}`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { timeoutMs = 10000, headers, signal, accessToken, ...rest } = options;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const forwardAbort = () => controller.abort();
  signal?.addEventListener("abort", forwardAbort, { once: true });

  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    ...(rest.body ? { "Content-Type": "application/json" } : {}),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...(headers as Record<string, string> | undefined),
  };

  try {
    const response = await fetch(buildUrl(path), {
      ...rest,
      headers: requestHeaders,
      signal: controller.signal,
    });

    if (!response.ok) {
      let code = "HTTP_ERROR";
      let message = `Request failed with status ${response.status}.`;
      let details: unknown;

      try {
        const payload = (await response.json()) as Partial<ApiErrorPayload>;
        if (payload?.error) {
          code = payload.error.code || code;
          message = payload.error.message || message;
          details = payload.error.details;
        }
      } catch {
        // Non-JSON response body
      }

      throw new ApiError(message, response.status, code, details);
    }

    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("API request timed out or was cancelled.", 0, "TIMEOUT");
    }
    throw new ApiError(
      "Unable to reach the OBSCURA API. Verify the backend server is running.",
      0,
      "NETWORK_ERROR"
    );
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener("abort", forwardAbort);
  }
}

export function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/health", { signal });
}

export function listProjects(accessToken: string, signal?: AbortSignal): Promise<ProjectRecord[]> {
  return apiRequest<ProjectRecord[]>("/projects", { accessToken, signal });
}

export function createProject(
  accessToken: string,
  payload: { name: string; original_request: string; source_file_name?: string | null }
): Promise<ProjectRecord> {
  return apiRequest<ProjectRecord>("/projects", {
    method: "POST",
    accessToken,
    body: JSON.stringify(payload),
  });
}

export function getProject(
  accessToken: string,
  projectId: string,
  signal?: AbortSignal
): Promise<ProjectRecord> {
  return apiRequest<ProjectRecord>(`/projects/${projectId}`, { accessToken, signal });
}

export function deleteProject(accessToken: string, projectId: string): Promise<void> {
  return apiRequest<void>(`/projects/${projectId}`, { method: "DELETE", accessToken });
}

export function getProjectBrief(
  accessToken: string,
  projectId: string,
  signal?: AbortSignal
): Promise<BriefRecord | null> {
  return apiRequest<BriefRecord | null>(`/projects/${projectId}/brief`, { accessToken, signal });
}

export function saveProjectBrief(
  accessToken: string,
  projectId: string,
  payload: { title: string; sections: BriefSection[]; change_note?: string }
): Promise<BriefRecord> {
  return apiRequest<BriefRecord>(`/projects/${projectId}/brief`, {
    method: "PUT",
    accessToken,
    body: JSON.stringify(payload),
  });
}

export function listBriefVersions(
  accessToken: string,
  projectId: string,
  signal?: AbortSignal
): Promise<BriefVersionRecord[]> {
  return apiRequest<BriefVersionRecord[]>(`/projects/${projectId}/brief/versions`, {
    accessToken,
    signal,
  });
}

export function listProjectHistory(
  accessToken: string,
  projectId: string,
  signal?: AbortSignal
): Promise<HistoryRecord[]> {
  return apiRequest<HistoryRecord[]>(`/projects/${projectId}/history`, { accessToken, signal });
}

export function analyzeProjectBrief(
  accessToken: string,
  projectId: string,
  originalBrief: string
): Promise<BriefAnalysisRecordApi> {
  return apiRequest<BriefAnalysisRecordApi>(`/projects/${projectId}/analyze`, {
    method: "POST",
    accessToken,
    timeoutMs: 60000,
    body: JSON.stringify({ original_brief: originalBrief }),
  });
}

export function listProjectAnalyses(
  accessToken: string,
  projectId: string,
  signal?: AbortSignal
): Promise<BriefAnalysisRecordApi[]> {
  return apiRequest<BriefAnalysisRecordApi[]>(`/projects/${projectId}/analyses`, {
    accessToken,
    signal,
  });
}

export function generateMultiverse(
  accessToken: string,
  projectId: string,
  originalBrief: string
): Promise<MultiverseRunRecordApi> {
  return apiRequest<MultiverseRunRecordApi>(`/projects/${projectId}/multiverse`, {
    method: "POST",
    accessToken,
    timeoutMs: 65000,
    body: JSON.stringify({ original_brief: originalBrief }),
  });
}

export function listMultiverseRuns(
  accessToken: string,
  projectId: string,
  signal?: AbortSignal
): Promise<MultiverseRunRecordApi[]> {
  return apiRequest<MultiverseRunRecordApi[]>(`/projects/${projectId}/multiverse`, {
    accessToken,
    signal,
  });
}

export function selectMultiverseInterpretation(
  accessToken: string,
  projectId: string,
  runId: string,
  interpretationId: string,
  note = ""
): Promise<MultiverseRunRecordApi> {
  return apiRequest<MultiverseRunRecordApi>(
    `/projects/${projectId}/multiverse/${runId}/select`,
    {
      method: "PATCH",
      accessToken,
      body: JSON.stringify({ interpretation_id: interpretationId, note }),
    }
  );
}

export function saveAssumptionDecision(
  accessToken: string,
  projectId: string,
  runId: string,
  payload: {
    interpretation_id: string;
    assumption_text: string;
    status: AssumptionDecisionStatusApi;
    comment?: string;
  }
): Promise<AssumptionDecisionApi> {
  return apiRequest<AssumptionDecisionApi>(
    `/projects/${projectId}/multiverse/${runId}/assumptions`,
    {
      method: "PUT",
      accessToken,
      body: JSON.stringify(payload),
    }
  );
}

export function detectSilentAssumptions(
  accessToken: string,
  projectId: string,
  originalBrief: string
): Promise<DetectAssumptionsResponseApi> {
  return apiRequest<DetectAssumptionsResponseApi>(`/projects/${projectId}/assumptions/detect`, {
    method: "POST",
    accessToken,
    timeoutMs: 60000,
    body: JSON.stringify({ original_brief: originalBrief }),
  });
}

export function listSilentAssumptions(
  accessToken: string,
  projectId: string,
  signal?: AbortSignal
): Promise<SilentAssumptionRecordApi[]> {
  return apiRequest<SilentAssumptionRecordApi[]>(`/projects/${projectId}/assumptions`, {
    accessToken,
    signal,
  });
}

export function updateSilentAssumptionDecision(
  accessToken: string,
  projectId: string,
  assumptionId: string,
  payload: { status: SilentAssumptionStatusApi; comment?: string }
): Promise<SilentAssumptionRecordApi> {
  return apiRequest<SilentAssumptionRecordApi>(
    `/projects/${projectId}/assumptions/${assumptionId}`,
    {
      method: "PATCH",
      accessToken,
      body: JSON.stringify(payload),
    }
  );
}

export function getSilentAssumptionHistory(
  accessToken: string,
  projectId: string,
  assumptionId: string
): Promise<AssumptionDecisionHistoryApi[]> {
  return apiRequest<AssumptionDecisionHistoryApi[]>(
    `/projects/${projectId}/assumptions/${assumptionId}/history`,
    { accessToken }
  );
}
