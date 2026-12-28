import { useState } from "react";
import { ArrowRight, Check, Dna, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import {
  DISPUTE_TIMELINE,
  MULTIVERSE_BRANCHES,
  MULTIVERSE_PHRASE,
  REVERSE_BRIEF_PROMPTS,
  SCOPE_DEPENDENCIES,
  SILENT_ASSUMPTIONS,
} from "@/data/innovations";

type InnovationKey =
  | "multiverse"
  | "assumptions"
  | "reverse"
  | "dispute"
  | "scope"
  | "dna";

const INNOVATION_INDEX: {
  id: InnovationKey;
  num: string;
  title: string;
  state: "Illustrative Preview" | "Pending Backend";
}[] = [
  { id: "multiverse", num: "01", title: "Expectation Multiverse", state: "Illustrative Preview" },
  { id: "assumptions", num: "02", title: "Silent Assumption Detector", state: "Illustrative Preview" },
  { id: "reverse", num: "03", title: "Reverse Brief Challenge", state: "Illustrative Preview" },
  { id: "dispute", num: "04", title: "Future Dispute Simulator", state: "Illustrative Preview" },
  { id: "scope", num: "05", title: "Scope Explosion Simulator", state: "Illustrative Preview" },
  { id: "dna", num: "06", title: "Project DNA / Decision Memory", state: "Pending Backend" },
];

export function SignatureInnovations() {
  const [active, setActive] = useState<InnovationKey>("multiverse");
  const [branchId, setBranchId] = useState<"literal" | "implied" | "expanded">("implied");
  const [revealedAssumption, setRevealedAssumption] = useState<string>("a1");
  const [promptIndex, setPromptIndex] = useState(0);
  const [disputeMode, setDisputeMode] = useState<"aligned" | "ambiguous">("ambiguous");
  const [enabledDeps, setEnabledDeps] = useState<string[]>(["embed", "intake"]);

  const toggleDep = (depId: string) => {
    setEnabledDeps((prev) =>
      prev.includes(depId) ? prev.filter((id) => id !== depId) : [...prev, depId]
    );
  };

  const currentBranch =
    MULTIVERSE_BRANCHES.find((b) => b.id === branchId) ?? MULTIVERSE_BRANCHES[0];
  const currentMeta = INNOVATION_INDEX.find((item) => item.id === active) ?? INNOVATION_INDEX[0];

  return (
    <section id="capabilities" className="border-b border-black/12 bg-[#EFEFEE]">
      <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-10">
        <div className="flex flex-col justify-between gap-6 border-b border-black/15 pb-10 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] font-medium uppercase tracking-editorial text-[#C97B00]">
              Six Signature Innovations
            </p>
            <h2 className="mt-4 font-display text-4xl font-normal tracking-[-0.03em] text-[#050505] sm:text-5xl">
              Instruments built for the moments before work breaks down.
            </h2>
          </div>
          <p className="max-w-sm font-mono text-[10px] uppercase leading-relaxed tracking-[0.14em] text-[#575755]">
            Honest preview mode · Interactive UI concepts demonstrating planned AI backend
            workflows. No live AI calls or fake saved records.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Asymmetric Editorial Index */}
          <nav
            aria-label="Six signature innovations"
            className="flex flex-col divide-y divide-black/12 border-y border-black/15 lg:col-span-4"
          >
            {INNOVATION_INDEX.map((item) => {
              const isSelected = item.id === active;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActive(item.id)}
                  className={`group flex items-baseline justify-between gap-4 px-4 py-5 text-left transition-colors ${
                    isSelected
                      ? "bg-[#050505] text-white"
                      : "text-[#050505] hover:bg-black/[0.04]"
                  }`}
                >
                  <div className="flex items-baseline gap-4">
                    <span
                      className={`font-mono text-[11px] tracking-editorial ${
                        isSelected ? "text-[#FFB51C]" : "text-[#C97B00]"
                      }`}
                    >
                      {item.num}
                    </span>
                    <span className="font-display text-xl font-normal tracking-tight">
                      {item.title}
                    </span>
                  </div>
                  <ArrowRight
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                      isSelected ? "translate-x-0.5 text-[#FFB51C]" : "opacity-30 group-hover:opacity-80"
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Distinct Interactive Stage */}
          <div className="flex min-h-[420px] flex-col justify-between border border-black/15 bg-white p-7 sm:p-10 lg:col-span-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-5">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-medium text-[#C97B00]">
                    {currentMeta.num}
                  </span>
                  <h3 className="font-display text-2xl font-medium tracking-tight text-[#050505] sm:text-3xl">
                    {currentMeta.title}
                  </h3>
                </div>
                <span className="border border-black/15 bg-[#F4F4F3] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#575755]">
                  {currentMeta.state}
                </span>
              </div>

              {/* 01. Expectation Multiverse */}
              {active === "multiverse" && (
                <div className="mt-7">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#686865]">
                    Single Client Phrase
                  </p>
                  <p className="mt-2 font-display text-2xl text-[#050505] sm:text-3xl">
                    {MULTIVERSE_PHRASE}
                  </p>

                  <div className="mt-7 flex flex-wrap gap-2">
                    {MULTIVERSE_BRANCHES.map((branch) => {
                      const selected = branch.id === branchId;
                      return (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => setBranchId(branch.id)}
                          className={`border px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
                            selected
                              ? "border-[#050505] bg-[#050505] text-white"
                              : "border-black/20 text-[#575755] hover:border-black hover:text-[#050505]"
                          }`}
                        >
                          {branch.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-6 border-l-2 border-[#F59E0B] bg-[#F7F7F5] p-6">
                    <h4 className="font-display text-2xl font-medium text-[#050505]">
                      {currentBranch.headline}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-[#575755]">
                      {currentBranch.interpretation}
                    </p>
                    <p className="mt-4 font-mono text-[11px] text-[#9A6000]">
                      {currentBranch.risk}
                    </p>
                  </div>
                </div>
              )}

              {/* 02. Silent Assumption Detector */}
              {active === "assumptions" && (
                <div className="mt-6 divide-y divide-black/10">
                  {SILENT_ASSUMPTIONS.map((item) => {
                    const isOpen = revealedAssumption === item.id;
                    return (
                      <div key={item.id} className="py-4">
                        <button
                          type="button"
                          onClick={() => setRevealedAssumption(item.id)}
                          className="flex w-full items-center justify-between gap-4 text-left"
                        >
                          <span className="font-display text-xl text-[#050505]">{item.phrase}</span>
                          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C97B00]">
                            {isOpen ? "Exposed" : "Inspect"}
                          </span>
                        </button>
                        {isOpen && (
                          <div className="mt-3 space-y-1.5 border-l-2 border-[#050505] pl-4 text-sm">
                            <p className="text-[#050505]">{item.assumption}</p>
                            <p className="text-xs text-[#575755]">Risk: {item.impact}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 03. Reverse Brief Challenge */}
              {active === "reverse" && (
                <div className="mt-7">
                  <div className="flex flex-wrap gap-2">
                    {REVERSE_BRIEF_PROMPTS.map((item, idx) => (
                      <button
                        key={item.topic}
                        type="button"
                        onClick={() => setPromptIndex(idx)}
                        className={`border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
                          promptIndex === idx
                            ? "border-[#050505] bg-[#050505] text-white"
                            : "border-black/20 text-[#575755] hover:border-black"
                        }`}
                      >
                        {item.topic} · {item.priority}
                      </button>
                    ))}
                  </div>

                  <div className="mt-7 bg-[#050505] p-8 text-white">
                    <p className="font-mono text-[10px] uppercase tracking-editorial text-[#FFB51C]">
                      Challenge Before Quoting
                    </p>
                    <p className="mt-3 font-display text-2xl leading-snug sm:text-3xl">
                      “{REVERSE_BRIEF_PROMPTS[promptIndex].question}”
                    </p>
                    <p className="mt-4 text-sm text-white/70">
                      {REVERSE_BRIEF_PROMPTS[promptIndex].why}
                    </p>
                  </div>
                </div>
              )}

              {/* 04. Future Dispute Simulator */}
              {active === "dispute" && (
                <div className="mt-7">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDisputeMode("ambiguous")}
                      className={`border px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] ${
                        disputeMode === "ambiguous"
                          ? "border-[#912028] bg-[#912028] text-white"
                          : "border-black/20 text-[#575755]"
                      }`}
                    >
                      Without Alignment
                    </button>
                    <button
                      type="button"
                      onClick={() => setDisputeMode("aligned")}
                      className={`border px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] ${
                        disputeMode === "aligned"
                          ? "border-[#050505] bg-[#050505] text-white"
                          : "border-black/20 text-[#575755]"
                      }`}
                    >
                      With Aligned Brief
                    </button>
                  </div>

                  <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {DISPUTE_TIMELINE.map((node) => (
                      <div key={node.stage} className="border-t-2 border-black/20 pt-4">
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C97B00]">
                          {node.stage}
                        </p>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#050505]">
                          {disputeMode === "aligned" ? node.aligned : node.ambiguous}
                        </p>
                      </div>
                    ))}
                  </div>

                  {disputeMode === "ambiguous" && (
                    <p className="mt-6 flex items-center gap-2 text-xs text-[#912028]">
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      <span>Illustrative scenario highlighting where unverified phrasing turns into disputes.</span>
                    </p>
                  )}
                </div>
              )}

              {/* 05. Scope Explosion Simulator */}
              {active === "scope" && (
                <div className="mt-7">
                  <p className="text-sm text-[#575755]">
                    Toggle potential layers hidden inside &ldquo;a simple booking flow&rdquo; to
                    inspect how one sentence expands deliverables:
                  </p>
                  <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {SCOPE_DEPENDENCIES.map((dep) => {
                      const checked = enabledDeps.includes(dep.id);
                      return (
                        <button
                          key={dep.id}
                          type="button"
                          onClick={() => toggleDep(dep.id)}
                          className={`flex items-center justify-between gap-3 border px-4 py-3 text-left transition-colors ${
                            checked
                              ? "border-[#050505] bg-[#F7F7F5]"
                              : "border-black/15 text-[#575755] hover:border-black/35"
                          }`}
                        >
                          <div>
                            <p className="text-xs font-medium text-[#050505]">{dep.label}</p>
                            <p className="mt-0.5 font-mono text-[10px] text-[#686865]">
                              {dep.layer}
                            </p>
                          </div>
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                              checked ? "border-[#050505] bg-[#050505] text-white" : "border-black/25"
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" strokeWidth={2.5} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A6000]">
                    Active dependency layers selected: {enabledDeps.length} of{" "}
                    {SCOPE_DEPENDENCIES.length} (illustrative count — no cost estimates fabricated)
                  </p>
                </div>
              )}

              {/* 06. Project DNA / Decision Memory */}
              {active === "dna" && (
                <div className="mt-7 border border-dashed border-black/25 bg-[#F7F7F5] p-8">
                  <Dna className="h-5 w-5 text-[#C97B00]" strokeWidth={1.6} />
                  <h4 className="mt-3 font-display text-2xl font-medium text-[#050505]">
                    Persistent Decision Memory — Empty
                  </h4>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#575755]">
                    This module will retain your past project decisions, recurring risk areas, and
                    preferred sign-off clauses across engagements once Supabase PostgreSQL and
                    authenticated user isolation are connected.
                  </p>
                  <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#686865]">
                    0 records stored · Never populated with fictional client history
                  </p>
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-black/10 pt-5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#686865]">
                AI-generated assumptions never become confirmed facts without human approval
              </span>
              <Link
                to="/projects/workspace"
                className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#050505] underline-offset-4 hover:underline"
              >
                Explore in Workspace →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
