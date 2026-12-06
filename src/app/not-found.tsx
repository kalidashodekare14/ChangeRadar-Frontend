import Link from "next/link";
import { EmptyState } from "@/shared/EmptyState";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <EmptyState
          title="Page not found"
          description="The page you are looking for does not exist."
          action={
            <Link
              href="/"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
            >
              Go home
            </Link>
          }
        />
      </div>
    </div>
  );
}