import { defineCloudflareConfig } from "@opennextjs/cloudflare";
// Imported by relative path on purpose: this project's tsconfig maps "@/*"
// to ./src/*, which makes esbuild rewrite the package subpath
// "@opennextjs/cloudflare/overrides/..." to a non-existent local folder
// when it compiles this config file (same workaround as RaqamRoute).
import kvIncrementalCache from "./node_modules/@opennextjs/cloudflare/dist/api/overrides/incremental-cache/kv-incremental-cache.js";
import kvTagCache from "./node_modules/@opennextjs/cloudflare/dist/api/overrides/tag-cache/kv-next-tag-cache.js";

// This site uses ISR (revalidate = 300 on content pages), so the
// incremental cache must be writable: Cloudflare KV (free tier, no
// payment method needed) instead of R2 or read-only static assets.
// Requires the NEXT_INC_CACHE_KV binding in wrangler.jsonc.
//
// The KV tag cache makes revalidateTag actually clear cached Sanity
// fetches (without it, tag revalidation is a no-op and daily episode
// releases never appear in cached lists). Requires the
// NEXT_TAG_CACHE_KV binding in wrangler.jsonc. KV is eventually
// consistent, so a revalidation can take up to ~60s to apply.
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: kvTagCache,
  // Serve ISR-cached pages straight from the incremental cache without
  // running the Next.js server in the Worker. This is the main guard
  // against free-plan CPU-limit 503s when many readers/crawlers arrive
  // together; revalidation still refreshes pages on schedule/webhook.
  enableCacheInterception: true,
});
