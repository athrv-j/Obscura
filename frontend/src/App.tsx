import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AuthProvider } from "@/context/AuthContext";
import { AuthPage } from "@/pages/AuthPage";
import { BriefAnalysisPage } from "@/pages/BriefAnalysisPage";
import { BriefEditorPage } from "@/pages/BriefEditorPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LandingPage } from "@/pages/LandingPage";
import { NewProjectPage } from "@/pages/NewProjectPage";
import { ProjectHistoryPage } from "@/pages/ProjectHistoryPage";
import { WorkspacePage } from "@/pages/WorkspacePage";

function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6 text-ink">
      <section className="max-w-md border hairline-strong bg-canvas-pure p-10">
        <p className="font-mono text-[10px] uppercase tracking-editorial text-amber-brand-deep">
          404
        </p>
        <h1 className="mt-3 font-display text-4xl font-medium text-ink">Page not found.</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          The requested route does not exist in this OBSCURA frontend build.
        </p>
        <Link
          to="/"
          className="btn-amber relative mt-7 inline-flex rounded-[8px] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em]"
        >
          Return Home
        </Link>
      </section>
    </main>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage mode="sign-in" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/forgot-password" element={<AuthPage mode="forgot-password" />} />
          <Route path="/reset-password" element={<AuthPage mode="reset-password" />} />
          <Route path="/auth/sign-in" element={<AuthPage mode="sign-in" />} />
          <Route path="/auth/register" element={<AuthPage mode="register" />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/new"
            element={
              <ProtectedRoute>
                <NewProjectPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id"
            element={
              <ProtectedRoute>
                <WorkspacePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/analysis"
            element={
              <ProtectedRoute>
                <BriefAnalysisPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/brief"
            element={
              <ProtectedRoute>
                <BriefEditorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id/history"
            element={
              <ProtectedRoute>
                <ProjectHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspace"
            element={
              <ProtectedRoute>
                <WorkspacePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspace/analysis"
            element={
              <ProtectedRoute>
                <BriefAnalysisPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspace/brief"
            element={
              <ProtectedRoute>
                <BriefEditorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspace/history"
            element={
              <ProtectedRoute>
                <ProjectHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
