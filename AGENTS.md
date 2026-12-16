# Guide for AI coding assistants (Antigravity, Cursor, Copilot, Claude, etc.)

This is a **static site generator with zero dependencies**. Do NOT add React, Vite, Tailwind or any npm package.
Run: `npm run dev` (http://localhost:5173, live reload) · `npm run build` (outputs `dist/`).

## Where things are
- Text/data: `content/` → `site.mjs` (doctor, contact, hours, FAQs, SITE_URL, SOCIAL), `treatments.mjs` (13 treatment pages), `seo-meta.mjs` (title + meta description per route), `blog/*.md` (one Markdown file per article).
- Design: `theme/styles.css` (CSS variables at top; mobile rules at the bottom in `@media` blocks), `theme/main.js` (vanilla JS), `theme/icons.mjs` (`icon('name')`).
- Page templates: `scripts/build.mjs` — each page is an `add({ path, route, title, desc, keywords, schema, body: (ctx) => html })` call. Sections are template strings. Shared helpers: `btn()`, `icon()`, `portrait()`, `avatar()`, `faqList()`, `treatmentCard()`, `blogCard()`, `pageHero()`, `ctaBand()`.
- Links inside templates must use `ctx.href('/path/')` (needed for the preview build). Escape any text from content with `esc()`.

## Rules
1. Keep every page multi-page and pre-rendered (good for SEO). No client-side routing.
2. Every new page needs a short title (≤ 62 chars) and description (≤ 158 chars) in `content/seo-meta.mjs`.
3. One `<h1>` per page. Use `##` headings inside blog Markdown.
4. Brand colours: green `#0B3D2E`, gold `#C9A961`, cream `#F8F7F1`. Font: Poppins.
5. Never invent patient reviews, ratings, patient counts or success rates (NMC rules).
6. After changes run `npm run build` — it fails loudly if a blog file is missing required fields.

## Blog frontmatter (required: title, category, date, excerpt)
```
---
title: …
category: Ear Care | Sinus & Allergy | Children's ENT | Throat & Thyroid | …
date: YYYY-MM-DD
excerpt: …
keywords: comma, separated
takeaways:
  - …
draft: true   # optional — hides the post
---
```
