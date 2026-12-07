import * as React from "react";
import { StatusBadge } from "@/shared/StatusBadge";
import type { VersionProcessingStatus } from "../types";

const map: Record<string, "queued" | "processing" | "completed" | "failed" | "cancelled"> = {
  PENDING: "queued",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
};

export function VersionStatusBadge({ status }: { status: VersionProcessingStatus }) {
  const mapped = map[status] ?? "queued";
  return <StatusBadge status={mapped} />;
}
