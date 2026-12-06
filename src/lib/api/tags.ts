export const API_TAGS = {
  Me: "Me",
  Session: "Session",
  Workspace: "Workspace",
  Member: "Member",
  Invitation: "Invitation",
  Document: "Document",
  Version: "Version",
  Comparison: "Comparison",
  Change: "Change",
  AiAnalysis: "AiAnalysis",
  Dashboard: "Dashboard",
  Processing: "Processing",
} as const;

export type ApiTag = (typeof API_TAGS)[keyof typeof API_TAGS];

export const API_TAG_TYPES: ApiTag[] = Object.values(API_TAGS);
