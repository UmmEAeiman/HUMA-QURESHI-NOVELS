// Trimmed schema for "novel" (Novel Episode).
// Prepared 2026-12-04 after a code audit. Deploy in Sanity Studio when
// token/CLI access exists. Existing data in removed fields is NOT deleted.
//
// REMOVED fields (never queried or rendered by the site):
// - title      episode pages and listings use "name" only
// - youtubeurl episode-level YouTube links are never rendered
// - comment    comments are queried from the comment type directly

import { defineArrayMember, defineField, defineType } from "sanity";

export const novel = defineType({
  name: "novel",
  type: "document",
  title: "Novel Episode",
  fields: [
    defineField({
      name: "name",
      type: "string",
      title: "Episode Number/Name",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "episodeslug",
      type: "slug",
      title: "Episode Slug",
      options: { source: "name", maxLength: 96, isUnique: () => true },
    }),
    defineField({
      name: "novelparent",
      type: "reference",
      title: "Novel",
      to: { type: "novelparent" },
    }),
    defineField({
      name: "episodereleasedate",
      title: "Episode Release Date",
      type: "datetime",
    }),
    defineField({
      name: "episodeteaser",
      type: "text",
      title: "Episode Teaser",
    }),
    defineField({
      name: "body",
      type: "text",
      title: "Body",
    }),
    defineField({
      name: "writer",
      type: "reference",
      title: "Writer",
      readOnly: true,
      initialValue: { _ref: "e261df38-9273-4bdf-bed2-6db903573be8" },
      to: { type: "writer" },
      options: { filter: 'writername == "Huma Qureshi"' },
    }),
    defineField({
      name: "genre",
      type: "reference",
      title: "Genre",
      to: { type: "genre" },
    }),
    defineField({
      name: "views",
      title: "Views",
      type: "number",
      initialValue: 0,
      readOnly: true,
    }),
    defineField({
      name: "monthlyViews",
      title: "Monthly Views",
      type: "number",
      initialValue: 0,
      readOnly: true,
    }),
    defineField({
      name: "tags",
      type: "array",
      title: "Tags",
      of: [defineArrayMember({ type: "string" })],
      validation: (Rule) => Rule.max(5),
    }),
  ],
});
