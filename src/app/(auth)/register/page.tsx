import { Suspense } from "react";
import { RegisterForm } from "@/features/auth/components/RegisterForm";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <LoadingSkeleton className="h-8 w-44" />
          <LoadingSkeleton className="h-4 w-64" />
          <LoadingSkeleton className="h-10 w-full" />
          <LoadingSkeleton className="h-10 w-full" />
          <LoadingSkeleton className="h-10 w-full" />
          <LoadingSkeleton className="h-10 w-full" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
