import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useAuth } from "@/context/AuthContext";

interface AuthPageProps {
  mode: "sign-in" | "register" | "forgot-password" | "reset-password";
}

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signUp, requestPasswordReset, updatePassword, isConfigured } = useAuth();

  const isRegister = mode === "register";
  const isForgot = mode === "forgot-password";
  const isReset = mode === "reset-password";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const redirectTo =
    (location.state as { from?: string } | null)?.from || "/dashboard";

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};

    if (isRegister && fullName.trim().length < 2) {
      next.fullName = "Enter your full name (at least 2 characters).";
    }

    if (!isReset) {
      if (!email.trim()) {
        next.email = "Email address is required.";
      } else if (!EMAIL_PATTERN.test(email.trim())) {
        next.email = "Enter a valid email address.";
      }
    }

    if (!isForgot) {
      if (!password) {
        next.password = "Password is required.";
      } else if ((isRegister || isReset) && password.length < 8) {
        next.password = "Use at least 8 characters for your password.";
      }
    }

    if (isRegister || isReset) {
      if (!confirmPassword) {
        next.confirmPassword = "Confirm your password.";
      } else if (confirmPassword !== password) {
        next.confirmPassword = "Passwords do not match.";
      }
    }

    return next;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);
    setSuccessMessage(null);

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      if (isForgot) {
        const result = await requestPasswordReset(email);
        if (result.error) {
          setServerError(result.error);
        } else {
          setSuccessMessage(
            "Password reset instructions have been sent if an account exists for that email address."
          );
        }
        return;
      }

      if (isReset) {
        const result = await updatePassword(password);
        if (result.error) {
          setServerError(result.error);
        } else {
          setSuccessMessage("Your password has been updated. Redirecting to your workspace…");
          window.setTimeout(() => navigate("/dashboard", { replace: true }), 900);
        }
        return;
      }

      if (isRegister) {
        const result = await signUp(email, password, fullName);
        if (result.error) {
          setServerError(result.error);
        } else if (result.requiresEmailConfirmation) {
          setSuccessMessage(
            "Account created. Please confirm your email address using the link we sent before signing in."
          );
        } else {
          navigate("/dashboard", { replace: true });
        }
        return;
      }

      const result = await signIn(email, password);
      if (result.error) {
        setServerError(result.error);
      } else {
        navigate(redirectTo, { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const heading = isRegister
    ? "Create your account"
    : isForgot
      ? "Reset your password"
      : isReset
        ? "Choose a new password"
        : "Sign in to OBSCURA";

  const overline = isRegister
    ? "Registration"
    : isForgot || isReset
      ? "Password Recovery"
      : "Authentication";

  const submitLabel = isRegister
    ? "Create Account"
    : isForgot
      ? "Send Reset Link"
      : isReset
        ? "Update Password"
        : "Sign In";

  return (
    <div className="grid min-h-screen grid-cols-1 bg-obsidian text-ivory lg:grid-cols-12">
      {/* Left Editorial Column */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-black/15 bg-ink p-12 text-canvas lg:col-span-5 lg:flex">
        <img
          src="/assets/futura/ring.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-[420px] select-none opacity-[0.14]"
        />
        <BrandMark to="/" inverted />

        <div className="max-w-sm">
          <p className="font-mono text-[10px] uppercase tracking-editorial text-amber-brand-bright">
            Private Workspace Access
          </p>
          <h2 className="mt-4 font-display text-4xl font-medium leading-tight tracking-tight text-canvas">
            Clarity begins before the first invoice.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-canvas/70">
            OBSCURA keeps client requests, expectation findings, structured briefs, and approvals
            inside one calm, traceable workspace.
          </p>
        </div>

        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-canvas/45">
          Beyond the Brief. Before the Breakdown.
        </p>
      </aside>

      {/* Right Form Column */}
      <main className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-7 lg:py-12">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <BrandMark to="/" size="sm" />
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-muted transition-colors hover:text-ivory"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="mx-auto my-12 w-full max-w-md animate-fade-up">
          <p className="font-mono text-[10px] uppercase tracking-editorial text-champagne">
            {overline}
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium text-ivory">{heading}</h1>
          <p className="mt-2.5 text-sm text-slate-muted">
            {isConfigured
              ? "Authenticated via Supabase Auth with row-level data isolation."
              : "Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env to enable real authentication."}
          </p>

          {serverError && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-3 border border-[#B4232C]/35 bg-[#B4232C]/[0.06] px-4 py-3.5 text-xs leading-relaxed text-ivory-muted"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#912028]"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#912028]">
                  Authentication Error
                </p>
                <p className="mt-1">{serverError}</p>
              </div>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mt-6 flex items-start gap-3 border border-amber-brand/50 bg-amber-brand/10 px-4 py-3.5 text-xs leading-relaxed text-ink"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-brand-deep"
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <p>{successMessage}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
            {isRegister && (
              <div>
                <label
                  htmlFor="full-name"
                  className="block font-mono text-[11px] uppercase tracking-[0.16em] text-ivory-muted"
                >
                  Full Name
                </label>
                <input
                  id="full-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Mercer"
                  disabled={submitting}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? "full-name-error" : undefined}
                  className={`mt-2 w-full border bg-obsidian-deep/80 px-4 py-3 text-sm text-ivory placeholder:text-slate-subtle transition-colors focus:border-electric disabled:opacity-50 ${
                    errors.fullName ? "border-[#B4232C]" : "hairline-strong"
                  }`}
                />
                {errors.fullName && (
                  <p id="full-name-error" className="mt-1.5 text-xs text-[#912028]" role="alert">
                    {errors.fullName}
                  </p>
                )}
              </div>
            )}

            {!isReset && (
              <div>
                <label
                  htmlFor="email"
                  className="block font-mono text-[11px] uppercase tracking-[0.16em] text-ivory-muted"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                  disabled={submitting}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  className={`mt-2 w-full border bg-obsidian-deep/80 px-4 py-3 text-sm text-ivory placeholder:text-slate-subtle transition-colors focus:border-electric disabled:opacity-50 ${
                    errors.email ? "border-[#B4232C]" : "hairline-strong"
                  }`}
                />
                {errors.email && (
                  <p id="email-error" className="mt-1.5 text-xs text-[#912028]" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>
            )}

            {!isForgot && (
              <PasswordInput
                id="password"
                label={isReset ? "New Password" : "Password"}
                value={password}
                onChange={setPassword}
                autoComplete={isRegister || isReset ? "new-password" : "current-password"}
                placeholder={isRegister || isReset ? "At least 8 characters" : "Enter your password"}
                error={errors.password}
                disabled={submitting}
              />
            )}

            {(isRegister || isReset) && (
              <PasswordInput
                id="confirm-password"
                label="Confirm Password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                error={errors.confirmPassword}
                disabled={submitting}
              />
            )}

            {mode === "sign-in" && (
              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-muted hover:text-ink"
                >
                  Forgot password?
                </Link>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-amber relative mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md px-5 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{submitting ? "Processing…" : submitLabel}</span>
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-slate-muted">
            {isRegister || isForgot || isReset ? (
              <>
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="text-champagne-light underline-offset-4 hover:underline"
                >
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to OBSCURA?{" "}
                <Link
                  to="/register"
                  className="text-champagne-light underline-offset-4 hover:underline"
                >
                  Create an account
                </Link>
              </>
            )}
          </p>
        </div>

        <p className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-slate-subtle lg:text-left">
          Supabase Auth · No client-side fake sessions
        </p>
      </main>
    </div>
  );
}
