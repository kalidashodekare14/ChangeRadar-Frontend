export type ComparisonStatus = "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED" | (string & {});

export type ComparisonCategory =
  | "ADDED"
  | "REMOVED"
  | "MODIFIED"
  | "STRUCTURAL"
  | "SEMANTIC"
  | "FORMATTING"
  | (string & {});

export type ChangeSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | (string & {});
export type ReviewStatus = "UNREVIEWED" | "REVIEWED" | "NEEDS_ATTENTION" | "IGNORED" | (string & {});

export type ComparisonSummary = {
  total: number;
  byCategory: Record<string, number>;
  bySeverity: Record<string, number>;
  byReview: Record<string, number>;
};

export type ComparisonRunDto = {
  id: string;
  status: ComparisonStatus;
  errorCode: string | null;
  document: { id: string; title: string };
  sourceVersion: { id: string; versionNumber: number };
  targetVersion: { id: string; versionNumber: number };
  configuration?: { ignoreWhitespace: boolean; ignoreCase: boolean } | null;
  createdBy: { id: string; name: string };
  createdAt: string;
  completedAt: string | null;
  summary?: ComparisonSummary | null;
};

export type ComparisonChangeEvidenceDto = {
  id: string;
  evidenceType: string;
  sectionPath: string[] | null;
  page: number | null;
  excerpt: string | null;
};

export type InlineDiffOp = { op: string; text: string };

export type ComparisonChangeDto = {
  id: string;
  sequenceNumber: number;
  category: ComparisonCategory;
  severity: ChangeSeverity | null;
  oldText: string | null;
  newText: string | null;
  oldLocation: unknown | null;
  newLocation: unknown | null;
  metadata: {
    signals?: string[];
    inlineDiff?: InlineDiffOp[];
    blockType?: string;
    structuralKind?: string;
  } | null;
  evidence: ComparisonChangeEvidenceDto[];
  review?: {
    status: ReviewStatus;
    note: string | null;
    reviewedBy: { id: string; name: string } | null;
    reviewedAt: string | null;
    updatedAt: string | null;
  } | null;
};

export type ComparisonChangeDetailDto = ComparisonChangeDto & {
  indexInFilter: number | null;
};

export type PaginatedComparisons = {
  items: ComparisonRunDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

export type PaginatedChanges = {
  items: ComparisonChangeDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
  };
};

export type CreateComparisonPayload = {
  documentId: string;
  sourceVersionId: string;
  targetVersionId: string;
  configuration?: {
    ignoreWhitespace: boolean;
    ignoreCase: boolean;
  };
};

export type GetComparisonsParams = {
  workspaceId: string;
  documentId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
};

export type GetComparisonChangesParams = {
  workspaceId: string;
  runId: string;
  page?: number;
  pageSize?: number;
  category?: string;
  severity?: string;
  reviewStatus?: string;
};

export type GetComparisonChangeParams = {
  workspaceId: string;
  runId: string;
  changeId: string;
  category?: string;
  severity?: string;
  reviewStatus?: string;
};

export type ComparisonViewMode = "split" | "unified";

export const CHANGE_PAGE_SIZE = 50;

export function isTerminalComparisonStatus(status: string | null | undefined): boolean {
  return status === "COMPLETED" || status === "FAILED" || status === "CANCELLED";
}

export function getCategoryMarker(category: string): string {
  switch (category.toUpperCase()) {
    case "ADDED":
      return "+";
    case "REMOVED":
      return "-";
    case "MODIFIED":
      return "~";
    case "STRUCTURAL":
      return "#";
    default:
      return "•";
  }
}
