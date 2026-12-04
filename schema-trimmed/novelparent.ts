// Trimmed schema for "novelparent" (Novel Main Details).
// Prepared 2026-12-04 after a code audit + benchmark of monetized novel sites.
// Deploy this in Sanity Studio when token/CLI access exists. Existing data in
// removed fields is NOT deleted by this file; it only stops Studio showing them.
//
// REMOVED fields (unused in code, or duplicates of a kept field):
// - englishtitle      duplicate of titleLocalized.en
// - category          unused (getNovelsByCategory was dead code, removed)
// - storyintro        duplicate of storyIntroduction
// - storycontent      duplicate of fullStoryContent
// - characters        duplicate of mainCharacters
// - tropesAndThemes   duplicate of themes (reference-heavy)
// - readerHighlightsLocalized  duplicate of readerhighlights
// - authornote, authornotelang duplicate of authorNote (code maps legacy text)
// - importantnote     duplicate of importantNote (code maps legacy text)
// - fileformat, filesize       duplicate of downloadformat, downloadsize
// - edition           not part of the standard novel info table
// - readingavailability        never rendered
// - trending          never rendered or filtered on
// - sneakPeek         duplicate of sneakPeeks
// - relatedstories    duplicate of relatednovels
// - readingOrder      never rendered
// - comment           comments are queried from the comment type directly
// - downloaddescription        duplicate of downloadInstructions
//
// ADDED fields:
// - faqs              standard on monetized novel pages (FAQ + FAQPage schema)
//
// Fields kept because the code renders them or monetized novel sites
// standardly show them (status, chapters, reading time, last updated,
// genres/themes, synopsis, characters, highlights, info table, related, FAQ).

import { defineArrayMember, defineField, defineType } from "sanity";

const localizedText = (name: string, title: string, group: string) =>
  defineField({
    name,
    title,
    group,
    type: "object",
    fields: [
      defineField({ name: "ur", type: "text", title: "Urdu" }),
      defineField({ name: "en", type: "text", title: "English" }),
    ],
  });

const localizedBlocks = (name: string, title: string, group: string) =>
  defineField({
    name,
    title,
    group,
    type: "object",
    fields: [
      defineField({
        name: "ur",
        title: "Urdu",
        type: "array",
        of: [{ type: "block" }],
      }),
      defineField({
        name: "en",
        title: "English",
        type: "array",
        of: [{ type: "block" }],
      }),
    ],
  });

const characterArray = (name: string, title: string) =>
  defineField({
    name,
    title,
    group: "characters",
    type: "array",
    of: [
      defineArrayMember({
        type: "object",
        name: "character",
        title: "Character",
        fields: [
          defineField({ name: "nameUr", type: "string", title: "Name (Urdu)" }),
          defineField({ name: "nameEn", type: "string", title: "Name (English)" }),
          defineField({
            name: "role",
            type: "string",
            title: "Role",
            description: "e.g. Heroine, Hero, Supporting",
          }),
          defineField({ name: "introductionUr", type: "text", title: "Introduction (Urdu)" }),
          defineField({ name: "introductionEn", type: "text", title: "Introduction (English)" }),
          defineField({
            name: "image",
            type: "image",
            title: "Character Image",
            options: { hotspot: true },
          }),
          defineField({ name: "characterImageAlt", type: "string", title: "Image Alt Text" }),
        ],
        preview: {
          select: { title: "nameEn", subtitle: "role", media: "image" },
        },
      }),
    ],
  });

export const novelparent = defineType({
  name: "novelparent",
  type: "document",
  title: "Novel Main Details",
  groups: [
    { name: "basic", title: "Basic Information", default: true },
    { name: "description", title: "Description & Summary" },
    { name: "characters", title: "Characters" },
    { name: "highlights", title: "Reader Highlights" },
    { name: "author", title: "Author & Notes" },
    { name: "details", title: "Novel Details" },
    { name: "sneaks", title: "Sneak Peeks" },
    { name: "download", title: "PDF & Download" },
    { name: "reading", title: "Online Reading" },
    { name: "related", title: "Related Content" },
    { name: "seo", title: "SEO & Publishing" },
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
    localizedText("titleLocalized", "Localized Title", "basic"),
    defineField({
      name: "slug",
      type: "slug",
      title: "Slug",
      group: "basic",
      options: { source: "title", maxLength: 96 },
    }),
    defineField({
      name: "tagline",
      type: "string",
      title: "Short Tagline",
      description: "A one-line tagline shown near the title.",
      group: "basic",
    }),
    defineField({
      name: "novelreleasedate",
      title: "Publication Date",
      group: "basic",
      type: "datetime",
    }),
    defineField({
      name: "lastupdated",
      title: "Last Updated Date",
      description: "Date of the latest episode. Shown in Novel Details.",
      group: "basic",
      type: "date",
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
      name: "coverImageAlt",
      type: "string",
      title: "Cover Image Alt Text",
      group: "basic",
    }),
    defineField({
      name: "genre",
      type: "reference",
      title: "Genre",
      group: "basic",
      to: { type: "genre" },
    }),
    defineField({
      name: "additionalgenres",
      type: "array",
      title: "Additional Genres",
      group: "basic",
      of: [defineArrayMember({ type: "reference", to: [{ type: "genre" }] })],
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
      name: "novelstatus",
      type: "string",
      title: "Novel Status",
      group: "basic",
      options: {
        list: [
          { title: "Completed", value: "Completed" },
          { title: "Ongoing", value: "Ongoing" },
          { title: "Discontinued", value: "Discontinued" },
        ],
      },
    }),
    defineField({
      name: "isShortStory",
      type: "boolean",
      title: "Is this a Short Story?",
      group: "basic",
      initialValue: false,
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
      description: "Short keywords e.g. Second Chance, Strong Heroine, Family Drama. Shown as pills.",
      group: "basic",
      of: [defineArrayMember({ type: "string" })],
      validation: (Rule) => Rule.max(10),
    }),

    // Description
    defineField({
      name: "shortdescription",
      type: "text",
      title: "Short Description (for cards & listings)",
      group: "description",
    }),
    localizedText("summary", "Summary (bilingual, for cards & hero)", "description"),
    defineField({
      name: "noveldescription",
      title: "Full Novel Summary",
      group: "description",
      type: "array",
      of: [{ type: "block" }],
    }),
    localizedText("storyIntroduction", "Story Introduction", "description"),
    defineField({
      name: "aboutnovel",
      title: "About This Novel",
      group: "description",
      type: "array",
      of: [{ type: "block" }],
    }),
    defineField({
      name: "readingtime",
      type: "string",
      title: "Estimated Reading Time",
      description: "e.g. About 9 hours 45 minutes (116,984 words). Shown in Novel Details.",
      group: "description",
    }),
    defineField({
      name: "descriptionlanguage",
      type: "boolean",
      title: "Description is in Urdu",
      description: "Legacy flag for the Full Novel Summary rendering direction.",
      group: "description",
      initialValue: false,
    }),
    defineField({
      name: "contentFormat",
      type: "string",
      title: "Content Format",
      description: "Use 'complete' when the full story text is stored on this document instead of episodes.",
      group: "description",
      options: {
        list: [
          { title: "Episodic", value: "episodic" },
          { title: "Complete (full text here)", value: "complete" },
        ],
      },
    }),
    defineField({
      name: "fullStoryContent",
      title: "Full Story Content",
      description: "For complete short stories: the complete story text.",
      group: "description",
      type: "array",
      of: [{ type: "block" }],
    }),

    // Characters
    defineField({
      name: "characterintro",
      type: "text",
      title: "Characters Introduction",
      description: "A short line introducing the cast of this novel.",
      group: "characters",
    }),
    characterArray("mainCharacters", "Main Characters"),
    characterArray("sideCharacters", "Side Characters"),

    // Highlights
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
      description: "Shown on the novel page with FAQ schema. Keep answers short and factual.",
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

    // Author & notes
    defineField({
      name: "writer",
      type: "reference",
      title: "Writer",
      group: "author",
      readOnly: true,
      initialValue: { _ref: "e261df38-9273-4bdf-bed2-6db903573be8" },
      to: { type: "writer" },
      options: { filter: 'writername == "Huma Qureshi"' },
    }),
    localizedBlocks("authorNote", "Author's Note", "author"),
    defineField({
      name: "contentwarning",
      type: "text",
      title: "Content Warning",
      group: "author",
    }),
    localizedText("importantNote", "Important Note for Readers", "author"),

    // Details
    defineField({
      name: "numberofchapters",
      type: "number",
      title: "Number of Chapters / Episodes",
      group: "details",
    }),
    defineField({
      name: "numberofpages",
      type: "number",
      title: "Number of Pages (PDF)",
      group: "details",
    }),
    defineField({
      name: "featured",
      type: "boolean",
      title: "Featured Novel",
      description: "Featured novels appear in the homepage hero slider.",
      group: "details",
      initialValue: false,
    }),

    // Sneak peeks
    defineField({
      name: "sneakPeeks",
      type: "array",
      title: "Sneak Peeks",
      description: "Verbatim scene excerpts shown in a gallery on the novel page.",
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
            defineField({ name: "chapterReference", type: "string", title: "Chapter / Episode Reference" }),
            defineField({ name: "order", type: "number", title: "Display Order" }),
          ],
          preview: { select: { title: "caption", subtitle: "chapterReference", media: "image" } },
        }),
      ],
    }),

    // Download
    defineField({
      name: "pdfAvailability",
      type: "string",
      title: "PDF Availability",
      group: "download",
      options: {
        list: [
          { title: "Available", value: "available" },
          { title: "Unavailable", value: "unavailable" },
        ],
      },
    }),
    defineField({ name: "pdfurl", type: "string", title: "PDF Url", group: "download" }),
    defineField({
      name: "downloadfile",
      type: "file",
      title: "Downloadable PDF File",
      group: "download",
      options: { accept: "application/pdf" },
    }),
    defineField({ name: "downloadtitle", type: "string", title: "Download Display Title", group: "download" }),
    localizedText("downloadInstructions", "Download Instructions", "download"),
    defineField({ name: "downloadformat", type: "string", title: "Download File Format", group: "download" }),
    defineField({ name: "downloadsize", type: "string", title: "Download File Size", group: "download" }),
    defineField({ name: "externaldownloadurl", type: "url", title: "External Download URL", group: "download" }),
    defineField({ name: "downloadbuttonlabel", type: "string", title: "Download Button Label", group: "download" }),

    // Reading
    defineField({
      name: "enableonlinereading",
      type: "boolean",
      title: "Enable Online Reading",
      group: "reading",
      initialValue: true,
    }),
    defineField({
      name: "onlinereadingintro",
      type: "text",
      title: "Online Reading Introduction",
      group: "reading",
    }),
    defineField({ name: "youtubeurl", type: "string", title: "Youtube Url", group: "reading" }),
    defineField({
      name: "episodes",
      type: "array",
      title: "Episodes (curated order, optional)",
      description: "Optional curated episode list. The site also loads all released episodes automatically.",
      group: "reading",
      of: [defineArrayMember({ type: "reference", to: [{ type: "novel" }] })],
    }),

    // Related
    defineField({
      name: "relatednovels",
      type: "array",
      title: "Related Novels",
      group: "related",
      of: [defineArrayMember({ type: "reference", to: [{ type: "novelparent" }] })],
    }),

    // SEO
    defineField({ name: "seotitle", type: "string", title: "SEO Title", group: "seo" }),
    defineField({ name: "seodescription", type: "text", title: "SEO Description", group: "seo" }),
    defineField({
      name: "seoImage",
      type: "image",
      title: "SEO / Social Image",
      group: "seo",
      options: { hotspot: true },
    }),
    defineField({
      name: "noIndex",
      type: "boolean",
      title: "Hide from Search Engines (noindex)",
      group: "seo",
      initialValue: false,
    }),
  ],
});
