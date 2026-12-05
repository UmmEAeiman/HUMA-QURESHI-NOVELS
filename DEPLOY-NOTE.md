Deploy note (5 Dec 2026): Cloudflare Workers Builds build command must be
`npx opennextjs-cloudflare build` and deploy command `npx wrangler deploy`.
The package build script stays `next build` because OpenNext runs it internally.
