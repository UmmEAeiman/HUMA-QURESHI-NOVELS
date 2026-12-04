/**
 * Custom next/image loader for Cloudflare Workers.
 *
 * Workers has no built-in Next.js image optimizer, so instead of paying
 * for Cloudflare Images this loader asks Sanity's CDN to resize and
 * convert images (cdn.sanity.io supports ?w=&auto=format&q= params).
 * Non-Sanity URLs are returned unchanged.
 */
export default function imageLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  if (!src.includes("cdn.sanity.io")) return src;
  const separator = src.includes("?") ? "&" : "?";
  return `${src}${separator}w=${width}&auto=format&q=${quality ?? 75}`;
}
