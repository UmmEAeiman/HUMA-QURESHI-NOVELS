import { NextResponse, type NextRequest } from "next/server";

/**
 * Middleware for authentication routes
 *
 * Current setup:
 * - Simple public website (no login/dashboard/premium)
 * - /login, /checkout, /dashboard, /premium all redirect to homepage
 *
 * This used to be wrapped in next-auth's auth() helper, but sign-in is
 * disabled (authorize() is commented out in src/auth.ts), so no session
 * can ever exist and the wrapper changed nothing observable. A plain
 * middleware keeps the exact same redirects while keeping next-auth out
 * of the middleware bundle (Cloudflare Workers Free size limit).
 */
export default function proxy(req: NextRequest) {
  const { nextUrl } = req;

  // Redirect all auth/premium routes to homepage (simple public website)
  const isRestrictedRoute =
    nextUrl.pathname.startsWith("/login") ||
    nextUrl.pathname.startsWith("/checkout") ||
    nextUrl.pathname.startsWith("/dashboard") ||
    nextUrl.pathname.startsWith("/premium");

  if (isRestrictedRoute) {
    return NextResponse.redirect(new URL("/", nextUrl.origin));
  }

  // Episodes now render their full text on one page. Old ?page=N chunk URLs
  // redirect to the canonical episode URL so no duplicate query-param
  // versions of the same episode stay crawlable.
  if (/^\/novel\/[^/]+\/[^/]+$/.test(nextUrl.pathname) && nextUrl.searchParams.has("page")) {
    const clean = new URL(nextUrl.pathname, nextUrl.origin);
    return NextResponse.redirect(clean, 308);
  }

  // Default - allow access
  return NextResponse.next();
}

// Routes to protect
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - /studio (Sanity Studio, removed from this deploy; see STUDIO-NOTE.md)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|studio(?:/.*)?).*)",
  ],
};
