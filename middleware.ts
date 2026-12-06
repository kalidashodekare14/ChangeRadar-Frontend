import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Preliminary route protection is implemented in later phases (see docs/ARCHITECTURE.md).
// This stub exists because Next.js 15 uses middleware.ts.
export function middleware(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [],
};
