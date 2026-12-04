// Trimmed schema for "pdf" (PDF Novel).
// Prepared 2026-12-04 after a code audit + benchmark of monetized novel sites.
// Deploy in Sanity Studio when token/CLI access exists. Existing data in
// removed fields is NOT deleted by this file.
//
// REMOVED fields (never queried or rendered by the site):
// - englishtitle  queried once, never rendered
// - category      unused (category listing function was dead code)
// - trending      never rendered or filtered on
// - latest        never rendered or filtered on
// - popular       never rendered or filtered on
// - downloadCount never read or written by the site
// - comment       comments are queried from the comment type directly
//
// ADDED fields:
// - bannerImage   the site already coalesces bannerImage with banner
// - faqs          standard on monetized novel pages (FAQ + FAQPage schema)

import { defineArrayMember, defineField, defineType } from "sanity";

export const pdf = defineType({
  name: "pdf",
  type: "document",
  title: "PDF Novel",
  groups: [
    { name: "basic", title: "Basic Information", default: true },
    { name: "description", title: "Description & Summary" },
    { name: "characters", title: "Characters" },
    { name: "highlights", title: "Reader Highlights" },
    { name: "sneaks", title: "Sneak Peeks" },
    { name: "download", title: "PDF & Download" },
    { name: "publishing", title: "Publishing" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    // Basic
    defineField({
      name: "title",
      type: "string",
      title: "Novel Title",
      group: "basic",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      type: "slug",
      title: "Slug",
      group: "basic",
      options: { source: "title", maxLength: 96 },
    }),
    defineField({
      name: "pdfreleasedate",
      title: "Publication Date",
      group: "basic",
      type: "datetime",
    }),
    defineField({
      name: "language",
      type: "string",
      title: "Language",
      group: "basic",
      initialValue: "Urdu",
      options: {
        list: [
          { title: "Urdu", value: "Urdu" },
          { title: "English", value: "English" },
        ],
      },
    }),
    defineField({
      name: "writer",
      type: "reference",
      title: "Writer",
      group: "basic",
      readOnly: true,
      initialValue: { _ref: "e261df38-9273-4bdf-bed2-6db903573be8" },
      to: { type: "writer" },
      options: { filter: 'writername == "Huma Qureshi"' },
    }),
    defineField({
      name: "genre",
      type: "reference",
      title: "Genre",
      group: "basic",
      to: { type: "genre" },
    }),
    defineField({
      name: "bannerImage",
      type: "image",
      title: "Cover / Banner Image",
      group: "basic",
      options: { hotspot: true },
    }),
    defineField({
      name: "banner",
      type: "string",
      title: "Banner URL (legacy fallback)",
      group: "basic",
    }),
    defineField({
      name: "tags",
      type: "array",
      title: "Tags",
      group: "basic",
      of: [defineArrayMember({ type: "string" })],
      validation: (Rule) => Rule.max(5),
    }),
    defineField({
      name: "themes",
      type: "array",
      title: "Themes & Tropes",
      group: "basic",
      of: [defineArrayMember({ type: "string" })],
      validation: (Rule) => Rule.max(10),
    }),

    // Description
    defineField({
      name: "pdfshortdescription",
      type: "text",
      title: "Short Description (for cards & listings)",
      group: "description",
    }),
    defineField({
      name: "pdfdescription",
      title: "Full PDF Description / Summary",
      group: "description",
      type: "array",
      of: [{ type: "block" }],
    }),
    defineField({
      name: "descriptionlanguage",
      type: "boolean",
      title: "Description is in Urdu",
      group: "description",
      initialValue: false,
    }),
    defineField({
      name: "authornote",
      type: "text",
      title: "Author Note",
      group: "description",
    }),
    defineField({
      name: "authornotelang",
      type: "boolean",
      title: "Author note is in Urdu",
      group: "description",
      initialValue: false,
    }),

    // Characters
    defineField({
      name: "characterintro",
      type: "text",
      title: "Characters Introduction",
      group: "characters",
    }),
    defineField({
      name: "characters",
      title: "Main Characters",
      group: "characters",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "character",
          title: "Character",
          fields: [
            defineField({
              name: "name",
              type: "string",
              title: "Character Name",
              validation: (rule) => rule.required(),
            }),
            defineField({ name: "role", type: "string", title: "Role" }),
            defineField({ name: "description", type: "text", title: "Description" }),
            defineField({
              name: "image",
              type: "image",
              title: "Character Image",
              options: { hotspot: true },
            }),
          ],
          preview: { select: { title: "name", subtitle: "role", media: "image" } },
        }),
      ],
    }),

    // Highlights + FAQ
    defineField({
      name: "readerhighlightintro",
      type: "text",
      title: "Reader Highlights Introduction",
      group: "highlights",
    }),
    defineField({
      name: "readerhighlights",
      title: "What Readers Will Love",
      group: "highlights",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "readerHighlight",
          title: "Reader Highlight",
          fields: [
            defineField({
              name: "title",
              type: "string",
              title: "Title",
              validation: (rule) => rule.required(),
            }),
            defineField({ name: "description", type: "text", title: "Description" }),
          ],
          preview: { select: { title: "title", subtitle: "description" } },
        }),
      ],
      validation: (Rule) => Rule.max(6),
    }),
    defineField({
      name: "faqs",
      title: "Frequently Asked Questions",
      description: "Shown on the PDF page with FAQ schema. Keep answers short and factual.",
      group: "highlights",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "faq",
          title: "FAQ",
          fields: [
            defineField({
              name: "question",
              type: "string",
              title: "Question",
              validation: (rule) => rule.required(),
            }),
            defineField({ name: "answer", type: "text", title: "Answer" }),
          ],
          preview: { select: { title: "question" } },
        }),
      ],
      validation: (Rule) => Rule.max(8),
    }),

    // Sneak peeks
    defineField({
      name: "sneakPeeks",
      type: "array",
      title: "Sneak Peeks",
      group: "sneaks",
      of: [
        defineArrayMember({
          type: "object",
          name: "sneakPeek",
          title: "Sneak Peek",
          fields: [
            defineField({
              name: "image",
              type: "image",
              title: "Preview Image",
              options: { hotspot: true },
            }),
            defineField({ name: "scene", type: "text", title: "Scene / Excerpt" }),
            defineField({
              name: "sceneIsUrdu",
              type: "boolean",
              title: "Scene is in Urdu (RTL + Urdu font)",
              initialValue: false,
            }),
            defineField({ name: "caption", type: "string", title: "Caption" }),
            defineField({ name: "chapterReference", type: "string", title: "Chapter / Page Reference" }),
            defineField({ name: "order", type: "number", title: "Display Order" }),
          ],
          preview: { select: { title: "caption", subtitle: "chapterReference", media: "image" } },
        }),
      ],
    }),

    // Download
    defineField({ name: "pdfurl", type: "string", title: "PDF Url", group: "download" }),
    defineField({
      name: "downloadfile",
      type: "file",
      title: "Downloadable PDF File",
      group: "download",
      options: { accept: "application/pdf" },
    }),
    defineField({ name: "downloadtitle", type: "string", title: "Download Display Title", group: "download" }),
    defineField({
      name: "downloaddescription",
      type: "text",
      title: "Download Description / Instructions",
      group: "download",
    }),
    defineField({ name: "downloadformat", type: "string", title: "Download File Format", group: "download" }),
    defineField({ name: "downloadsize", type: "string", title: "Download File Size", group: "download" }),
    defineField({ name: "pdfnumberofpages", type: "number", title: "Number of Pages", group: "download" }),
    defineField({ name: "externaldownloadurl", type: "url", title: "External Download URL", group: "download" }),
    defineField({ name: "downloadbuttonlabel", type: "string", title: "Download Button Label", group: "download" }),

    // Publishing
    defineField({ name: "youtubeurl", type: "string", title: "Youtube Url", group: "publishing" }),
    defineField({
      name: "views",
      title: "Views",
      type: "number",
      initialValue: 0,
      readOnly: true,
      group: "publishing",
    }),
    defineField({
      name: "monthlyViews",
      title: "Monthly Views",
      type: "number",
      initialValue: 0,
      readOnly: true,
      group: "publishing",
    }),

    // SEO
    defineField({ name: "seotitle", type: "string", title: "SEO Title", group: "seo" }),
    defineField({ name: "seodescription", type: "text", title: "SEO Description", group: "seo" }),
  ],
});
