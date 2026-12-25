import { NextResponse } from "next/server";

// Sign-in is disabled on the public website. Return a real 404 instead of
// invoking the disabled NextAuth configuration, which returned HTTP 500 for
// /api/auth/session, /providers and /csrf.
function disabled() {
  return NextResponse.json(
    { message: "Authentication is disabled." },
    { status: 404, headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = disabled;
export const POST = disabled;
