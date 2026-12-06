import { PageHeader } from "@/shared/PageHeader";
import { EmptyState } from "@/shared/EmptyState";

export default function WorkspacesPage() {
  return (
    <div>
      <PageHeader
        title="Workspaces"
        description="Workspace management will be implemented in Phase 4."
      />
      <EmptyState
        title="No workspace selected yet"
        description="Phase 4 will add workspace listing, creation, and switching. You are signed in and your session is active."
      />
    </div>
  );
}
