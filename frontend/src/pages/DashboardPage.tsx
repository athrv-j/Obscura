import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  FilePlus2,
  FolderOpen,
  Loader2,
  ScanText,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/context/AuthContext";
import { ApiError, deleteProject, listProjects } from "@/lib/api";
import type { ProjectRecord } from "@/types/api";

export function DashboardPage() {
  const { accessToken, isConfigured, user } = useAuth();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(
    async (signal?: AbortSignal) => {
      if (!accessToken) {
        setProjects([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await listProjects(accessToken, signal);
        setProjects(data);
      } catch (err) {
        if (signal?.aborted) return;
        setError(err instanceof ApiError ? err.message : "Failed to load projects.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [accessToken]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadProjects(controller.signal);
    return () => controller.abort();
  }, [loadProjects]);

  const handleDelete = async (projectId: string) => {
    if (!accessToken) return;
    if (!window.confirm("Delete this project and all associated brief records?")) return;
    try {
      await deleteProject(accessToken, projectId);
      setProjects((prev) => prev.filter((item) => item.id !== projectId));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete project.");
    }
  };

  return (
    <AppShell>
      <div className="animate-fade-up">
        <header className="flex flex-col justify-between gap-6 border-b hairline pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-editorial text-champagne">
              Workspace Dashboard
            </p>
            <h1 className="mt-3 font-display text-4xl font-medium tracking-wide text-ivory sm:text-5xl">
              {user ? "Your OBSCURA Workspace" : "Welcome to OBSCURA"}
            </h1>
            <p className="mt-2.5 max-w-xl text-sm text-slate-muted">
              {projects.length === 0
                ? "Your expectation workspace is currently empty. Begin by adding a project request or exploring the analysis and brief-editing instruments."
                : "Select a project below to inspect its brief, structured requirements, and history."}
            </p>
          </div>

          <Link
            to="/projects/new"
            className="btn-amber relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em]"
          >
            <FilePlus2 className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Create New Project</span>
          </Link>
        </header>

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 border border-[#B4232C]/35 bg-[#B4232C]/[0.06] px-4 py-3.5 text-xs text-ink"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#912028]" />
            <span>{error}</span>
          </div>
        )}

        {/* Real Summary Row (zero fabricated metrics) */}
        <section
          aria-label="Project status summary"
          className="mt-10 grid grid-cols-1 border hairline sm:grid-cols-3"
        >
          <div className="border-b hairline p-6 sm:border-b-0 sm:border-r">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-muted">
              Active Projects
            </p>
            <p className="mt-3 font-display text-3xl text-ivory">{projects.length}</p>
            <p className="mt-1 text-xs text-slate-subtle">
              {isConfigured ? "Synced with Supabase PostgreSQL" : "Supabase not configured"}
            </p>
          </div>

          <div className="border-b hairline p-6 sm:border-b-0 sm:border-r">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-muted">
              In Review
            </p>
            <p className="mt-3 font-display text-3xl text-ivory">
              {projects.length === 0 ? "—" : projects.filter((p) => p.status === "in_review").length}
            </p>
            <p className="mt-1 text-xs text-slate-subtle">Projects awaiting confirmation</p>
          </div>

          <div className="p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-muted">
              Last Updated
            </p>
            <p className="mt-3 font-display text-3xl text-ivory">
              {projects[0] ? new Date(projects[0].updated_at).toLocaleDateString() : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-subtle">
              {projects[0] ? projects[0].name : "No records yet"}
            </p>
          </div>
        </section>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Recent Projects */}
          <section aria-labelledby="recent-projects-heading" className="lg:col-span-8">
            <div className="mb-4 flex items-center justify-between border-b hairline pb-3">
              <h2
                id="recent-projects-heading"
                className="font-mono text-[11px] uppercase tracking-editorial text-ivory-muted"
              >
                Recent Projects
              </h2>
              <span className="font-mono text-[10px] text-slate-subtle">
                {projects.length} {projects.length === 1 ? "item" : "items"}
              </span>
            </div>

            {loading ? (
              <div className="flex items-center gap-3 border hairline bg-white p-8 font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin text-amber-brand-deep" />
                <span>Loading projects…</span>
              </div>
            ) : projects.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                overline="Empty Workspace"
                title="No projects have been created yet"
                description={
                  isConfigured
                    ? "Create your first project brief to persist it securely in Supabase PostgreSQL under your private account."
                    : "Configure Supabase credentials in frontend/.env and backend/.env to persist private projects under Row Level Security."
                }
                action={
                  <div className="flex flex-wrap gap-3">
                    <Link
                      to="/projects/new"
                      className="inline-flex items-center gap-2 border hairline-gold bg-champagne/[0.08] px-5 py-2.5 text-xs uppercase tracking-[0.16em] text-champagne-light transition-colors hover:bg-champagne/[0.16]"
                    >
                      <span>Start a Project Brief</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to="/projects/workspace/analysis"
                      className="inline-flex items-center gap-2 border hairline-strong px-5 py-2.5 text-xs uppercase tracking-[0.16em] text-ivory-muted transition-colors hover:border-champagne/40 hover:text-ivory"
                    >
                      <ScanText className="h-3.5 w-3.5" />
                      <span>View Analysis Layout</span>
                    </Link>
                  </div>
                }
              />
            ) : (
              <div className="divide-y hairline border hairline-strong bg-white">
                {projects.map((project) => (
                  <div
                    key={project.id}
                    className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/projects/${project.id}`}
                        className="font-display text-2xl font-medium text-ink transition-colors hover:text-amber-brand-deep"
                      >
                        {project.name}
                      </Link>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-dim">
                        Status: {project.status.replace("_", " ")} · Updated{" "}
                        {new Date(project.updated_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        to={`/projects/${project.id}/brief`}
                        className="border hairline-strong px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink hover:bg-ink hover:text-canvas"
                      >
                        Edit Brief
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDelete(project.id)}
                        aria-label={`Delete ${project.name}`}
                        className="p-2 text-ink-dim transition-colors hover:text-[#912028]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Activity */}
          <section aria-labelledby="recent-activity-heading" className="lg:col-span-4">
            <div className="mb-4 flex items-center justify-between border-b hairline pb-3">
              <h2
                id="recent-activity-heading"
                className="font-mono text-[11px] uppercase tracking-editorial text-ivory-muted"
              >
                Recent Activity
              </h2>
            </div>

            <EmptyState
              compact
              icon={Clock}
              title={projects.length === 0 ? "No activity recorded" : "Open a project timeline"}
              description={
                projects.length === 0
                  ? "Decisions, brief revisions, and scope approvals appear inside each project's timeline."
                  : "Select any project to view its chronological audit history of brief saves, decisions, and scope changes."
              }
              action={
                <Link
                  to={projects[0] ? `/projects/${projects[0].id}/history` : "/projects/workspace/history"}
                  className="font-mono text-[10px] uppercase tracking-[0.16em] text-electric-soft transition-colors hover:text-ivory"
                >
                  Open History Timeline →
                </Link>
              }
            />
          </section>
        </div>
      </div>
    </AppShell>
  );
}
