import { NextResponse, type NextRequest } from "next/server";

/**
 * Public website middleware.
 *
 * Login/dashboard/premium are disabled and redirect home. Dynamic content
 * routes are also checked against Sanity here: with ISR/streaming, a page
 * calling notFound() could still be served as a soft-404 HTTP 200 by the
 * cache layer, with the root AdSense script in the HTML. Returning the 404
 * before rendering guarantees the status and keeps ads off error pages.
 * If Sanity cannot be reached, the request is allowed through (fail open)
 * so a Sanity outage never turns valid pages into 404s.
 */

const SANITY_PROJECT_ID = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "c03qeg7d";
const SANITY_DATASET = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
const SANITY_API_VERSION = process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2025-06-12";

const existenceCache = new Map<string, { exists: boolean; expiresAt: number }>();

function notFoundResponse() {
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, follow"><title>Page Not Found | Huma Qureshi Novels</title></head><body style="margin:0;background:#F5EFE5;color:#292824;font-family:Georgia,serif"><main style="max-width:640px;margin:12vh auto;padding:24px;text-align:center"><h1>Page Not Found</h1><p>The page you were looking for could not be found. It may have been moved or removed.</p><p><a href="/" style="color:#746044">Go to Home</a> &nbsp; <a href="/novel" style="color:#746044">Browse Novels</a></p></main></body></html>`,
    {
      status: 404,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
        "X-Robots-Tag": "noindex, follow",
      },
    },
  );
}

async function sanityExists(query: string, params: Record<string, string>): Promise<boolean | null> {
  const cacheKey = `${query}|${JSON.stringify(params)}`;
  const cached = existenceCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.exists;

  const url = new URL(
    `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}`,
  );
  url.searchParams.set("query", query);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(`$${key}`, JSON.stringify(value));
  }

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { result?: unknown };
    const exists = typeof data.result === "number" ? data.result > 0 : Boolean(data.result);
    if (existenceCache.size > 500) existenceCache.clear();
    existenceCache.set(cacheKey, {
      exists,
      expiresAt: Date.now() + (exists ? 60 * 60 * 1000 : 5 * 60 * 1000),
    });
    return exists;
  } catch {
    return null;
  }
}

async function dynamicContentExists(pathname: string): Promise<boolean | null> {
  const parts = pathname.split("/").filter(Boolean).map(decodeURIComponent);

  if (parts[0] === "novel" && parts.length === 2) {
    return sanityExists(
      `count(*[_type == "novelparent" && slug.current == $slug && writer->writername == "Huma Qureshi"])`,
      { slug: parts[1] },
    );
  }
  if (parts[0] === "novel" && parts.length === 3) {
    return sanityExists(
      `count(*[_type == "novel" && episodeslug.current == $episodeSlug && novelparent->slug.current == $slug && novelparent->writer->writername == "Huma Qureshi" && (!defined(episodereleasedate) || episodereleasedate <= now())])`,
      { slug: parts[1], episodeSlug: parts[2] },
    );
  }
  if (parts[0] === "pdf" && parts.length === 2) {
    return sanityExists(
      `count(*[_type == "pdf" && slug.current == $slug && writer->writername == "Huma Qureshi"])`,
      { slug: parts[1] },
    );
  }
  if (parts[0] === "download" && parts.length === 2) {
    return sanityExists(
      `count(*[_type in ["pdf", "novelparent"] && slug.current == $slug && writer->writername == "Huma Qureshi"])`,
      { slug: parts[1] },
    );
  }
  if (parts[0] === "writer" && parts.length === 2) {
    return sanityExists(
      `count(*[_type == "writer" && writerslug.current == $slug])`,
      { slug: parts[1] },
    );
  }
  return null;
}

export default async function proxy(req: NextRequest) {
  const { nextUrl } = req;

  const isRestrictedRoute =
    nextUrl.pathname.startsWith("/login") ||
    nextUrl.pathname.startsWith("/checkout") ||
    nextUrl.pathname.startsWith("/dashboard") ||
    nextUrl.pathname.startsWith("/premium");

  if (isRestrictedRoute) {
    return NextResponse.redirect(new URL("/", nextUrl.origin));
  }

  if (/^\/novel\/[^/]+\/[^/]+$/.test(nextUrl.pathname) && nextUrl.searchParams.has("page")) {
    const clean = new URL(nextUrl.pathname, nextUrl.origin);
    return NextResponse.redirect(clean, 308);
  }

  const exists = await dynamicContentExists(nextUrl.pathname);
  if (exists === false) return notFoundResponse();

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|studio(?:/.*)?).*)",
  ],
};
