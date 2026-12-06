"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { ComparisonViewer } from "@/features/comparisons/components/ComparisonViewer";

export default function ComparisonDetailPage() {
  const params = useParams<{ workspaceId: string; comparisonId: string }>();
  return <ComparisonViewer workspaceId={params.workspaceId} comparisonId={params.comparisonId} />;
}
