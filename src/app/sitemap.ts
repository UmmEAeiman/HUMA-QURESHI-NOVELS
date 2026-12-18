import type { MetadataRoute } from "next";
import { client } from "@/sanity/lib/client";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 86400;

async function getUrls() {
  // Two smaller queries instead of one large combined query.
  const core = await client.fetch<{
    novels: { slug: { current: string }; _updatedAt?: string }[];
    pdfs: { slug: { current: string }; _updatedAt?: string }[];
    writers: { slug: string; _updatedAt?: string }[];
  }>(
    `{
      "novels": *[_type == "novelparent" && defined(slug.current) && writer->writername == "Huma Qureshi" && !coalesce(noIndex, false) && (!defined(novelreleasedate) || novelreleasedate <= now())] { slug, _updatedAt },
      "pdfs": *[_type == "pdf" && defined(slug.current) && writer->writername == "Huma Qureshi" && !(slug.current in ["qurban-complete-pdf-novel-by-huma-qureshi", "rebellious-love-complete-pdf-novel", "mohabbat-bazi-e-aakhir-updated-version-complete-pdf-link"])] { slug, _updatedAt },
      "writers": *[_type == "writer" && defined(writerslug.current) && (count(*[_type == "novelparent" && references(^._id)]) > 0 || count(*[_type == "pdf" && references(^._id)]) > 0)] { "slug": writerslug.current, _updatedAt }
    }`,
    {},
    { next: { revalidate: 86400, tags: ["sitemap"] } },
  );
  const rest = await client.fetch<{
    episodes: { novelSlug: string; episodeSlug: string; _updatedAt?: string }[];
    downloadables: { slug: string }[];
  }>(
    `{
      "episodes": *[_type == "novel" && defined(episodeslug.current) && novelparent->slug.current != null && novelparent->writer->writername == "Huma Qureshi" && !coalesce(novelparent->noIndex, false) && (!defined(episodereleasedate) || episodereleasedate <= now())] { "novelSlug": novelparent->slug.current, "episodeSlug": episodeslug.current, _updatedAt },
      "downloadables": *[(_type == "novelparent" || _type == "pdf") && defined(slug.current) && writer->writername == "Huma Qureshi" && !coalesce(noIndex, false) && (defined(downloadfile.asset) || defined(externaldownloadurl) || (defined(pdfurl) && string::startsWith(pdfurl, "http"))) && coalesce(pdfAvailability, "available") != "unavailable"] { "slug": slug.current }
    }`,
    {},
    { next: { revalidate: 86400, tags: ["sitemap"] } },
  );
  const data = { ...core, ...rest };

  const staticPages = ["", "/about", "/contact", "/privacypolicy", "/terms", "/novel"];
  const urls: MetadataRoute.Sitemap = staticPages.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: path === "" ? "daily" : "monthly",
    priority: path === "" ? 1 : 0.6,
  }));

  for (const novel of data?.novels || []) {
    urls.push({ url: `${SITE_URL}/novel/${novel.slug.current}`, lastModified: novel._updatedAt, changeFrequency: "weekly", priority: 0.8 });
  }
  for (const pdf of data?.pdfs || []) {
    urls.push({ url: `${SITE_URL}/pdf/${pdf.slug.current}`, lastModified: pdf._updatedAt, changeFrequency: "weekly", priority: 0.8 });
  }
  for (const ep of data?.episodes || []) {
    urls.push({ url: `${SITE_URL}/novel/${ep.novelSlug}/${ep.episodeSlug}`, lastModified: ep._updatedAt, changeFrequency: "daily", priority: 0.7 });
  }
  for (const writer of data?.writers || []) {
    urls.push({ url: `${SITE_URL}/writer/${writer.slug}`, lastModified: writer._updatedAt, changeFrequency: "monthly", priority: 0.7 });
  }
  // Download pages are deliberately excluded: they are noindex utility
  // pages that duplicate the matching novel/PDF page summary, so listing
  // them here would only add near-duplicate thin URLs for crawlers.

  return urls;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    return await getUrls();
  } catch {
    // Never serve an empty sitemap: fall back to the static pages so
    // crawlers always have entry points even if Sanity is unreachable.
    const staticPages = ["", "/about", "/contact", "/privacypolicy", "/terms", "/novel"];
    return staticPages.map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: path === "" ? "daily" : "monthly",
      priority: path === "" ? 1 : 0.6,
    }));
  }
}
