import { NOVEL_EXTRAS } from "./novelExtrasData";
import { LOCAL_COVERS } from "./covers";

/**
 * Code-side fallback for novel page content.
 *
 * Sanity is the long-term home for this content (see
 * sanity-novel-fields-patch.json), but until the fields are filled there,
 * these extras fill the blanks so novel pages are never empty. A non-empty
 * Sanity value always wins over the fallback.
 */

const URDU_RE = /[\u0600-\u06FF]/;

export function isUrduText(text?: string | null): boolean {
  return typeof text === "string" && URDU_RE.test(text);
}

// Roman Urdu heuristic, used only as a tiebreaker when a legacy language
// flag claims Urdu but the text has no Urdu-script characters.
const ROMAN_URDU_WORDS =
  /\b(hai|hain|mein|ki|ka|ke|aur|nahi|mohabbat|kahani|dil|zindagi|pyar|ishq|kya|tha|thi|hoga|hogi|karo|karna|se|ko|par|bhi|jo|yeh|woh|apna|apni|mera|meri|tum|aap|bahut|bohat)\b/gi;

export function looksRomanUrdu(text?: string | null): boolean {
  if (typeof text !== "string" || text.trim() === "") return false;
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 8) return false;
  const hits = text.match(ROMAN_URDU_WORDS)?.length ?? 0;
  return hits / words.length >= 0.12;
}

/**
 * Majority-script check: true when Urdu-script letters outnumber Latin
 * letters. Use this for direction decisions on mixed text (an English
 * paragraph quoting one Urdu phrase must stay LTR).
 */
export function scriptIsUrdu(text?: string | null): boolean {
  if (typeof text !== "string" || text.trim() === "") return false;
  const urdu = text.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  if (urdu === 0) return false;
  const latin = text.match(/[A-Za-z]/g)?.length ?? 0;
  return urdu >= latin;
}

/**
 * Repair localized slots whose text script clearly contradicts the slot
 * (e.g. English text stored in the ur slot renders RTL). Swaps or moves
 * text only on a clear mismatch; correct data is untouched.
 */
export function normalizeLocalized<T extends { ur?: any; en?: any }>(
  value: T | undefined | null,
  toText: (v: any) => string,
): T | undefined | null {
  if (!value) return value;
  const urText = toText(value.ur);
  const enText = toText(value.en);
  const urInUr = scriptIsUrdu(urText);
  const urInEn = scriptIsUrdu(enText);
  const hasUr = urText.trim() !== "";
  const hasEn = enText.trim() !== "";
  if (hasUr && hasEn && !urInUr && urInEn) {
    return { ...value, ur: value.en, en: value.ur };
  }
  if (hasUr && !hasEn && !urInUr && !isUrduText(urText)) {
    return { ...value, ur: undefined, en: value.ur };
  }
  if (hasEn && !hasUr && urInEn) {
    return { ...value, ur: value.en, en: undefined };
  }
  return value;
}

export function blocksPlainText(blocks?: any[] | null): string {
  if (!Array.isArray(blocks)) return "";
  return blocks
    .map((b) =>
      Array.isArray(b?.children)
        ? b.children.map((c: any) => c?.text || "").join("")
        : "",
    )
    .join("\n")
    .trim();
}

export function blocksFromText(text: string): any[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p, i) => ({
      _type: "block",
      _key: `fallback-${i}`,
      style: "normal",
      markDefs: [],
      children: [{ _type: "span", _key: `fallback-span-${i}`, text: p, marks: [] }],
    }));
}

function fillStr(current: any, fallback?: string): any {
  return typeof current === "string" && current.trim() !== "" ? current : fallback ?? current;
}

function fillLocalized(current: any, fallback?: { ur?: string; en?: string }): any {
  if (!fallback) return current;
  return {
    ur: fillStr(current?.ur, fallback.ur),
    en: fillStr(current?.en, fallback.en),
  };
}

function hasItems(value: any): boolean {
  return Array.isArray(value) && value.length > 0;
}

export function withNovelExtras(novel: any): any {
  if (!novel) return novel;
  const slug: string | undefined = novel.slug?.current || novel.slug;
  const x: any = slug ? (NOVEL_EXTRAS as Record<string, any>)[slug] : undefined;
  const n: any = { ...novel };

  // Transitional legacy mapping: author notes still live in the legacy
  // authornote text field in Sanity. They are mapped into the canonical
  // authorNote blocks here so nothing disappears. Once the Sanity patch is
  // applied, authornote/authornotelang can leave the query too.
  if (!hasItems(n.authorNote?.ur) && !hasItems(n.authorNote?.en) && n.authornote) {
    const noteText = String(n.authornote);
    const blocks = blocksFromText(noteText);
    // Decide the slot by the text's actual script, not the legacy flag:
    // Hara Junoon's authornotelang is true while its note is English, which
    // rendered English text RTL. The flag only breaks a tie for text that
    // genuinely looks like Roman Urdu; anything else Latin-script is en.
    const isUrduNote =
      isUrduText(noteText) || (Boolean(n.authornotelang) && looksRomanUrdu(noteText));
    n.authorNote = isUrduNote ? { ur: blocks } : { en: blocks };
  }

  // Repair any localized slot whose text script contradicts its slot
  // (protects against wrong-side rendering from Sanity-side slot errors).
  const asText = (v: any) => (typeof v === "string" ? v : "");
  n.authorNote = normalizeLocalized(n.authorNote, blocksPlainText);
  n.titleLocalized = normalizeLocalized(n.titleLocalized, asText);
  n.summary = normalizeLocalized(n.summary, asText);
  n.storyIntroduction = normalizeLocalized(n.storyIntroduction, asText);
  n.importantNote = normalizeLocalized(n.importantNote, asText);
  n.downloadInstructions = normalizeLocalized(n.downloadInstructions, asText);

  // Sneak peek direction follows the scene's actual script, not the flag.
  if (hasItems(n.sneakPeeks)) {
    n.sneakPeeks = n.sneakPeeks.map((p: any) =>
      p && typeof p.scene === "string" && p.scene.trim() !== ""
        ? { ...p, sceneIsUrdu: scriptIsUrdu(p.scene) }
        : p,
    );
  }

  if (!x) return n;

  n.titleLocalized = fillLocalized(n.titleLocalized, x.titleLocalized);
  n.tagline = fillStr(n.tagline, x.tagline);
  n.language = fillStr(n.language, x.language);
  n.novelstatus = fillStr(n.novelstatus, x.novelstatus);
  n.shortdescription = fillStr(n.shortdescription, x.shortdescription);
  n.seotitle = fillStr(n.seotitle, x.seotitle);
  n.seodescription = fillStr(n.seodescription, x.seodescription);
  n.contentwarning = fillStr(n.contentwarning, x.contentwarning);
  n.onlinereadingintro = fillStr(n.onlinereadingintro, x.onlinereadingintro);
  n.characterintro = fillStr(n.characterintro, x.characterintro);
  n.readerhighlightintro = fillStr(n.readerhighlightintro, x.readerhighlightintro);
  n.readingtime = fillStr(n.readingtime, x.readingtime);
  n.lastupdated = fillStr(n.lastupdated, x.lastupdated);
  n.coverImageAlt = fillStr(n.coverImageAlt, x.coverImageAlt);
  n.summary = fillLocalized(n.summary, x.summary);
  n.storyIntroduction = fillLocalized(n.storyIntroduction, x.storyIntroduction);
  n.importantNote = fillLocalized(n.importantNote, x.importantNote);
  n.downloadInstructions = fillLocalized(n.downloadInstructions, x.downloadInstructions);

  if (!hasItems(n.aboutnovel) && x.aboutNovelUr) {
    n.aboutnovel = blocksFromText(x.aboutNovelUr);
  }
  if (!hasItems(n.noveldescription) && x.novelDescriptionUr) {
    n.noveldescription = blocksFromText(x.novelDescriptionUr);
  }
  if (!hasItems(n.mainCharacters) && !hasItems(n.sideCharacters) && hasItems(x.characters)) {
    const isLead = (c: any) => /hero|heroine|lead|protagonist/i.test(c.role || "");
    n.mainCharacters = x.characters.filter(isLead);
    n.sideCharacters = x.characters.filter((c: any) => !isLead(c));
    if (!hasItems(n.mainCharacters)) {
      n.mainCharacters = x.characters;
      n.sideCharacters = [];
    }
  }
  if (!hasItems(n.themes) && hasItems(x.themes)) n.themes = x.themes;
  if (!hasItems(n.readerhighlights) && hasItems(x.readerhighlights)) {
    n.readerhighlights = x.readerhighlights;
  }
  if (!hasItems(n.sneakPeeks) && hasItems(x.sneakPeeks)) {
    const cover = slug && LOCAL_COVERS[slug] ? `/covers/${slug}.jpg` : undefined;
    n.sneakPeeks = x.sneakPeeks.map((p: any) => ({ imageUrl: cover, ...p }));
  }
  if (!hasItems(n.faqs) && hasItems(x.faqs)) n.faqs = x.faqs;
  if (n.numberofchapters === undefined || n.numberofchapters === null) {
    n.numberofchapters = x.numberofchapters;
  }
  if (n.featured === undefined || n.featured === null) n.featured = x.featured;
  if (hasItems(x.relatedSlugs)) n.relatedSlugs = x.relatedSlugs;

  return n;
}
