// Local novel cover artwork (5:6, 1000x1200) sized to the card container.
// Keyed by novel slug. Falls back to the Sanity cover when a slug has no
// local cover yet.
export const LOCAL_COVERS: Record<string, string> = {
  "haraa-junoon-long-episodic-novel": "/covers/haraa-junoon-long-episodic-novel.jpg",
  "dhoop-chaoon-sa-harjai-complete-urdu-novel-pdf":
    "/covers/dhoop-chaoon-sa-harjai-complete-urdu-novel-pdf.jpg",
  "do-pal-ko-thera-ishq-ka-karwan-e-book-special-novel":
    "/covers/do-pal-ko-thera-ishq-ka-karwan-e-book-special-novel.jpg",
  "mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading":
    "/covers/mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading.jpg",
  "wabasta-tere-name-say": "/covers/wabasta-tere-name-say.jpg",
  "rebellious-love-episodic-novel": "/covers/rebellious-love-episodic-novel.jpg",
  "ghayal-episodc-novel": "/covers/ghayal-episodc-novel.jpg",
  "mera-name-mohabbat-short-story": "/covers/mera-name-mohabbat-short-story.jpg",
  "meray-pass-tum-ho-short-story": "/covers/meray-pass-tum-ho-short-story.jpg",
  "mehkti-hayat-short-story": "/covers/mehkti-hayat-short-story.jpg",
  "mera-harjai-second-marriage-based": "/covers/mera-harjai-second-marriage-based.jpg",
  "bheegi-si-hawa-ho-tum-qurban-online-reading":
    "/covers/bheegi-si-hawa-ho-tum-qurban-online-reading.jpg",
  // PDF novels
  "keh-do-mujhay-jo-piya-free-pdf": "/covers/keh-do-mujhay-jo-piya-free-pdf.jpg",
  "yeh-lamha-kahan-tha-mera": "/covers/yeh-lamha-kahan-tha-mera.jpg",
  "piyam-e-muhabbat": "/covers/piyam-e-muhabbat.jpg",
  "qurban-complete-pdf-novel-by-huma-qureshi":
    "/covers/qurban-complete-pdf-novel-by-huma-qureshi.jpg",
  // PDF editions of novels above reuse the novel cover
  "mohabbat-bazi-e-aakhir-updated-version-complete-pdf-link":
    "/covers/mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading.jpg",
  "rebellious-love-complete-pdf-novel": "/covers/rebellious-love-episodic-novel.jpg",
};

// Local wide hero banners (1920x1080) for the homepage slider backdrop and
// episode page headers. Keyed by novel/PDF slug.
export const LOCAL_HEROES: Record<string, string> = {
  "haraa-junoon-long-episodic-novel": "/heroes/haraa-junoon-long-episodic-novel.jpg",
  "dhoop-chaoon-sa-harjai-complete-urdu-novel-pdf":
    "/heroes/dhoop-chaoon-sa-harjai-complete-urdu-novel-pdf.jpg",
  "do-pal-ko-thera-ishq-ka-karwan-e-book-special-novel":
    "/heroes/do-pal-ko-thera-ishq-ka-karwan-e-book-special-novel.jpg",
  "mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading":
    "/heroes/mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading.jpg",
  "wabasta-tere-name-say": "/heroes/wabasta-tere-name-say.jpg",
  "rebellious-love-episodic-novel": "/heroes/rebellious-love-episodic-novel.jpg",
  "ghayal-episodc-novel": "/heroes/ghayal-episodc-novel.jpg",
  "mera-name-mohabbat-short-story": "/heroes/mera-name-mohabbat-short-story.jpg",
  "meray-pass-tum-ho-short-story": "/heroes/meray-pass-tum-ho-short-story.jpg",
  "mehkti-hayat-short-story": "/heroes/mehkti-hayat-short-story.jpg",
  "mera-harjai-second-marriage-based": "/heroes/mera-harjai-second-marriage-based.jpg",
  "bheegi-si-hawa-ho-tum-qurban-online-reading":
    "/heroes/bheegi-si-hawa-ho-tum-qurban-online-reading.jpg",
  "keh-do-mujhay-jo-piya-free-pdf": "/heroes/keh-do-mujhay-jo-piya-free-pdf.jpg",
  "yeh-lamha-kahan-tha-mera": "/heroes/yeh-lamha-kahan-tha-mera.jpg",
  "piyam-e-muhabbat": "/heroes/piyam-e-muhabbat.jpg",
  "qurban-complete-pdf-novel-by-huma-qureshi":
    "/heroes/qurban-complete-pdf-novel-by-huma-qureshi.jpg",
  "mohabbat-bazi-e-aakhir-updated-version-complete-pdf-link":
    "/heroes/mohabbat-bazi-e-aakhir-updated-version-complete-novel-online-reading.jpg",
  "rebellious-love-complete-pdf-novel": "/heroes/rebellious-love-episodic-novel.jpg",
};

export function heroForSlug(
  slug: string | undefined | null,
  fallback?: string | undefined | null,
): string {
  if (slug && LOCAL_HEROES[slug]) return LOCAL_HEROES[slug];
  return coverForSlug(slug, fallback);
}

export function coverForSlug(
  slug: string | undefined | null,
  fallback: string | undefined | null,
): string {
  if (slug && LOCAL_COVERS[slug]) return LOCAL_COVERS[slug];
  return fallback || "";
}

export function absoluteCoverForSlug(
  slug: string | undefined | null,
  fallback: string | undefined | null,
): string | undefined {
  const cover = coverForSlug(slug, fallback);
  if (!cover) return undefined;
  return cover.startsWith("http") ? cover : `https://humaqureshinovels.com${cover}`;
}
