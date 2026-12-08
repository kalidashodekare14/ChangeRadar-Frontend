export const LANDING_SECTIONS = {
  why: { id: "why-changeradar", label: "Why ChangeRadar" },
  capabilities: { id: "capabilities", label: "Capabilities" },
  workflow: { id: "workflow", label: "Workflow" },
  useCases: { id: "use-cases", label: "Use cases" },
} as const;

export const LANDING_NAV_ITEMS = [
  LANDING_SECTIONS.why,
  LANDING_SECTIONS.capabilities,
  LANDING_SECTIONS.workflow,
  LANDING_SECTIONS.useCases,
] as const;

export type LandingSectionId = (typeof LANDING_NAV_ITEMS)[number]["id"];
