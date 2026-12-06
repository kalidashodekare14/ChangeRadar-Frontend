export type ComparisonStatus = "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED" | (string & {});

export type ComparisonRunDto = {
  id: string;
  status: ComparisonStatus;
  errorCode: string | null;
  document: { id: string; title: string };
  sourceVersion: { id: string; versionNumber: number };
  targetVersion: { id: string; versionNumber: number };
  createdBy: { id: string; name: string };
  createdAt: string;
  completedAt: string | null;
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
