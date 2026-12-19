import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { client } from "@/sanity/lib/client";
import { getTestimonials } from "@/lib/sanity/queries";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";
import { absoluteCoverForSlug } from "@/lib/covers";
import { sortEpisodesInReadingOrder } from "@/lib/episodeOrder";
import EpisodePageClient from "./EpisodePageClient";
import ReviewMarquee from "@/app/components/ReviewMarquee";

export const revalidate = 86400;

// Prerender every RELEASED episode at build time so Cloudflare serves it
// from the ISR cache instead of re-rendering in the Worker per request
// (free-plan CPU limit caused 503s under burst traffic). Future scheduled
// episodes are deliberately excluded here; when their release time comes
// they render on demand (dynamicParams default), the daily revalidate
// call refreshes the novel page, and the episode then caches like the rest.
export async function generateStaticParams() {
  try {
    const rows = await client.fetch<{ slug: string; episodeslug: string }[]>(
      `*[_type == "novel" && defined(episodeslug.current) && defined(novelparent->slug.current) && novelparent->writer->writername == "Huma Qureshi" && (!defined(episodereleasedate) || episodereleasedate <= now())]{ "slug": novelparent->slug.current, "episodeslug": episodeslug.current }`
    );
    return rows.filter((r) => r.slug && r.episodeslug);
  } catch {
    return [];
  }
}
type Props = { params: Promise<{ slug: string; episodeslug: string }> };

async function getEpisode(slug: string, episodeslug: string) {
  const data = await client.fetch<any>(`*[_type == "novel" && episodeslug.current == $episodeSlug && novelparent->slug.current == $slug && novelparent->writer->writername == "Huma Qureshi" && (!defined(episodereleasedate) || episodereleasedate <= now())][0]{name,episodeslug,_id,body,episodeteaser,views,novelparent->{title,titleLocalized,slug,"banner": coalesce(bannerImage.asset->url, banner),"totalEpisodes": count(*[_type == "novel" && novelparent._ref == ^._id])},genre->{genrename,_id},writer->{writername,_id},episodereleasedate,tags,"comment": *[_type == "comment" && _id in ^.comment[]._ref && approved != false] | order(_createdAt asc){name,_id,comment,_createdAt}}`, { slug, episodeSlug: episodeslug }, { next: { revalidate: 86400, tags: ["episodes", "novels"] } });
  return data;
}

type EpisodeSibling = { name: string; slug: string };

async function getEpisodeSiblings(slug: string, episodeslug: string): Promise<{ prev: EpisodeSibling | null; next: EpisodeSibling | null }> {
  const fetched = await client.fetch<{ name: string; episodeSlug: string; episodereleasedate?: string }[]>(
    `*[_type == "novel" && novelparent->slug.current == $slug && novelparent->writer->writername == "Huma Qureshi" && defined(episodeslug.current) && (!defined(episodereleasedate) || episodereleasedate <= now())] { name, "episodeSlug": episodeslug.current, episodereleasedate }`,
    { slug },
    { next: { revalidate: 86400, tags: ["episodes", "novels"] } }
  );
  // Prev/next follow episode numbers, not release or creation order.
  const episodes = sortEpisodesInReadingOrder(fetched);
  const idx = episodes.findIndex((e) => e.episodeSlug === episodeslug);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? { name: episodes[idx - 1].name, slug: episodes[idx - 1].episodeSlug } : null,
    next: idx < episodes.length - 1 ? { name: episodes[idx + 1].name, slug: episodes[idx + 1].episodeSlug } : null,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, episodeslug } = await params;
  const episode = await getEpisode(slug, episodeslug);
  if (!episode) return { title: `Episode not found | ${SITE_NAME}`, robots: { index: false, follow: true } };
  const title = `${episode.novelparent?.title} — ${episode.name}`;
  // Unique description per episode (teaser first, then opening lines of the
  // episode text) instead of one templated sentence repeated site-wide.
  const teaserText = typeof episode.episodeteaser === "string" ? episode.episodeteaser.replace(/\s+/g, " ").trim() : "";
  const bodyOpening = typeof episode.body === "string" ? episode.body.replace(/\s+/g, " ").trim().slice(0, 160) : "";
  const baseDescription =
    (teaserText.length >= 40 ? teaserText : "") ||
    (bodyOpening.length >= 40 ? bodyOpening : "") ||
    `Read ${episode.name} of ${episode.novelparent?.title} by ${episode.writer?.writername || "the author"} on ${SITE_NAME}.`;
  // Prefix the episode name so episodes that share an opening line or teaser
  // still get a unique meta description per URL.
  const description = `${episode.name} of ${episode.novelparent?.title}: ${baseDescription}`.slice(0, 160);
  const url = absoluteUrl(`/novel/${slug}/${episodeslug}`);
  const socialImage = absoluteCoverForSlug(slug, episode.novelparent?.banner);
  const socialIsLocalCover = Boolean(socialImage && socialImage.includes("/covers/"));
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: "article",
      images: socialImage
        ? [{ url: socialImage, width: socialIsLocalCover ? 1000 : 1200, height: socialIsLocalCover ? 1200 : 630, alt: `${episode.novelparent.title} cover` }]
        : [{ url: "/icon", width: 512, height: 512, alt: SITE_NAME }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: socialImage ? [socialImage] : ["/icon"],
    },
    robots: { index: true, follow: true },
  };
}

export default async function Page({ params }: Props) {
  const { slug, episodeslug } = await params;
  const episode = await getEpisode(slug, episodeslug);
  if (!episode) notFound();
  const siblings = await getEpisodeSiblings(slug, episodeslug);
  const testimonials = await getTestimonials(12);
  const schema = { "@context": "https://schema.org", "@type": "Chapter", headline: episode.name, isPartOf: { "@type": "Book", name: episode.novelparent?.title }, author: episode.writer?.writername ? { "@type": "Person", name: episode.writer.writername } : undefined, datePublished: episode.episodereleasedate, image: absoluteCoverForSlug(slug, episode.novelparent?.banner), url: absoluteUrl(`/novel/${slug}/${episodeslug}`) };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} /><EpisodePageClient episode={episode} initialComments={episode.comment || []} prevEpisode={siblings.prev} nextEpisode={siblings.next} reviewsSlot={<ReviewMarquee reviews={testimonials} />} /></>;
}
