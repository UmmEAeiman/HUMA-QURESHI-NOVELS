import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import Novel from "./components/Cards/Novel";
import PDF from "./components/Cards/PDF";
import AuthorHero from "./components/AuthorHero";
import UpcomingProjects from "./components/UpcomingProjects";
import AboutAuthor from "./components/AboutAuthor";
import Button from "./components/ui/Button";
import Container from "./components/ui/Container";
import SectionHeading from "./components/ui/SectionHeading";
import { client } from "@/sanity/lib/client";
import { getSiteSummary, getSiteSettings } from "@/lib/sanity/siteSettings";
import { formatSafeDate, resolveSummary, SITE_URL } from "@/lib/seo";
import { coverForSlug, heroForSlug } from "@/lib/covers";
import { withNovelExtras } from "@/lib/novelExtras";
import { withPdfExtras } from "@/lib/pdfExtras";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: { absolute: "Huma Qureshi Novels | Read Original Urdu Novels Online Free" },
  description:
    "Read original Urdu novels, episodic stories and complete PDF books by Huma Qureshi - free online, or download the PDF to read offline.",
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    siteName: "Huma Qureshi Novels",
    url: SITE_URL,
    title: "Huma Qureshi Novels | Read Original Urdu Novels Online Free",
    description:
      "Read original Urdu novels, episodic stories and complete PDF books by Huma Qureshi - free online, or download the PDF to read offline.",
    images: [{ url: "/icon.png", width: 512, height: 512, alt: "Huma Qureshi Novels" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Huma Qureshi Novels | Read Original Urdu Novels Online Free",
    description:
      "Read original Urdu novels, episodic stories and complete PDF books by Huma Qureshi - free online, or download the PDF to read offline.",
    images: ["/icon.png"],
  },
};

async function getHomeContent() {
  // Split into smaller queries (and bounded lists) instead of one large
  // GROQ request: smaller responses are faster and more reliable.
  const novelFields = `_id, title, "banner": coalesce(bannerImage.asset->url, banner), slug, novelreleasedate, novelstatus, isShortStory, noveldescription, shortdescription, summary, seodescription, tagline, "episodeCount": count(*[_type == "novel" && references(^._id) && (!defined(episodereleasedate) || episodereleasedate <= now())]), genre->{genrename}, writer->{writername}`;
  // Sequential on purpose: gentler on the Sanity CDN and more reliable
  // than six parallel requests; ISR caches the result for 5 minutes.
  const featuredNovels = await client.fetch<any[]>(
    `*[_type == "novelparent" && defined(novelreleasedate) && novelreleasedate <= now() && writer->writername == "Huma Qureshi" && featured == true] | order(novelreleasedate desc)[0...4] { ${novelFields}, "views": *[_type == "novel" && references(^._id)].views }`,
    {},
    { next: { revalidate: 86400, tags: ["home", "novels", "episodes"] } },
  );
  const popularNovels = await client.fetch<any[]>(
    `*[_type == "novelparent" && defined(novelreleasedate) && novelreleasedate <= now() && writer->writername == "Huma Qureshi"] | order(novelreleasedate desc)[0...24] { ${novelFields}, "views": *[_type == "novel" && references(^._id)].views }`,
    {},
    { next: { revalidate: 86400, tags: ["home", "novels", "episodes"] } },
  );
  const latestNovels = await client.fetch<any[]>(
    `*[_type == "novelparent" && defined(novelreleasedate) && novelreleasedate <= now() && writer->writername == "Huma Qureshi"] | order(novelreleasedate desc)[0...8] { ${novelFields} }`,
    {},
    { next: { revalidate: 86400, tags: ["home", "novels", "episodes"] } },
  );
  const latestPdfs = await client.fetch<any[]>(
    `*[_type == "pdf" && defined(pdfreleasedate) && pdfreleasedate <= now() && writer->writername == "Huma Qureshi" && !(slug.current in ["qurban-complete-pdf-novel-by-huma-qureshi", "rebellious-love-complete-pdf-novel", "mohabbat-bazi-e-aakhir-updated-version-complete-pdf-link"])] | order(pdfreleasedate desc)[0...4] { _id, title, "banner": coalesce(bannerImage.asset->url, banner), slug, pdfreleasedate, pdfdescription, pdfshortdescription, seodescription, tagline, downloadformat, downloadsize, pdfnumberofpages, genre->{genrename}, writer->{writername} }`,
    {},
    { next: { revalidate: 86400, tags: ["home", "novels", "episodes"] } },
  );
  const latestEpisodes = await client.fetch<any[]>(
    `*[_type == "novel" && defined(episodeslug.current) && defined(episodereleasedate) && episodereleasedate <= now() && novelparent->writer->writername == "Huma Qureshi"] | order(episodereleasedate desc)[0...80] { _id, name, episodereleasedate, "episodeSlug": episodeslug.current, "novelSlug": novelparent->slug.current, "novelTitle": novelparent->title, "novelBanner": coalesce(novelparent->bannerImage.asset->url, novelparent->banner), "novelGenre": novelparent->genre->genrename }`,
    {},
    { next: { revalidate: 86400, tags: ["home", "novels", "episodes"] } },
  );
  const upcomingProjects = await client.fetch<any[]>(
    `*[_type == "upcomingProject"] | order(order asc, _createdAt desc) { _id, title, teaser, teaserUrdu, releaseNote, "cover": coverImage.asset->url, "coverAlt": coverImage.alt, genre->{genrename} }`,
    {},
    { next: { revalidate: 86400, tags: ["home", "novels", "episodes"] } },
  );
  const data = { featuredNovels, popularNovels, latestNovels, latestPdfs, latestEpisodes, upcomingProjects };

  const sum = (v: any) =>
    Array.isArray(v) ? v.reduce((a: number, x: number) => a + (Number(x) || 0), 0) : Number(v) || 0;
  const enrich = (list: any[]) =>
    (list || []).map((n: any) => {
      const merged = withNovelExtras(n);
      return {
        ...merged,
        totalViews: sum(n.views),
        summary: resolveSummary(merged),
      };
    });
  const enrichPdfs = (list: any[]) =>
    (list || []).map((n: any) => {
      const merged = withPdfExtras(n);
      return {
        ...merged,
        totalViews: sum(n.views),
        summary: resolveSummary(merged),
      };
    });

  // Latest Episodes: one entry per novel (newest episode), so the list spans
  // several stories instead of showing eight chapters of the same novel.
  const seenNovels = new Set<string>();
  const distinctEpisodes = (data.latestEpisodes || []).filter((ep: any) => {
    const key = ep.novelSlug || ep.novelTitle;
    if (!key || seenNovels.has(key)) return false;
    seenNovels.add(key);
    return true;
  });

  return {
    featuredFromFlag: enrich(data.featuredNovels),
    popularNovels: enrich(data.popularNovels),
    latestNovels: enrich(data.latestNovels),
    latestPdfs: enrichPdfs(data.latestPdfs),
    latestEpisodes: distinctEpisodes.slice(0, 5).map((ep: any) => ({
      ...ep,
      novelBanner: coverForSlug(ep.novelSlug, ep.novelBanner),
    })),
    upcomingProjects: (data.upcomingProjects || []).map((p: any) => ({
      id: p._id,
      title: p.title || "",
      cover: p.cover || "",
      coverAlt: p.coverAlt || "",
      genre: p.genre?.genrename || "",
      teaser: p.teaser || "",
      teaserUrdu: p.teaserUrdu || "",
      releaseNote: p.releaseNote || "",
    })),
  };
}

function date(value: string) {
  return formatSafeDate(value);
}

export default async function HomePage() {
  const data = await getHomeContent();
  const summary = await getSiteSummary();
  const settings = await getSiteSettings();

  const latestNovels = (data.latestNovels || []).map((x: any) => ({ ...x, type: "novel" }));
  const latestPdfs = (data.latestPdfs || []).map((x: any) => ({ ...x, type: "pdf" }));

  // Featured: prefer curated "featured" flag; otherwise fall back to the most
  // viewed published novels. Never label every book as featured.
  const featuredRanked =
    data.featuredFromFlag.length > 0
      ? data.featuredFromFlag
      : [...data.popularNovels]
          .sort((a: any, b: any) => (b.totalViews || 0) - (a.totalViews || 0))
          .slice(0, 9);

  // Hero slider: showcase up to 4 real published books (title + cover + synopsis).
  // These ids are then excluded from the sections below so no cover repeats
  // (constitution §12.7 / §3). No fabricated featured/popularity claims are made.
  const heroSlides = featuredRanked.slice(0, 4).map((n: any) => {
    const slug = n.slug?.current || "";
    return {
      id: n._id,
      title: n.title || "",
      slug,
      banner: heroForSlug(slug, n.banner) || n.banner || "",
      cover: coverForSlug(slug, n.banner),
      genre: n.genre?.genrename || "",
      summary: n.summary || "",
    };
  });
  const heroIds = new Set(heroSlides.map((s: any) => s.id));

  const featuredNovels = featuredRanked
    .filter((x: any) => !heroIds.has(x._id))
    .slice(0, 4);
  const featuredIds = new Set(
    heroSlides.map((s: any) => s.id).concat(featuredNovels.map((x: any) => x._id))
  );

  // Latest uploads: genuinely recent published items, excluding those already
  // shown as featured (only overlap if there is not enough distinct content).
  const latestAll = [...latestNovels, ...latestPdfs].sort(
    (a: any, b: any) =>
      new Date(b.novelreleasedate || b.pdfreleasedate || 0).getTime() -
      new Date(a.novelreleasedate || a.pdfreleasedate || 0).getTime()
  );
  const distinctLatest = latestAll.filter((item: any) => !featuredIds.has(item._id));
  const latest = (distinctLatest.length >= 4 ? distinctLatest : latestAll).slice(0, 6);

  const stats = await client.fetch<{ novels: number; pdfs: number; genres: number }>(
    `{
      "novels": count(*[_type == "novelparent" && defined(novelreleasedate) && novelreleasedate <= now() && writer->writername == "Huma Qureshi"]),
      "pdfs": count(*[_type == "pdf" && defined(pdfreleasedate) && pdfreleasedate <= now() && writer->writername == "Huma Qureshi" && !(slug.current in ["qurban-complete-pdf-novel-by-huma-qureshi", "rebellious-love-complete-pdf-novel", "mohabbat-bazi-e-aakhir-updated-version-complete-pdf-link"])]),
      "genres": count(*[_type == "genre" && count(*[((_type == "novelparent" && (!defined(novelreleasedate) || novelreleasedate <= now())) || (_type == "pdf" && (!defined(pdfreleasedate) || pdfreleasedate <= now()) && !(slug.current in ["qurban-complete-pdf-novel-by-huma-qureshi", "rebellious-love-complete-pdf-novel", "mohabbat-bazi-e-aakhir-updated-version-complete-pdf-link"]))) && writer->writername == "Huma Qureshi" && references(^._id)]) > 0])
    }`
  );

  return (
    <main className="flex flex-col">
      {/* HERO — premium author slider (Zeela-style composition, own branding) */}
      <AuthorHero slides={heroSlides} stats={stats} />

      {/* WEBSITE SUMMARY — author/website intro with portrait imagery */}
      {(summary.title || summary.text || summary.images.length > 0) && (
        <section id="summary" className="border-y border-line bg-cream py-14">
          <Container size="wide">
            <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
              <div className="flex flex-col gap-5">
                {summary.eyebrow && (
                  <span className="ui-eyebrow">{summary.eyebrow}</span>
                )}
                {summary.title && (
                  <h2 className="heading-stylish text-balance text-3xl font-extrabold leading-tight text-brand sm:text-4xl">
                    {summary.title}
                  </h2>
                )}
                {summary.text && (
                  <div className="flex flex-col gap-3 text-[15px] leading-relaxed text-muted">
                    {summary.text
                      .split(/\n{2,}|\r?\n/)
                      .map((p) => p.trim())
                      .filter(Boolean)
                      .map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                  </div>
                )}
                {summary.titleUrdu && (
                  <h3
                    className="font-urdu text-2xl leading-[2] text-brand"
                    dir="rtl"
                    lang="ur"
                  >
                    {summary.titleUrdu}
                  </h3>
                )}
                {summary.textUrdu && (
                  <p
                    className="font-urdu text-lg leading-[2.2] text-muted"
                    dir="rtl"
                    lang="ur"
                  >
                    {summary.textUrdu}
                  </p>
                )}
                <div className="pt-1">
                  <Button href="/novel" variant="primary">
                    Explore My Novels &rarr;
                  </Button>
                </div>
              </div>

              {summary.images.length > 0 && (
                <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-2 lg:gap-6">
                  {summary.images.slice(0, 2).map((img, i) => (
                    <figure
                      key={i}
                      className="group relative overflow-hidden rounded-3xl border border-line bg-cream-soft shadow-[0_18px_40px_-24px_rgba(41,40,36,0.55)]"
                    >
                      <div className="relative aspect-[4/5] w-full">
                        <Image
                          src={img.url}
                          alt={img.alt || summary.title || "Huma Qureshi Urdu fiction"}
                          fill
                          sizes="(max-width: 1024px) 50vw, (max-width: 1280px) 38vw, 560px"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-deep/70 via-transparent to-transparent"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-gold/0 transition-all duration-500 group-hover:ring-gold/40"
                      />
                    </figure>
                  ))}
                </div>
              )}
            </div>
          </Container>
        </section>
      )}

      {/* WELCOME: website identity in Urdu for readers and search */}
      <section id="welcome" className="py-12">
        <Container size="wide">
          <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-4 text-center">
            <span className="ui-eyebrow">Welcome to Huma Qureshi Novels</span>
            <h2 className="heading-stylish text-balance text-3xl font-extrabold leading-tight text-brand sm:text-4xl">
              Original Urdu Novels by Huma Qureshi
            </h2>
            <p className="font-urdu text-lg leading-[2.2] text-muted" dir="rtl" lang="ur">
              ہما قریشی ناولز میں خوش آمدید۔ یہ میری اپنی ویب سائٹ ہے جہاں آپ میرے لکھے ہوئے اصل اردو ناول، قسط وار کہانیاں اور مکمل مختصر کہانیاں مفت پڑھ سکتے ہیں۔ یہاں محبت، نکاح، خاندانی رشتوں، قربانی، معافی اور دل کو چھو لینے والے جذبات کی کہانیاں ملیں گی۔ ہر ناول کے تمام حصے ترتیب سے موجود ہیں تاکہ آپ پہلی قسط سے آخری قسط تک بغیر رکے پڑھ سکیں۔ اگر آپ کو جذباتی رومانوی کہانیاں پسند ہیں تو کسی بھی ناول سے آغاز کریں اور کہانی کے ساتھ جڑ جائیں۔ نئی قسطیں اور نئی کہانیاں یہاں باقاعدگی سے آتی رہتی ہیں، اس لیے پڑھنے کے لیے واپس آتے رہیں۔
            </p>
          </div>
        </Container>
      </section>

      {/* READER GUIDE: help new readers pick a novel by mood */}
      <section id="reader-guide" className="border-y border-line bg-cream py-12">
        <Container size="wide">
          <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-4 text-center">
            <span className="ui-eyebrow">New Reader Guide</span>
            <h2 className="heading-stylish text-balance text-3xl font-extrabold leading-tight text-brand sm:text-4xl">
              Which Novel Should You Read First?
            </h2>
            <p className="font-urdu text-lg leading-[2.2] text-muted" dir="rtl" lang="ur">
              اگر آپ یہاں نئے ہیں تو اپنے موڈ کے حساب سے ناول چنیں۔ سسپنس چاہیے تو تھرلر پڑھیں، دل ہلکا کرنا ہے تو نرم رومانوی کہانی چنیں، اور اگر ایک ہی نشست میں مکمل کہانی ختم کرنی ہے تو مختصر کہانی سے آغاز کریں۔
            </p>
            <p className="text-[15px] leading-relaxed text-muted">
              New here? Pick a story by your mood. Every novel below is written by Huma Qureshi and free to read online, episode by episode.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                mood: "Suspense and Thriller",
                urdu: "سسپنس اور تھرلر کے شوقین قارئین کے لیے",
                novels: [
                  { title: "Mohabbat Bazi-e-Aakhir", slug: "mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading" },
                  { title: "Mehkti Hayat", slug: "mehkti-hayat-short-story" },
                ],
              },
              {
                mood: "Fantasy and Magic",
                urdu: "جادو اور طلسم کی دنیا پسند کرنے والوں کے لیے",
                novels: [
                  { title: "Rooh-e-Tilismat", slug: "rooh-e-tilismat-complete-urdu-novel" },
                ],
              },
              {
                mood: "Revenge and Forced Nikah",
                urdu: "انتقام اور زبردستی نکاح کی جذباتی کہانیاں",
                novels: [
                  { title: "Inteqam Hai Mohabbat", slug: "inteqam-hai-mohabbat-complete-urdu-novel" },
                  { title: "Haraa Junoon", slug: "haraa-junoon-long-episodic-novel" },
                ],
              },
              {
                mood: "Complete Short Stories",
                urdu: "ایک ہی نشست میں مکمل کہانی پڑھنے کے لیے",
                novels: [
                  { title: "Ghayal", slug: "ghayal-episodc-novel" },
                  { title: "Meray Pass Tum Ho", slug: "meray-pass-tum-ho-short-story" },
                  { title: "Mera Name Mohabbat", slug: "mera-name-mohabbat-short-story" },
                ],
              },
              {
                mood: "Long Family Sagas",
                urdu: "لمبی خاندانی کہانیوں کے شوقین قارئین کے لیے",
                novels: [
                  { title: "Dhoop Chaoon Sa Harjai", slug: "dhoop-chaoon-sa-harjai-complete-urdu-novel-pdf" },
                  { title: "Do Pal Ko Thera Ishq Ka Karwan", slug: "do-pal-ko-thera-ishq-ka-karwan-e-book-special-novel" },
                ],
              },
              {
                mood: "Soft Romance",
                urdu: "نرم اور دل کو چھو لینے والی محبت کی کہانیاں",
                novels: [
                  { title: "Bheegi Si Hawa Ho Tum", slug: "bheegi-si-hawa-ho-tum-qurban-online-reading" },
                  { title: "Rebellious Love", slug: "rebellious-love-episodic-novel" },
                ],
              },
            ].map((group) => (
              <article
                key={group.mood}
                className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-6 shadow-[0_2px_12px_rgba(41,40,36,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-gold/50"
              >
                <h3 className="font-display text-lg font-extrabold leading-snug text-brand">
                  {group.mood}
                </h3>
                <p className="font-urdu text-base leading-[2] text-muted" dir="rtl" lang="ur">
                  {group.urdu}
                </p>
                <ul className="mt-auto flex flex-col gap-2 border-t border-line pt-3">
                  {group.novels.map((novel) => (
                    <li key={novel.slug}>
                      <Link
                        href={`/novel/${novel.slug}`}
                        className="text-sm font-bold text-gold-dark underline-offset-4 hover:underline"
                      >
                        {novel.title} &rarr;
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* FEATURED NOVELS */}
      {featuredNovels.length > 0 && (
        <section id="featured" className="py-12">
          <Container size="wide">
            <SectionHeading eyebrow="Featured" title="Featured Novels" />
            <div className="mt-8 flex flex-wrap gap-5 justify-center lg:justify-start">
              {featuredNovels.map((item: any) => (
                <Novel
                  key={item._id}
                  date={date(item.novelreleasedate)}
                  href={item.slug?.current || ""}
                  cardBanner={item.banner || ""}
                  novelName={item.title}
                  writer={item.writer?.writername || ""}
                  genre={item.genre?.genrename || ""}
                  summary={item.summary}
                  status={item.novelstatus || ""}
                  episodes={item.episodeCount}
                />
              ))}
            </div>
            <div className="mt-8 flex justify-center lg:justify-start">
              <Button href="/novel" variant="primary">View All Novels &rarr;</Button>
            </div>
          </Container>
        </section>
      )}

      {/* LATEST UPLOADS */}
      {latest.length > 0 && (
        <section id="latest" className="py-12">
          <Container size="wide">
            <SectionHeading eyebrow="Just Added" title="Latest Uploads" />
            <div className="mt-8 flex flex-wrap gap-5 justify-center lg:justify-start">
              {latest.map((item: any) =>
                item.type === "pdf" ? (
                  <PDF
                    key={item._id}
                    date={date(item.pdfreleasedate)}
                    href={item.slug?.current || ""}
                    cardBanner={item.banner || ""}
                    novelName={item.title}
                    writer={item.writer?.writername || ""}
                    genre={item.genre?.genrename || ""}
                    summary={item.summary}
                    format={item.downloadformat || ""}
                    size={item.downloadsize || ""}
                    pages={item.pdfnumberofpages}
                  />
                ) : (
                  <Novel
                    key={item._id}
                    date={date(item.novelreleasedate)}
                    href={item.slug?.current || ""}
                    cardBanner={item.banner || ""}
                    novelName={item.title}
                    writer={item.writer?.writername || ""}
                    genre={item.genre?.genrename || ""}
                    summary={item.summary}
                    status={item.novelstatus || ""}
                    episodes={item.episodeCount}
                  />
                )
              )}
            </div>
          </Container>
        </section>
      )}

      {/* LATEST EPISODES */}
      {data.latestEpisodes.length > 0 && (
        <section id="episodes" className="py-12">
          <Container size="wide">
            <SectionHeading eyebrow="Just Added" title="Latest Episodes" />
            <div className="mt-8 flex flex-wrap gap-5 justify-center lg:justify-start">
              {data.latestEpisodes.map((ep: any) => (
                <article
                  key={ep._id}
                  className="group relative flex w-full max-w-[260px] flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_2px_12px_rgba(41,40,36,0.06)] transition-all duration-300 hover:-translate-y-1.5 hover:border-gold/50 hover:shadow-[0_22px_44px_-22px_rgba(164,135,80,0.6)] active:scale-[0.99]"
                >
                  <Link
                    href={`/novel/${ep.novelSlug}/${ep.episodeSlug}`}
                    aria-label={`Read ${ep.name || ep.novelTitle} episode`}
                    className="absolute inset-0 z-10 rounded-3xl"
                  />

                  {ep.novelBanner ? (
                    <div className="relative aspect-[5/6] w-full overflow-hidden">
                      <Image
                        src={ep.novelBanner}
                        alt={`${ep.novelTitle} cover`}
                        fill
                        sizes="(max-width: 640px) 90vw, 260px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-brand-deep/85 via-brand-deep/5 to-transparent"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent"
                      />
                      <span className="absolute left-3 top-3 rounded-full border border-gold/30 bg-brand-deep/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-gold backdrop-blur-sm">
                        Episode
                      </span>
                      {ep.episodereleasedate && (
                        <span className="absolute right-3 top-3 rounded-full border border-gold/30 bg-brand-deep/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-gold backdrop-blur-sm">
                          {date(ep.episodereleasedate)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="hero-pattern relative flex aspect-[5/6] w-full items-center justify-center overflow-hidden bg-brand-deep"
                    >
                      <span className="font-display text-4xl font-extrabold text-gold/70">
                        {(ep.name || ep.novelTitle).trim().charAt(0).toUpperCase() || "E"}
                      </span>
                      <span className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent" />
                    </div>
                  )}

                  <div className="flex flex-1 flex-col gap-3 px-4 pb-4 pt-3.5">
                    {!ep.novelBanner && ep.episodereleasedate && (
                      <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">
                        {date(ep.episodereleasedate)}
                      </span>
                    )}

                    <h3 className="line-clamp-2 font-display text-lg font-extrabold leading-snug text-balance text-brand transition-colors duration-300 group-hover:text-gold-dark">
                      {ep.name || ep.novelTitle}
                    </h3>

                    {ep.novelTitle && (
                      <p className="line-clamp-1 text-xs font-semibold text-muted">
                        From {ep.novelTitle}
                      </p>
                    )}

                    <dl className="mt-auto flex flex-col gap-1.5 border-t border-line pt-2.5">
                      <div className="flex items-baseline gap-2">
                        <dt className="shrink-0 text-[10px] font-bold uppercase tracking-[0.14em] text-gold-dark">
                          Novel
                        </dt>
                        <span aria-hidden="true" className="h-px min-w-3 flex-1 bg-line" />
                        <dd className="max-w-[62%] truncate text-right text-xs font-semibold text-brand">
                          {ep.novelTitle}
                        </dd>
                      </div>
                      {ep.novelGenre && (
                        <div className="flex items-baseline gap-2">
                          <dt className="shrink-0 text-[10px] font-bold uppercase tracking-[0.14em] text-gold-dark">
                            Genre
                          </dt>
                          <span aria-hidden="true" className="h-px min-w-3 flex-1 bg-line" />
                          <dd className="max-w-[62%] truncate text-right text-xs font-semibold text-brand">
                            {ep.novelGenre}
                          </dd>
                        </div>
                      )}
                    </dl>

                    <div className="flex items-center justify-between gap-2 pt-2">
                      <span className="rounded-full bg-brand px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-white transition-all duration-300 group-hover:bg-brand-dark">
                        Read Episode
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-muted transition-all duration-300 group-hover:border-gold group-hover:bg-gold group-hover:text-brand-deep"
                      >
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* UPCOMING PROJECTS */}
      {data.upcomingProjects.length > 0 && (
        <section id="upcoming" className="py-12">
          <Container size="wide">
            <SectionHeading
              eyebrow="Upcoming Novels"
              title="Upcoming Projects"
              subtitle="A preview of what Huma Qureshi is working on next."
            />
            <div className="mt-8">
              <UpcomingProjects projects={data.upcomingProjects} />
            </div>
          </Container>
        </section>
      )}

      {/* ABOUT THE AUTHOR */}
      <section id="about-author" className="py-12">
        <Container size="wide">
          <AboutAuthor image={settings.authorImage} />
        </Container>
      </section>

      {/* EXPLORE BY GENRE */}
      {stats?.genres ? (
        <GenreSection />
      ) : null}
    </main>
  );
}

async function GenreSection() {
  const genreCardsAll = await client.fetch<any[]>(
    `*[_type == "genre"] | order(genrename asc) { genrename, genreslug, genrecardimageurl, "count": count(*[((_type == "novelparent" && (!defined(novelreleasedate) || novelreleasedate <= now())) || (_type == "pdf" && (!defined(pdfreleasedate) || pdfreleasedate <= now()) && !(slug.current in ["qurban-complete-pdf-novel-by-huma-qureshi", "rebellious-love-complete-pdf-novel", "mohabbat-bazi-e-aakhir-updated-version-complete-pdf-link"]))) && writer->writername == "Huma Qureshi" && references(^._id)]) }`
  );
  const genreCards = (genreCardsAll || []).filter((g: any) => (g.count || 0) > 0);
  if (!genreCards || genreCards.length === 0) return null;

  return (
    <section id="genres" className="py-12">
      <Container size="wide">
        <SectionHeading eyebrow="Explore" title="Explore by Genre" />
        <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {genreCards.map((g: any, i: number) => (
            <Link
              key={i}
              href={`/novel?genre=${encodeURIComponent(g.genrename || "")}`}
              className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_2px_12px_rgba(41,40,36,0.06)] transition-all duration-300 hover:-translate-y-1.5 hover:border-gold/50 hover:shadow-[0_22px_44px_-22px_rgba(164,135,80,0.6)]"
            >
              {g.genrecardimageurl ? (
                <div className="relative aspect-[5/6] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={g.genrecardimageurl}
                    alt={`${g.genrename} Urdu novels`}
                    width={1000}
                    height={1200}
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-brand-deep/85 via-brand-deep/5 to-transparent"
                  />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="hero-pattern relative flex aspect-[5/6] w-full items-center justify-center overflow-hidden bg-brand-deep"
                >
                  <span className="font-display text-4xl font-extrabold text-gold/70">
                    {g.genrename?.charAt(0) || "?"}
                  </span>
                </div>
              )}
              <span className="flex min-w-0 flex-col gap-1 px-4 py-3.5">
                <span className="font-extrabold text-brand group-hover:underline">
                  {g.genrename}
                </span>
                {typeof g.count === "number" && g.count > 0 && (
                  <span className="text-xs font-medium text-muted">
                    {g.count} {g.count === 1 ? "title" : "titles"}
                  </span>
                )}
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
