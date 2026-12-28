import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Download, History, Loader2, Plus, Printer, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { ApiError, getProjectBrief, listBriefVersions, saveProjectBrief } from "@/lib/api";
import type { BriefVersionRecord } from "@/types/api";
import type { BriefItemStatus, BriefSection } from "@/types/domain";

const INITIAL_SECTIONS: BriefSection[] = [
  {
    id: "overview",
    title: "Project Overview",
    description: "Concise summary of what is being commissioned and why.",
    items: [],
  },
  {
    id: "objectives",
    title: "Objectives",
    description: "Intended outcomes and measurable indicators of success.",
    items: [],
  },
  {
    id: "deliverables",
    title: "Deliverables",
    description: "Concrete artifacts, files, or outputs expected at handover.",
    items: [],
  },
  {
    id: "features",
    title: "Features",
    description: "Functional scope agreed upon before implementation begins.",
    items: [],
  },
  {
    id: "technical",
    title: "Technical Requirements",
    description: "Platforms, integrations, constraints, and hosting assumptions.",
    items: [],
  },
  {
    id: "responsibilities",
    title: "Responsibilities",
    description: "Ownership across client and freelancer for content, assets, and reviews.",
    items: [],
  },
  {
    id: "timeline",
    title: "Timeline",
    description: "Target milestones, review windows, and final launch date.",
    items: [],
  },
  {
    id: "open-questions",
    title: "Open Questions",
    description: "Questions still awaiting clear written answers.",
    items: [],
  },
  {
    id: "awaiting-confirmation",
    title: "Items Awaiting Confirmation",
    description: "Assumptions or draft items that must not begin until confirmed.",
    items: [],
  },
];

const STATUS_CYCLE: BriefItemStatus[] = ["To be confirmed", "Confirmed", "Unclear"];

export function BriefEditorPage() {
  const { id } = useParams<{ id?: string }>();
  const location = useLocation();
  const { accessToken } = useAuth();
  const isUuid = Boolean(id && /^[0-9a-f-]{36}$/i.test(id));
  const incomingBrief = (location.state as { generatedBrief?: BriefSection[] } | null)
    ?.generatedBrief;

  const [sections, setSections] = useState<BriefSection[]>(
    incomingBrief && incomingBrief.length > 0 ? incomingBrief : INITIAL_SECTIONS
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [briefTitle, setBriefTitle] = useState("Untitled Project Brief");
  const [saveNotice, setSaveNotice] = useState<{ tone: "error" | "success" | "info"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [versions, setVersions] = useState<BriefVersionRecord[]>([]);

  useEffect(() => {
    if (!accessToken || !isUuid || !id) return;
    const controller = new AbortController();
    Promise.all([
      getProjectBrief(accessToken, id, controller.signal),
      listBriefVersions(accessToken, id, controller.signal),
    ])
      .then(([brief, versionList]) => {
        if (brief) {
          setBriefTitle(brief.title);
          if (Array.isArray(brief.sections) && brief.sections.length > 0) {
            setSections(brief.sections);
          }
        }
        setVersions(versionList);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setSaveNotice({
          tone: "error",
          text: err instanceof ApiError ? err.message : "Failed to load brief from backend.",
        });
      });
    return () => controller.abort();
  }, [accessToken, id, isUuid]);

  const addItem = (sectionId: string) => {
    const text = (drafts[sectionId] ?? "").trim();
    if (!text) return;

    setSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              items: [
                ...section.items,
                {
                  id: `${sectionId}-${Date.now()}`,
                  text,
                  status: "To be confirmed",
                },
              ],
            }
          : section
      )
    );
    setDrafts((prev) => ({ ...prev, [sectionId]: "" }));
  };

  const updateItemText = (sectionId: string, itemId: string, text: string) => {
    setSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              items: section.items.map((item) => (item.id === itemId ? { ...item, text } : item)),
            }
          : section
      )
    );
  };

  const cycleStatus = (sectionId: string, itemId: string) => {
    setSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              items: section.items.map((item) => {
                if (item.id !== itemId) return item;
                const nextIndex = (STATUS_CYCLE.indexOf(item.status) + 1) % STATUS_CYCLE.length;
                return { ...item, status: STATUS_CYCLE[nextIndex] };
              }),
            }
          : section
      )
    );
  };

  const removeItem = (sectionId: string, itemId: string) => {
    setSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? { ...section, items: section.items.filter((item) => item.id !== itemId) }
          : section
      )
    );
  };

  const handleAttemptSave = async () => {
    setSaveNotice(null);
    if (!accessToken || !isUuid || !id) {
      setSaveNotice({
        tone: "info",
        text: "Server persistence requires signing in via Supabase and opening a saved project UUID. Use Export JSON to download a local copy of your draft.",
      });
      return;
    }

    setSaving(true);
    try {
      const saved = await saveProjectBrief(accessToken, id, {
        title: briefTitle.trim() || "Untitled Project Brief",
        sections,
      });
      const updatedVersions = await listBriefVersions(accessToken, id);
      setVersions(updatedVersions);
      setSaveNotice({
        tone: "success",
        text: `Saved brief version v${saved.current_version} to Supabase PostgreSQL.`,
      });
    } catch (err) {
      setSaveNotice({
        tone: "error",
        text: err instanceof ApiError ? err.message : "Failed to save brief.",
      });
    } finally {
      setSaving(false);
    }
  };

  const exportJson = () => {
    const payload = {
      title: briefTitle,
      exportedAt: new Date().toISOString(),
      persistence: "local-session-only",
      sections,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${briefTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "obscura-brief"}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="animate-fade-up">
        <header className="flex flex-col justify-between gap-6 border-b hairline pb-7 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="brief-title-input"
              className="block font-mono text-[10px] uppercase tracking-editorial text-[#C97B00]"
            >
              Structured Brief Editor
            </label>
            <input
              id="brief-title-input"
              name="briefTitle"
              type="text"
              value={briefTitle}
              onChange={(e) => setBriefTitle(e.target.value)}
              className="mt-2 w-full max-w-xl bg-transparent font-display text-4xl font-normal tracking-tight text-[#050505] outline-none focus:border-b focus:border-[#050505] sm:text-5xl"
            />
            <p className="mt-2 text-xs text-[#575755]">
              Local editing session only. New items default to &ldquo;To be confirmed&rdquo; until
              explicitly approved. Server persistence awaits Supabase integration.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 print:hidden">
            <button
              type="button"
              onClick={() => void handleAttemptSave()}
              disabled={saving}
              className="btn-amber relative inline-flex items-center gap-2 rounded-[8px] px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>{saving ? "Saving…" : "Save"}</span>
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen((prev) => !prev)}
              className={`inline-flex items-center gap-2 border px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
                historyOpen
                  ? "border-[#050505] bg-[#050505] text-white"
                  : "hairline-strong text-[#050505] hover:bg-black/[0.04]"
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Versions</span>
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex items-center gap-2 border hairline-strong px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#050505] transition-colors hover:bg-black/[0.04]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 border hairline-strong px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#050505] transition-colors hover:bg-black/[0.04]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
          </div>
        </header>

        {/* Honest Save Notice */}
        {saveNotice && (
          <div
            role={saveNotice.tone === "error" ? "alert" : "status"}
            className={`mt-6 flex items-start gap-3 border px-4 py-3.5 text-xs ${
              saveNotice.tone === "success"
                ? "border-amber-brand/50 bg-amber-brand/10 text-ink"
                : saveNotice.tone === "error"
                  ? "border-[#B4232C]/35 bg-[#B4232C]/[0.06] text-[#912028]"
                  : "border-[#1D4ED8]/35 bg-[#1D4ED8]/[0.06] text-[#3F3F3D]"
            }`}
          >
            {saveNotice.tone === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-brand-deep" />
            ) : (
              <AlertCircle
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  saveNotice.tone === "error" ? "text-[#912028]" : "text-[#1E40AF]"
                }`}
              />
            )}
            <p>{saveNotice.text}</p>
          </div>
        )}

        {/* Version History Panel */}
        {historyOpen && (
          <aside className="mt-6 border hairline-strong bg-white p-6">
            <p className="font-mono text-[10px] uppercase tracking-editorial text-[#73736F]">
              Brief Version History
            </p>
            {versions.length === 0 ? (
              <>
                <p className="mt-2 font-display text-xl text-[#050505]">No saved versions yet</p>
                <p className="mt-1 text-xs text-[#575755]">
                  Immutable version snapshots will appear here once you save a brief in a signed-in
                  project.
                </p>
              </>
            ) : (
              <ul className="mt-4 divide-y hairline">
                {versions.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                    <div>
                      <span className="font-mono font-medium text-[#C97B00]">v{v.version_number}</span>
                      <span className="ml-3 text-[#050505]">{v.title}</span>
                    </div>
                    <span className="font-mono text-[10px] text-[#73736F]">
                      {new Date(v.created_at).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        {/* Sections List */}
        <div className="mt-10 divide-y hairline border-b hairline">
          {sections.map((section, idx) => (
            <section
              key={section.id}
              aria-labelledby={`section-${section.id}`}
              className="grid grid-cols-1 gap-6 py-8 lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <span className="font-mono text-[10px] font-medium tracking-editorial text-[#C97B00]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h2
                  id={`section-${section.id}`}
                  className="mt-1.5 font-display text-2xl font-medium text-[#050505]"
                >
                  {section.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#575755]">
                  {section.description}
                </p>
              </div>

              <div className="lg:col-span-8">
                {section.items.length === 0 ? (
                  <div className="flex items-center justify-between gap-4 border border-dashed hairline-strong bg-white/60 px-4 py-3.5">
                    <span className="text-xs italic text-[#73736F]">To be confirmed</span>
                    <StatusBadge status="To be confirmed" />
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {section.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-col gap-3 border hairline-strong bg-white px-4 py-3 sm:flex-row sm:items-center"
                      >
                        <input
                          id={`item-${item.id}`}
                          name={`item-${item.id}`}
                          type="text"
                          value={item.text}
                          onChange={(e) => updateItemText(section.id, item.id, e.target.value)}
                          aria-label={`Edit item in ${section.title}`}
                          className="flex-1 bg-transparent text-sm text-[#050505] outline-none focus:border-b focus:border-[#050505]"
                        />
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => cycleStatus(section.id, item.id)}
                            title="Click to cycle status"
                            className="transition-opacity hover:opacity-85"
                          >
                            <StatusBadge status={item.status} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(section.id, item.id)}
                            aria-label={`Remove item from ${section.title}`}
                            className="p-1 text-[#73736F] transition-colors hover:text-[#912028]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-3 flex gap-2 print:hidden">
                  <input
                    id={`add-${section.id}`}
                    name={`add-${section.id}`}
                    type="text"
                    value={drafts[section.id] ?? ""}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [section.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addItem(section.id);
                      }
                    }}
                    placeholder={`Add entry to ${section.title.toLowerCase()}…`}
                    aria-label={`Add entry to ${section.title}`}
                    className="flex-1 border hairline-strong bg-white px-3.5 py-2 text-xs text-[#050505] placeholder:text-[#82827F] focus:border-[#050505]"
                  />
                  <button
                    type="button"
                    onClick={() => addItem(section.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 border hairline-strong bg-white px-3.5 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#050505] transition-colors hover:bg-[#050505] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
