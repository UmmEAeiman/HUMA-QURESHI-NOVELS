import { PDF_EXTRAS } from "./pdfExtrasData";
import { LOCAL_COVERS } from "./covers";

/**
 * Code-side fallback for PDF page content. A non-empty Sanity value always
 * wins; see sanity-novel-fields-patch.json for the Sanity-ready version.
 */

function fillStr(current: any, fallback?: string): any {
  return typeof current === "string" && current.trim() !== "" ? current : fallback ?? current;
}

function hasItems(value: any): boolean {
  return Array.isArray(value) && value.length > 0;
}

export function withPdfExtras(pdf: any): any {
  if (!pdf) return pdf;
  const slug: string | undefined = pdf.slug?.current || pdf.slug;
  const x: any = slug ? (PDF_EXTRAS as Record<string, any>)[slug] : undefined;
  if (!x) return pdf;
  const p: any = { ...pdf };

  p.pdfshortdescription = fillStr(p.pdfshortdescription, x.pdfshortdescription);
  p.seotitle = fillStr(p.seotitle, x.seotitle);
  p.seodescription = fillStr(p.seodescription, x.seodescription);
  p.language = fillStr(p.language, x.language);
  p.characterintro = fillStr(p.characterintro, x.characterintro);
  p.readerhighlightintro = fillStr(p.readerhighlightintro, x.readerhighlightintro);
  p.downloadformat = fillStr(p.downloadformat, x.downloadformat);
  p.downloadsize = fillStr(p.downloadsize, x.downloadsize);
  p.downloaddescription = fillStr(p.downloaddescription, x.downloaddescription);
  if (p.pdfnumberofpages === undefined || p.pdfnumberofpages === null) {
    p.pdfnumberofpages = x.pdfnumberofpages;
  }
  if (!hasItems(p.themes) && hasItems(x.themes)) p.themes = x.themes;
  if (!hasItems(p.characters) && hasItems(x.characters)) p.characters = x.characters;
  if (!hasItems(p.readerhighlights) && hasItems(x.readerhighlights)) {
    p.readerhighlights = x.readerhighlights;
  }
  if (!hasItems(p.sneakPeeks) && hasItems(x.sneakPeeks)) {
    const cover = slug && LOCAL_COVERS[slug] ? `/covers/${slug}.jpg` : undefined;
    p.sneakPeeks = x.sneakPeeks.map((peek: any) => ({ imageUrl: cover, ...peek }));
  }
  if (!hasItems(p.faqs) && hasItems(x.faqs)) p.faqs = x.faqs;

  return p;
}
