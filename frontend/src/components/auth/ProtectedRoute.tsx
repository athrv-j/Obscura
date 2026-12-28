import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
}

/**
 * Protects private routes when Supabase Auth is configured.
 * If Supabase credentials are not yet present in .env, allows inspecting the
 * empty shell UI with honest "Auth / Database Not Configured" notices rather
 * than faking a logged-in user session.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading, isConfigured } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas text-ink">
        <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-amber-brand-deep" aria-hidden="true" />
          <span>Restoring session…</span>
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
