import { defineCloudflareConfig } from "@opennextjs/cloudflare";
// Imported by relative path on purpose: this project's tsconfig maps "@/*"
// to ./src/*, which makes esbuild rewrite the package subpath
// "@opennextjs/cloudflare/overrides/..." to a non-existent local folder
// when it compiles this config file (same workaround as RaqamRoute).
import kvIncrementalCache from "./node_modules/@opennextjs/cloudflare/dist/api/overrides/incremental-cache/kv-incremental-cache.js";

// This site uses ISR (revalidate = 300 on content pages), so the
// incremental cache must be writable: Cloudflare KV (free tier, no
// payment method needed) instead of R2 or read-only static assets.
// Requires the NEXT_INC_CACHE_KV binding in wrangler.jsonc.
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
});
