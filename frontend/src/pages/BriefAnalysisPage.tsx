import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  ScanText,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { PRIORITISED_QUESTIONS } from "@/data/innovations";
import {
  SAMPLE_FINDINGS,
  SAMPLE_REQUEST_META,
  SAMPLE_REQUEST_SEGMENTS,
  SAMPLE_REQUEST_TITLE,
} from "@/data/preview";
import {
  ApiError,
  analyzeProjectBrief,
  getProject,
  listProjectAnalyses,
} from "@/lib/api";
import type { BriefAnalysisRecordApi } from "@/types/api";
import type { FindingStatus } from "@/types/domain";

const HIGHLIGHT_CLASSES: Record<FindingStatus, { active: string; idle: string }> = {
  CONFIRMED: {
    active: "bg-amber-brand/30 text-ink border-b-2 border-amber-brand-deep",
    idle: "bg-amber-brand/14 text-ink border-b border-amber-brand/60 hover:bg-amber-brand/24",
  },
  UNCLEAR: {
    active: "bg-[#1D4ED8]/20 text-ink border-b-2 border-[#1D4ED8]",
    idle: "bg-[#1D4ED8]/10 text-ink border-b border-[#1D4ED8]/45 hover:bg-[#1D4ED8]/18",
  },
  MISSING: {
    active: "bg-[#B4232C]/20 text-ink border-b-2 border-[#B4232C]",
    idle: "bg-[#B4232C]/10 text-ink border-b border-[#B4232C]/45 hover:bg-[#B4232C]/18",
  },
  INFERRED: {
    active: "bg-black/15 text-ink border-b-2 border-[#050505]",
    idle: "bg-black/[0.06] text-ink border-b border-black/35 hover:bg-black/10",
  },
};

type FilterValue = "ALL" | FindingStatus;

export function BriefAnalysisPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { accessToken } = useAuth();
  const isUuid = Boolean(id && /^[0-9a-f-]{36}$/i.test(id));
  const projectSlug = id || "workspace";

  const [briefInput, setBriefInput] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analyses, setAnalyses] = useState<BriefAnalysisRecordApi[]>([]);
  const [activeAnalysis, setActiveAnalysis] = useState<BriefAnalysisRecordApi | null>(null);
  const [expandedQuoteIdx, setExpandedQuoteIdx] = useState<number | null>(null);

  const [previewMode, setPreviewMode] = useState(false);
  const [filter, setFilter] = useState<FilterValue>("ALL");
  const [activeFindingId, setActiveFindingId] = useState<string | null>("f-direction");
  const findingRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!accessToken || !isUuid || !id) return;
    const controller = new AbortController();

    getProject(accessToken, id, controller.signal)
      .then((proj) => {
        if (proj.original_request) {
          setBriefInput(proj.original_request);
        }
      })
      .catch(() => {});

    listProjectAnalyses(accessToken, id, controller.signal)
      .then((list) => {
        setAnalyses(list);
        if (list.length > 0) {
          setActiveAnalysis(list[0]);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [accessToken, id, isUuid]);

  const handleRunAnalysis = async () => {
    setAnalysisError(null);
    if (!accessToken || !isUuid || !id) {
      setAnalysisError(
        "Sign in via Supabase and open a saved project to run real AI brief analysis on the backend."
      );
      return;
    }
    if (briefInput.trim().length < 15) {
      setAnalysisError("Enter at least 15 characters of the client's brief before running analysis.");
      return;
    }

    setAnalyzing(true);
    setPreviewMode(false);
    try {
      const result = await analyzeProjectBrief(accessToken, id, briefInput.trim());
      setActiveAnalysis(result);
      setAnalyses((prev) => [result, ...prev]);
      setFilter("ALL");
    } catch (err) {
      setAnalysisError(
        err instanceof ApiError
          ? err.message
          : "AI brief analysis failed. Check backend configuration and retry."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const applyToEditor = () => {
    if (!activeAnalysis) return;
    navigate(`/projects/${projectSlug}/brief`, {
      state: { generatedBrief: activeAnalysis.generated_brief },
    });
  };

  const isLiveResult = Boolean(activeAnalysis) && !previewMode;

  const filteredLiveFindings = useMemo(() => {
    if (!activeAnalysis) return [];
    if (filter === "ALL") return activeAnalysis.findings;
    return activeAnalysis.findings.filter((f) => f.classification === filter);
  }, [activeAnalysis, filter]);

  const filteredSampleFindings = useMemo(() => {
    if (!previewMode) return [];
    if (filter === "ALL") return SAMPLE_FINDINGS;
    return SAMPLE_FINDINGS.filter((item) => item.status === filter);
  }, [filter, previewMode]);

  const counts = useMemo(() => {
    if (isLiveResult && activeAnalysis) {
      return {
        CONFIRMED: activeAnalysis.findings.filter((f) => f.classification === "CONFIRMED").length,
        UNCLEAR: activeAnalysis.findings.filter((f) => f.classification === "UNCLEAR").length,
        MISSING: activeAnalysis.findings.filter((f) => f.classification === "MISSING").length,
        INFERRED: activeAnalysis.findings.filter((f) => f.classification === "INFERRED").length,
      };
    }
    const source = previewMode ? SAMPLE_FINDINGS : [];
    return {
      CONFIRMED: source.filter((f) => f.status === "CONFIRMED").length,
      UNCLEAR: source.filter((f) => f.status === "UNCLEAR").length,
      MISSING: source.filter((f) => f.status === "MISSING").length,
      INFERRED: source.filter((f) => f.status === "INFERRED").length,
    };
  }, [activeAnalysis, isLiveResult, previewMode]);

  const selectFindingFromSource = (findingId: string) => {
    setFilter("ALL");
    setActiveFindingId(findingId);
    window.setTimeout(() => {
      findingRefs.current[findingId]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 30);
  };

  return (
    <AppShell>
      <div className="animate-fade-up">
        <header className="flex flex-col justify-between gap-6 border-b hairline pb-7 lg:flex-row lg:items-end">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-editorial text-[#1E40AF]">
              Central Analysis Interface
            </p>
            <h1 className="mt-2 font-display text-4xl font-normal tracking-tight text-[#050505] sm:text-5xl">
              Brief Analysis
            </h1>
            <p className="mt-2 max-w-xl text-sm text-[#575755]">
              Submit a client request to extract structured findings (`CONFIRMED`, `UNCLEAR`,
              `MISSING`, `INFERRED`), vague expressions, and prioritised clarification questions.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-nowrap">
            <button
              type="button"
              onClick={() => {
                setPreviewMode((prev) => !prev);
                setFilter("ALL");
                setActiveFindingId("f-direction");
              }}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border px-4 py-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] transition-colors ${
                previewMode
                  ? "border-[#050505] bg-[#050505] text-white"
                  : "hairline-gold bg-amber-brand/15 text-[#8A5400] hover:bg-amber-brand/25"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{previewMode ? "Clear Example" : "Load Illustrative Example"}</span>
            </button>

            <Link
              to={`/projects/${projectSlug}/brief`}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap border hairline-strong px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#050505] transition-colors hover:bg-[#050505] hover:text-white"
            >
              <span>Open Brief Editor</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Real AI Analysis Runner Panel */}
        <section className="mt-6 border hairline-strong bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <label
              htmlFor="analysis-brief-input"
              className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#3F3F3D]"
            >
              Client Brief Input · Backend-Only LLM Analysis
            </label>
            {analyses.length > 0 && (
              <span className="font-mono text-[10px] text-[#73736F]">
                {analyses.length} previous {analyses.length === 1 ? "analysis" : "analyses"}
              </span>
            )}
          </div>
          <textarea
            id="analysis-brief-input"
            name="originalBrief"
            rows={4}
            value={briefInput}
            onChange={(e) => setBriefInput(e.target.value)}
            disabled={analyzing}
            placeholder="Paste the client's raw request here to run structured AI expectation analysis…"
            className="w-full resize-y border hairline-strong bg-[#F7F7F5] px-4 py-3 text-sm text-[#050505] placeholder:text-[#82827F] focus:border-[#050505] disabled:opacity-60"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void handleRunAnalysis()}
              disabled={analyzing}
              className="btn-amber relative inline-flex items-center gap-2 rounded-[8px] px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] disabled:opacity-60"
            >
              {analyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{analyzing ? "Analysing Brief…" : "Run AI Analysis"}</span>
            </button>

            {activeAnalysis && !previewMode && (
              <button
                type="button"
                onClick={applyToEditor}
                className="border hairline-strong px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#050505] hover:bg-[#050505] hover:text-white"
              >
                Load Generated Brief into Editor →
              </button>
            )}
          </div>

          {analysisError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 border border-[#B4232C]/35 bg-[#B4232C]/[0.06] px-4 py-3 text-xs text-[#912028]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{analysisError}</span>
            </div>
          )}

          {activeAnalysis?.persistence_note && (
            <p className="mt-3 border-l-2 border-amber-brand-deep pl-3 text-xs text-[#8A5400]">
              {activeAnalysis.persistence_note}
            </p>
          )}
        </section>

        {previewMode && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border border-[#1D4ED8]/30 bg-[#1D4ED8]/[0.06] px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#1E40AF]">
            <span>Illustrative Preview Mode — Sample request for UI demonstration only</span>
            <span className="text-[#575755]">Not connected to a database or AI model</span>
          </div>
        )}

        {/* Two-Panel Analysis Layout */}
        <div className="mt-8 grid grid-cols-1 border hairline-strong bg-white lg:grid-cols-12">
          {/* Left Panel: Original Client Request */}
          <section
            aria-label="Original client request"
            className="border-b hairline bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-6 lg:border-b-0 lg:border-r"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-editorial text-[#3F3F3D]">
                Original Client Request
              </h2>
              {previewMode && (
                <span className="font-mono text-[10px] text-[#73736F]">
                  {SAMPLE_REQUEST_TITLE}
                </span>
              )}
              {isLiveResult && activeAnalysis && (
                <span className="font-mono text-[10px] text-[#73736F]">
                  {activeAnalysis.provider} / {activeAnalysis.model}
                </span>
              )}
            </div>

            {isLiveResult && activeAnalysis ? (
              <>
                <p className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-[#050505]">
                  {activeAnalysis.original_brief}
                </p>
                <div className="mt-6 border-t hairline pt-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#C97B00]">
                    AI Summary
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#575755]">
                    {activeAnalysis.summary}
                  </p>
                </div>
              </>
            ) : !previewMode ? (
              <div className="py-10">
                <EmptyState
                  compact
                  icon={ScanText}
                  overline="Awaiting Analysis"
                  title="No analysed request loaded"
                  description="Paste a client brief above and click Run AI Analysis, or load the illustrative example to inspect the two-panel interface."
                />
              </div>
            ) : (
              <>
                <div className="mt-6 font-display text-[22px] leading-[1.68] text-[#050505] sm:text-[24px]">
                  {SAMPLE_REQUEST_SEGMENTS.map((segment, index) => {
                    if (!segment.findingId || !segment.status) {
                      return <span key={index}>{segment.text}</span>;
                    }
                    const isActive = segment.findingId === activeFindingId;
                    const styles = HIGHLIGHT_CLASSES[segment.status];
                    return (
                      <span
                        key={index}
                        role="button"
                        tabIndex={0}
                        onClick={() => selectFindingFromSource(segment.findingId!)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            selectFindingFromSource(segment.findingId!);
                          }
                        }}
                        className={`cursor-pointer px-0.5 transition-colors ${
                          isActive ? styles.active : styles.idle
                        }`}
                      >
                        {segment.text}
                      </span>
                    );
                  })}
                </div>
                <p className="mt-8 border-t hairline pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#73736F]">
                  {SAMPLE_REQUEST_META} · Click any highlighted phrase to focus its finding
                </p>
              </>
            )}
          </section>

          {/* Right Panel: Findings */}
          <section
            aria-label="Analysis findings"
            className="bg-[#F4F4F3] p-6 sm:p-8 lg:col-span-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-editorial text-[#3F3F3D]">
                Analysis Findings
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(["ALL", "CONFIRMED", "UNCLEAR", "MISSING", "INFERRED"] as FilterValue[]).map(
                  (value) => {
                    const active = filter === value;
                    const count =
                      value === "ALL"
                        ? counts.CONFIRMED + counts.UNCLEAR + counts.MISSING + counts.INFERRED
                        : counts[value];
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setFilter(value)}
                        className={`border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                          active
                            ? "border-[#050505] bg-[#050505] text-white"
                            : "hairline text-[#575755] hover:border-black/40 hover:text-[#050505]"
                        }`}
                      >
                        {value === "ALL" ? `All (${count})` : `${value} (${count})`}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {isLiveResult ? (
              <div className="mt-5 divide-y hairline">
                {filteredLiveFindings.map((finding, idx) => {
                  const expanded = expandedQuoteIdx === idx;
                  return (
                    <article key={`${finding.title}-${idx}`} className="py-5 first:pt-2 last:pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge status={finding.classification} />
                        <span className="font-mono text-[10px] text-[#73736F]">
                          {finding.category} · AI estimate: {Math.round(finding.confidence_estimate * 100)}%
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-xl font-medium text-[#050505]">
                        {finding.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#575755]">
                        {finding.explanation}
                      </p>
                      {finding.source_quote && (
                        <div className="mt-3">
                          <button
                            type="button"
                            onClick={() => setExpandedQuoteIdx(expanded ? null : idx)}
                            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#3F3F3D] hover:text-[#050505]"
                          >
                            {expanded ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                            <span>{expanded ? "Hide source quote" : "Show source quote"}</span>
                          </button>
                          {expanded && (
                            <p className="mt-2 border-l-2 border-black/25 pl-3 font-mono text-[11px] text-[#3F3F3D]">
                              &ldquo;{finding.source_quote}&rdquo;
                            </p>
                          )}
                        </div>
                      )}
                      {finding.clarification_question && (
                        <p className="mt-3 text-xs text-[#1E40AF]">
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#73736F]">
                            Ask:{" "}
                          </span>
                          {finding.clarification_question}
                        </p>
                      )}
                    </article>
                  );
                })}
                <p className="pt-4 font-mono text-[10px] text-[#73736F]">
                  AI-generated estimates are not statistical certainty. Confirm all items with the
                  client before starting work.
                </p>
              </div>
            ) : !previewMode ? (
              <div className="py-10">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#73736F]">
                  Classification Legend
                </p>
                <div className="mt-4 space-y-4 border-t hairline pt-5">
                  {(
                    [
                      ["CONFIRMED", "Explicitly stated in the original brief."],
                      ["UNCLEAR", "Mentioned, but subjective or ambiguous."],
                      ["MISSING", "Essential information absent from the brief."],
                      ["INFERRED", "Possible interpretation requiring human confirmation."],
                    ] as const
                  ).map(([status, desc]) => (
                    <div key={status} className="flex items-start justify-between gap-4 border-b hairline pb-3 last:border-b-0">
                      <div>
                        <StatusBadge status={status} />
                        <p className="mt-1.5 text-xs text-[#575755]">{desc}</p>
                      </div>
                      <span className="font-mono text-xs text-[#73736F]">0</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-5 divide-y hairline">
                {filteredSampleFindings.map((finding) => {
                  const isActive = finding.id === activeFindingId;
                  return (
                    <article
                      key={finding.id}
                      ref={(el) => {
                        findingRefs.current[finding.id] = el;
                      }}
                      onClick={() => setActiveFindingId(finding.id)}
                      className={`cursor-pointer py-5 transition-colors first:pt-2 last:pb-2 ${
                        isActive ? "-mx-3 border-l-2 border-[#050505] bg-white px-3" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <StatusBadge status={finding.status} />
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#73736F]">
                          {finding.category}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-xl font-medium text-[#050505]">
                        {finding.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#575755]">
                        {finding.detail}
                      </p>
                      {finding.sourcePhrase && (
                        <p className="mt-3 border-l-2 border-black/20 pl-3 font-mono text-[11px] text-[#3F3F3D]">
                          &ldquo;{finding.sourcePhrase}&rdquo;
                        </p>
                      )}
                      <p className="mt-3 text-xs text-[#1E40AF]">
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#73736F]">
                          Ask:{" "}
                        </span>
                        {finding.prompt}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Ambiguity Flags (shown on live AI results) */}
        {isLiveResult && activeAnalysis && activeAnalysis.ambiguities.length > 0 && (
          <section className="mt-10 border hairline-strong bg-white p-6 sm:p-8">
            <h2 className="border-b hairline pb-4 font-mono text-[11px] font-medium uppercase tracking-editorial text-[#3F3F3D]">
              Detected Ambiguous Expressions ({activeAnalysis.ambiguities.length})
            </h2>
            <div className="mt-4 divide-y hairline">
              {activeAnalysis.ambiguities.map((item, idx) => (
                <div key={`${item.phrase}-${idx}`} className="py-4">
                  <p className="font-display text-xl text-[#050505]">&ldquo;{item.phrase}&rdquo;</p>
                  <p className="mt-1 text-xs text-[#575755]">{item.reason}</p>
                  {item.suggested_clarification && (
                    <p className="mt-1.5 text-xs text-[#1E40AF]">
                      Clarify: {item.suggested_clarification}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Prioritised Clarification Questions */}
        <section
          aria-labelledby="clarification-questions-heading"
          className="mt-10 border hairline-strong bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
            <h2
              id="clarification-questions-heading"
              className="font-mono text-[11px] font-medium uppercase tracking-editorial text-[#3F3F3D]"
            >
              Prioritised Clarification Questions
            </h2>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#73736F]">
              {isLiveResult && activeAnalysis
                ? `${activeAnalysis.questions.length} generated`
                : previewMode
                  ? "Illustrative Sample (4)"
                  : "0 questions generated"}
            </span>
          </div>

          {isLiveResult && activeAnalysis ? (
            <ol className="mt-4 divide-y hairline">
              {activeAnalysis.questions.map((item, idx) => (
                <li
                  key={`${item.question}-${idx}`}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-[11px] text-[#C97B00]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="text-sm text-[#050505]">{item.question}</p>
                      {item.rationale && (
                        <p className="mt-1 text-xs text-[#73736F]">{item.rationale}</p>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 border hairline-strong px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#050505]">
                    {item.priority}
                  </span>
                </li>
              ))}
            </ol>
          ) : !previewMode ? (
            <p className="mt-5 text-sm text-[#575755]">
              Critical, important, and optional clarification questions will appear here once you
              run AI analysis with a configured LLM provider.
            </p>
          ) : (
            <ol className="mt-4 divide-y hairline">
              {PRIORITISED_QUESTIONS.map((item, idx) => (
                <li
                  key={item.id}
                  onClick={() => selectFindingFromSource(item.linkedFindingId)}
                  className="flex cursor-pointer flex-col gap-2 py-4 transition-colors hover:bg-[#F7F7F5] sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:px-2"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-[11px] text-[#C97B00]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <p className="text-sm text-[#050505]">{item.question}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#73736F]">
                      {item.category}
                    </span>
                    <span
                      className={`border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] ${
                        item.priority === "HIGH"
                          ? "border-[#B4232C]/40 bg-[#B4232C]/[0.08] text-[#912028]"
                          : "border-amber-brand/50 bg-amber-brand/15 text-[#8A5400]"
                      }`}
                    >
                      {item.priority}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </AppShell>
  );
}
