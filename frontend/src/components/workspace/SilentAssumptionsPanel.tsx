import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  History,
  Lightbulb,
  Loader2,
} from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/context/AuthContext";
import {
  ApiError,
  detectSilentAssumptions,
  getProject,
  getSilentAssumptionHistory,
  listSilentAssumptions,
  updateSilentAssumptionDecision,
} from "@/lib/api";
import type {
  AssumptionDecisionHistoryApi,
  AssumptionPriorityApi,
  SilentAssumptionRecordApi,
  SilentAssumptionStatusApi,
} from "@/types/api";

interface SilentAssumptionsPanelProps {
  projectId: string;
}

const PRIORITY_STYLES: Record<AssumptionPriorityApi, string> = {
  Critical: "border-[#912028]/50 bg-[#912028]/10 text-[#912028]",
  High: "border-amber-brand-deep/60 bg-amber-brand/15 text-[#8A5400]",
  Medium: "border-[#1D4ED8]/40 bg-[#1D4ED8]/[0.08] text-[#1E40AF]",
  Low: "border-black/20 bg-black/[0.04] text-[#575755]",
};

export function SilentAssumptionsPanel({ projectId }: SilentAssumptionsPanelProps) {
  const { accessToken } = useAuth();
  const isUuid = /^[0-9a-f-]{36}$/i.test(projectId);

  const [briefText, setBriefText] = useState("");
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [items, setItems] = useState<SilentAssumptionRecordApi[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | AssumptionPriorityApi>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [historyMap, setHistoryMap] = useState<Record<string, AssumptionDecisionHistoryApi[]>>({});

  useEffect(() => {
    if (!accessToken || !isUuid) return;
    const controller = new AbortController();

    getProject(accessToken, projectId, controller.signal)
      .then((p) => {
        if (p.original_request) setBriefText(p.original_request);
      })
      .catch(() => {});

    listSilentAssumptions(accessToken, projectId, controller.signal)
      .then((list) => setItems(list))
      .catch(() => {});

    return () => controller.abort();
  }, [accessToken, isUuid, projectId]);

  const handleDetect = async () => {
    setError(null);
    setNotice(null);
    if (!accessToken || !isUuid) {
      setError("Sign in via Supabase and open a saved project to detect silent assumptions.");
      return;
    }
    if (briefText.trim().length < 15) {
      setError("Enter at least 15 characters of the client brief before running detection.");
      return;
    }

    setDetecting(true);
    try {
      const res = await detectSilentAssumptions(accessToken, projectId, briefText.trim());
      setItems((prev) => [...res.assumptions, ...prev]);
      if (res.persistence_note) {
        setNotice(res.persistence_note);
      } else {
        setNotice(
          `Detected ${res.assumptions.length} unique assumptions via ${res.provider}/${res.model}` +
            (res.duplicates_removed > 0 ? ` (${res.duplicates_removed} duplicate removed).` : ".")
        );
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to detect assumptions.");
    } finally {
      setDetecting(false);
    }
  };

  const handleDecision = async (
    assumption: SilentAssumptionRecordApi,
    nextStatus: SilentAssumptionStatusApi
  ) => {
    if (!assumption.id || !accessToken) return;
    setSavingId(assumption.id);
    setError(null);
    try {
      const comment = commentDrafts[assumption.id] ?? assumption.comment ?? "";
      const updated = await updateSilentAssumptionDecision(accessToken, projectId, assumption.id, {
        status: nextStatus,
        comment,
      });
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      const hist = await getSilentAssumptionHistory(accessToken, projectId, assumption.id);
      setHistoryMap((prev) => ({ ...prev, [assumption.id!]: hist }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save assumption decision.");
    } finally {
      setSavingId(null);
    }
  };

  const toggleHistory = async (assumptionId: string) => {
    if (historyMap[assumptionId]) {
      setHistoryMap((prev) => {
        const next = { ...prev };
        delete next[assumptionId];
        return next;
      });
      return;
    }
    if (!accessToken) return;
    try {
      const hist = await getSilentAssumptionHistory(accessToken, projectId, assumptionId);
      setHistoryMap((prev) => ({ ...prev, [assumptionId]: hist }));
    } catch {
      // Ignore quietly if table/empty
    }
  };

  const filtered = useMemo(() => {
    if (priorityFilter === "ALL") return items;
    return items.filter((item) => item.priority === priorityFilter);
  }, [items, priorityFilter]);

  const counts = useMemo(
    () => ({
      unresolved: items.filter((i) => i.status === "unresolved").length,
      accepted: items.filter((i) => i.status === "accepted").length,
      rejected: items.filter((i) => i.status === "rejected").length,
      needs_clarification: items.filter((i) => i.status === "needs_clarification").length,
    }),
    [items]
  );

  return (
    <div className="space-y-8">
      {/* Detection Runner */}
      <section className="border hairline-strong bg-white p-6">
        <label
          htmlFor="silent-assumptions-input"
          className="block pb-3 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#3F3F3D]"
        >
          Silent Assumption Detector · Uncover Hidden Expectations
        </label>
        <textarea
          id="silent-assumptions-input"
          name="assumptionBrief"
          rows={3}
          value={briefText}
          onChange={(e) => setBriefText(e.target.value)}
          disabled={detecting}
          placeholder="Paste the client brief to uncover unconfirmed assumptions across features, UX, integrations, security, content, hosting, and support…"
          className="w-full resize-y border hairline-strong bg-[#F7F7F5] px-4 py-3 text-sm text-[#050505] placeholder:text-[#82827F] focus:border-[#050505] disabled:opacity-60"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void handleDetect()}
            disabled={detecting}
            className="btn-amber relative inline-flex items-center gap-2 rounded-[8px] px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] disabled:opacity-60"
          >
            {detecting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Lightbulb className="h-3.5 w-3.5" />
            )}
            <span>{detecting ? "Scanning Brief…" : "Detect Silent Assumptions"}</span>
          </button>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#73736F]">
            Acceptance requires explicit human decision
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
        {notice && (
          <p className="mt-3 border-l-2 border-amber-brand-deep pl-3 text-xs text-[#6B4100]">
            {notice}
          </p>
        )}
      </section>

      {/* Summary Bar */}
      {items.length > 0 && (
        <div className="grid grid-cols-2 border hairline-strong bg-white sm:grid-cols-4">
          <div className="border-b border-r hairline p-4 sm:border-b-0">
            <p className="font-mono text-[10px] uppercase text-[#73736F]">Unresolved</p>
            <p className="mt-1 font-display text-2xl text-[#050505]">{counts.unresolved}</p>
          </div>
          <div className="border-b hairline p-4 sm:border-b-0 sm:border-r">
            <p className="font-mono text-[10px] uppercase text-[#8A5400]">Accepted</p>
            <p className="mt-1 font-display text-2xl text-[#8A5400]">{counts.accepted}</p>
          </div>
          <div className="border-r hairline p-4">
            <p className="font-mono text-[10px] uppercase text-[#1E40AF]">Clarify</p>
            <p className="mt-1 font-display text-2xl text-[#1E40AF]">
              {counts.needs_clarification}
            </p>
          </div>
          <div className="p-4">
            <p className="font-mono text-[10px] uppercase text-[#912028]">Rejected</p>
            <p className="mt-1 font-display text-2xl text-[#912028]">{counts.rejected}</p>
          </div>
        </div>
      )}

      {/* Priority Filters */}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "Critical", "High", "Medium", "Low"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] ${
                priorityFilter === p
                  ? "border-[#050505] bg-[#050505] text-white"
                  : "hairline-strong bg-white text-[#575755] hover:text-[#050505]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          overline="Innovation 02 · Real Groq AI"
          title="No silent assumptions recorded"
          description="Run assumption detection above to surface hidden expectations, distinguish inferred ideas from explicit facts, and record explicit human decisions."
        />
      ) : (
        <div className="divide-y hairline border hairline-strong bg-white">
          {filtered.map((item, idx) => {
            const key = item.id ?? `${item.title}-${idx}`;
            const expanded = expandedId === key;
            const hist = item.id ? historyMap[item.id] : undefined;
            return (
              <article key={key} className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] ${PRIORITY_STYLES[item.priority]}`}
                    >
                      {item.priority}
                    </span>
                    <span
                      className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
                        item.basis === "explicit"
                          ? "border-amber-brand/60 bg-amber-brand/10 text-[#8A5400]"
                          : "border-black/25 bg-black/[0.04] text-[#1E1E1E]"
                      }`}
                    >
                      {item.basis === "explicit" ? "Explicitly Stated" : "Inferred — Unconfirmed"}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[#73736F]">
                      {item.category}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : key)}
                    className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#575755] hover:text-[#050505]"
                  >
                    {expanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                    <span>{expanded ? "Less" : "Details"}</span>
                  </button>
                </div>

                <h3 className="mt-3 font-display text-2xl font-medium text-[#050505]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#575755]">{item.explanation}</p>

                {item.source_phrase && (
                  <p className="mt-3 border-l-2 border-black/20 pl-3 font-mono text-[11px] text-[#3F3F3D]">
                    &ldquo;{item.source_phrase}&rdquo;
                  </p>
                )}

                {expanded && (
                  <div className="mt-4 grid grid-cols-1 gap-4 border-t hairline pt-4 text-xs sm:grid-cols-2">
                    <div>
                      <p className="font-mono text-[10px] uppercase text-[#73736F]">
                        Why someone might assume it
                      </p>
                      <p className="mt-1 text-[#050505]">{item.why_assumed}</p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] uppercase text-[#912028]">
                        Consequence if incorrect
                      </p>
                      <p className="mt-1 text-[#050505]">{item.consequences_if_wrong}</p>
                    </div>
                  </div>
                )}

                <p className="mt-3 text-xs text-[#1E40AF]">
                  <span className="font-mono text-[10px] uppercase text-[#73736F]">
                    Clarification:{" "}
                  </span>
                  {item.clarification_question}
                </p>

                {/* Decision Controls */}
                <div className="mt-4 flex flex-col gap-3 border-t hairline pt-4 sm:flex-row sm:items-center">
                  <input
                    id={`assumption-comment-${key}`}
                    name="assumptionComment"
                    type="text"
                    value={commentDrafts[key] ?? item.comment ?? ""}
                    onChange={(e) =>
                      setCommentDrafts((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    placeholder="Add review note or client answer…"
                    className="flex-1 border hairline bg-[#F7F7F5] px-3 py-1.5 text-xs text-[#050505] placeholder:text-[#82827F] focus:border-[#050505]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ["accepted", "Accept"],
                        ["needs_clarification", "Clarify"],
                        ["rejected", "Reject"],
                      ] as const
                    ).map(([st, label]) => (
                      <button
                        key={st}
                        type="button"
                        disabled={!item.id || savingId === item.id}
                        onClick={() => void handleDecision(item, st)}
                        className={`border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                          item.status === st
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
                    {item.id && (
                      <button
                        type="button"
                        onClick={() => void toggleHistory(item.id!)}
                        title="Toggle decision history"
                        className="inline-flex items-center gap-1 border hairline px-2.5 py-1 font-mono text-[10px] uppercase text-[#575755] hover:text-[#050505]"
                      >
                        <History className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                {hist && (
                  <div className="mt-3 border hairline bg-[#F7F7F5] p-3 text-xs">
                    <p className="font-mono text-[10px] uppercase text-[#73736F]">
                      Decision Audit Trail
                    </p>
                    {hist.length === 0 ? (
                      <p className="mt-1 text-[#73736F]">No status changes recorded yet.</p>
                    ) : (
                      <ul className="mt-2 space-y-1.5">
                        {hist.map((h, i) => (
                          <li key={h.id ?? i} className="flex flex-wrap justify-between gap-2">
                            <span>
                              {h.previous_status} → <strong>{h.new_status}</strong>
                              {h.comment ? ` — "${h.comment}"` : ""}
                            </span>
                            <span className="font-mono text-[10px] text-[#73736F]">
                              {h.created_at ? new Date(h.created_at).toLocaleString() : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
