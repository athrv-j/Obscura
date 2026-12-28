import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Dna,
  GitBranch,
  Layers,
  MessageSquareQuote,
  ScanText,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { MultiversePanel } from "@/components/workspace/MultiversePanel";
import { SilentAssumptionsPanel } from "@/components/workspace/SilentAssumptionsPanel";

type WorkspaceTab =
  | "overview"
  | "multiverse"
  | "assumptions"
  | "reverse"
  | "dispute"
  | "scope"
  | "dna";

const TABS: { id: WorkspaceTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "multiverse", label: "Expectation Multiverse" },
  { id: "assumptions", label: "Silent Assumptions" },
  { id: "reverse", label: "Reverse Challenge" },
  { id: "dispute", label: "Dispute Simulator" },
  { id: "scope", label: "Scope Explosion" },
  { id: "dna", label: "Project DNA" },
];

export function WorkspacePage() {
  const { id } = useParams<{ id?: string }>();
  const projectSlug = id || "workspace";
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");

  return (
    <AppShell>
      <div className="animate-fade-up">
        <header className="border-b hairline pb-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-editorial text-[#C97B00]">
                Project Workspace · ID: {projectSlug}
              </p>
              <h1 className="mt-2 font-display text-4xl font-normal tracking-tight text-[#050505] sm:text-5xl">
                Untitled Workspace
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#575755]">
                No live project record is loaded. Navigate across the six planned OBSCURA
                intelligence modules or open the Brief Analysis, Editor, and History instruments.
              </p>
            </div>
            <StatusBadge status="PLANNED" />
          </div>

          {/* Accessible Horizontal Workspace Navigation */}
          <nav
            aria-label="Project workspace sections"
            className="mt-8 -mb-[29px] flex gap-6 overflow-x-auto pb-0"
          >
            {TABS.map((tab) => {
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 border-b-2 pb-4 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                    isActive
                      ? "border-[#050505] text-[#050505]"
                      : "border-transparent text-[#686865] hover:text-[#050505]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </header>

        <div className="mt-10">
          {activeTab === "overview" && (
            <div className="space-y-8">
              <EmptyState
                icon={Layers}
                overline="Workspace Overview · Empty"
                title="No project record connected"
                description="Once Supabase PostgreSQL and project persistence are connected, this overview will display the active client request, clarity progress, open questions, and approved decisions."
                action={
                  <div className="flex flex-wrap gap-3">
                    <Link
                      to="/projects/new"
                      className="btn-amber relative inline-flex items-center gap-2 rounded-[10px] px-5 py-2.5 font-sans text-xs font-medium uppercase tracking-[0.12em]"
                    >
                      <span>Create New Project</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to={`/projects/${projectSlug}/analysis`}
                      className="inline-flex items-center gap-2 border hairline-strong px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#050505] transition-colors hover:bg-[#050505] hover:text-white"
                    >
                      <ScanText className="h-3.5 w-3.5" />
                      <span>Open Brief Analysis</span>
                    </Link>
                  </div>
                }
              />

              <div className="grid grid-cols-1 border hairline-strong bg-white sm:grid-cols-3">
                <Link
                  to={`/projects/${projectSlug}/analysis`}
                  className="group border-b hairline p-6 transition-colors hover:bg-[#F7F7F5] sm:border-b-0 sm:border-r"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1E40AF]">
                    Instrument 01
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-medium text-[#050505] group-hover:text-[#C97B00]">
                    Brief Analysis
                  </h3>
                  <p className="mt-1.5 text-xs text-[#575755]">
                    Two-panel request view with CONFIRMED, UNCLEAR, and MISSING findings.
                  </p>
                </Link>

                <Link
                  to={`/projects/${projectSlug}/brief`}
                  className="group border-b hairline p-6 transition-colors hover:bg-[#F7F7F5] sm:border-b-0 sm:border-r"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C97B00]">
                    Instrument 02
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-medium text-[#050505] group-hover:text-[#C97B00]">
                    Structured Brief Editor
                  </h3>
                  <p className="mt-1.5 text-xs text-[#575755]">
                    Editable 9-section brief with unresolved items flagged “To be confirmed.”
                  </p>
                </Link>

                <Link
                  to={`/projects/${projectSlug}/history`}
                  className="group p-6 transition-colors hover:bg-[#F7F7F5]"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#686865]">
                    Instrument 03
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-medium text-[#050505] group-hover:text-[#C97B00]">
                    Project History
                  </h3>
                  <p className="mt-1.5 text-xs text-[#575755]">
                    Editorial timeline for decisions, approvals, and scope changes.
                  </p>
                </Link>
              </div>
            </div>
          )}

          {activeTab === "multiverse" && <MultiversePanel projectId={projectSlug} />}

          {activeTab === "assumptions" && <SilentAssumptionsPanel projectId={projectSlug} />}

          {activeTab === "reverse" && (
            <EmptyState
              icon={MessageSquareQuote}
              overline="Innovation 03 · Pending Backend AI"
              title="Reverse Brief Challenge"
              description="Generates prioritised clarifying questions you can send back to the client before issuing a quote or locking a schedule."
            />
          )}

          {activeTab === "dispute" && (
            <EmptyState
              icon={AlertTriangle}
              overline="Innovation 04 · Pending Backend AI"
              title="Future Dispute Simulator"
              description="Highlights phrasing that commonly triggers week-3 or launch-week disagreements over deliverables, feedback delays, or undefined support."
            />
          )}

          {activeTab === "scope" && (
            <EmptyState
              icon={GitBranch}
              overline="Innovation 05 · Pending Backend AI"
              title="Scope Explosion Simulator"
              description="Maps how one underspecified feature expands into UI, integration, validation, and operational dependencies. No fabricated pricing or schedules are displayed here."
            />
          )}

          {activeTab === "dna" && (
            <EmptyState
              icon={Dna}
              overline="Innovation 06 · Pending Supabase Persistence"
              title="Project DNA / Decision Memory"
              description="A persistent, user-isolated record of past project decisions, approved clauses, and recurring expectation patterns once Supabase PostgreSQL and Auth RLS are connected."
            />
          )}
        </div>
      </div>
    </AppShell>
  );
}
