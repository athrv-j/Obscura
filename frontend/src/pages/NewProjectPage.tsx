import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, FileText, Loader2, Trash2, UploadCloud } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/context/AuthContext";
import { ApiError, createProject, getHealth } from "@/lib/api";

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md"];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

interface FormErrors {
  projectName?: string;
  requestText?: string;
  file?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateFile(file: File): string | undefined {
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return `Unsupported format. Please upload ${ALLOWED_EXTENSIONS.join(", ")}.`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return "File exceeds the 10 MB client-side limit.";
  }
  return undefined;
}

export function NewProjectPage() {
  const navigate = useNavigate();
  const { accessToken } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [projectName, setProjectName] = useState("");
  const [requestText, setRequestText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [backendNotice, setBackendNotice] = useState<{
    tone: "pending" | "offline";
    title: string;
    message: string;
  } | null>(null);

  const attachFile = (file: File | null) => {
    if (!file) return;
    const fileError = validateFile(file);
    if (fileError) {
      setErrors((prev) => ({ ...prev, file: fileError }));
      return;
    }
    setErrors((prev) => ({ ...prev, file: undefined }));
    setSelectedFile(file);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    attachFile(event.target.files?.[0] ?? null);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    attachFile(event.dataTransfer.files?.[0] ?? null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBackendNotice(null);

    const nextErrors: FormErrors = {};
    if (projectName.trim().length < 2) {
      nextErrors.projectName = "Enter a project name (at least 2 characters).";
    }
    if (!requestText.trim() && !selectedFile) {
      nextErrors.requestText = "Paste the client’s original request or attach a supported document.";
    } else if (requestText.trim() && requestText.trim().length < 20 && !selectedFile) {
      nextErrors.requestText = "Include at least 20 characters so expectations can be inspected.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      if (accessToken) {
        const created = await createProject(accessToken, {
          name: projectName.trim(),
          original_request: requestText.trim(),
          source_file_name: selectedFile?.name ?? null,
        });
        navigate(`/projects/${created.id}`, { replace: true });
        return;
      }

      const health = await getHealth();
      setBackendNotice({
        tone: "pending",
        title: "Sign In Required to Save Project",
        message: `Connected to ${health.service} (${health.environment}, v${health.version}). Configure Supabase Auth credentials in .env and sign in to persist new projects securely in PostgreSQL.`,
      });
    } catch (error) {
      const detail =
        error instanceof ApiError
          ? error.message
          : "Unable to verify backend connectivity right now.";
      setBackendNotice({
        tone: "offline",
        title: "Project Creation Failed",
        message: detail,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="animate-fade-up">
        <header className="border-b hairline pb-8">
          <p className="font-mono text-[10px] uppercase tracking-editorial text-champagne">
            New Project Intake
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium tracking-wide text-ivory sm:text-5xl">
            Analyse a Project Request
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm text-slate-muted">
            Capture the client&apos;s exact words or attach a source document. Once the backend AI
            pipeline is connected, OBSCURA will return structured expectation findings.
          </p>
        </header>

        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <form onSubmit={handleSubmit} noValidate className="space-y-8 lg:col-span-8">
            {/* Project Name */}
            <div>
              <label
                htmlFor="project-name"
                className="block font-mono text-[11px] uppercase tracking-[0.16em] text-ivory-muted"
              >
                Project Name
              </label>
              <input
                id="project-name"
                type="text"
                value={projectName}
                onChange={(e) => {
                  setProjectName(e.target.value);
                  if (errors.projectName) {
                    setErrors((prev) => ({ ...prev, projectName: undefined }));
                  }
                }}
                placeholder="e.g. Atelier Web Redesign"
                disabled={submitting}
                aria-invalid={Boolean(errors.projectName)}
                aria-describedby={errors.projectName ? "project-name-error" : undefined}
                className={`mt-2 w-full border bg-obsidian-deep/80 px-4 py-3 text-sm text-ivory placeholder:text-slate-subtle transition-colors focus:border-electric disabled:opacity-50 ${
                  errors.projectName ? "border-status-missing/70" : "hairline-strong"
                }`}
              />
              {errors.projectName && (
                <p id="project-name-error" className="mt-1.5 text-xs text-[#912028]" role="alert">
                  {errors.projectName}
                </p>
              )}
            </div>

            {/* Client Original Request */}
            <div>
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor="client-request"
                  className="block font-mono text-[11px] uppercase tracking-[0.16em] text-ivory-muted"
                >
                  Original Client Request
                </label>
                <span className="font-mono text-[10px] text-slate-subtle">
                  {requestText.length} characters
                </span>
              </div>
              <textarea
                id="client-request"
                rows={9}
                value={requestText}
                onChange={(e) => {
                  setRequestText(e.target.value);
                  if (errors.requestText) {
                    setErrors((prev) => ({ ...prev, requestText: undefined }));
                  }
                }}
                placeholder="Paste the email, message thread, or raw brief exactly as the client sent it…"
                disabled={submitting}
                aria-invalid={Boolean(errors.requestText)}
                aria-describedby={errors.requestText ? "client-request-error" : undefined}
                className={`mt-2 w-full resize-y border bg-obsidian-deep/80 px-4 py-3.5 text-sm leading-relaxed text-ivory placeholder:text-slate-subtle transition-colors focus:border-electric disabled:opacity-50 ${
                  errors.requestText ? "border-status-missing/70" : "hairline-strong"
                }`}
              />
              {errors.requestText && (
                <p id="client-request-error" className="mt-1.5 text-xs text-[#912028]" role="alert">
                  {errors.requestText}
                </p>
              )}
            </div>

            {/* Document Upload */}
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ivory-muted">
                Supporting Document <span className="text-slate-subtle">(Optional)</span>
              </p>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`mt-2 border border-dashed p-7 text-center transition-colors ${
                  isDragging
                    ? "border-electric bg-electric/[0.06]"
                    : "hairline-strong bg-obsidian-deep/45 hover:border-champagne/40"
                }`}
              >
                <UploadCloud
                  className="mx-auto h-5 w-5 text-champagne/80"
                  strokeWidth={1.4}
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm text-ivory-muted">
                  Drag and drop a file here, or{" "}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-champagne-light underline-offset-4 hover:underline"
                  >
                    browse from your device
                  </button>
                </p>
                <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-subtle">
                  PDF, DOCX, TXT, MD · Max 10 MB · Uploaded via planned backend storage
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Upload project request document"
                />
              </div>

              {selectedFile && (
                <div className="mt-3 flex items-center justify-between gap-4 border hairline bg-obsidian-elevated/70 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText className="h-4 w-4 shrink-0 text-champagne" strokeWidth={1.5} />
                    <div className="min-w-0">
                      <p className="truncate text-xs text-ivory">{selectedFile.name}</p>
                      <p className="font-mono text-[10px] text-slate-subtle">
                        {formatBytes(selectedFile.size)} · Ready for backend upload
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    aria-label="Remove attached file"
                    className="p-1.5 text-slate-muted transition-colors hover:text-[#912028]"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              )}

              {errors.file && (
                <p className="mt-1.5 text-xs text-[#912028]" role="alert">
                  {errors.file}
                </p>
              )}
            </div>

            {/* Honest API Notice */}
            {backendNotice && (
              <div
                role="status"
                className={`flex items-start gap-3 border px-4 py-4 text-xs leading-relaxed text-ivory-muted ${
                  backendNotice.tone === "pending"
                    ? "border-electric/35 bg-electric/[0.06]"
                    : "border-status-missing/40 bg-status-missing/[0.06]"
                }`}
              >
                <AlertCircle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    backendNotice.tone === "pending" ? "text-electric-soft" : "text-[#912028]"
                  }`}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <div>
                  <p
                    className={`font-mono text-[10px] uppercase tracking-[0.16em] ${
                      backendNotice.tone === "pending" ? "text-electric-soft" : "text-[#912028]"
                    }`}
                  >
                    {backendNotice.title}
                  </p>
                  <p className="mt-1">{backendNotice.message}</p>
                </div>
              </div>
            )}

            {/* Submit Actions */}
            <div className="flex flex-wrap items-center gap-4 border-t hairline pt-6">
              <button
                type="submit"
                disabled={submitting}
                className="btn-amber relative inline-flex items-center justify-center gap-2 rounded-md px-7 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{submitting ? "Checking API…" : "Start Analysis"}</span>
              </button>

              <Link
                to="/dashboard"
                className="border hairline-strong px-6 py-3.5 text-xs uppercase tracking-[0.16em] text-ivory-muted transition-colors hover:text-ivory"
              >
                Cancel
              </Link>
            </div>
          </form>

          {/* Right Editorial Guide Column */}
          <aside className="space-y-8 border-t hairline pt-8 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-editorial text-electric-soft">
                What happens next
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-muted">
                When the backend AI endpoint is enabled, your submission will be parsed into three
                traceable finding categories:
              </p>
              <ul className="mt-5 space-y-3 border-t hairline pt-5 text-xs">
                <li className="flex items-start gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne" />
                  <div>
                    <p className="font-mono uppercase tracking-[0.14em] text-champagne-light">
                      Confirmed
                    </p>
                    <p className="mt-0.5 text-slate-muted">Explicit statements backed by source text.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-electric" />
                  <div>
                    <p className="font-mono uppercase tracking-[0.14em] text-electric-soft">
                      Unclear
                    </p>
                    <p className="mt-0.5 text-slate-muted">Ambiguous or subjective language needing review.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-status-missing" />
                  <div>
                    <p className="font-mono uppercase tracking-[0.14em] text-[#912028]">Missing</p>
                    <p className="mt-0.5 text-slate-muted">Essential details absent from the request.</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="border-t hairline pt-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-subtle">
                Explore the UI now
              </p>
              <Link
                to="/workspace/analysis"
                className="mt-2 inline-block text-xs text-champagne-light underline-offset-4 hover:underline"
              >
                Inspect the Brief Analysis screen →
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
