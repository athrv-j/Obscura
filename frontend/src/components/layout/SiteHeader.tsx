import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b hairline bg-obsidian/85 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6 md:px-10">
        <BrandMark to="/" />

        <nav aria-label="Primary navigation" className="hidden items-center gap-9 md:flex">
          <a
            href="#preview"
            className="text-xs uppercase tracking-[0.16em] text-ivory-muted transition-colors hover:text-ivory"
          >
            Preview
          </a>
          <a
            href="#capabilities"
            className="text-xs uppercase tracking-[0.16em] text-ivory-muted transition-colors hover:text-ivory"
          >
            Capabilities
          </a>
          <a
            href="#workflow"
            className="text-xs uppercase tracking-[0.16em] text-ivory-muted transition-colors hover:text-ivory"
          >
            Workflow
          </a>
          <Link
            to="/dashboard"
            className="text-xs uppercase tracking-[0.16em] text-ivory-muted transition-colors hover:text-ivory"
          >
            Workspace
          </Link>
        </nav>

        <div className="hidden items-center gap-5 md:flex">
          <Link
            to="/auth/sign-in"
            className="text-xs uppercase tracking-[0.16em] text-ivory-muted transition-colors hover:text-champagne-light"
          >
            Sign in
          </Link>
          <Link
            to="/projects/new"
            className="border hairline-gold bg-champagne/[0.08] px-4 py-2 text-xs uppercase tracking-[0.16em] text-champagne-light transition-colors hover:bg-champagne/[0.16]"
          >
            Analyse a Brief
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="inline-flex h-9 w-9 items-center justify-center border hairline text-ivory-muted md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t hairline bg-obsidian px-6 py-5 md:hidden">
          <div className="flex flex-col gap-4">
            <a
              href="#preview"
              onClick={() => setMobileOpen(false)}
              className="text-xs uppercase tracking-[0.16em] text-ivory-muted"
            >
              Preview
            </a>
            <a
              href="#capabilities"
              onClick={() => setMobileOpen(false)}
              className="text-xs uppercase tracking-[0.16em] text-ivory-muted"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              onClick={() => setMobileOpen(false)}
              className="text-xs uppercase tracking-[0.16em] text-ivory-muted"
            >
              Workflow
            </a>
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="text-xs uppercase tracking-[0.16em] text-ivory-muted"
            >
              Workspace
            </Link>
            <div className="my-1 h-px bg-white/10" />
            <Link
              to="/auth/sign-in"
              onClick={() => setMobileOpen(false)}
              className="text-xs uppercase tracking-[0.16em] text-ivory-muted"
            >
              Sign in
            </Link>
            <Link
              to="/projects/new"
              onClick={() => setMobileOpen(false)}
              className="border hairline-gold bg-champagne/[0.08] px-4 py-2.5 text-center text-xs uppercase tracking-[0.16em] text-champagne-light"
            >
              Analyse a Brief
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
