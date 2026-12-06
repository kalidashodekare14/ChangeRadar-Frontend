"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader } from "@/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";

export default function WorkspaceOverviewPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;

  return (
    <div>
      <PageHeader
        title="Workspace overview"
        description="Manage workspace settings and members. Documents and comparisons will appear here in upcoming phases."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Settings</CardTitle>
            <CardDescription>Update workspace name and AI privacy preferences.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href={`/w/${workspaceId}/settings`}>Open settings</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Members</CardTitle>
            <CardDescription>Manage roles, remove members, or leave this workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href={`/w/${workspaceId}/settings/members`}>Manage members</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
