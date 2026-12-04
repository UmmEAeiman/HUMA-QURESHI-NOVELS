# Sanity Studio note (Cloudflare deploy)

The embedded Sanity Studio at `/studio` was removed from this Cloudflare
copy of the site on 4 Dec 2026. Reason: the Studio bundle pushed the
Cloudflare Worker past the Workers Free 3 MiB gzipped size limit, and
Aiman chose to stay on the free plan.

What was removed from this copy only:
- `src/app/studio/` route
- `sanity.config.ts`, `sanity.cli.ts`
- `src/sanity/schemaTypes/`, `src/sanity/structure.ts`, `src/sanity/components/`
- npm packages `sanity` and `@sanity/vision`

The original code (with the Studio) is untouched in
`~/workspace/hqn-website-code` and in the GitHub repo
`ummeaeiman2002/Huma-Qureshi-Novels`.

## How Aiman edits content now

Use Sanity's hosted Studio instead of `/studio` on the website:

1. Go to https://www.sanity.io/manage and sign in.
2. Open the project (ID `92mgyrwt`, dataset `production`).
3. Use the hosted Studio there to add or edit novels, episodes, PDFs,
   writers, and site settings. Changes go live on the website the same
   way as before, because the website reads from the same Sanity project.

Alternative: deploy the Studio separately for free (for example
`sanity deploy` from the original repo, which hosts it on a
`*.sanity.studio` address). The website itself does not need the Studio
to run.

Note: the website still needs a `SANITY_COMMENTS_TOKEN` (created by
Aiman at sanity.io/manage -> project -> API -> Tokens) for comments,
view counts, and reactions to write back to Sanity. Reading content
needs no token.
