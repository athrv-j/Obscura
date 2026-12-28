import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, History, Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/context/AuthContext";
import { ApiError, listProjectHistory } from "@/lib/api";
import type { HistoryEventType, HistoryRecord } from "@/types/api";

type FilterOption = "all" | HistoryEventType;

const FILTERS: { id: FilterOption; label: string }[] = [
  { id: "all", label: "All Events" },
  { id: "brief_saved", label: "Brief Saves" },
  { id: "decision", label: "Decisions" },
  { id: "approval", label: "Approvals" },
  { id: "scope_change", label: "Scope Changes" },
];

export function ProjectHistoryPage() {
  const { id } = useParams<{ id?: string }>();
  const { accessToken } = useAuth();
  const isUuid = Boolean(id && /^[0-9a-f-]{36}$/i.test(id));
  const projectSlug = id || "workspace";

  const [filter, setFilter] = useState<FilterOption>("all");
  const [events, setEvents] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken || !isUuid || !id) {
      setEvents([]);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    listProjectHistory(accessToken, id, controller.signal)
      .then((data) => setEvents(data))
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof ApiError ? err.message : "Failed to load project history.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [accessToken, id, isUuid]);

  const filteredEvents = useMemo(() => {
    if (filter === "all") return events;
    return events.filter((event) => event.event_type === filter);
  }, [events, filter]);

  return (
    <AppShell>
      <div className="animate-fade-up">
        <header className="flex flex-col justify-between gap-6 border-b hairline pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-editorial text-champagne">
              Chronological Ledger
            </p>
            <h1 className="mt-2 font-display text-4xl font-medium tracking-wide text-ivory sm:text-5xl">
              Project History
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-muted">
              Traceable timeline for brief saves, decisions, approvals, and scope changes backed by
              Supabase PostgreSQL.
            </p>
          </div>

          <div role="tablist" aria-label="Filter history events" className="flex flex-wrap gap-1.5">
            {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(item.id)}
                  className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
                    active
                      ? "border-ink bg-ink text-canvas"
                      : "hairline text-slate-muted hover:text-ivory"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 border border-[#B4232C]/35 bg-[#B4232C]/[0.06] px-4 py-3.5 text-xs text-[#912028]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <section className="mt-10">
          <div className="relative border-l hairline pl-8 sm:pl-10">
            <span
              aria-hidden="true"
              className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full border border-amber-brand-deep bg-canvas"
            />
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-subtle">
              Timeline Origin · Filter: {FILTERS.find((f) => f.id === filter)?.label}
            </p>

            <div className="mt-6">
              {loading ? (
                <div className="flex items-center gap-3 border hairline bg-white p-8 font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-brand-deep" />
                  <span>Loading timeline…</span>
                </div>
              ) : filteredEvents.length === 0 ? (
                <EmptyState
                  icon={History}
                  title="No history events recorded"
                  description="This project has no recorded events matching the current filter. Save a brief or create a project while signed in with Supabase configured to populate this timeline."
                  action={
                    <Link
                      to={`/projects/${projectSlug}/brief`}
                      className="inline-flex border hairline-strong px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-ivory-muted transition-colors hover:border-ink hover:text-ink"
                    >
                      Open Structured Brief Editor
                    </Link>
                  }
                />
              ) : (
                <ol className="space-y-6">
                  {filteredEvents.map((event) => (
                    <li
                      key={event.id}
                      className="relative border hairline-strong bg-white p-6"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -left-[37px] top-6 h-2 w-2 rounded-full bg-amber-brand-deep sm:-left-[45px]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-amber-brand-deep">
                          {event.event_type.replace("_", " ")}
                        </span>
                        <span className="font-mono text-[10px] text-ink-dim">
                          {new Date(event.created_at).toLocaleString()}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-2xl font-medium text-ink">
                        {event.title}
                      </h3>
                      {event.summary && (
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                          {event.summary}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
