import { Suspense } from "react";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <LoadingSkeleton className="h-8 w-40" />
          <LoadingSkeleton className="h-4 w-64" />
          <LoadingSkeleton className="h-10 w-full" />
          <LoadingSkeleton className="h-10 w-full" />
          <LoadingSkeleton className="h-10 w-full" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
