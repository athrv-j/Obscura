import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  FilePlus2,
  FileText,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanText,
  X,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { useAuth } from "@/context/AuthContext";
import { getHealth } from "@/lib/api";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { id } = useParams<{ id?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut, isConfigured } = useAuth();
  const projectSlug = id || "workspace";

  const handleSignOut = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [apiState, setApiState] = useState<"checking" | "online" | "offline">("checking");

  const navItems = [
    {
      to: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      active: location.pathname === "/dashboard",
    },
    {
      to: "/projects/new",
      label: "New Project",
      icon: FilePlus2,
      active: location.pathname === "/projects/new",
    },
    {
      to: `/projects/${projectSlug}`,
      label: "Workspace",
      icon: Layers,
      active:
        location.pathname === "/workspace" ||
        (location.pathname.startsWith("/projects/") &&
          location.pathname !== "/projects/new" &&
          !location.pathname.endsWith("/analysis") &&
          !location.pathname.endsWith("/brief") &&
          !location.pathname.endsWith("/history")),
    },
    {
      to: `/projects/${projectSlug}/analysis`,
      label: "Brief Analysis",
      icon: ScanText,
      active:
        location.pathname === "/workspace/analysis" || location.pathname.endsWith("/analysis"),
    },
    {
      to: `/projects/${projectSlug}/brief`,
      label: "Brief Editor",
      icon: FileText,
      active: location.pathname === "/workspace/brief" || location.pathname.endsWith("/brief"),
    },
    {
      to: `/projects/${projectSlug}/history`,
      label: "Project History",
      icon: History,
      active: location.pathname === "/workspace/history" || location.pathname.endsWith("/history"),
    },
  ];

  useEffect(() => {
    const controller = new AbortController();
    getHealth(controller.signal)
      .then(() => setApiState("online"))
      .catch(() => {
        if (!controller.signal.aborted) {
          setApiState("offline");
        }
      });
    return () => controller.abort();
  }, []);

  const navContent = (onNavigate?: () => void) => (
    <nav aria-label="Application navigation" className="flex flex-col gap-1 px-3 py-6">
      <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-editorial text-ink-dim">
        Navigation
      </p>
      {navItems.map(({ to, label, icon: Icon, active }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={() =>
            `flex items-center gap-3 px-3 py-2.5 text-xs font-medium tracking-[0.02em] transition-colors ${
              active
                ? "bg-ink text-canvas"
                : "text-ink-muted hover:bg-black/[0.06] hover:text-ink"
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Crisp Architectural Top Bar */}
      <header className="sticky top-0 z-40 border-b hairline bg-canvas/90 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label={drawerOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={drawerOpen}
              className="inline-flex h-9 w-9 items-center justify-center border hairline-strong text-ink lg:hidden"
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <BrandMark to="/" size="sm" />
          </div>

          <div className="flex items-center gap-4 sm:gap-5">
            <div
              className="hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted sm:flex"
              title="Live check against GET /api/v1/health"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiState === "online"
                    ? "bg-amber-brand"
                    : apiState === "checking"
                      ? "bg-ink-dim animate-pulse"
                      : "bg-[#B4232C]"
                }`}
                aria-hidden="true"
              />
              <span>
                {apiState === "online"
                  ? "API Online"
                  : apiState === "checking"
                    ? "Checking API"
                    : "API Offline"}
              </span>
            </div>

            {user ? (
              <div className="flex items-center gap-3">
                <span className="hidden max-w-[180px] truncate font-mono text-[10px] text-ink-muted md:inline">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1.5 border hairline-strong px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink hover:text-canvas"
                >
                  <LogOut className="h-3 w-3" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="border hairline-strong px-3.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink hover:text-canvas"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-60 shrink-0 border-r hairline bg-canvas-soft/75 lg:flex lg:flex-col lg:justify-between">
          {navContent()}
          <div className="border-t hairline px-6 py-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-dim">
              Environment
            </p>
            <p className="mt-1.5 text-xs text-ink-muted">
              {user
                ? "Authenticated via Supabase Auth."
                : isConfigured
                  ? "Sign in to load your private workspace."
                  : "Supabase credentials not configured in .env yet."}
            </p>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 top-16 z-30 flex lg:hidden">
            <div
              className="w-64 border-r hairline bg-canvas-soft shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
            >
              {navContent(() => setDrawerOpen(false))}
            </div>
            <button
              type="button"
              aria-label="Close navigation overlay"
              className="flex-1 bg-black/45"
              onClick={() => setDrawerOpen(false)}
            />
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-x-hidden">
          <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:px-10">{children}</div>
        </main>
      </div>
    </div>
  );
}
