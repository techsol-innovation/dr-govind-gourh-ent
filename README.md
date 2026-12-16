# Dr. Govind Gourh — ENT Website

Fast, multi-page, SEO-first website. **No frameworks, no npm install** — just Node.js 18+.

## Run it
```bash
npm run dev      # http://localhost:5173 — live reload while you edit
npm run build    # creates dist/  → upload dist/ to Netlify (or any static host)
```

## Folder map — where to change what
```
content/                ← ALL TEXT lives here
  site.mjs              doctor, hospital, phone numbers, timings, fee, social links, FAQs, DOMAIN (SITE_URL)
  treatments.mjs        the 13 treatment pages (one object = one page)
  seo-meta.mjs          Google titles & descriptions per page
  blog/                 ONE .md FILE = ONE ARTICLE  (see below)
theme/                  ← DESIGN lives here
  styles.css            colours, fonts, layout (colour variables are at the very top)
  main.js               menu, forms, FAQ, small interactions
  icons.mjs             SVG icons
public/                 images & icons copied as-is (doctor photos, og-image, favicon)
scripts/
  build.mjs             turns content + theme into HTML pages (page layouts are here)
  dev.mjs               local server with live reload
dist/                   generated website — never edit by hand
```

## Blog — add / edit / delete an article
| Task | What to do |
|---|---|
| **Add** | Copy `content/blog/_TEMPLATE.md` → rename to `my-new-article.md` (this becomes the URL `/blog/my-new-article/`). Fill it in, set `draft: false` (or delete that line). |
| **Edit** | Open the `.md` file and change it. |
| **Hide** | Add `draft: true` at the top. |
| **Delete** | Delete the `.md` file. |

Read time, sorting by date, the blog list, sitemap and Google schema are all automatic.
Headings: `## Heading` (section) and `#### Sub-heading`. The table of contents is built from `##` headings.

## Common edits
- **Phone / timings / fee / address** → `content/site.mjs`
- **Instagram / YouTube / Google Business link** → `SOCIAL` in `content/site.mjs` (buttons appear automatically)
- **New treatment page** → copy one object in `content/treatments.mjs`, change `slug` + text, then add its title/description in `content/seo-meta.mjs`
- **Doctor photo** → replace files in `public/` (keep the same names)
- **Colours** → variables at the top of `theme/styles.css`
- **Domain** → `SITE_URL` in `content/site.mjs`, then `npm run build`

## Going live
1. `npm run build`
2. Netlify → site → **Deploys** → drag & drop the `dist` folder (or connect the repo; `netlify.toml` is ready).
3. Google Search Console → submit `https://<domain>/sitemap.xml`.
