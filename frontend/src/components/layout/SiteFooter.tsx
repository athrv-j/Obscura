import { Link } from "react-router-dom";
import { BrandMark } from "@/components/ui/BrandMark";

export function SiteFooter() {
  return (
    <footer className="border-t border-black/15 bg-ink text-canvas">
      <div className="mx-auto max-w-[1440px] px-6 py-16 md:px-10">
        <div className="flex flex-col justify-between gap-12 md:flex-row md:items-start">
          <div className="max-w-sm">
            <BrandMark to="/" size="sm" inverted />
            <p className="mt-5 font-display text-2xl font-medium tracking-tight text-amber-brand-bright">
              Beyond the Brief. Before the Breakdown.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-canvas/65">
              Expectation Intelligence Platform for independent professionals and the clients they
              work with.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-editorial text-canvas/50">
                Platform
              </p>
              <ul className="mt-4 space-y-2.5 text-xs text-canvas/80">
                <li>
                  <Link to="/projects/new" className="transition-colors hover:text-amber-brand-bright">
                    Analyse a Brief
                  </Link>
                </li>
                <li>
                  <Link to="/dashboard" className="transition-colors hover:text-amber-brand-bright">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/projects/workspace" className="transition-colors hover:text-amber-brand-bright">
                    Workspace
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-editorial text-canvas/50">
                Instruments
              </p>
              <ul className="mt-4 space-y-2.5 text-xs text-canvas/80">
                <li>
                  <Link
                    to="/projects/workspace/analysis"
                    className="transition-colors hover:text-amber-brand-bright"
                  >
                    Brief Analysis
                  </Link>
                </li>
                <li>
                  <Link
                    to="/projects/workspace/brief"
                    className="transition-colors hover:text-amber-brand-bright"
                  >
                    Structured Brief
                  </Link>
                </li>
                <li>
                  <Link
                    to="/projects/workspace/history"
                    className="transition-colors hover:text-amber-brand-bright"
                  >
                    Project History
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-editorial text-canvas/50">
                Access
              </p>
              <ul className="mt-4 space-y-2.5 text-xs text-canvas/80">
                <li>
                  <Link to="/login" className="transition-colors hover:text-amber-brand-bright">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="transition-colors hover:text-amber-brand-bright">
                    Create account
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-white/12 pt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-canvas/45 sm:flex-row sm:items-center sm:justify-between">
          <span>OBSCURA · Expectation Intelligence Platform</span>
          <span>Backend AI & Supabase Auth Pending Integration</span>
        </div>
      </div>
    </footer>
  );
}
