import type { BriefFinding, RequestSegment } from "@/types/domain";

/**
 * ILLUSTRATIVE SAMPLE ONLY.
 * Used exclusively on the public Landing Page preview and as an opt-in
 * read-only example inside the Brief Analysis screen so visitors can
 * inspect the source-phrase-to-finding interaction.
 * Never loaded into user dashboards, projects, or saved history.
 */
export const SAMPLE_REQUEST_TITLE = "Client Inquiry — Website Redesign";

export const SAMPLE_REQUEST_META = "Illustrative sample request · Not a live record";

export const SAMPLE_REQUEST_SEGMENTS: RequestSegment[] = [
  { text: "Hi, we’re looking to redesign our existing studio website. " },
  {
    text: "We need a new marketing site with five core pages",
    findingId: "f-pages",
    status: "CONFIRMED",
  },
  { text: " and it should feel " },
  {
    text: "modern, clean, and high-end like a luxury brand",
    findingId: "f-direction",
    status: "UNCLEAR",
  },
  { text: ". We also want a " },
  {
    text: "simple way for potential clients to book consultations",
    findingId: "f-booking",
    status: "UNCLEAR",
  },
  { text: " and we’d love to " },
  {
    text: "launch before our autumn campaign",
    findingId: "f-timeline",
    status: "MISSING",
  },
  { text: ". Let us know your availability and estimate." },
];

export const SAMPLE_FINDINGS: BriefFinding[] = [
  {
    id: "f-pages",
    status: "CONFIRMED",
    category: "Scope",
    title: "Five core marketing pages",
    detail: "Explicit deliverable count stated by the client. Confirm exact page titles before quoting.",
    sourcePhrase: "We need a new marketing site with five core pages",
    prompt: "Which five pages are included, and who supplies copy and photography?",
  },
  {
    id: "f-direction",
    status: "UNCLEAR",
    category: "Creative Direction",
    title: "Subjective aesthetic phrasing",
    detail: "“Modern, clean, and high-end” leaves visual tone, typography, and motion open to interpretation.",
    sourcePhrase: "modern, clean, and high-end like a luxury brand",
    prompt: "Share 2–3 reference sites and clarify what feels right or wrong about each.",
  },
  {
    id: "f-booking",
    status: "UNCLEAR",
    category: "Functionality",
    title: "Booking workflow unspecified",
    detail: "Unclear whether this is an embedded calendar link, a custom intake form, or a paid scheduling flow.",
    sourcePhrase: "simple way for potential clients to book consultations",
    prompt: "Which booking tool do you already use, and does scheduling require payment or qualification?",
  },
  {
    id: "f-timeline",
    status: "MISSING",
    category: "Schedule",
    title: "No firm launch date or review SLA",
    detail: "“Before our autumn campaign” has no concrete calendar date, feedback cadence, or approval owner.",
    sourcePhrase: "launch before our autumn campaign",
    prompt: "What is the exact launch date, and who holds final sign-off for each milestone?",
  },
  {
    id: "f-ownership",
    status: "MISSING",
    category: "Logistics",
    title: "Budget, hosting & maintenance absent",
    detail: "No indication of budget range, CMS expectations, domain/hosting ownership, or post-launch support.",
    prompt: "What is the target investment range, CMS preference, and post-launch support expectation?",
  },
];

export const INNOVATION_HIGHLIGHTS = [
  {
    index: "01",
    title: "Expectation Extraction",
    description:
      "Separates explicit deliverables from implied preferences so every requirement sits on firm ground.",
  },
  {
    index: "02",
    title: "Hidden Assumption Surfacing",
    description:
      "Flags subjective phrases—like “simple,” “quick,” or “high-end”—that quietly trigger scope drift.",
  },
  {
    index: "03",
    title: "Missing-Context Detection",
    description:
      "Identifies absent deadlines, approval owners, content responsibilities, and budget boundaries early.",
  },
  {
    index: "04",
    title: "Source-Linked Traceability",
    description:
      "Ties every finding directly back to the exact sentence in the client’s original request.",
  },
  {
    index: "05",
    title: "Structured Brief Conversion",
    description:
      "Turns unstructured inquiries into an editable brief where unresolved items stay marked “To be confirmed.”",
  },
  {
    index: "06",
    title: "Decision & Scope History",
    description:
      "Establishes a single chronological record for agreements, clarifications, and future change requests.",
  },
] as const;

export const WORKFLOW_STEPS = [
  {
    step: "I",
    title: "Capture the original request",
    description:
      "Bring in an email, message, PDF, or proposal draft untouched—preserving every word the client used.",
  },
  {
    step: "II",
    title: "Inspect what is confirmed, unclear, or missing",
    description:
      "Review source-linked findings side by side with the original text to expose ambiguity before quoting.",
  },
  {
    step: "III",
    title: "Draft a clear, aligned brief",
    description:
      "Edit deliverables, responsibilities, and open questions in a structured layout before committing to work.",
  },
] as const;
