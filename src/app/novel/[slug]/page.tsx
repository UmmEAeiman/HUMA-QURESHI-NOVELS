import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { client } from "@/sanity/lib/client";
import { getNovelsByWriter, getTestimonials } from "@/lib/sanity/queries";
import { absoluteUrl, cleanDescription, SITE_NAME } from "@/lib/seo";
import { absoluteCoverForSlug, LOCAL_COVERS } from "@/lib/covers";
import { withNovelExtras } from "@/lib/novelExtras";
import { sortEpisodesInReadingOrder } from "@/lib/episodeOrder";
import { faqJsonLd } from "@/app/components/novelPage/Faqs";
import NovelPageClient from "./NovelPageClient";
import Breadcrumbs from "@/app/components/ui/Breadcrumbs";
import ReviewMarquee from "@/app/components/ReviewMarquee";

export const revalidate = 86400;

// Prerender every novel page at build time so Cloudflare serves it from
// the ISR cache instead of re-rendering in the Worker on every request
// (free-plan CPU limit caused 503s under burst traffic). New novels not
// in this list still render on demand (dynamicParams default) and then
// cache; scheduled episodes appear via the daily revalidate call.
export async function generateStaticParams() {
  try {
    const rows = await client.fetch<{ slug: string }[]>(
      `*[_type == "novelparent" && defined(slug.current) && writer->writername == "Huma Qureshi"]{ "slug": slug.current }`
    );
    return rows.filter((r) => r.slug).map((r) => ({ slug: r.slug }));
  } catch {
    return [];
  }
}

type Props = { params: Promise<{ slug: string }> };

async function getNovel(slug: string) {
  const query = `*[_type == "novelparent" && slug.current == $slug && writer->writername == "Huma Qureshi"][0]{
    _id,title,titleLocalized,tagline,slug,novelreleasedate,lastupdated,coverImageAlt,
    summary,storyIntroduction,contentFormat,fullStoryContent,
    "episodes": episodes[]->{_id,name,episodeslug,episodeteaser,episodereleasedate},
    noveldescription,shortdescription,aboutnovel,descriptionlanguage,
    characterintro,
    "mainCharacters": mainCharacters[]{_key, nameUr, nameEn, role, introductionUr, introductionEn, "imageUrl": image.asset->url, characterImageAlt},
    "sideCharacters": sideCharacters[]{_key, nameUr, nameEn, role, introductionUr, introductionEn, "imageUrl": image.asset->url, characterImageAlt},
    readerhighlightintro,"readerhighlights": readerhighlights[]{_key, title, description},
    "faqs": faqs[]{_key, question, answer},
    authorNote,authornote,authornotelang,contentwarning,importantNote,
    "banner": coalesce(bannerImage.asset->url, banner),tags,themes,pdfurl,youtubeurl,
    language,novelstatus,
    numberofpages,numberofchapters,readingtime,
    featured,
    enableonlinereading,onlinereadingintro,
    pdfAvailability,downloadInstructions,
    downloadfile{asset->{url,size,originalFilename,extension}},
    downloadtitle,downloadformat,downloadsize,externaldownloadurl,downloadbuttonlabel,
    "sneakPeeks": sneakPeeks[]{_key, "imageUrl": coalesce(image.asset->url, imageUrl), scene, sceneIsUrdu, caption, chapterReference, order},
    genre->{genrename,_id},
    additionalgenres[]->{genrename,_id},
    writer->{writername,_id,writerslug,writerbio,writerbiofull,writercardimageurl,"writerimage":writerimage.asset->url,sociallinks[]{_key,label,url}},
    "seoImage": seoImage.asset->url,noIndex,seotitle,seodescription,
    relatednovels[]->{_id,title,"banner": coalesce(bannerImage.asset->url, banner),slug,novelreleasedate,noveldescription,shortdescription,summary,seodescription,tagline,genre->{genrename},writer->{writername}},
    "comment": *[_type == "comment" && _id in ^.comment[]._ref && approved != false] | order(_createdAt asc){name,_id,comment,_createdAt}
  }`;
  const novel = await client.fetch<any>(query, { slug }, { next: { revalidate: 86400, tags: ["novels", "episodes"] } });
  return withNovelExtras(novel);
}

async function getEpisodes(id: string) {
  // Fetch every released episode on the server so the novel page's HTML
  // links to all episodes in reading order, instead of showing four and
  // hiding the rest behind a client-side "load more" fetch.
  return client.fetch<any[]>(`*[_type == "novel" && references($id) && (!defined(episodereleasedate) || episodereleasedate <= now())] | order(_createdAt asc) {name,episodeslug,_id,episodeteaser,episodereleasedate}`, { id }, { next: { revalidate: 86400, tags: ["novels", "episodes"] } });
}

async function getNovelViews(id: string) {
  const views = await client.fetch<number[]>(`*[_type == "novel" && references($id)].views`, { id }, { next: { revalidate: 86400, tags: ["novels", "episodes"] } });
  return (views || []).reduce((a: number, v: number) => a + (Number(v) || 0), 0);
}

async function getRelatedNovels(novel: any, id: string) {
  const currentGenre = novel.genre?._id || "";
  const currentWriter = novel.writer?._id || "";
  return client.fetch<any[]>(
    `*[_type == "novelparent" && _id != $id && defined(novelreleasedate) && novelreleasedate <= now() && writer->writername == "Huma Qureshi" && (genre->_id == $genre || writer->_id == $writer)][0...4] { _id, title, "banner": coalesce(bannerImage.asset->url, banner), slug, novelreleasedate, noveldescription, shortdescription, summary, seodescription, tagline, genre->{genrename}, writer->{writername} }`,
    { id, genre: currentGenre, writer: currentWriter },
    { next: { revalidate: 86400, tags: ["novels", "episodes"] } }
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const novel = await getNovel(slug);
  if (!novel) return { title: "Novel not found | Huma Qureshi Novels", robots: { index: false, follow: true } };
  const localizedTitle = novel.titleLocalized?.en || novel.titleLocalized?.ur || "";
  const localizedSummary = novel.summary?.en || novel.summary?.ur || "";
  const description =
    novel.seodescription ||
    cleanDescription(
      localizedSummary || novel.shortdescription || novel.noveldescription,
      `Read ${novel.title} by ${novel.writer?.writername || "the author"} on ${SITE_NAME}.`,
    );
  const url = absoluteUrl(`/novel/${novel.slug?.current || slug}`);
  const episodeCount = await client.fetch<number>(
    `count(*[_type == "novel" && references($id) && (!defined(episodereleasedate) || episodereleasedate <= now())])`,
    { id: novel._id }
  );
  const hasBody = Boolean(
    localizedSummary ||
      novel.storyIntroduction?.ur ||
      novel.storyIntroduction?.en ||
      (Array.isArray(novel.fullStoryContent) && novel.fullStoryContent.length > 0) ||
      novel.noveldescription ||
      novel.shortdescription ||
      novel.aboutnovel ||
      novel.tagline ||
      novel.authorNote?.ur?.length ||
      novel.authorNote?.en?.length ||
      (novel.mainCharacters && novel.mainCharacters.length > 0) ||
      (novel.sideCharacters && novel.sideCharacters.length > 0)
  );
  const isThin = !hasBody && !episodeCount;
  const socialImage = absoluteCoverForSlug(novel.slug?.current, novel.seoImage || novel.banner);
  const socialIsLocalCover = Boolean(novel.slug?.current && LOCAL_COVERS[novel.slug.current]);
  const ogTitle = localizedTitle || novel.title;
  return {
    title: novel.seotitle || `${novel.title} by ${novel.writer?.writername || "Author"}`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: ogTitle,
      description,
      url,
      siteName: SITE_NAME,
      type: "article",
      images: socialImage
        ? [{ url: socialImage, width: socialIsLocalCover ? 1000 : 1200, height: socialIsLocalCover ? 1200 : 630, alt: novel.coverImageAlt || `${novel.title} cover` }]
        : [{ url: "/icon", width: 512, height: 512, alt: SITE_NAME }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: socialImage ? [socialImage] : ["/icon"],
    },
    robots: isThin || novel.noIndex
      ? { index: false, follow: true }
      : { index: true, follow: true },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const novel = await getNovel(slug);
  if (!novel) notFound();
  const now = Date.now();
  const selectedEpisodes = Array.isArray(novel.episodes)
    ? novel.episodes.filter(
        (episode: any) =>
          episode &&
          (!episode.episodereleasedate ||
            new Date(episode.episodereleasedate).getTime() <= now),
      )
    : [];
  // Always render the complete released-episode list on the server. The
  // curated episodes array on the novel document can be partial, so fall
  // back to (or top up from) the full query whenever it is longer.
  const allEpisodes = await getEpisodes(novel._id);
  // Reading order is episode number ascending (1, 2, 3, ...), never
  // Sanity creation order, which can be scrambled.
  const episodes = sortEpisodesInReadingOrder<any>(
    allEpisodes.length > selectedEpisodes.length ? allEpisodes : selectedEpisodes,
  );
  const hasMoreEpisodes = false;
  const views = await getNovelViews(novel._id);

  // Reading time must reflect only the episodes readers can actually open.
  // For an ongoing novel the stored readingtime covers the full planned
  // story, so recompute it from the published episodes' text; it grows on
  // its own as each scheduled episode goes live and the page revalidates.
  const totalChapters = Number(novel.numberofchapters) || 0;
  const isFullyPublished =
    novel.novelstatus === "Completed" &&
    (!totalChapters || episodes.length >= totalChapters);
  if (episodes.length > 0 && !isFullyPublished) {
    const publishedBodies = await client.fetch<{ body?: string }[]>(
      `*[_type == "novel" && references($id) && (!defined(episodereleasedate) || episodereleasedate <= now())] { body }`,
      { id: novel._id },
      { next: { revalidate: 86400, tags: ["novels", "episodes"] } }
    );
    const publishedWords = (publishedBodies || []).reduce((sum, ep) => {
      const text = typeof ep?.body === "string" ? ep.body.trim() : "";
      return sum + (text ? text.split(/\s+/).length : 0);
    }, 0);
    if (publishedWords > 0) {
      const minutes = Math.max(1, Math.round(publishedWords / 200));
      const hours = Math.floor(minutes / 60);
      const rest = minutes % 60;
      const timeLabel = hours
        ? `${hours} hour${hours > 1 ? "s" : ""}${rest ? ` ${rest} minutes` : ""}`
        : `${minutes} minutes`;
      novel.readingtime = `About ${timeLabel} (${publishedWords.toLocaleString("en-US")} words in ${episodes.length} published episode${episodes.length > 1 ? "s" : ""})`;
    }
  }

  const manualRelated = novel.relatednovels || [];
  let related = manualRelated;
  if (related.length === 0 && Array.isArray(novel.relatedSlugs) && novel.relatedSlugs.length > 0) {
    related = await client.fetch<any[]>(
      `*[_type == "novelparent" && slug.current in $slugs && writer->writername == "Huma Qureshi"] { _id, title, "banner": coalesce(bannerImage.asset->url, banner), slug, novelreleasedate, noveldescription, shortdescription, summary, seodescription, tagline, genre->{genrename}, writer->{writername} }`,
      { slugs: novel.relatedSlugs },
      { next: { revalidate: 86400, tags: ["novels", "episodes"] } }
    );
    related = (related || []).map((item: any) => withNovelExtras(item));
  }
  if (related.length === 0) related = await getRelatedNovels(novel, novel._id);

  const writerId = novel.writer?._id;
  const writerNovels = writerId ? await getNovelsByWriter(writerId, 12) : [];
  const moreFromAuthor = (writerNovels || [])
    .filter((n: any) => n && n._id !== novel._id && !n.isShortStory)
    .slice(0, 4);

  const testimonials = await getTestimonials(12);

  const schema = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: novel.title,
    alternateName: novel.titleLocalized?.en || novel.titleLocalized?.ur,
    author: novel.writer?.writername ? { "@type": "Person", name: novel.writer.writername } : undefined,
    genre: novel.genre?.genrename,
    inLanguage: novel.language || "Urdu",
    numberOfPages: novel.numberofpages || undefined,
    image: absoluteCoverForSlug(novel.slug?.current, novel.banner),
    description: cleanDescription(
      novel.summary?.en || novel.summary?.ur || novel.shortdescription || novel.noveldescription,
      `Read ${novel.title} on ${SITE_NAME}.`,
    ),
    url: absoluteUrl(`/novel/${novel.slug?.current || slug}`),
  };
  const faqSchema = faqJsonLd(novel.faqs);
  return (
    <main className="flex flex-col gap-6 py-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      {faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      )}
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Novels", href: "/novel" }, { label: novel.title || "Novel" }]} />
      <NovelPageClient novel={novel} episodes={episodes} hasMore={hasMoreEpisodes} slug={slug} views={views} related={related} moreFromAuthor={moreFromAuthor} reviewsSlot={<ReviewMarquee reviews={testimonials} />} />
    </main>
  );
}
