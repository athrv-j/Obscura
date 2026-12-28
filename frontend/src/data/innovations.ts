export interface MultiverseBranch {
  id: "literal" | "implied" | "expanded";
  label: string;
  headline: string;
  interpretation: string;
  risk: string;
}

export const MULTIVERSE_PHRASE = "“Add a simple way for clients to book consultations.”";

export const MULTIVERSE_BRANCHES: MultiverseBranch[] = [
  {
    id: "literal",
    label: "Literal Reading",
    headline: "External calendar embed",
    interpretation:
      "Links directly to an existing Calendly or Cal.com booking page supplied by the client with minimal visual styling.",
    risk: "Low risk — provided the client owns the tool account and sends availability rules.",
  },
  {
    id: "implied",
    label: "Implied Reading",
    headline: "Custom-styled intake & slot picker",
    interpretation:
      "In-page form capturing project type, budget range, and time zone before handing off to a branded confirmation email.",
    risk: "Medium drift — introduces custom validation, notification templates, and error states.",
  },
  {
    id: "expanded",
    label: "Expanded Scope",
    headline: "Paid scheduling & CRM pipeline",
    interpretation:
      "Deposits via Stripe, automated reminders, rescheduling portal, and two-way sync into Notion or HubSpot.",
    risk: "High drift — becomes a standalone product workflow rather than a marketing page feature.",
  },
];

export const SILENT_ASSUMPTIONS = [
  {
    id: "a1",
    phrase: "“We’ll send the copy over soon.”",
    assumption: "Assumes copywriting is client-supplied and arrives before layout sign-off.",
    impact: "Schedule slip if draft copy arrives after visual design is locked.",
  },
  {
    id: "a2",
    phrase: "“Make it feel like a luxury brand.”",
    assumption: "Assumes editorial restraint, custom typography, and art-directed photography exist.",
    impact: "Revision loops if reference sites differ sharply from available brand assets.",
  },
  {
    id: "a3",
    phrase: "“A couple of quick tweaks before launch.”",
    assumption: "Assumes an unlimited revision window rather than defined sign-off rounds.",
    impact: "Late-stage scope expansion without change-order agreement.",
  },
] as const;

export const REVERSE_BRIEF_PROMPTS = [
  {
    priority: "High",
    topic: "Launch Date",
    question: "Is the autumn campaign date fixed externally, or flexible by two weeks?",
    why: "Separates a hard deadline from a preferred target before committing capacity.",
  },
  {
    priority: "High",
    topic: "Approval Owner",
    question: "Who gives final written sign-off at each milestone—one person or a committee?",
    why: "Prevents conflicting late feedback after design direction is approved.",
  },
  {
    priority: "Medium",
    topic: "Content Readiness",
    question: "Will final headlines, body copy, and photography exist at kickoff?",
    why: "Defines whether placeholder text delays delivery or triggers copywriting scope.",
  },
] as const;

export const DISPUTE_TIMELINE = [
  {
    stage: "Kickoff",
    aligned: "Five named pages and external calendar link confirmed in writing.",
    ambiguous: "“Five pages” and “simple booking” accepted verbally without detail.",
  },
  {
    stage: "Week 3",
    aligned: "Client reviews agreed staging link against locked brief items.",
    ambiguous: "Client asks where payment deposits, intake routing, and CRM sync are.",
  },
  {
    stage: "Week 6",
    aligned: "Launch clears checklist; extra features log cleanly as Phase 2.",
    ambiguous: "Unplanned rebuild stalls launch and sparks fee and deadline friction.",
  },
] as const;

export const SCOPE_DEPENDENCIES = [
  { id: "embed", label: "Calendar link embed", layer: "Base request" },
  { id: "intake", label: "Custom intake qualification form", layer: "UI + validation" },
  { id: "payments", label: "Deposit / paid consultation checkout", layer: "Payment integration" },
  { id: "crm", label: "Two-way CRM & email automation sync", layer: "Backend webhook" },
  { id: "reschedule", label: "Self-serve cancellation & refund rules", layer: "Support workflow" },
] as const;

export const PRIORITISED_QUESTIONS = [
  {
    id: "q1",
    priority: "HIGH" as const,
    category: "Schedule",
    question: "What is the exact target launch date for the autumn campaign, and what is the latest acceptable feedback turnaround?",
    linkedFindingId: "f-timeline",
  },
  {
    id: "q2",
    priority: "HIGH" as const,
    category: "Functionality",
    question: "Should consultation booking use an existing third-party embed or a custom intake flow with qualification and payment?",
    linkedFindingId: "f-booking",
  },
  {
    id: "q3",
    priority: "MEDIUM" as const,
    category: "Creative Direction",
    question: "Which 2–3 reference sites reflect the intended visual tone, typography, and motion restraint?",
    linkedFindingId: "f-direction",
  },
  {
    id: "q4",
    priority: "MEDIUM" as const,
    category: "Logistics",
    question: "What is the target investment range, CMS preference, and who owns hosting and post-launch maintenance?",
    linkedFindingId: "f-ownership",
  },
];
