import { useEffect, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SignatureInnovations } from "@/components/sections/SignatureInnovations";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TypeReveal } from "@/components/visual/TypeReveal";
import {
  SAMPLE_FINDINGS,
  SAMPLE_REQUEST_META,
  SAMPLE_REQUEST_SEGMENTS,
  SAMPLE_REQUEST_TITLE,
  WORKFLOW_STEPS,
} from "@/data/preview";
import type { FindingStatus } from "@/types/domain";

type SculptureKey = "knot" | "band" | "ring";

interface SculptureScene {
  id: SculptureKey;
  label: string;
  heroSrc: string;
  thumbSrc: string;
  alt: string;
  heroClass: string;
  maskStyle?: React.CSSProperties;
}

const SCENES: SculptureScene[] = [
  {
    id: "knot",
    label: "Expectation Knot",
    heroSrc: "/assets/futura/knot-silver.png",
    thumbSrc: "/assets/futura/thumb-knot-slate.png",
    alt: "Interlocking metallic torus knot with glowing amber-gold band representing aligned expectations",
    heroClass: "animate-knot-motion h-[50vh] max-h-[760px] w-auto object-contain sm:h-[68vh] lg:h-[72vh]",
  },
  {
    id: "band",
    label: "Clarity Band",
    heroSrc: "/assets/futura/band.png",
    thumbSrc: "/assets/futura/thumb-band.png",
    alt: "Linear metallic strand with highlighted amber-gold center representing structured brief clarity",
    heroClass: "animate-band-drift w-[96vw] max-w-[1440px] max-h-[62vh] object-contain",
    maskStyle: {
      WebkitMaskImage: "linear-gradient(to right, transparent, black 9%, black 91%, transparent)",
      maskImage: "linear-gradient(to right, transparent, black 9%, black 91%, transparent)",
    },
  },
  {
    id: "ring",
    label: "Alignment Ring",
    heroSrc: "/assets/futura/ring.png",
    thumbSrc: "/assets/futura/thumb-ring.png",
    alt: "Circular metallic ring with dual amber-gold arcs representing mutual stakeholder alignment",
    heroClass: "animate-ring-spin h-[46vh] max-h-[720px] w-auto object-contain sm:h-[66vh] lg:h-[70vh]",
  },
];

const HIGHLIGHT_STYLES: Record<FindingStatus, { active: string; idle: string }> = {
  CONFIRMED: {
    active: "bg-amber-brand/30 text-ink border-b-2 border-amber-brand-deep",
    idle: "bg-amber-brand/14 text-ink border-b border-amber-brand/60 hover:bg-amber-brand/24",
  },
  UNCLEAR: {
    active: "bg-[#1D4ED8]/20 text-ink border-b-2 border-[#1D4ED8]",
    idle: "bg-[#1D4ED8]/10 text-ink border-b border-[#1D4ED8]/45 hover:bg-[#1D4ED8]/18",
  },
  MISSING: {
    active: "bg-[#B4232C]/20 text-ink border-b-2 border-[#B4232C]",
    idle: "bg-[#B4232C]/10 text-ink border-b border-[#B4232C]/45 hover:bg-[#B4232C]/18",
  },
  INFERRED: {
    active: "bg-black/15 text-ink border-b-2 border-[#050505]",
    idle: "bg-black/[0.06] text-ink border-b border-black/35 hover:bg-black/10",
  },
};

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSceneId, setActiveSceneId] = useState<SculptureKey>("knot");
  const [activeFindingId, setActiveFindingId] = useState<string>("f-direction");
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [shutterDone, setShutterDone] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setShutterDone(true), 1250);
    return () => window.clearTimeout(timer);
  }, []);

  const activeScene = SCENES.find((s) => s.id === activeSceneId) ?? SCENES[0];
  const activeFinding =
    SAMPLE_FINDINGS.find((finding) => finding.id === activeFindingId) ?? SAMPLE_FINDINGS[0];

  const handleHeroMove = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: nx * 24, y: ny * 18 });
  };

  const handleHeroLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#E5E5E5] text-[#050505]">
      {/* Opening Black Shutter Wipe echoing laptop.mp4 (00:00 -> 00:02) */}
      {!shutterDone && (
        <div
          aria-hidden="true"
          className="animate-shutter-slide pointer-events-none fixed inset-0 z-[70] bg-black"
        />
      )}

      {/* =========================================================
          FULL-VIEWPORT HERO — Futura-Inspired Composition & Motion
          ========================================================= */}
      <section
        onPointerMove={handleHeroMove}
        onPointerLeave={handleHeroLeave}
        className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[#E5E5E5]"
      >
        {/* Top-Left Tall Dark Floating Pill */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="absolute left-4 top-4 z-50 flex w-[52px] flex-col items-center gap-3 rounded-[12px] bg-gradient-to-b from-[#2A2A2A] via-[#1C1C1C] to-[#111111] p-1.5 pb-3.5 text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)] transition-transform duration-200 hover:scale-[1.03] sm:left-5 sm:top-5 sm:w-[56px] sm:gap-3.5 sm:pb-4"
        >
          <span
            aria-hidden="true"
            className="grid h-[40px] w-[40px] grid-cols-5 gap-[2px] rounded-[8px] border border-white/50 p-[4px] shadow-inner sm:h-[44px] sm:w-[44px] sm:p-[5px]"
            style={{
              background:
                "linear-gradient(135deg, #FFA200 0%, #FFB82B 45%, #FFE7BA 80%, #FFFFFF 100%)",
            }}
          >
            {Array.from({ length: 25 }).map((_, i) => (
              <span
                key={i}
                className="animate-led-wave rounded-[1px] bg-white/85"
                style={{
                  animationDelay: `${(i % 5) * 140 + Math.floor(i / 5) * 90}ms`,
                }}
              />
            ))}
          </span>

          <span className="font-sans text-[9px] font-medium tracking-[0.06em] text-white sm:text-[10px]">
            {menuOpen ? "EXIT" : "MENU"}
          </span>

          {menuOpen ? (
            <X className="h-4 w-4 text-white" strokeWidth={2} />
          ) : (
            <span aria-hidden="true" className="grid grid-cols-3 gap-[3px] py-0.5">
              {Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  className="h-[3px] w-[3px] rounded-full bg-white"
                  style={{ opacity: i === 4 || i === 7 ? 0.45 : 0.95 }}
                />
              ))}
            </span>
          )}
        </button>

        {/* Slide-Out Minimal Black Navigation Drawer */}
        {menuOpen && (
          <div className="fixed inset-0 z-40 flex">
            <div className="flex w-[340px] max-w-[88vw] flex-col justify-between bg-[#080808] px-10 pb-10 pt-24 text-[#E5E5E5] shadow-2xl">
              <nav aria-label="Primary navigation" className="flex flex-col gap-4 pl-12">
                <a
                  href="#preview"
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-3xl font-normal tracking-tight transition-colors hover:text-[#FFB51C]"
                >
                  Brief Preview
                </a>
                <a
                  href="#capabilities"
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-3xl font-normal tracking-tight transition-colors hover:text-[#FFB51C]"
                >
                  Six Innovations
                </a>
                <a
                  href="#workflow"
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-3xl font-normal tracking-tight transition-colors hover:text-[#FFB51C]"
                >
                  How It Works
                </a>
                <div className="my-3 h-px w-12 bg-white/15" />
                <Link
                  to="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="font-mono text-xs uppercase tracking-[0.16em] text-white/80 transition-colors hover:text-[#FFB51C]"
                >
                  Dashboard
                </Link>
                <Link
                  to="/projects/new"
                  onClick={() => setMenuOpen(false)}
                  className="font-mono text-xs uppercase tracking-[0.16em] text-white/80 transition-colors hover:text-[#FFB51C]"
                >
                  Start Analysing
                </Link>
                <Link
                  to="/projects/workspace/analysis"
                  onClick={() => setMenuOpen(false)}
                  className="font-mono text-xs uppercase tracking-[0.16em] text-white/80 transition-colors hover:text-[#FFB51C]"
                >
                  Brief Analysis
                </Link>
                <Link
                  to="/projects/workspace/brief"
                  onClick={() => setMenuOpen(false)}
                  className="font-mono text-xs uppercase tracking-[0.16em] text-white/80 transition-colors hover:text-[#FFB51C]"
                >
                  Brief Editor
                </Link>
                <Link
                  to="/projects/workspace/history"
                  onClick={() => setMenuOpen(false)}
                  className="font-mono text-xs uppercase tracking-[0.16em] text-white/80 transition-colors hover:text-[#FFB51C]"
                >
                  Project History
                </Link>
                <div className="my-2 h-px w-12 bg-white/15" />
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="font-mono text-xs uppercase tracking-[0.16em] text-[#FFB51C] hover:underline"
                >
                  Sign In
                </Link>
              </nav>

              <p className="pl-12 font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
                Beyond the Brief.
                <br />
                Before the Breakdown.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close menu overlay"
              onClick={() => setMenuOpen(false)}
              className="flex-1 bg-black/30 backdrop-blur-[2px]"
            />
          </div>
        )}

        {/* Top-Right Amber-to-White Gradient OPEN APP Pill — wrapped cleanly so position is rock-solid */}
        <div className="absolute right-4 top-4 z-30 sm:right-6 sm:top-5">
          <Link
            to="/dashboard"
            className="btn-amber relative inline-flex h-[44px] w-[118px] items-center justify-center rounded-[10px] font-sans text-[11px] font-medium uppercase tracking-[0.06em] text-[#050505] sm:h-[58px] sm:w-[196px] sm:text-[12px]"
          >
            Open App
          </Link>
        </div>

        {/* Main Viewport Stage */}
        <div className="relative flex flex-1 flex-col justify-start px-5 pb-4 pt-4 sm:px-8">
          {/* Central Real Photorealistic Blender Sculpture (with smooth motion & pointer 3D parallax) */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden pt-20 sm:pl-14 sm:pt-0">
            <div
              className="animate-hero-settle flex items-center justify-center transition-transform duration-200 ease-out"
              style={{
                transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0) perspective(1200px) rotateY(${tilt.x * 0.45}deg) rotateX(${-tilt.y * 0.4}deg)`,
              }}
            >
              <img
                key={activeScene.id}
                src={activeScene.heroSrc}
                alt={activeScene.alt}
                draggable={false}
                style={activeScene.maskStyle}
                className={`select-none transition-opacity duration-500 ${activeScene.heroClass}`}
              />
            </div>
          </div>

          {/* Left Stacked Giant Headline — pushed cleanly below mobile top bar so zero overlap */}
          <div className="relative z-10 ml-[66px] mt-16 sm:ml-[82px] sm:mt-1">
            <h1 className="font-display text-[clamp(2.55rem,6.9vw,6.2rem)] font-normal leading-[0.93] tracking-[-0.045em] text-[#050505]">
              <span className="block">
                <TypeReveal text="Clarify." delayMs={420} speedMs={46} />
              </span>
              <span className="block">
                <TypeReveal text="Uncover." delayMs={760} speedMs={46} />
              </span>
              <span className="block">
                <TypeReveal text="Align." delayMs={1140} speedMs={46} />
              </span>
            </h1>

            <p className="mt-4 max-w-[260px] text-xs font-medium uppercase tracking-[0.14em] text-[#3F3F3D] sm:hidden">
              OBSCURA — Beyond the Brief.
            </p>
          </div>

          {/* Bottom-Right Frosted Inset Card with Warm Amber Glow & Cropped Golden Band */}
          <Link
            to="/projects/new"
            className="animate-card-rise group absolute bottom-[26px] right-[72px] z-20 hidden w-[212px] flex-col justify-between overflow-hidden rounded-[14px] bg-[#EFEFEF]/92 shadow-[0_18px_45px_-20px_rgba(0,0,0,0.22)] backdrop-blur-md transition-transform duration-300 hover:-translate-y-1 md:flex lg:right-[84px] lg:w-[222px]"
            style={{ height: "268px" }}
          >
            <span
              aria-hidden="true"
              className="animate-glow-pulse pointer-events-none absolute -right-10 top-6 h-40 w-40 rounded-full blur-[26px]"
              style={{
                background:
                  "radial-gradient(circle, rgba(255,168,0,0.92) 0%, rgba(255,198,66,0.42) 55%, transparent 78%)",
              }}
            />

            <p className="relative z-10 px-4 pt-5 font-sans text-[11px] font-medium leading-[1.35] text-[#121212]">
              Expectation clarity
              <br />
              for smarter projects.
            </p>

            <div className="relative z-10 mt-auto h-[168px] w-full overflow-hidden">
              <img
                src="/assets/futura/card-closeup-crop.png"
                alt="Close-up detail of the amber-gold expectation band"
                draggable={false}
                className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.06]"
              />
            </div>
          </Link>

          {/* Right-Edge Vertical Rotated Wordmark — Distinct OBSCURA Identity */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[24px] right-[8px] z-20 hidden select-none md:block lg:right-[14px]"
          >
            <span className="writing-vertical font-display text-[clamp(3.2rem,5.8vw,5.4rem)] font-normal leading-none tracking-[-0.02em] text-[#050505]">
              <TypeReveal text="OBSCURA" delayMs={880} speedMs={48} />
            </span>
          </div>
        </div>

        {/* Full-Width Bottom Split Bar */}
        <div className="relative z-20 grid grid-cols-1 md:h-[76px] md:grid-cols-12">
          <div className="flex items-center justify-between bg-[#E5E5E5] px-6 py-4 md:col-span-4 md:justify-start md:gap-8 md:px-8">
            <Link
              to="/projects/workspace/analysis"
              className="font-sans text-[12px] font-normal uppercase tracking-[0.04em] text-[#050505] transition-opacity hover:opacity-65"
            >
              Open Analysis
            </Link>
            <Link
              to="/projects/new"
              className="font-sans text-[12px] font-medium uppercase tracking-[0.04em] text-[#C97B00] transition-opacity hover:opacity-75"
            >
              Start Analysing →
            </Link>
          </div>

          <div className="flex items-center justify-center gap-2.5 bg-[#E5E5E5] px-4 py-2.5 md:col-span-4">
            {SCENES.map((scene) => {
              const isActive = scene.id === activeSceneId;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setActiveSceneId(scene.id)}
                  aria-label={`View ${scene.label}`}
                  aria-pressed={isActive}
                  className={`flex h-[54px] w-[108px] items-center justify-center overflow-hidden rounded-[8px] border transition-all duration-200 ${
                    isActive
                      ? "border-black/20 bg-[#B6B6B6] shadow-inner"
                      : "border-black/10 bg-[#FFFFFF] hover:border-black/30 hover:bg-[#F5F5F5]"
                  }`}
                >
                  <img
                    src={scene.thumbSrc}
                    alt={scene.label}
                    draggable={false}
                    className={`h-full w-full object-contain transition-transform duration-300 ${
                      scene.id === "band" ? "scale-[1.15]" : "p-1"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <a
            href="#preview"
            className="group flex items-center justify-between bg-[#000000] px-6 py-4 text-white transition-colors hover:bg-[#111111] md:col-span-4 md:justify-end md:gap-4 md:px-7"
          >
            <span className="font-sans text-[12px] font-normal uppercase tracking-[0.04em]">
              Scroll Down
            </span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/80 transition-transform duration-200 group-hover:translate-y-0.5">
              <ArrowDown className="h-4 w-4 text-white" strokeWidth={1.6} />
            </span>
          </a>
        </div>
      </section>

      {/* =========================================================
          BELOW THE FOLD — OBSCURA Content
          ========================================================= */}
      <main className="flex-1 bg-[#EFEFEE]">
        {/* Value Statement + Primary Start Analysing CTA */}
        <section className="border-b border-black/12 bg-[#FFFFFF]">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-6 py-20 md:px-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="font-mono text-[10px] font-medium uppercase tracking-editorial text-[#C97B00]">
                OBSCURA · Expectation Intelligence Platform
              </p>
              <h2 className="mt-4 font-display text-4xl font-normal leading-[1.06] tracking-[-0.03em] text-[#050505] sm:text-5xl lg:text-6xl">
                Every project starts with an assumption. Let&apos;s make it clear.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#575755]">
                Understand what clients mean, uncover what&apos;s missing, and agree on the work
                before it begins.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:justify-end">
              <Link
                to="/projects/new"
                className="btn-amber relative inline-flex items-center justify-center gap-2 rounded-[10px] px-6 py-3.5 font-sans text-xs font-medium uppercase tracking-[0.12em]"
              >
                <span>Start Analysing</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <a
                href="#preview"
                className="inline-flex items-center justify-center rounded-[10px] border border-black/20 px-6 py-3.5 font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#050505] transition-colors hover:bg-[#050505] hover:text-white"
              >
                Explore OBSCURA
              </a>
            </div>
          </div>
        </section>

        {/* Interactive Sample Request & Analysis Preview */}
        <section id="preview" className="border-b border-black/12 bg-[#E5E5E5]">
          <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-10">
            <div className="flex flex-col justify-between gap-6 border-b border-black/15 pb-8 md:flex-row md:items-end">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-editorial text-[#C97B00]">
                  Interactive Preview · Illustrative Example
                </p>
                <h2 className="mt-3 font-display text-4xl font-normal tracking-[-0.03em] text-[#050505] sm:text-5xl">
                  From casual inquiry to structured clarity.
                </h2>
              </div>
              <Link
                to="/projects/workspace/analysis"
                className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#050505] transition-colors hover:text-[#C97B00]"
              >
                <span>Open Full Analysis View</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 border border-black/15 bg-[#FFFFFF] lg:grid-cols-12">
              <div className="border-b border-black/12 p-7 sm:p-10 lg:col-span-7 lg:border-b-0 lg:border-r">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-5">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-editorial text-[#3F3F3D]">
                    {SAMPLE_REQUEST_TITLE}
                  </span>
                  <span className="font-mono text-[10px] text-[#82827F]">{SAMPLE_REQUEST_META}</span>
                </div>

                <p className="border-t border-black/10 pt-6 font-display text-2xl font-normal leading-[1.6] text-[#050505] sm:text-[26px]">
                  {SAMPLE_REQUEST_SEGMENTS.map((segment, idx) => {
                    if (!segment.findingId || !segment.status) {
                      return <span key={idx}>{segment.text}</span>;
                    }
                    const isActive = segment.findingId === activeFindingId;
                    const styles = HIGHLIGHT_STYLES[segment.status];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveFindingId(segment.findingId!)}
                        className={`inline cursor-pointer rounded-none px-0.5 text-left align-baseline transition-colors ${
                          isActive ? styles.active : styles.idle
                        }`}
                      >
                        {segment.text}
                      </button>
                    );
                  })}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-5 border-t border-black/10 pt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#686865]">
                  <span>Select a highlighted phrase:</span>
                  <span className="inline-flex items-center gap-1.5 text-[#3F3F3D]">
                    <span className="h-2 w-2 rounded-full bg-amber-brand-deep" /> Confirmed
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#3F3F3D]">
                    <span className="h-2 w-2 rounded-full bg-[#1D4ED8]" /> Unclear
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#3F3F3D]">
                    <span className="h-2 w-2 rounded-full bg-[#B4232C]" /> Missing
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between bg-[#F4F4F3] p-7 sm:p-10 lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <StatusBadge status={activeFinding.status} />
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#686865]">
                      {activeFinding.category}
                    </span>
                  </div>

                  <h3 className="mt-6 font-display text-2xl font-medium tracking-tight text-[#050505]">
                    {activeFinding.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#575755]">
                    {activeFinding.detail}
                  </p>

                  <div className="mt-6 border-l-2 border-[#050505] pl-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#686865]">
                      Clarification Prompt
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#050505]">
                      {activeFinding.prompt}
                    </p>
                  </div>
                </div>

                <div className="mt-8 border-t border-black/10 pt-5">
                  <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#686865]">
                    Findings in this sample ({SAMPLE_FINDINGS.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SAMPLE_FINDINGS.map((finding) => {
                      const selected = finding.id === activeFindingId;
                      return (
                        <button
                          key={finding.id}
                          type="button"
                          onClick={() => setActiveFindingId(finding.id)}
                          className={`border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                            selected
                              ? "border-[#050505] bg-[#050505] text-white"
                              : "border-black/15 text-[#575755] hover:border-black/40 hover:text-[#050505]"
                          }`}
                        >
                          {finding.category}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Six Signature Innovations — Distinct Interactive Showcase */}
        <SignatureInnovations />

        {/* How It Works / Workflow */}
        <section id="workflow" className="border-t border-black/15 bg-[#E5E5E5]">
          <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-10">
            <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="font-mono text-[10px] font-medium uppercase tracking-editorial text-[#575755]">
                  How It Works
                </p>
                <h2 className="mt-4 font-display text-4xl font-normal tracking-[-0.03em] text-[#050505]">
                  Three quiet steps before work starts.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#575755]">
                  A deliberate sequence that turns ambiguity into shared agreement before anyone
                  opens a design file or writes a line of code.
                </p>
              </div>

              <div className="divide-y divide-black/15 lg:col-span-8 lg:border-l lg:border-black/15 lg:pl-12">
                {WORKFLOW_STEPS.map((item) => (
                  <div key={item.step} className="py-8 first:pt-0 last:pb-0">
                    <div className="flex items-baseline gap-6">
                      <span className="w-8 shrink-0 font-display text-2xl font-medium text-[#C97B00]">
                        {item.step}
                      </span>
                      <div>
                        <h3 className="font-display text-2xl font-medium tracking-tight text-[#050505]">
                          {item.title}
                        </h3>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#575755]">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-20 flex flex-col items-start justify-between gap-8 border-t border-black/15 pt-12 sm:flex-row sm:items-center">
              <div>
                <p className="font-display text-3xl font-normal tracking-[-0.02em] text-[#050505]">
                  Ready to inspect your next project brief?
                </p>
                <p className="mt-2 text-sm text-[#575755]">
                  Start inside the workspace. AI brief processing connects in the next milestone.
                </p>
              </div>
              <Link
                to="/projects/new"
                className="btn-amber relative inline-flex shrink-0 items-center gap-2.5 rounded-[10px] px-7 py-3.5 font-sans text-xs font-medium uppercase tracking-[0.12em]"
              >
                <span>Start Analysing</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
