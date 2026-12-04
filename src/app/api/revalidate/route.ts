import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

// Sanity webhook target. Sanity sends a POST here whenever content is
// published/updated/deleted; we purge only the affected cache tags and
// paths so the site updates instantly while the 24h fallback revalidate
// keeps Cloudflare KV cache writes rare.
//
// Protected by the REVALIDATE_SECRET Worker secret, sent by Sanity as
// the `x-revalidate-secret` header. See SANITY-WEBHOOK-NOTE.md.

export const dynamic = "force-dynamic";

type WebhookBody = {
  _type?: string;
  slug?: string;
  novelSlug?: string;
  episodeSlug?: string;
  writerSlug?: string;
};

export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const provided = req.headers.get("x-revalidate-secret");
  if (!secret || !provided || provided !== secret) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as WebhookBody;
  const type = body._type ?? "";

  const tags = new Set<string>(["home", "sitemap"]);
  const paths = new Set<string>(["/", "/novel", "/sitemap.xml"]);

  if (type === "novel") {
    // An episode changed.
    tags.add("episodes");
    tags.add("novels");
    if (body.novelSlug) {
      paths.add(`/novel/${body.novelSlug}`);
      if (body.episodeSlug) paths.add(`/novel/${body.novelSlug}/${body.episodeSlug}`);
    }
  } else if (type === "novelparent") {
    tags.add("novels");
    tags.add("episodes");
    if (body.slug) paths.add(`/novel/${body.slug}`);
  } else if (type === "pdf") {
    tags.add("pdfs");
    tags.add("novels");
    if (body.slug) {
      paths.add(`/pdf/${body.slug}`);
      paths.add(`/download/${body.slug}`);
    }
  } else if (type === "writer") {
    tags.add("novels");
    if (body.slug) paths.add(`/writer/${body.slug}`);
    if (body.writerSlug) paths.add(`/writer/${body.writerSlug}`);
  } else if (type === "siteSettings") {
    tags.add("siteSettings");
  } else {
    // Unknown type (genre, category, comment, ...): purge the broad tags.
    tags.add("novels");
    tags.add("episodes");
    tags.add("pdfs");
    tags.add("siteSettings");
  }

  for (const tag of tags) revalidateTag(tag, "max");
  for (const path of paths) revalidatePath(path);

  return NextResponse.json({ ok: true, revalidatedTags: [...tags], revalidatedPaths: [...paths] });
}
