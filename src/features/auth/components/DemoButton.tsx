"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/ui/button";
import { useDemoMutation } from "@/features/auth/api";
import { getApiErrorMessage, isApiError } from "@/lib/api";

type DemoButtonProps = {
  className?: string;
  variant?: "default" | "outline" | "secondary";
};

export function DemoButton({ className, variant = "outline" }: DemoButtonProps) {
  const router = useRouter();
  const [demo, { isLoading }] = useDemoMutation();

  if (process.env.NEXT_PUBLIC_DEMO_ENABLED !== "true") {
    return null;
  }

  const onDemo = async () => {
    try {
      const result = await demo().unwrap();
      toast.success("Demo workspace ready");
      router.replace(`/w/${result.workspaceId}/comparisons/${result.comparisonId}`);
    } catch (error) {
      if (isApiError(error)) {
        if (error.statusCode === 404 || (error.statusCode === 403 && error.errorCode !== "CSRF_INVALID")) {
          toast.error(error.message || "Demo mode is not available.");
          return;
        }
        if (error.statusCode === 429) {
          toast.error(error.message || "Demo is temporarily unavailable. Please try again later.");
          return;
        }
      }
      toast.error(getApiErrorMessage(error, "Could not start the demo. Please try again."));
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      className={className}
      onClick={() => void onDemo()}
      disabled={isLoading}
      aria-busy={isLoading}
    >
      {isLoading ? "Starting demo..." : "Try demo"}
    </Button>
  );
}
