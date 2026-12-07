export type WorkspaceDashboardDto = {
  documentCount: number;
  comparisonCount: number;
  needsAttentionCount: number;
};

export type ProcessingType =
  | "DOCUMENT_EXTRACTION"
  | "COMPARISON"
  | "AI_ANALYSIS"
  | "REPORT_GENERATION"
  | (string & {});

export type ProcessingStatus =
  | "QUEUED"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | (string & {});

export type ProcessingItemDto = {
  id: string;
  type: ProcessingType;
  status: ProcessingStatus;
  resourceType: string;
  resourceId: string;
  label: string;
  documentId: string;
  comparisonId: string | null;
  startedAt: string | null;
};

export function getProcessingTypeLabel(type: string): string {
  switch (type) {
    case "DOCUMENT_EXTRACTION":
      return "Document extraction";
    case "COMPARISON":
      return "Comparison";
    case "AI_ANALYSIS":
      return "AI analysis";
    case "REPORT_GENERATION":
      return "Report generation";
    default:
      return type;
  }
}
