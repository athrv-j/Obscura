import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  Sparkles,
} from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/context/AuthContext";
import {
  ApiError,
  generateMultiverse,
  getProject,
  listMultiverseRuns,
  saveAssumptionDecision,
  selectMultiverseInterpretation,
} from "@/lib/api";
import type {
  AssumptionDecisionStatusApi,
  MultiverseRunRecordApi,
} from "@/types/api";

interface MultiversePanelProps {
  projectId: string;
}

export function MultiversePanel({ projectId }: MultiversePanelProps) {
  const { accessToken } = useAuth();
  const isUuid = /^[0-9a-f-]{36}$/i.test(projectId);

  const [briefText, setBriefText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [runs, setRuns] = useState<MultiverseRunRecordApi[]>([]);
  const [activeRun, setActiveRun] = useState<MultiverseRunRecordApi | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken || !isUuid) return;
    const controller = new AbortController();

    getProject(accessToken, projectId, controller.signal)
      .then((p) => {
        if (p.original_request) setBriefText(p.original_request);
      })
      .catch(() => {});

    listMultiverseRuns(accessToken, projectId, controller.signal)
      .then((list) => {
        setRuns(list);
        if (list.length > 0) setActiveRun(list[0]);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [accessToken, isUuid, projectId]);

  const handleGenerate = async () => {
    setError(null);
    if (!accessToken || !isUuid) {
      setError(
        "Sign in via Supabase and open a saved project to generate real Expectation Multiverse interpretations."
      );
      return;
    }
    if (briefText.trim().length < 15) {
      setError("Enter at least 15 characters of the client brief before generating interpretations.");
      return;
    }
    setGenerating(true);
    try {
      const created = await generateMultiverse(accessToken, projectId, briefText.trim());
      setActiveRun(created);
      setRuns((prev) => [created, ...prev]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to generate interpretations.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectInterpretation = async (interpretationId: string) => {
    if (!activeRun?.id || !accessToken) return;
    setError(null);
    setSavingKey(`select-${interpretationId}`);
    try {
      const updated = await selectMultiverseInterpretation(
        accessToken,
        projectId,
        activeRun.id,
        interpretationId
      );
      setActiveRun(updated);
      setRuns((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to record preferred interpretation.");
    } finally {
      setSavingKey(null);
    }
  };

  const getDecision = (interpretationId: string, assumptionText: string) =>
    activeRun?.assumption_decisions.find(
      (d) => d.interpretation_id === interpretationId && d.assumption_text === assumptionText
    );

  const handleAssumptionDecision = async (
    interpretationId: string,
    assumptionText: string,
    status: AssumptionDecisionStatusApi
  ) => {
    if (!activeRun?.id || !accessToken) return;
    const key = `${interpretationId}::${assumptionText}`;
    setSavingKey(key);
    setError(null);
    try {
      const comment = commentDrafts[key] ?? getDecision(interpretationId, assumptionText)?.comment ?? "";
      const saved = await saveAssumptionDecision(accessToken, projectId, activeRun.id, {
        interpretation_id: interpretationId,
        assumption_text: assumptionText,
        status,
        comment,
      });
      setActiveRun((prev) => {
        if (!prev) return prev;
        const filtered = prev.assumption_decisions.filter(
          (d) => !(d.interpretation_id === interpretationId && d.assumption_text === assumptionText)
        );
        return { ...prev, assumption_decisions: [...filtered, saved] };
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save assumption decision.");
    } finally {
      setSavingKey(null);
    }
  };

  const copyQuestions = (interpId: string, title: string, questions: string[]) => {
    const text = `Clarification questions for "${title}":\n\n${questions
      .map((q, i) => `${i + 1}. ${q}`)
      .join("\n")}`;
    void navigator.clipboard.writeText(text);
    setCopiedId(interpId);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-8">
      {/* Generation Bar */}
      <section className="border hairline-strong bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <label
            htmlFor="multiverse-brief-input"
            className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#3F3F3D]"
          >
            Expectation Multiverse · Generate 2–4 Hypothetical Paths
          </label>
          {runs.length > 0 && (
            <span className="font-mono text-[10px] text-[#73736F]">
              {runs.length} saved {runs.length === 1 ? "run" : "runs"}
            </span>
          )}
        </div>
        <textarea
          id="multiverse-brief-input"
          name="multiverseBrief"
          rows={3}
          value={briefText}
          onChange={(e) => setBriefText(e.target.value)}
          disabled={generating}
          placeholder='e.g. "Build a modern e-commerce website with a simple checkout."'
          className="w-full resize-y border hairline-strong bg-[#F7F7F5] px-4 py-3 text-sm text-[#050505] placeholder:text-[#82827F] focus:border-[#050505] disabled:opacity-60"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={generating}
            className="btn-amber relative inline-flex items-center gap-2 rounded-[8px] px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{generating ? "Generating Paths…" : "Generate Interpretations"}</span>
          </button>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#73736F]">
            All paths are hypothetical · Never auto-approved
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 border border-[#B4232C]/35 bg-[#B4232C]/[0.06] px-4 py-3 text-xs text-[#912028]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {!activeRun ? (
        <EmptyState
          icon={Sparkles}
          overline="Innovation 01 · Real Groq AI"
          title="No multiverse interpretations generated yet"
          description="Submit an ambiguous project brief above to compare materially distinct hypothetical interpretations side by side, inspect assumptions, and record human decisions."
        />
      ) : (
        <div className="space-y-8">
          {/* Summary & Key Differences */}
          <section className="border hairline-strong bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-editorial text-[#C97B00]">
                  Comparison Summary · {activeRun.provider} / {activeRun.model}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#050505]">
                  {activeRun.comparison_summary}
                </p>
              </div>
              <span className="border border-amber-brand/60 bg-amber-brand/15 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#8A5400]">
                Hypothetical — Not Confirmed
              </span>
            </div>

            {activeRun.key_differences.length > 0 && (
              <div className="mt-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#73736F]">
                  Differences That Matter Most
                </p>
                <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {activeRun.key_differences.map((diff, i) => (
                    <li
                      key={i}
                      className="border-l-2 border-[#050505] bg-[#F7F7F5] px-3 py-2 text-xs text-[#050505]"
                    >
                      {diff}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeRun.persistence_note && (
              <p className="mt-4 border-l-2 border-amber-brand-deep pl-3 text-xs text-[#8A5400]">
                {activeRun.persistence_note}
              </p>
            )}
          </section>

          {/* Side-by-Side Comparison Matrix */}
          <div className="overflow-x-auto border hairline-strong bg-white">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b hairline bg-[#F4F4F3]">
                  <th className="w-36 p-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#73736F]">
                    Dimension
                  </th>
                  {activeRun.interpretations.map((interp) => {
                    const selected = activeRun.selected_interpretation_id === interp.id;
                    return (
                      <th key={interp.id} className="border-l hairline p-4 align-top">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#C97B00]">
                            Path {interp.label} · Hypothetical
                          </span>
                          <span className="border hairline-strong px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#050505]">
                            {interp.complexity}
                          </span>
                        </div>
                        <p className="mt-1.5 font-display text-xl font-medium text-[#050505]">
                          {interp.title}
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleSelectInterpretation(interp.id)}
                          disabled={!activeRun.id || savingKey === `select-${interp.id}`}
                          className={`mt-3 w-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                            selected
                              ? "border-[#050505] bg-[#050505] text-white"
                              : "hairline-strong text-[#050505] hover:bg-black/[0.05]"
                          }`}
                        >
                          {selected ? "Preferred Path Selected" : "Select Preferred Path"}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y hairline">
                <tr>
                  <td className="p-4 font-mono text-[10px] uppercase text-[#73736F]">Scope</td>
                  {activeRun.interpretations.map((interp) => (
                    <td key={interp.id} className="border-l hairline p-4 align-top text-[#3F3F3D]">
                      {interp.explanation}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-mono text-[10px] uppercase text-[#73736F]">Deliverables</td>
                  {activeRun.interpretations.map((interp) => (
                    <td key={interp.id} className="border-l hairline p-4 align-top">
                      <ul className="list-disc space-y-1 pl-4 text-[#050505]">
                        {interp.deliverables.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-mono text-[10px] uppercase text-[#73736F]">
                    Included / Excluded
                  </td>
                  {activeRun.interpretations.map((interp) => (
                    <td key={interp.id} className="border-l hairline p-4 align-top space-y-2">
                      <div>
                        <p className="font-mono text-[9px] uppercase text-[#8A5400]">Included</p>
                        <ul className="list-disc space-y-0.5 pl-4 text-[#050505]">
                          {interp.features_included.map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      </div>
                      {interp.features_excluded.length > 0 && (
                        <div>
                          <p className="font-mono text-[9px] uppercase text-[#912028]">Excluded</p>
                          <ul className="list-disc space-y-0.5 pl-4 text-[#575755]">
                            {interp.features_excluded.map((f, i) => (
                              <li key={i}>{f}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-mono text-[10px] uppercase text-[#73736F]">
                    Responsibilities &amp; Dependencies
                  </td>
                  {activeRun.interpretations.map((interp) => (
                    <td key={interp.id} className="border-l hairline p-4 align-top space-y-2">
                      <p className="text-[#050505]">{interp.responsibilities}</p>
                      <p className="text-[#575755]">
                        Deps: {interp.dependencies.join(", ") || "To be confirmed"}
                      </p>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-mono text-[10px] uppercase text-[#73736F]">
                    Risk if Wrong
                  </td>
                  {activeRun.interpretations.map((interp) => (
                    <td key={interp.id} className="border-l hairline p-4 align-top text-[#912028]">
                      {interp.risk_if_wrong}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Individual Assumption Review & Human Decisions */}
          <div className="space-y-6">
            {activeRun.interpretations.map((interp) => (
              <section key={interp.id} className="border hairline-strong bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#C97B00]">
                      Path {interp.label} · Assumption Review &amp; Evidence
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-medium text-[#050505]">
                      {interp.title}
                    </h3>
                  </div>
                  {interp.unresolved_questions.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        copyQuestions(interp.id, interp.title, interp.unresolved_questions)
                      }
                      className="inline-flex items-center gap-1.5 border hairline-strong px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#050505] hover:bg-[#050505] hover:text-white"
                    >
                      {copiedId === interp.id ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedId === interp.id
                          ? "Questions Copied"
                          : "Copy Client Clarification"}
                      </span>
                    </button>
                  )}
                </div>

                {interp.source_phrases.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {interp.source_phrases.map((phrase, idx) => (
                      <span
                        key={idx}
                        className="border hairline bg-[#F7F7F5] px-2.5 py-1 font-mono text-[10px] text-[#3F3F3D]"
                      >
                        &ldquo;{phrase}&rdquo;
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-5 divide-y hairline">
                  {interp.assumptions.map((assumption) => {
                    const key = `${interp.id}::${assumption}`;
                    const current = getDecision(interp.id, assumption);
                    const status = current?.status ?? "pending";
                    return (
                      <div key={key} className="space-y-3 py-4">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <p className="text-sm text-[#050505]">{assumption}</p>
                          <div className="flex shrink-0 flex-wrap gap-1.5">
                            {(
                              [
                                ["accepted", "Accept"],
                                ["rejected", "Reject"],
                                ["needs_clarification", "Clarify"],
                              ] as const
                            ).map(([st, label]) => (
                              <button
                                key={st}
                                type="button"
                                disabled={!activeRun.id || savingKey === key}
                                onClick={() =>
                                  void handleAssumptionDecision(interp.id, assumption, st)
                                }
                                className={`border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                                  status === st
                                    ? st === "accepted"
                                      ? "border-amber-brand-deep bg-amber-brand/25 text-[#6B4100]"
                                      : st === "rejected"
                                        ? "border-[#912028] bg-[#912028] text-white"
                                        : "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                                    : "hairline-strong text-[#575755] hover:text-[#050505]"
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <input
                          id={`comment-${interp.id}-${assumption.slice(0, 12).replace(/\W+/g, "")}`}
                          name="assumptionComment"
                          type="text"
                          value={commentDrafts[key] ?? current?.comment ?? ""}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder="Add optional review comment before recording decision…"
                          className="w-full border hairline bg-[#F7F7F5] px-3 py-1.5 text-xs text-[#050505] placeholder:text-[#82827F] focus:border-[#050505]"
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
