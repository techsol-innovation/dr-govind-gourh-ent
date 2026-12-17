// ─────────────────────────────────────────────────────────────
//  Dr. Govind Gourh — static multi-page site generator
//  Usage:  npm run build   → dist/  (upload this folder to Netlify / any host)
//          npm run dev     → local server with live reload (scripts/dev.mjs)
//  You normally DON'T need to edit this file — content lives in /content,
//  design lives in /theme. See README.md / AGENTS.md.
//  Zero npm dependencies. Node 18+.
// ─────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, QR_PATH, DOCTOR, HOSPITAL, CONTACT, HOURS, SOCIAL, QUALIFICATIONS, CAREER, AWARDS, FAQS, HINDI_FAQS, REGIONAL_HUBS } from '../content/site.mjs';
import { CATEGORIES, TREATMENTS } from '../content/treatments.mjs';
import { icon } from '../theme/icons.mjs';
import { META } from '../content/seo-meta.mjs';
import { REVIEW_HELP } from '../content/review-suggestions.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const WANT_PREVIEW = process.argv.includes('--preview');
const DEV = process.argv.includes('--dev'); // injected by scripts/dev.mjs (adds live-reload)
const VERSION = Date.now().toString(36);

// ── helpers ─────────────────────────────────────────────────
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/^\d+\.\s*/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const T = Object.fromEntries(TREATMENTS.map((t) => [t.slug, t]));
const byCat = (id) => TREATMENTS.filter((t) => t.cat === id);
const catOf = (id) => CATEGORIES.find((c) => c.id === id);
const HAS_PHOTO = fs.existsSync(path.join(ROOT, 'public', DOCTOR.photo));
const waLink = (msg) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(msg)}`;

function inline(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>');
}
// Tiny markdown → HTML for blog posts (### headings, lists, hr, bold/italic, paragraphs)
function md(src) {
  const out = []; const toc = []; let list = null; let para = [];
  const flushP = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushL = () => { if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; } };
  for (const raw of src.split('\n')) {
    const l = raw.trim();
    if (!l) { flushP(); flushL(); continue; }
    let m;
    if ((m = l.match(/^(#{2,4})\s+(.*)/))) { flushP(); flushL(); const txt = m[2]; const id = slugify(txt); const lvl = m[1].length === 4 ? 4 : 3; if (lvl === 3) toc.push({ id, txt: txt.replace(/^\d+\.\s*/, '') }); out.push(`<h${lvl === 3 ? 2 : 3} id="${id}">${inline(txt.replace(/^\d+\.\s*/, ''))}</h${lvl === 3 ? 2 : 3}>`); continue; }
    if (/^---+$/.test(l)) { flushP(); flushL(); continue; }
    if ((m = l.match(/^[-*]\s+(.*)/))) { flushP(); if (!list || list.tag !== 'ul') { flushL(); list = { tag: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = l.match(/^\d+\.\s+(.*)/))) { flushP(); if (!list || list.tag !== 'ol') { flushL(); list = { tag: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = l.match(/^>\s?(.*)/))) { flushP(); flushL(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
    flushL(); para.push(l);
  }
  flushP(); flushL();
  return { html: out.join('\n'), toc };
}


// ── BLOG: every Markdown file in /content/blog is one article ──
// File name = URL (content/blog/my-post.md → /blog/my-post/).
// Files starting with "_" (like _TEMPLATE.md) and posts with "draft: true" are skipped.
function parseFrontmatter(raw, file) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`Blog file ${file} is missing the --- frontmatter --- block at the top.`);
  const data = {}; let listKey = null;
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) { data[listKey].push(item[1].trim()); continue; }
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (!kv) continue;
    const [, k, v] = kv;
    if (v === '') { data[k] = []; listKey = k; } else { data[k] = v.trim().replace(/^["']|["']$/g, ''); listKey = null; }
  }
  return { data, body: m[2] };
}
function loadBlog() {
  const dir = path.join(ROOT, 'content', 'blog');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !f.startsWith('_')).map((f) => {
    const { data, body } = parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8'), f);
    for (const req of ['title', 'category', 'date', 'excerpt']) if (!data[req]) throw new Error(`Blog file ${f}: "${req}" is required in the frontmatter.`);
    const words = body.split(/\s+/).filter(Boolean).length;
    const d = new Date(data.date + 'T00:00:00');
    return {
      slug: f.replace(/\.md$/, ''), title: data.title, category: data.category, date: data.date,
      publishDate: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
      readTime: `${Math.max(2, Math.round(words / 200))} min read`, excerpt: data.excerpt,
      seoKeywords: String(data.keywords || '').split(',').map((k) => k.trim()).filter(Boolean),
      keyClinicalTakeaways: Array.isArray(data.takeaways) ? data.takeaways : [],
      author: data.author || DOCTOR.name, authorRole: `${DOCTOR.title}, ${HOSPITAL.short} Indore`,
      reviewerBadge: `Written & medically reviewed by ${DOCTOR.name} (MPMC Reg. ${DOCTOR.regNumber})`,
      draft: String(data.draft) === 'true', content: body,
    };
  }).filter((b) => !b.draft).sort((a, b) => b.date.localeCompare(a.date));
}
let BLOG;
try { BLOG = loadBlog(); } catch (e) { console.error(`\n✖ ${e.message}\n`); process.exit(1); }

// ── routing context (real site vs single-file preview) ─────
const routeName = (p) => p.replace(/^\/|\/$/g, '').replace(/\//g, '--') || 'home';
const mkCtx = (preview) => ({
  preview,
  href: (p) => (preview ? `#${routeName(p)}` : p),
  asset: (f) => (preview ? '' : `/${f}`),
});

// ── shared UI pieces ────────────────────────────────────────
const btn = (ctx, to, label, cls = 'btn-gold', ic = 'arrow', ext = false) =>
  `<a class="btn ${cls}" href="${ext ? to : ctx.href(to)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${ic === 'arrow' ? '' : icon(ic)}<span>${label}</span>${ic === 'arrow' ? icon('arrow') : ''}</a>`;

function photoSrc(ctx, kind = 'photo') {
  const file = { cutout: DOCTOR.cutout, avatar: DOCTOR.avatar, photo: DOCTOR.photo }[kind];
  const full = path.join(ROOT, 'public', file);
  if (!fs.existsSync(full)) return null;
  if (ctx.preview) return `data:image/webp;base64,${fs.readFileSync(full).toString('base64')}`;
  return `/${file}`;
}
function logoSrc(ctx) {
  const full = path.join(ROOT, 'public', 'logo.webp');
  if (!fs.existsSync(full)) return '/logo.webp';
  if (ctx.preview) return `data:image/webp;base64,${fs.readFileSync(full).toString('base64')}`;
  return '/logo.webp';
}
const brandLogo = (ctx, cls = 'brand-mark') => `<span class="${cls}" aria-hidden="true"><img src="${logoSrc(ctx)}" alt="" width="46" height="46" decoding="async"></span>`;
function portrait(ctx, variant = 'photo', eager = false) {
  const src = photoSrc(ctx, 'photo');
  return `<figure class="portrait portrait-photo">${src ? `<img src="${src}" alt="${esc(DOCTOR.name)} (${esc(DOCTOR.alias)}) – ENT, Head & Neck Surgeon at Kokilaben Hospital, Indore" width="1040" height="1300" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : ''}</figure>`;
}
const avatar = (ctx) => { const src = photoSrc(ctx, 'avatar'); return src ? `<img class="avatar" src="${src}" alt="" width="56" height="56" loading="lazy">` : `<span class="by-mark">GG</span>`; };

const crumbs = (ctx, items) => `<nav class="crumbs" aria-label="Breadcrumb"><a href="${ctx.href('/')}">Home</a>${items.map(([l, p]) => `${icon('chevronRight')}${p ? `<a href="${ctx.href(p)}">${esc(l)}</a>` : `<span aria-current="page">${esc(l)}</span>`}`).join('')}</nav>`;

const pageHero = (ctx, { eyebrow, h1, lead, crumbs: c, side = '' }) => `
<section class="phero"><div class="wrap phero-in${side ? ' has-side' : ''}">
  <div>${c ? crumbs(ctx, c) : ''}${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}<h1>${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div>${side}
</div></section>`;

const faqList = (items, open = false) => `<div class="faq">${items.map(({ q, a }, i) => `<details class="faq-item"${open && i === 0 ? ' open' : ''}><summary><span>${esc(q)}</span>${icon('chevron')}</summary><div class="faq-a"><p>${esc(a)}</p></div></details>`).join('')}</div>`;

const treatmentCard = (ctx, t) => `<a class="tcard reveal" href="${ctx.href(`/${t.slug}/`)}"><span class="tcard-ic">${icon(catOf(t.cat).icon)}</span><span class="tcard-cat">${esc(catOf(t.cat).label)}</span><h3>${esc(t.name)}</h3><p>${esc(t.short)}</p><span class="more">Learn more ${icon('arrow')}</span></a>`;

const blogCard = (ctx, b) => `<a class="bcard reveal" data-cat="${esc(b.category)}" href="${ctx.href(`/blog/${b.slug}/`)}"><div class="bcard-top"><span class="chip">${esc(b.category)}</span><span class="muted">${esc(b.readTime)}</span></div><h3>${esc(b.title)}</h3><p>${esc(b.excerpt)}</p><div class="bcard-foot"><span>${esc(b.publishDate)}</span><span class="more">Read ${icon('arrow')}</span></div></a>`;

const hoursTable = () => `<table class="hours"><tbody>${HOURS.rows.map(([d, h]) => `<tr><th scope="row">${d}</th><td>${h}</td></tr>`).join('')}</tbody></table>`;

const mapBlock = (ctx) => ctx.preview
  ? `<a class="map map-static" href="${HOSPITAL.directions}" target="_blank" rel="noopener">${icon('pin')}<strong>${esc(HOSPITAL.name)}</strong><span>${esc(HOSPITAL.street)}, ${esc(HOSPITAL.area)}, Indore</span><span class="btn btn-gold btn-sm">Open in Google Maps ${icon('external')}</span></a>`
  : `<div class="map"><iframe src="${HOSPITAL.mapEmbed}" title="Map – ${esc(HOSPITAL.name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>`;

const ctaBand = (ctx) => `
<section class="cta-band"><div class="wrap cta-in reveal">
  <div><p class="eyebrow light">Ear · Nose · Throat · Head & Neck</p><h2>Get a clear diagnosis and an honest treatment plan.</h2><p>OPD at ${esc(HOSPITAL.short)}, Vijay Nagar, Indore · Mon–Sat · Consultation ${HOURS.fee}</p></div>
  <div class="cta-actions">${btn(ctx, '/book-appointment/', 'Book appointment', 'btn-gold', 'calendar')}<a class="btn btn-ghost-light" href="tel:${CONTACT.deskPhone}">${icon('phone')}<span>${CONTACT.deskDisplay}</span></a></div>
</div></section>`;

const socialLinks = () => Object.entries({ youtube: 'yt', instagram: 'insta', facebook: 'fb', linkedin: 'li' }).filter(([k]) => SOCIAL[k]).map(([k, ic]) => `<a href="${SOCIAL[k]}" target="_blank" rel="noopener" aria-label="${k}">${icon(ic)}</a>`).join('');

// ── layout ──────────────────────────────────────────────────
function header(ctx, current) {
  const nav = [['/', 'Home'], ['/about-dr-govind-gourh/', 'About'], ['/ent-treatments/', 'Treatments', true], ['/blog/', 'Health Blog'], ['/faq/', 'FAQ'], ['/contact/', 'Contact']];
  const mega = `<div class="mega" role="menu"><div class="mega-in">${CATEGORIES.map((c) => `<div class="mega-col"><p class="mega-h">${icon(c.icon)}${esc(c.label)}</p>${byCat(c.id).map((t) => `<a role="menuitem" href="${ctx.href(`/${t.slug}/`)}">${esc(t.name)}</a>`).join('')}</div>`).join('')}<div class="mega-col mega-cta"><p class="mega-h">Not sure where to start?</p><p>Book a consultation and get your ear, nose or throat problem examined properly.</p>${btn(ctx, '/book-appointment/', 'Book appointment', 'btn-gold btn-sm')}<a class="mega-all" href="${ctx.href('/ent-treatments/')}">All treatments ${icon('arrow')}</a></div></div></div>`;
  return `
<div class="topbar"><div class="wrap topbar-in">
  <span class="tb-item hide-sm">${icon('pin')}${esc(HOSPITAL.short)}, Vijay Nagar, Indore</span><span class="tb-item show-sm">${icon('pin')}Kokilaben, Indore</span>
  <span class="tb-item hide-sm">${icon('clock')}Mon–Fri 10:00–5:30 · Sat 10:00–5:00</span>
  <span class="tb-right"><a href="tel:${CONTACT.deskPhone}">${icon('phone')}${CONTACT.deskDisplay}</a><a href="${waLink('Hello, I would like to book an ENT appointment with Dr. Govind Gourh.')}" target="_blank" rel="noopener">${icon('chat')}WhatsApp</a></span>
</div></div>
<header class="hdr" id="top"><div class="wrap hdr-in">
  <a class="brand" href="${ctx.href('/')}" aria-label="${esc(DOCTOR.name)} – home">
    ${brandLogo(ctx)}
    <span class="brand-txt"><strong>${esc(DOCTOR.name)}</strong><small>${esc(DOCTOR.shortTitle)} · Indore</small></span>
  </a>
  <nav class="nav" aria-label="Main">${nav.map(([p, l, m]) => m
    ? `<div class="nav-dd"><a class="nav-a${current.startsWith('treat') ? ' on' : ''}" href="${ctx.href(p)}" aria-haspopup="true">${l}${icon('chevron')}</a>${mega}</div>`
    : `<a class="nav-a${current === routeName(p) || (p === '/blog/' && current.startsWith('blog')) ? ' on' : ''}" href="${ctx.href(p)}">${l}</a>`).join('')}</nav>
  <div class="hdr-cta">${btn(ctx, '/book-appointment/', 'Book Appointment', 'btn-green btn-sm', 'calendar')}</div>
  <a class="hdr-call" href="tel:${CONTACT.deskPhone}" aria-label="Call ${CONTACT.deskDisplay}">${icon('phone')}</a>
  <button class="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="drawer">${icon('menu')}</button>
</div></header>
<div class="drawer" id="drawer" aria-hidden="true"><div class="drawer-panel" role="dialog" aria-modal="true" aria-label="Menu">
  <div class="drawer-top"><a class="brand" href="${ctx.href('/')}">${brandLogo(ctx, 'brand-mark brand-mark-sm')}<span class="brand-txt"><strong>${esc(DOCTOR.name)}</strong><small>${esc(DOCTOR.shortTitle)}</small></span></a><button class="drawer-x" type="button" aria-label="Close menu">${icon('close')}</button></div>
  <div class="drawer-body">
    <div class="drawer-doc">${avatar(ctx)}<div><strong>${esc(DOCTOR.degrees)}</strong><span>${esc(HOSPITAL.short)}, Vijay Nagar, Indore</span></div></div>
    <nav class="drawer-nav" aria-label="Mobile">${nav.map(([p, l, m]) => m
      ? `<details class="drawer-dd"><summary><span class="dn-ic">${icon('steth')}</span><span>${l}</span>${icon('chevron')}</summary><div class="drawer-sub">${CATEGORIES.map((c) => `<p class="drawer-h">${esc(c.label)}</p>${byCat(c.id).map((t) => `<a href="${ctx.href(`/${t.slug}/`)}">${esc(t.name)}</a>`).join('')}`).join('')}<a class="drawer-all" href="${ctx.href(p)}">View all treatments ${icon('arrow')}</a></div></details>`
      : `<a class="dn${current === routeName(p) || (p === '/blog/' && current.startsWith('blog')) ? ' on' : ''}" href="${ctx.href(p)}"><span class="dn-ic">${icon({ '/': 'heart', '/about-dr-govind-gourh/': 'users', '/ent-treatments/': 'steth', '/blog/': 'book', '/faq/': 'chat', '/contact/': 'pin' }[p])}</span><span>${l}</span>${icon('chevronRight')}</a>`).join('')}</nav>
    <div class="drawer-hours">${icon('clock')}<span>Mon–Fri 10 AM–5:30 PM · Sat 10 AM–5 PM</span></div>
  </div>
  <div class="drawer-foot">${btn(ctx, '/book-appointment/', 'Book appointment', 'btn-green btn-block', 'calendar')}<div class="drawer-2"><a class="btn btn-outline" href="tel:${CONTACT.deskPhone}">${icon('phone')}<span>Call</span></a><a class="btn btn-outline" href="${waLink('Hello, I would like to book an ENT appointment with Dr. Govind Gourh.')}" target="_blank" rel="noopener">${icon('chat')}<span>WhatsApp</span></a></div></div>
</div></div>`;
}

function footer(ctx) {
  return `
<footer class="ftr"><div class="wrap">
  <div class="ftr-grid">
    <div class="ftr-about"><div class="ftr-brand">${brandLogo(ctx, 'brand-mark ftr-logo')}<div><p class="ftr-name">${esc(DOCTOR.name)}</p><p class="ftr-sub">${esc(DOCTOR.degrees)} · ${esc(DOCTOR.title)}</p></div></div><p>ENT, Head &amp; Neck Surgeon at ${esc(HOSPITAL.name)}, Indore. Also searched as ${esc(DOCTOR.alias)} (${DOCTOR.hindiName}).</p><p class="ftr-reg">${icon('shield')}${esc(DOCTOR.regCouncil)} Reg. No. ${DOCTOR.regNumber}</p><p class="ftr-links"><a href="${ctx.href('/ent-specialist-madhya-pradesh/')}">MP &amp; Central India OPD</a> · <a href="${ctx.href('/hindi-ent-guide-indore/')}" lang="hi">हिंदी जानकारी</a></p>${socialLinks() ? `<div class="social">${socialLinks()}</div>` : ''}</div>
    <div><p class="ftr-h">Ear &amp; Nose</p>${[...byCat('ear'), ...byCat('nose')].map((t) => `<a href="${ctx.href(`/${t.slug}/`)}">${esc(t.name)}</a>`).join('')}</div>
    <div><p class="ftr-h">Throat, Neck &amp; Kids</p>${[...byCat('throat'), ...byCat('headneck'), ...byCat('kids')].map((t) => `<a href="${ctx.href(`/${t.slug}/`)}">${esc(t.name)}</a>`).join('')}</div>
    <div><p class="ftr-h">Visit</p><p class="ftr-addr">${icon('pin')}<span>${esc(HOSPITAL.department)}<br>${esc(HOSPITAL.name)}<br>${esc(HOSPITAL.street)}, ${esc(HOSPITAL.area)}<br>Indore, ${esc(HOSPITAL.state)} ${HOSPITAL.pincode}</span></p><p class="ftr-addr">${icon('phone')}<span><a href="tel:${CONTACT.deskPhone}">${CONTACT.deskDisplay}</a> (Desk)<br><a href="tel:${CONTACT.directPhone}">${CONTACT.directDisplay}</a> (Clinic / WhatsApp)</span></p><p class="ftr-addr">${icon('mail')}<a href="mailto:${CONTACT.email}">${CONTACT.email}</a></p></div>
  </div>
  <div class="ftr-mantra"><p lang="sa">${DOCTOR.mantra}</p><span>${esc(DOCTOR.mantraMeaning)}</span></div>
  <div class="ftr-bottom"><p>© <span data-year>2026</span> ${esc(DOCTOR.name)}. All rights reserved.</p><nav>${[['/about-dr-govind-gourh/', 'About'], ['/blog/', 'Blog'], ['/privacy-policy/', 'Privacy'], ['/disclaimer/', 'Medical Disclaimer'], ['/terms/', 'Terms']].map(([p, l]) => `<a href="${ctx.href(p)}">${l}</a>`).join('')}</nav></div>
  <p class="ftr-note">Information on this website is for patient education and does not replace a consultation. In an emergency, go to the nearest hospital emergency department.</p>
</div></footer>
<div class="mbar" aria-label="Quick actions"><a href="tel:${CONTACT.deskPhone}">${icon('phone')}<span>Call</span></a><a href="${waLink('Hello, I would like to book an ENT appointment with Dr. Govind Gourh.')}" target="_blank" rel="noopener">${icon('chat')}<span>WhatsApp</span></a><a class="mbar-main" href="${ctx.href('/book-appointment/')}">${icon('calendar')}<span>Book OPD</span></a></div>
<a class="wa-float" href="${waLink('Hello, I would like to book an ENT appointment with Dr. Govind Gourh.')}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${icon('chat')}</a>
<div class="toast" role="status" aria-live="polite"></div>`;
}

// ── schema ──────────────────────────────────────────────────
const physicianId = `${SITE_URL}/#physician`;
const sameAs = Object.values(SOCIAL).filter(Boolean);
const baseSchema = () => [
  { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: `${DOCTOR.name} – ENT Specialist Indore`, alternateName: [DOCTOR.alias, DOCTOR.hindiName], inLanguage: 'en-IN', publisher: { '@id': physicianId } },
  {
    '@context': 'https://schema.org', '@type': ['Physician', 'MedicalBusiness'], '@id': physicianId,
    name: DOCTOR.name, alternateName: [DOCTOR.alias, DOCTOR.hindiName, 'Dr Govind Gaur ENT', 'Dr Govind Gourh ENT Indore'],
    description: `${DOCTOR.degrees}. ${DOCTOR.title} at ${HOSPITAL.name}, Indore. Ear, nose, throat, thyroid and head & neck surgery.`,
    url: `${SITE_URL}/`, image: `${SITE_URL}/${HAS_PHOTO ? DOCTOR.photo : 'og-image.jpg'}`, logo: `${SITE_URL}/logo.png`,
    telephone: CONTACT.deskPhone, email: CONTACT.email, priceRange: HOURS.fee,
    medicalSpecialty: ['Otolaryngologic', 'Surgical'],
    availableService: TREATMENTS.map((t) => ({ '@type': 'MedicalProcedure', name: t.name, url: `${SITE_URL}/${t.slug}/` })),
    address: { '@type': 'PostalAddress', streetAddress: `${HOSPITAL.street}, ${HOSPITAL.area}`, addressLocality: 'Indore', addressRegion: 'Madhya Pradesh', postalCode: HOSPITAL.pincode, addressCountry: 'IN' },
    geo: { '@type': 'GeoCoordinates', latitude: HOSPITAL.geo.lat, longitude: HOSPITAL.geo.lng },
    openingHoursSpecification: HOURS.schema.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
    areaServed: HOSPITAL.areaServed.map((n) => ({ '@type': n === 'Madhya Pradesh' ? 'State' : 'City', name: n })),
    hospitalAffiliation: { '@type': 'Hospital', name: HOSPITAL.name, address: { '@type': 'PostalAddress', streetAddress: `${HOSPITAL.street}, ${HOSPITAL.area}`, addressLocality: 'Indore', addressRegion: 'MP', postalCode: HOSPITAL.pincode, addressCountry: 'IN' } },
    alumniOf: QUALIFICATIONS.map((q) => ({ '@type': 'CollegeOrUniversity', name: q.place })),
    hasCredential: QUALIFICATIONS.map((q) => ({ '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: q.degree })),
    identifier: { '@type': 'PropertyValue', propertyID: 'MPMC Registration', value: DOCTOR.regNumber },
    memberOf: { '@type': 'Organization', name: 'Association of Otolaryngologists of India' },
    knowsAbout: ['Microscopic Ear Surgery', 'Tympanoplasty', 'Mastoidectomy', 'Cholesteatoma', 'FESS Sinus Surgery', 'Septoplasty', 'Allergic Rhinitis', 'Thyroidectomy', 'Head and Neck Oncology', 'Paediatric ENT', 'Vertigo & BPPV', 'Microlaryngeal Voice Surgery', 'Obstructive Sleep Apnea'],
    knowsLanguage: ['en', 'hi'],
    contactPoint: { '@type': 'ContactPoint', telephone: CONTACT.deskPhone, contactType: 'appointments', areaServed: 'IN-MP', availableLanguage: ['English', 'Hindi'] },
    ...(sameAs.length ? { sameAs } : {}),
  },
];
const breadcrumbSchema = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ...items].map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: `${SITE_URL}${p}` })) });
const faqSchema = (items) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const speakableSchema = (url, cssSelector = ['.hero-lead', '.aeo-box', '.takeaways', '.lead-p']) => ({ '@context': 'https://schema.org', '@type': 'WebPage', url, speakable: { '@type': 'SpeakableSpecification', cssSelector } });

// ── PAGES ───────────────────────────────────────────────────
const pages = [];
const add = (p) => pages.push(p);

// HOME
const TOP_SERVICES = ['tympanoplasty-surgery-indore', 'fess-sinus-surgery-indore', 'septoplasty-deviated-septum-indore', 'tonsillectomy-adenoidectomy-indore', 'thyroid-surgery-indore', 'vertigo-treatment-indore', 'hearing-loss-treatment-indore'];
const CONDITIONS = [
  ['Ear discharge', 'tympanoplasty-surgery-indore'], ['Hole in ear drum', 'tympanoplasty-surgery-indore'], ['Hearing loss', 'hearing-loss-treatment-indore'], ['Ringing in ears', 'hearing-loss-treatment-indore'],
  ['Vertigo / giddiness', 'vertigo-treatment-indore'], ['Chronic sinusitis', 'fess-sinus-surgery-indore'], ['Nasal polyps', 'fess-sinus-surgery-indore'], ['Blocked nose', 'septoplasty-deviated-septum-indore'],
  ['Deviated septum', 'septoplasty-deviated-septum-indore'], ['Sneezing & allergy', 'nasal-allergy-treatment-indore'], ['Tonsillitis', 'tonsillectomy-adenoidectomy-indore'], ['Adenoids in children', 'pediatric-ent-specialist-indore'],
  ['Snoring & sleep apnea', 'snoring-sleep-apnea-treatment-indore'], ['Hoarse voice', 'voice-disorder-treatment-indore'], ['Thyroid nodule / goitre', 'thyroid-surgery-indore'], ['Neck lump', 'head-neck-cancer-surgery-indore'],
  ['Mouth ulcer not healing', 'head-neck-cancer-surgery-indore'], ['Cholesteatoma', 'mastoidectomy-cholesteatoma-indore'],
];
const waFormQuick = (ctx) => `
<form class="wa-form reveal" data-wa="${CONTACT.whatsapp}" novalidate>
  <div class="fgrid">
    <label class="f"><span>Full name *</span><input name="name" required autocomplete="name" placeholder="Patient name"></label>
    <label class="f"><span>Mobile *</span><input name="phone" required type="tel" inputmode="tel" autocomplete="tel" placeholder="10-digit mobile"></label>
    <label class="f f-wide"><span>Concern</span><select name="concern"><option value="">Select (optional)</option>${CATEGORIES.map((c) => `<optgroup label="${esc(c.label)}">${byCat(c.id).map((t) => `<option>${esc(t.name)}</option>`).join('')}</optgroup>`).join('')}<option>Other / not sure</option></select></label>
    <label class="f f-wide"><span>Your question</span><textarea name="msg" rows="3" placeholder="e.g. My child snores at night and breathes through the mouth"></textarea></label>
  </div>
  <p class="f-err" role="alert" hidden></p>
  <button class="btn btn-green btn-lg btn-block" type="submit">${icon('chat')}<span>Send on WhatsApp</span></button>
  <p class="f-note">Goes straight to the clinic’s WhatsApp. Nothing is stored on this website.</p>
  <div class="wa-done" hidden>${icon('checkCircle')}<h3>Message ready</h3><p>WhatsApp should open with your details. If it didn’t, tap below.</p><a class="btn btn-green wa-open" href="#" target="_blank" rel="noopener">${icon('chat')}<span>Open WhatsApp</span></a></div>
</form>`;
const followBlock = () => (SOCIAL.instagram || SOCIAL.youtube) ? `<section class="sec" style="padding-top:0"><div class="wrap"><div class="follow reveal"><div><h2>Follow ${esc(DOCTOR.name)}</h2><p>Short videos and practical ENT tips — ear care, sinus, allergies, voice and children’s health.</p></div><div class="follow-links">${SOCIAL.instagram ? `<a class="btn btn-green" href="${SOCIAL.instagram}" target="_blank" rel="noopener">${icon('insta')}<span>Instagram</span></a>` : ''}${SOCIAL.youtube ? `<a class="btn btn-outline" href="${SOCIAL.youtube}" target="_blank" rel="noopener">${icon('yt')}<span>YouTube</span></a>` : ''}</div></div></div></section>` : '';

add({
  path: '/', route: 'home',
  title: '', desc: '',
  keywords: ['ENT specialist in Indore', 'ENT doctor Indore', 'ENT surgeon Indore', 'Dr Govind Gourh', 'Dr Govind Gaur', 'ENT doctor Vijay Nagar Indore', 'ENT doctor Kokilaben Hospital Indore', 'best ENT doctor in Indore', 'ear nose throat specialist Indore', 'कान नाक गला डॉक्टर इंदौर'],
  schema: [faqSchema([...FAQS.slice(0, 6), ...HINDI_FAQS]), speakableSchema(`${SITE_URL}/`, ['.hero-copy h1', '.hero-lead', '.intro p'])],
  body: (ctx) => `
<section class="hero"><div class="wrap hero-in">
  <div class="hero-copy">
    <span class="pill"><span class="dot"></span>OPD Mon–Sat · Kokilaben Hospital, Indore</span>
    <h1>Indore’s ENT, Head &amp; Neck Surgeon — <span class="hl">${esc(DOCTOR.name)}</span></h1>
    <p class="hero-lead">${DOCTOR.experienceYears} years of treating ear, nose, throat, thyroid and voice problems — from a careful endoscopic examination in the OPD to microscopic and endoscopic surgery when it is truly needed.</p>
    <ul class="hero-quals">${['MBBS, MS (ENT), DNB', 'Ex-Senior Resident, AIIMS Raipur', `MPMC Reg. ${DOCTOR.regNumber}`].map((c) => `<li>${icon('checkCircle')}${esc(c)}</li>`).join('')}</ul>
    <div class="hero-actions">${btn(ctx, '/book-appointment/', 'Book appointment', 'btn-green btn-lg', 'calendar')}<a class="btn btn-outline btn-lg" href="tel:${CONTACT.deskPhone}">${icon('phone')}<span>${CONTACT.deskDisplay}</span></a></div>
    <p class="hero-note">${icon('clock')}Mon–Fri 10 AM – 5:30 PM · Sat 10 AM – 5 PM · Consultation ${HOURS.fee}</p>
  </div>
  <div class="hero-visual">
    <div class="hero-disc" aria-hidden="true"></div>
    <img class="hero-photo" src="${photoSrc(ctx, 'cutout')}" alt="${esc(DOCTOR.name)} (${esc(DOCTOR.alias)}), ENT, Head & Neck Surgeon at Kokilaben Hospital Indore" width="900" height="1125" fetchpriority="high" decoding="async">
    <div class="hero-tag ht-1">${icon('award')}<div><strong>${DOCTOR.experienceYears} years</strong><span>ENT practice</span></div></div>
    <div class="hero-tag ht-2">${icon('hospital')}<div><strong>Kokilaben Hospital</strong><span>Vijay Nagar, Indore</span></div></div>
  </div>
</div></section>

<section class="stats"><div class="wrap stats-in">${[
    ['award', `${DOCTOR.experienceYears} years`, 'Clinical experience'],
    ['steth', `${DOCTOR.surgicalYears} years`, 'Focused on ENT surgery'],
    ['cap', 'MS + DNB', 'Two ENT post-graduate degrees'],
    ['shield', 'AIIMS Raipur', '3-year senior residency'],
  ].map(([ic, a, b]) => `<div class="stat">${icon(ic)}<div><strong>${a}</strong><span>${b}</span></div></div>`).join('')}</div></section>

<section class="sec"><div class="wrap intro reveal">
  <p class="eyebrow">ENT specialist in Indore</p>
  <h2>Looking for an ENT doctor in Indore?</h2>
  <p>${esc(DOCTOR.name)} (also written ${esc(DOCTOR.alias)}) sees patients at the Department of ENT, Head &amp; Neck Surgery, ${esc(HOSPITAL.name)}, Vijay Nagar. From a child’s snoring and ear infections to chronic sinusitis, ear-drum repair, vertigo, thyroid swellings and voice problems — every patient gets a proper examination, a clear explanation and an honest plan.</p>
</div></section>

<section class="sec sec-tint"><div class="wrap">
  <div class="sec-head row reveal"><div><p class="eyebrow">Specialities</p><h2>ENT treatments &amp; surgery</h2></div>${btn(ctx, '/ent-treatments/', 'All 13 treatments', 'btn-outline')}</div>
  <div class="svc reveal">${TOP_SERVICES.map((s, i) => { const t = T[s]; return `<a class="svc-item" href="${ctx.href(`/${t.slug}/`)}"><span class="svc-n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(t.name)}</h3><p>${esc(t.short)}</p><span class="more">Read more ${icon('arrow')}</span></a>`; }).join('')}
    <a class="svc-item svc-cta" href="${ctx.href('/book-appointment/')}"><span class="eyebrow light">Not sure what you need?</span><h3>Book an ENT consultation</h3><p>Get examined properly and receive a written plan.</p><span class="more" style="color:var(--gold)">Book now ${icon('arrow')}</span></a></div>
</div></section>

<section class="sec sec-mint"><div class="wrap">
  <div class="sec-head center reveal"><p class="eyebrow">Conditions</p><h2>Common problems treated</h2><p>Tap a problem to read about its causes, tests and treatment.</p></div>
  <div class="conds reveal">${CONDITIONS.map(([l, s]) => `<a class="cond" href="${ctx.href(`/${s}/`)}">${icon('chevronRight')}${esc(l)}</a>`).join('')}</div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-head reveal"><p class="eyebrow">Your visit</p><h2>How a consultation works</h2></div>
  <div class="steps4">${[
    ['calendar', 'Book a slot', 'Call the desk or send a WhatsApp message — you get a confirmed OPD time.'],
    ['scope', 'Proper examination', 'Ear microscopy, nasal endoscopy or hearing tests, often the same day.'],
    ['book', 'Clear plan', 'Findings shown on screen and explained in Hindi or English, with costs if surgery is needed.'],
    ['heart', 'Treatment & follow-up', 'Medicines first where possible; surgery at Kokilaben with planned review visits.'],
  ].map(([ic, h, p]) => `<div class="step4 reveal">${icon(ic)}<h3>${h}</h3><p>${p}</p></div>`).join('')}</div>
</div></section>

<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="hosp reveal">
    <div><p class="eyebrow">Currently practising at</p><strong>${esc(HOSPITAL.department)}, ${esc(HOSPITAL.name)}</strong><p>${esc(HOSPITAL.street)}, ${esc(HOSPITAL.area)}, Indore ${HOSPITAL.pincode}</p></div>
    <div><p class="eyebrow">OPD timings</p><strong>Mon – Fri · 10 AM – 5:30 PM</strong><p>Saturday 10 AM – 5 PM · Sunday emergency</p></div>
    <div><p class="eyebrow">Appointments</p><strong><a href="tel:${CONTACT.deskPhone}">${CONTACT.deskDisplay}</a></strong><p>WhatsApp ${CONTACT.directDisplay}</p></div>
  </div>
</div></section>

<section class="sec sec-tint"><div class="wrap ask">
  <div class="ask-copy reveal"><p class="eyebrow">Get in touch</p><h2>Have a question before your visit?</h2><p>Send your details and the clinic team will reply on WhatsApp with an appointment slot or guidance on what to bring.</p>
    <div class="ask-list"><a href="tel:${CONTACT.deskPhone}">${icon('phone')}<span><strong>${CONTACT.deskDisplay}</strong><span>Hospital appointment desk</span></span></a><a href="${waLink('Hello, I have a question for Dr. Govind Gourh.')}" target="_blank" rel="noopener">${icon('chat')}<span><strong>${CONTACT.directDisplay}</strong><span>Clinic WhatsApp</span></span></a><a href="${HOSPITAL.directions}" target="_blank" rel="noopener">${icon('pin')}<span><strong>Get directions</strong><span>Kokilaben Hospital, Vijay Nagar</span></span></a></div></div>
  ${waFormQuick(ctx)}
</div></section>

<section class="sec"><div class="wrap"><div class="reviews reveal">
  <div><div class="g-word" aria-label="Google"><b>G</b><b>o</b><b>o</b><b>g</b><b>l</b><b>e</b> <span style="color:var(--ink);font-weight:600">reviews</span></div><div class="stars" aria-hidden="true">${icon('star').repeat(5)}</div><h2 style="font-size:clamp(1.4rem,2.4vw,1.9rem)">Patients share their experience on Google</h2><p>Read independent reviews from patients treated by ${esc(DOCTOR.name)} — and if you have been treated, a few lines from you help other families in Indore choose with confidence.</p><div class="row-actions"><a class="btn btn-green" href="${SOCIAL.googleBusiness || HOSPITAL.reviews}" target="_blank" rel="noopener">${icon('star')}<span>Read reviews</span></a><a class="btn btn-outline" href="${SOCIAL.googleBusiness || HOSPITAL.reviews}" target="_blank" rel="noopener"><span>Write a review</span>${icon('external')}</a></div></div>
  <div class="rv-steps">${[['1', 'Open the Google listing using the button.'], ['2', 'Tap “Write a review” and choose your stars.'], ['3', 'Share a few honest lines about your treatment.']].map(([n, p]) => `<div class="rv-step"><b>${n}</b><p>${p}</p></div>`).join('')}</div>
</div></div></section>

${followBlock()}

<section class="sec sec-tint"><div class="wrap">
  <div class="sec-head row reveal"><div><p class="eyebrow">Health blog</p><h2>Latest from the blog</h2></div>${btn(ctx, '/blog/', 'All articles', 'btn-outline')}</div>
  <div class="bgrid">${BLOG.slice(0, 3).map((b) => blogCard(ctx, b)).join('')}</div>
</div></section>

<section class="sec"><div class="wrap split split-faq">
  <div class="reveal"><p class="eyebrow">FAQ</p><h2>Frequently asked questions</h2><p class="lead">Appointments, surgery, insurance and children’s ENT.</p>${btn(ctx, '/faq/', 'All FAQs', 'btn-outline')}</div>
  <div class="reveal">${faqList(FAQS.slice(0, 6), true)}<h3 class="hi-faq-h" lang="hi">हिंदी में सवाल-जवाब</h3><div lang="hi">${faqList(HINDI_FAQS)}</div></div>
</div></section>

<section class="sec sec-tint"><div class="wrap visit">
  <div class="visit-info reveal"><p class="eyebrow">Visit</p><h2>ENT OPD, Kokilaben Hospital</h2>
    <p class="addr">${icon('pin')}<span>${esc(HOSPITAL.department)}, ${esc(HOSPITAL.name)}, ${esc(HOSPITAL.street)}, ${esc(HOSPITAL.area)}, Indore ${HOSPITAL.pincode}<br><small>${esc(HOSPITAL.landmark)}</small></span></p>
    ${hoursTable()}
    <div class="row-actions"><a class="btn btn-green" href="${HOSPITAL.directions}" target="_blank" rel="noopener">${icon('pin')}<span>Get directions</span></a><a class="btn btn-outline" href="tel:${CONTACT.deskPhone}">${icon('phone')}<span>Call desk</span></a></div></div>
  <div class="reveal">${mapBlock(ctx)}</div>
</div></section>`,
});

// ABOUT
add({
  path: '/about-dr-govind-gourh/', route: 'about-dr-govind-gourh',
  title: `About ${DOCTOR.name} (${DOCTOR.alias}) | ENT Surgeon, Kokilaben Hospital Indore`,
  desc: `Profile of ${DOCTOR.name} (${DOCTOR.alias}) – MBBS, MS ENT (MGM Indore), DNB. Former Senior Resident AIIMS Raipur, now Consultant ENT, Head & Neck Surgeon at Kokilaben Hospital, Indore.`,
  keywords: ['Dr Govind Gourh', 'Dr Govind Gaur ENT', 'Dr Govind Gourh qualifications', 'ENT surgeon Kokilaben Indore', 'AIIMS trained ENT surgeon Indore'],
  crumbs: [['About', null]],
  schema: [{ '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: { '@id': physicianId } }],
  body: (ctx) => `
${pageHero(ctx, { crumbs: [['About', null]], eyebrow: 'About the doctor', h1: `${esc(DOCTOR.name)} <span class="h1-sub">${esc(DOCTOR.degrees)}</span>`, lead: `${esc(DOCTOR.title)}, ${esc(HOSPITAL.name)}, Indore. Also known as ${esc(DOCTOR.alias)} (${DOCTOR.hindiName}).`, side: `<div class="phero-photo">${portrait(ctx, 'about', true)}</div>` })}
<section class="sec"><div class="wrap split">
  <div class="prose reveal"><h2>A surgeon who listens first</h2>
    <p>${esc(DOCTOR.name)} is an ENT, Head &amp; Neck Surgeon with ${DOCTOR.experienceYears} years of clinical experience, including ${DOCTOR.surgicalYears} years focused on ear, nose, throat and head–neck surgery. He completed his MS in ENT &amp; Head and Neck Surgery at MGM Medical College, Indore, followed by the DNB in Otorhinolaryngology from the National Board of Examinations, New Delhi.</p>
    <p>He then spent three years as a Senior Resident at AIIMS Raipur, training in head and neck oncology, temporal-bone and skull-base anatomy, and emergency airway management. After serving as Consultant ENT Surgeon at Bombay Hospital, Indore, he joined ${esc(HOSPITAL.name)}, Indore in 2023.</p>
    <p>His day-to-day work covers microscopic ear surgery (tympanoplasty, mastoidectomy, stapes surgery), endoscopic sinus and nasal surgery, thyroid and salivary gland surgery, voice-box surgery, vertigo and children’s ENT. Patients often mention the time he takes to explain the problem on screen and to answer the family’s questions in plain Hindi or English.</p>
    <blockquote class="quote"><p lang="sa">${DOCTOR.mantra}</p><cite>${esc(DOCTOR.mantraMeaning)} — the principle behind his practice.</cite></blockquote></div>
  <aside class="facts-card reveal"><h3>At a glance</h3><dl>${[
    ['Speciality', 'ENT, Head & Neck Surgery'], ['Experience', `${DOCTOR.experienceYears} years`], ['Hospital', HOSPITAL.name + ', Indore'], ['Registration', `${DOCTOR.regCouncil} – ${DOCTOR.regNumber}`], ['Membership', DOCTOR.membership], ['Languages', 'Hindi, English'], ['Consultation', HOURS.fee],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${btn(ctx, '/book-appointment/', 'Book appointment', 'btn-gold', 'calendar')}</aside>
</div></section>
<section class="sec sec-tint"><div class="wrap">
  <div class="sec-head reveal"><p class="eyebrow">Education</p><h2>Qualifications</h2></div>
  <div class="quals">${QUALIFICATIONS.map((q) => `<div class="qual reveal">${icon('cap')}<span class="qual-y">${q.year}</span><h3>${esc(q.degree)}</h3><p>${esc(q.place)}</p></div>`).join('')}</div>
</div></section>
<section class="sec"><div class="wrap">
  <div class="sec-head reveal"><p class="eyebrow">Experience</p><h2>Career journey</h2></div>
  <ol class="timeline">${CAREER.map((c) => `<li class="reveal"><span class="tl-dot" aria-hidden="true"></span><p class="tl-when">${esc(c.period)}</p><h3>${esc(c.role)}</h3><p class="tl-where">${icon('hospital')}${esc(c.place)}</p><p>${esc(c.text)}</p></li>`).join('')}</ol>
</div></section>
<section class="sec sec-green"><div class="wrap">
  <div class="sec-head reveal"><p class="eyebrow light">Academics</p><h2>Awards, research &amp; training</h2></div>
  <div class="awards">${AWARDS.map((a) => `<div class="award reveal">${icon('award')}<h3>${esc(a.title)}</h3><p>${esc(a.where)}</p></div>`).join('')}</div>
</div></section>`,
});

// TREATMENTS HUB
add({
  path: '/ent-treatments/', route: 'ent-treatments',
  title: `ENT Treatments in Indore | Ear, Nose, Throat & Thyroid Surgery | ${DOCTOR.name}`,
  desc: `All ENT treatments by ${DOCTOR.name} at Kokilaben Hospital Indore – tympanoplasty, mastoidectomy, FESS sinus surgery, septoplasty, tonsillectomy, thyroid surgery, voice, vertigo, snoring and children’s ENT.`,
  keywords: ['ENT treatments Indore', 'ENT surgery Indore', 'ear surgery Indore', 'sinus surgery Indore', 'thyroid surgery Indore'],
  crumbs: [['Treatments', null]],
  schema: [{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: TREATMENTS.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/${t.slug}/`, name: t.name })) }],
  body: (ctx) => `
${pageHero(ctx, { crumbs: [['Treatments', null]], eyebrow: 'Treatments', h1: 'ENT treatments in Indore', lead: 'From a blocked nose to thyroid surgery — choose a condition to read about symptoms, tests, treatment options and recovery.' })}
<div class="jumpbar"><div class="wrap jumpbar-in">${CATEGORIES.map((c) => `<a href="#cat-${c.id}" data-jump="cat-${c.id}">${icon(c.icon)}${esc(c.label)}</a>`).join('')}</div></div>
${CATEGORIES.map((c, i) => `<section class="sec${i % 2 ? ' sec-tint' : ''}" id="cat-${c.id}"><div class="wrap"><div class="sec-head reveal"><p class="eyebrow">${icon(c.icon)}${esc(c.label)}</p><h2>${esc(c.blurb)}</h2></div><div class="tgrid">${byCat(c.id).map((t) => treatmentCard(ctx, t)).join('')}</div></div></section>`).join('')}`,
});

// TREATMENT PAGES
for (const t of TREATMENTS) {
  const cat = catOf(t.cat);
  const tFaqs = t.faqs.map(([q, a]) => ({ q, a }));
  const sections = [['overview', 'Overview'], ['symptoms', 'Symptoms'], ['causes', 'Causes'], ['diagnosis', 'Diagnosis'], ['treatment', 'Treatment options'], ['procedure', 'What to expect'], ['recovery', 'Recovery'], ['when', 'When to seek care'], ['faqs', 'FAQs']];
  add({
    path: `/${t.slug}/`, route: t.slug, kind: 'treatment',
    title: t.metaTitle, desc: t.metaDesc, keywords: [...t.keywords, DOCTOR.name, DOCTOR.alias],
    crumbs: [['Treatments', '/ent-treatments/'], [t.name, null]],
    schema: [
      { '@context': 'https://schema.org', '@type': 'MedicalWebPage', name: t.h1, url: `${SITE_URL}/${t.slug}/`, mainEntity: { '@type': 'MedicalCondition', name: t.name, associatedAnatomy: { '@type': 'AnatomicalStructure', name: cat.label } }, about: { '@type': 'MedicalProcedure', name: t.name, description: t.short, procedureType: 'https://schema.org/SurgicalProcedure' }, author: { '@id': physicianId }, reviewedBy: { '@id': physicianId }, lastReviewed: new Date().toISOString().slice(0, 10), audience: { '@type': 'Patient' }, specialty: 'Otolaryngologic', speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.aeo-box', '.lead-p'] } },
      faqSchema(tFaqs),
    ],
    body: (ctx) => `
${pageHero(ctx, {
      crumbs: [['Treatments', '/ent-treatments/'], [t.name, null]], eyebrow: `${icon(cat.icon)}${esc(cat.label)}`, h1: esc(t.h1), lead: esc(t.short),
      side: `<div class="quick reveal"><p class="quick-h">Quick facts</p><dl>${t.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><p class="quick-note">Typical figures — your plan may differ.</p></div>`,
    })}
<div class="wrap article-layout">
  <aside class="toc" aria-label="On this page"><p class="toc-h">On this page</p>${sections.map(([id, l]) => `<a href="#${id}" data-jump="${id}">${l}</a>`).join('')}
    <div class="toc-card"><p><strong>Consult ${esc(DOCTOR.name)}</strong></p><p>${esc(HOSPITAL.short)}, Vijay Nagar · ${HOURS.fee}</p>${btn(ctx, '/book-appointment/', 'Book appointment', 'btn-gold btn-sm', 'calendar')}<a class="toc-phone" href="tel:${CONTACT.deskPhone}">${icon('phone')}${CONTACT.deskDisplay}</a></div></aside>
  <article class="prose tprose">
    <div class="aeo-box"><strong>Quick Answer</strong><p>${esc(t.short)} ${esc(t.intro[1] || t.intro[0])}</p></div>
    <section id="overview">${t.intro.map((p) => `<p${p === t.intro[0] ? ' class="lead-p"' : ''}>${esc(p)}</p>`).join('')}</section>
    <section id="symptoms"><h2>Symptoms</h2><ul class="checks">${t.symptoms.map((s) => `<li>${icon('checkCircle')}${esc(s)}</li>`).join('')}</ul></section>
    <section id="causes"><h2>Common causes</h2><ul>${t.causes.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>
    <section id="diagnosis"><h2>How it is diagnosed</h2><div class="dx">${t.diagnosis.map(([h, p]) => `<div class="dx-item">${icon('scope')}<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div></div>`).join('')}</div></section>
    <section id="treatment"><h2>Treatment options</h2><div class="opts">${t.options.map(([h, p], i) => `<div class="opt"><span class="opt-n">${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div></section>
    <section id="procedure"><h2>What to expect</h2><ol class="steps">${t.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>
    <section id="recovery"><h2>Recovery</h2><div class="recov">${t.recovery.map(([w, p]) => `<div class="recov-item"><p class="recov-w">${esc(w)}</p><p>${esc(p)}</p></div>`).join('')}</div></section>
    <section id="when"><div class="alert">${icon('alert')}<div><h2>When to seek care urgently</h2><ul>${t.redFlags.map((s) => `<li>${esc(s)}</li>`).join('')}</ul><p>For emergencies, go to the Kokilaben Hospital Emergency or call ${CONTACT.deskDisplay}.</p></div></div></section>
    <section id="faqs"><h2>Frequently asked questions</h2>${faqList(tFaqs, true)}</section>
    <div class="author-box">${avatar(ctx)}<div><p><strong>Medically reviewed by ${esc(DOCTOR.name)}</strong>, ${esc(DOCTOR.degrees)} — ${esc(DOCTOR.title)}, ${esc(HOSPITAL.name)}, Indore. Reg. ${DOCTOR.regNumber}.</p><p class="muted">This page is for general information. Treatment is always individualised after examination.</p></div></div>
  </article>
</div>
<section class="sec sec-tint"><div class="wrap"><div class="sec-head reveal"><p class="eyebrow">Related</p><h2>Related treatments</h2></div><div class="tgrid">${t.related.map((s) => T[s]).filter(Boolean).map((r) => treatmentCard(ctx, r)).join('')}</div></div></section>`,
  });
}

// BLOG LIST
const blogCats = [...new Set(BLOG.map((b) => b.category))];
add({
  path: '/blog/', route: 'blog',
  title: `ENT Health Blog | Ear, Nose, Throat Advice from ${DOCTOR.name}, Indore`,
  desc: `Patient-friendly articles on sinusitis, ear drum perforation, children’s adenoids, thyroid nodules, hoarseness and vertigo by ENT surgeon ${DOCTOR.name}, Indore.`,
  keywords: ['ENT blog Indore', 'sinus surgery advice', 'ear infection advice', 'ENT doctor articles'],
  crumbs: [['Health Blog', null]],
  schema: [{ '@context': 'https://schema.org', '@type': 'Blog', name: `${DOCTOR.name} – ENT Health Blog`, url: `${SITE_URL}/blog/`, author: { '@id': physicianId }, blogPost: BLOG.map((b) => ({ '@type': 'BlogPosting', headline: b.title, url: `${SITE_URL}/blog/${b.slug}/`, datePublished: b.date })) }],
  body: (ctx) => `
${pageHero(ctx, { crumbs: [['Health Blog', null]], eyebrow: 'Health blog', h1: 'ENT advice, explained simply', lead: 'Clear, practical articles from the OPD — what is normal, what needs attention, and when surgery is (and isn’t) the answer.' })}
<section class="sec"><div class="wrap">
  <div class="cat-tabs" role="tablist">${['All', ...blogCats].map((c, i) => `<button type="button" role="tab" class="cat-tab${i ? '' : ' on'}" data-filter="${i ? esc(c) : 'all'}" aria-selected="${i ? 'false' : 'true'}">${esc(c)}</button>`).join('')}</div>
  <div class="bgrid" data-filter-grid>${BLOG.map((b) => blogCard(ctx, b)).join('')}</div>
</div></section>`,
});

// BLOG POSTS
for (const b of BLOG) {
  const { html, toc } = md(b.content);
  const relatedT = TREATMENTS.filter((t) => b.seoKeywords.join(' ').toLowerCase().split(/\W+/).some((w) => w.length > 4 && t.keywords.join(' ').toLowerCase().includes(w))).slice(0, 3);
  add({
    path: `/blog/${b.slug}/`, route: `blog--${b.slug}`, kind: 'post', ogType: 'article',
    title: `${b.title} | ${DOCTOR.name}`.slice(0, 120), desc: b.excerpt, keywords: b.seoKeywords,
    crumbs: [['Health Blog', '/blog/'], [b.title, null]],
    schema: [{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: b.title, description: b.excerpt, datePublished: b.date, dateModified: b.date, wordCount: b.content.split(/\s+/).filter(Boolean).length, author: { '@id': physicianId, '@type': 'Physician', name: DOCTOR.name }, publisher: { '@id': physicianId }, mainEntityOfPage: `${SITE_URL}/blog/${b.slug}/`, keywords: b.seoKeywords.join(', '), image: `${SITE_URL}/og-image.jpg`, speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.takeaways', '.phero .lead'] } }],
    body: (ctx) => `
${pageHero(ctx, { crumbs: [['Health Blog', '/blog/'], [b.category, null]], eyebrow: `${esc(b.category)} · ${esc(b.readTime)}`, h1: esc(b.title), lead: esc(b.excerpt) })}
<div class="wrap byline-wrap"><div class="byline">${avatar(ctx)}<div><strong>${esc(b.author)}</strong><span>${esc(b.authorRole)}</span></div><span class="by-date">${icon('calendar')}${esc(b.publishDate)}</span><button class="share" type="button" data-share>${icon('share')}<span>Share</span></button></div></div>
<div class="wrap article-layout">
  <aside class="toc" aria-label="In this article"><p class="toc-h">In this article</p>${toc.map((x) => `<a href="#${x.id}" data-jump="${x.id}">${esc(x.txt)}</a>`).join('')}<div class="toc-card"><p><strong>Need advice?</strong></p><p>Book an ENT consultation at Kokilaben Hospital, Indore.</p>${btn(ctx, '/book-appointment/', 'Book appointment', 'btn-gold btn-sm', 'calendar')}</div></aside>
  <article class="prose">
    ${b.keyClinicalTakeaways?.length ? `<div class="takeaways"><p class="tk-h">${icon('sparkle')}Key takeaways</p><ul>${b.keyClinicalTakeaways.map((k) => `<li>${inline(k)}</li>`).join('')}</ul></div>` : ''}
    ${html}
    <div class="author-box">${avatar(ctx)}<div><p><strong>${esc(b.reviewerBadge || `Written by ${DOCTOR.name}`)}</strong></p><p class="muted">For general education only. Please consult a doctor for advice about your own condition.</p></div></div>
  </article>
</div>
${relatedT.length ? `<section class="sec sec-tint"><div class="wrap"><div class="sec-head reveal"><p class="eyebrow">Related</p><h2>Related treatments</h2></div><div class="tgrid">${relatedT.map((r) => treatmentCard(ctx, r)).join('')}</div></div></section>` : ''}`,
  });
}

// APPOINTMENT
add({
  path: '/book-appointment/', route: 'book-appointment', noCta: true,
  title: `Book Appointment | ENT Specialist ${DOCTOR.name}, Kokilaben Hospital Indore`,
  desc: `Book an OPD appointment with ENT surgeon ${DOCTOR.name} (${DOCTOR.alias}) at Kokilaben Hospital, Vijay Nagar, Indore. WhatsApp ${CONTACT.directDisplay} or call ${CONTACT.deskDisplay}. Fee ${HOURS.fee}.`,
  keywords: ['book ENT appointment Indore', 'ENT OPD Kokilaben Indore', 'Dr Govind Gourh appointment', 'ENT doctor near me Indore'],
  crumbs: [['Book Appointment', null]],
  body: (ctx) => `
${pageHero(ctx, { crumbs: [['Book Appointment', null]], eyebrow: 'Appointment', h1: 'Book your ENT consultation', lead: 'Fill in a few details and send them on WhatsApp — the clinic team will confirm your slot. Prefer to talk? Call the hospital desk.' })}
<section class="sec"><div class="wrap appt">
  <form class="wa-form reveal" data-wa="${CONTACT.whatsapp}" novalidate>
    <div class="fgrid">
      <label class="f"><span>Patient name *</span><input name="name" required autocomplete="name" placeholder="Full name"></label>
      <label class="f"><span>Mobile number *</span><input name="phone" required type="tel" inputmode="tel" autocomplete="tel" placeholder="10-digit mobile" pattern="[0-9+ ]{10,15}"></label>
      <label class="f"><span>Age</span><input name="age" type="number" inputmode="numeric" min="0" max="110" placeholder="Years"></label>
      <label class="f"><span>Preferred date</span><input name="date" type="date"></label>
      <label class="f f-wide"><span>Concern</span><select name="concern"><option value="">Select a concern (optional)</option>${CATEGORIES.map((c) => `<optgroup label="${esc(c.label)}">${byCat(c.id).map((t) => `<option>${esc(t.name)}</option>`).join('')}</optgroup>`).join('')}<option>Other / not sure</option></select></label>
      <fieldset class="f f-wide"><legend>Preferred time</legend><div class="seg">${['Morning (10–1)', 'Afternoon (1–5:30)', 'Any time'].map((s, i) => `<label><input type="radio" name="slot" value="${s}"${i === 2 ? ' checked' : ''}><span>${s}</span></label>`).join('')}</div></fieldset>
      <label class="f f-wide"><span>Briefly describe the problem</span><textarea name="msg" rows="4" placeholder="e.g. left ear discharge for 2 years, reduced hearing"></textarea></label>
    </div>
    <p class="f-err" role="alert" hidden></p>
    <button class="btn btn-gold btn-lg btn-block" type="submit">${icon('chat')}<span>Send on WhatsApp</span></button>
    <p class="f-note">Your details go only to the clinic’s WhatsApp number — nothing is stored on this website.</p>
    <div class="wa-done" hidden>${icon('checkCircle')}<h3>Almost done</h3><p>WhatsApp should open with your message. If it didn’t, tap below.</p><a class="btn btn-green wa-open" href="#" target="_blank" rel="noopener">${icon('chat')}<span>Open WhatsApp</span></a></div>
  </form>
  <aside class="appt-side reveal">
    <div class="side-card side-dark"><p class="eyebrow light">Consultation</p><p class="fee">${HOURS.fee}</p><p>In-clinic OPD consultation including examination and counselling.</p>${hoursTable()}</div>
    <div class="side-card"><h3>Prefer to call?</h3><a class="callrow" href="tel:${CONTACT.deskPhone}">${icon('phone')}<span><strong>${CONTACT.deskDisplay}</strong><small>Hospital appointment desk</small></span></a><a class="callrow" href="tel:${CONTACT.directPhone}">${icon('chat')}<span><strong>${CONTACT.directDisplay}</strong><small>Clinic & WhatsApp</small></span></a></div>
    <div class="side-card"><h3>Please bring</h3><ul class="checks small">${['Previous prescriptions and reports', 'CT / MRI films or CD, audiogram if any', 'Current medicines list', 'Insurance card and photo ID'].map((x) => `<li>${icon('check')}${x}</li>`).join('')}</ul></div>
  </aside>
</div></section>`,
});

// FAQ
const faqCats = [...new Set(FAQS.map((f) => f.cat))];
add({
  path: '/faq/', route: 'faq',
  title: `ENT FAQs | Appointments, Surgery & Insurance | ${DOCTOR.name}, Indore`,
  desc: `Answers to common questions about ENT consultations, surgery, recovery, insurance and children’s ENT with ${DOCTOR.name} at Kokilaben Hospital, Indore.`,
  keywords: ['ENT doctor Indore FAQ', 'ENT surgery questions', 'best ENT doctor in Indore', 'ENT consultation fee Indore'],
  crumbs: [['FAQ', null]],
  schema: [faqSchema([...FAQS, ...HINDI_FAQS])],
  body: (ctx) => `
${pageHero(ctx, { crumbs: [['FAQ', null]], eyebrow: 'Help', h1: 'Frequently asked questions', lead: 'Everything patients usually ask before their first visit. Treatment-specific questions are answered on each treatment page.' })}
<section class="sec"><div class="wrap faq-page">
  ${faqCats.map((c) => `<div class="faq-group reveal"><h2>${esc(c)}</h2>${faqList(FAQS.filter((f) => f.cat === c))}</div>`).join('')}
  <div class="faq-group reveal" lang="hi"><h2>हिंदी में सवाल-जवाब</h2>${faqList(HINDI_FAQS)}</div>
</div></section>`,
});

// CONTACT
add({
  path: '/contact/', route: 'contact',
  title: `Contact ${DOCTOR.name} | ENT OPD, Kokilaben Hospital, Vijay Nagar, Indore`,
  desc: `Address, phone, WhatsApp, OPD timings and directions for ${DOCTOR.name}, ENT surgeon at Kokilaben Dhirubhai Ambani Hospital, Eastern Ring Road, Vijay Nagar, Indore 452010.`,
  keywords: ['ENT doctor contact Indore', 'Kokilaben Hospital Indore ENT OPD', 'ENT doctor Vijay Nagar', 'ENT doctor Nipania Indore'],
  crumbs: [['Contact', null]],
  body: (ctx) => `
${pageHero(ctx, { crumbs: [['Contact', null]], eyebrow: 'Contact', h1: 'Contact &amp; directions', lead: `ENT OPD at ${esc(HOSPITAL.name)}, Eastern Ring Road, Vijay Nagar / Nipania, Indore.` })}
<section class="sec"><div class="wrap">
  <div class="ccards">${[
    ['phone', 'Appointment desk', CONTACT.deskDisplay, `tel:${CONTACT.deskPhone}`],
    ['chat', 'WhatsApp', CONTACT.directDisplay, waLink('Hello, I would like to book an ENT appointment with Dr. Govind Gourh.')],
    ['mail', 'Email', CONTACT.email, `mailto:${CONTACT.email}`],
    ['pin', 'Directions', 'Open in Google Maps', HOSPITAL.directions],
  ].map(([ic, h, v, href]) => `<a class="ccard reveal" href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${icon(ic)}<span>${h}</span><strong>${esc(v)}</strong></a>`).join('')}</div>
  <div class="visit visit-contact">
    <div class="visit-info reveal"><h2>OPD address</h2><p class="addr">${icon('pin')}<span>${esc(HOSPITAL.department)}<br>${esc(HOSPITAL.name)}<br>${esc(HOSPITAL.street)}<br>${esc(HOSPITAL.area)}, Indore, ${esc(HOSPITAL.state)} ${HOSPITAL.pincode}<br><small>${esc(HOSPITAL.landmark)}</small></span></p><h3>OPD timings</h3>${hoursTable()}<p class="em-note">${icon('alert')}${esc(HOURS.emergency)}</p></div>
    <div class="reveal">${mapBlock(ctx)}</div>
  </div>
  <div class="areas reveal"><h2>Patients visit from across Indore &amp; MP</h2><p>${['Vijay Nagar', 'Nipania', 'Scheme 54', 'Scheme 78', 'Tulsi Nagar', 'Bicholi Mardana', 'Palasia', 'Rau', 'Bhawarkua', 'Rajendra Nagar', 'Dewas', 'Ujjain', 'Mhow', 'Pithampur', 'Dhar', 'Khargone'].map((a) => `<span class="chip">${a}</span>`).join('')}</p><div class="row-actions" style="margin-top:16px">${btn(ctx, '/ent-specialist-madhya-pradesh/', 'MP & Central India referral guide', 'btn-outline')}${btn(ctx, '/hindi-ent-guide-indore/', 'हिंदी में जानकारी देखें', 'btn-link', 'arrow')}</div></div>
</div></section>`,
});

// REGIONAL MP + HINDI GUIDE PAGES
add({
  path: '/ent-specialist-madhya-pradesh/', route: 'ent-specialist-madhya-pradesh',
  title: `ENT Surgeon in Madhya Pradesh | ${DOCTOR.name}, Indore`,
  desc: `Patients across Ujjain, Dewas, Bhopal, Ratlam & MP visit ${DOCTOR.name} (${DOCTOR.alias}) at Kokilaben Hospital, Indore.`,
  keywords: ['best ENT surgeon in Madhya Pradesh', 'ENT specialist Central India', 'ENT doctor Ujjain Dewas Ratlam Indore', 'Dr Govind Gourh MP referral', 'ENT surgeon near Bhopal Ujjain'],
  crumbs: [['Madhya Pradesh ENT Care', null]],
  schema: [speakableSchema(`${SITE_URL}/ent-specialist-madhya-pradesh/`, ['.aeo-box', '.lead'])],
  body: (ctx) => `
${pageHero(ctx, { crumbs: [['Madhya Pradesh ENT Care', null]], eyebrow: 'Madhya Pradesh & Central India', h1: `ENT, Head &amp; Neck Care Across Madhya Pradesh`, lead: `Why patients travel from Ujjain, Dewas, Bhopal, Ratlam, Dhar, Khargone and Khandwa to consult ${esc(DOCTOR.name)} (${esc(DOCTOR.alias)}) at Kokilaben Hospital, Indore.` })}
<section class="sec"><div class="wrap">
  <div class="aeo-box"><strong>Quick Summary for Outstation Families</strong><p>${esc(DOCTOR.name)} (${esc(DOCTOR.degrees)}, Ex-Senior Resident AIIMS Raipur, MPMC Reg. ${DOCTOR.regNumber}) runs Mon–Sat OPD (10 AM–5:30 PM, fee ${HOURS.fee}) at Kokilaben Dhirubhai Ambani Hospital on Eastern Ring Road, Vijay Nagar — directly accessible from the Agra–Bombay bypass without entering crowded city traffic. Same-day endoscopy and audiometry are usually completed in a single visit.</p></div>
  <div class="sec-head reveal" style="margin-top:42px"><p class="eyebrow">Regional Coverage</p><h2>Cities &amp; regions we commonly serve</h2></div>
  <div class="tgrid">${REGIONAL_HUBS.map((h) => `<div class="tcard reveal"><span class="tcard-cat">${esc(h.dist)}</span><h3>${esc(h.city)}</h3><p>${esc(h.focus)}</p></div>`).join('')}</div>
</div></section>
<section class="sec sec-tint"><div class="wrap">
  <div class="sec-head row reveal"><div><p class="eyebrow">Outstation Surgery Planning</p><h2>Coordinated care for minimal travel</h2></div>${btn(ctx, '/book-appointment/', 'Plan an outstation OPD slot', 'btn-green', 'calendar')}</div>
  <div class="steps4">${[
    ['chat', 'Pre-visit WhatsApp check', `Send prior reports, audiograms or CT films to ${CONTACT.directDisplay} before travelling so tests are scheduled smoothly.`],
    ['scope', 'Single-day OPD workup', 'Video endoscopy, ear microscopy, blood tests and CT/audiometry completed under one roof on the same day.'],
    ['shield', 'Clear hospital estimate', 'Cashless TPA desk check and written surgery estimate shared upfront — most ear and sinus procedures need only 1 night stay.'],
    ['heart', 'Planned follow-up', 'Clear post-op precautions and coordinated follow-up dates timed conveniently for outstation families.'],
  ].map(([ic, t, d]) => `<div class="step4 reveal">${icon(ic)}<h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
</div></section>`,
});

add({
  path: '/hindi-ent-guide-indore/', route: 'hindi-ent-guide-indore', lang: 'hi',
  title: `कान, नाक, गला विशेषज्ञ इंदौर | डॉ. गोविंद गौर (ENT)`,
  desc: `इंदौर के अनुभवी ENT सर्जन डॉ. गोविंद गौर (MS, DNB, Ex-AIIMS रायपुर) से कान के पर्दे, साइनस, टॉन्सिल, थायराइड व चक्कर के इलाज की पूरी जानकारी हिंदी में।`,
  keywords: ['कान नाक गला डॉक्टर इंदौर', 'डॉ गोविंद गौर इंदौर', 'कान के पर्दे का ऑपरेशन इंदौर', 'साइनस इलाज इंदौर', 'टॉन्सिल ऑपरेशन इंदौर', 'चक्कर आना इलाज इंदौर'],
  crumbs: [['हिंदी ENT गाइड', null]],
  schema: [faqSchema(HINDI_FAQS), speakableSchema(`${SITE_URL}/hindi-ent-guide-indore/`, ['.aeo-box', '.lead'])],
  body: (ctx) => `
${pageHero(ctx, { crumbs: [['हिंदी ENT गाइड', null]], eyebrow: 'हिंदी जानकारी · कोकिलाबेन हॉस्पिटल, इंदौर', h1: `${DOCTOR.hindiName} — कान, नाक, गला व सिर-गर्दन विशेषज्ञ`, lead: 'MBBS, MS (ENT – MGM इंदौर), DNB, पूर्व सीनियर रेज़िडेंट AIIMS रायपुर · एमपी मेडिकल काउंसिल रजि. MP12507' })}
<section class="sec" lang="hi"><div class="wrap">
  <div class="aeo-box"><strong>त्वरित जानकारी (ओपीडी एवं अपॉइंटमेंट)</strong><p>डॉ. गोविंद गौर (Dr. Govind Gourh / Gaur) सोमवार से शुक्रवार सुबह 10:00 से शाम 5:30 बजे और शनिवार सुबह 10:00 से शाम 5:00 बजे तक कोकिलाबेन धीरूभाई अंबानी हॉस्पिटल, विजय नगर / निपानिया, इंदौर में ओपीडी देखते हैं। परामर्श शुल्क ${HOURS.fee} है। अपॉइंटमेंट के लिए ${CONTACT.directDisplay} पर कॉल या WhatsApp करें।</p></div>
  <div class="sec-head reveal" style="margin-top:42px"><p class="eyebrow">प्रमुख उपचार</p><h2>प्रमुख कान, नाक, गला व थायराइड उपचार</h2></div>
  <div class="tgrid">${[
    ['कान के पर्दे का ऑपरेशन (Tympanoplasty)', 'माइक्रोस्कोप द्वारा कान के पर्दे का छेद बंद करना, कान बहना रोकना और सुनने की क्षमता सुधारना।', '/tympanoplasty-surgery-indore/'],
    ['साइनस की दूरबीन सर्जरी (FESS)', 'बिना किसी बाहरी चीरे के नाक के रास्ते साइनस ब्लॉकेज, पॉलिप और सिरदर्द का आधुनिक इलाज।', '/fess-sinus-surgery-indore/'],
    ['नाक की टेढ़ी हड्डी (Septoplasty)', 'नाक की बंद नली खोलने और रात में मुँह से साँस लेने व खर्राटों को कम करने की सर्जरी।', '/septoplasty-deviated-septum-indore/'],
    ['बच्चों के टॉन्सिल व एडेनॉइड्स', 'बार-बार गला खराब होना, सोते समय खर्राटे और मुँह खोलकर साँस लेने की समस्या का कोब्लेशन तकनीक से इलाज।', '/tonsillectomy-adenoidectomy-indore/'],
    ['थायराइड व गले की गांठ की सर्जरी', 'आवाज़ की नसों और कैल्शियम ग्रंथियों की सुरक्षा के साथ थायराइड नोड्यूल, गॉयटर व सिर-गर्दन की गांठों का इलाज।', '/thyroid-surgery-indore/'],
    ['चक्कर (Vertigo) व सुनाई कम देना', 'BPPV चक्कर का ओपीडी में एप्ले मैन्यूवर से इलाज, अचानक कम सुनाई देना (72 घंटे के भीतर इमरजेंसी इलाज) और टिनिटस की जाँच।', '/vertigo-treatment-indore/'],
  ].map(([h, d, p]) => `<a class="tcard reveal" href="${ctx.href(p)}"><h3>${h}</h3><p>${d}</p><span class="more">विस्तार से पढ़ें ${icon('arrow')}</span></a>`).join('')}</div>
</div></section>
<section class="sec sec-tint" lang="hi"><div class="wrap narrow">
  <div class="sec-head reveal"><p class="eyebrow">अक्सर पूछे जाने वाले सवाल</p><h2>मरीज़ों के मुख्य सवाल-जवाब</h2></div>
  ${faqList(HINDI_FAQS, true)}
</div></section>`,
});

// LEGAL
const legal = (route, h1, paras) => add({
  path: `/${route}/`, route, title: `${h1} | ${DOCTOR.name}`, desc: `${h1} for the website of ${DOCTOR.name}, ENT surgeon, Indore.`, keywords: [], crumbs: [[h1, null]], noindex: false,
  body: (ctx) => `${pageHero(ctx, { crumbs: [[h1, null]], h1 })}<section class="sec"><div class="wrap narrow prose">${paras.map(([h, p]) => `${h ? `<h2>${h}</h2>` : ''}<p>${p}</p>`).join('')}<p class="muted">Last updated: ${new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p></div></section>`,
});
legal('disclaimer', 'Medical Disclaimer', [
  ['', 'The content on this website is for general information and patient education only. It is not a substitute for professional medical advice, diagnosis or treatment.'],
  ['No doctor–patient relationship', 'Reading this website or contacting the clinic through it does not create a doctor–patient relationship. Treatment decisions are made only after an in-person consultation and examination.'],
  ['Individual results vary', 'Recovery times, outcomes and costs mentioned are typical and indicative. Your own results depend on your condition, health and other factors.'],
  ['Emergencies', 'Do not use this website or WhatsApp for emergencies. Go to the nearest hospital emergency department.'],
  ['Compliance', 'This website is maintained in keeping with the National Medical Commission (NMC) guidelines on professional conduct and does not make claims of guaranteed results.'],
]);
legal('privacy-policy', 'Privacy Policy', [
  ['', 'This website does not use accounts, store forms or run advertising trackers.'],
  ['Appointment requests', 'When you use the appointment form, your details are placed into a WhatsApp message that you send yourself. Nothing is stored on this website’s server.'],
  ['Third-party services', 'Embedded Google Maps and Google Fonts may collect technical data as described in Google’s privacy policy. Links to WhatsApp, Google and social networks are governed by their own policies.'],
  ['Contact', `For privacy questions write to ${CONTACT.email}.`],
]);
legal('terms', 'Terms of Use', [
  ['', 'By using this website you agree to these terms.'],
  ['Use of content', 'Text and design on this website belong to the doctor. You may share links freely; please do not copy content without permission.'],
  ['Accuracy', 'Information is reviewed periodically but may change. Timings, fees and contact details should be confirmed with the hospital desk.'],
  ['Limitation', 'The doctor is not liable for decisions taken solely on the basis of information on this website without a consultation.'],
]);

// CONNECT — the page the printed QR code opens (/connect/).
// Flow: 1) Google review  →  2) Instagram / YouTube / Facebook  →  3) website, booking, WhatsApp.
// Empty links in SOCIAL (content/site.mjs) are hidden automatically.
const connectRow = (href, ic, cls, title, sub, cta) => href ? `<a class="cx-row" href="${href}" target="_blank" rel="noopener"><span class="cx-ic ${cls}">${icon(ic)}</span><span class="cx-txt"><strong>${title}</strong><small>${sub}</small></span><span class="cx-cta">${cta}</span></a>` : '';
add({
  path: QR_PATH, route: 'connect', bare: true, noindex: true, noCta: true,
  title: `Review & follow ${DOCTOR.name} | ENT Surgeon, Indore`, desc: `Thank you for visiting ${DOCTOR.name}. Share your experience on Google and follow for ENT health tips on Instagram, YouTube and Facebook.`, keywords: [],
  body: (ctx) => `
<section class="cx"><div class="cx-card">
  <header class="cx-head">${avatar(ctx)}<h1>${esc(DOCTOR.name)}</h1><p>${esc(DOCTOR.degrees)} · ENT, Head &amp; Neck Surgeon<br>${esc(HOSPITAL.short)}, Indore</p></header>

  <div class="cx-step" id="cx-review"><span class="cx-num">1</span>
    <div class="rv-top"><h2 data-t="How was your visit?|आपका अनुभव कैसा रहा?">How was your visit?</h2><div class="lang" role="group" aria-label="Language"><button type="button" class="on" data-lang="en">EN</button><button type="button" data-lang="hi">हिंदी</button></div></div>
    <p data-t="Tap the stars — we’ll help you write a short Google review.|स्टार पर टैप करें — Google रिव्यू लिखने में हम मदद करेंगे।">Tap the stars — we’ll help you write a short Google review.</p>
    <div class="rate" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="false" aria-label="${n} star${n > 1 ? 's' : ''}" data-star="${n}">${icon('star')}</button>`).join('')}</div>
    <p class="rate-label" aria-live="polite"></p>
    <div class="rv-builder" hidden>
      <p class="rv-q" data-t="What did you visit for?|किस समस्या के लिए आए थे?">What did you visit for?</p><div class="chips" data-chips="topics"></div>
      <p class="rv-q" data-show="good" data-t="What did you like?|क्या अच्छा लगा?">What did you like?</p><div class="chips" data-chips="good"></div>
      <p class="rv-q" data-show="improve" data-t="What could be better?|क्या बेहतर हो सकता है?">What could be better?</p><div class="chips" data-chips="improve"></div>
      <label class="rv-text"><span data-t="Your review — edit anything you like|आपका रिव्यू — जो चाहें बदल सकते हैं">Your review — edit anything you like</span><textarea rows="5"></textarea></label>
      <button type="button" class="rv-shuffle">${icon('sparkle')}<span data-t="Different wording|दूसरे शब्दों में">Different wording</span></button>
      <button type="button" class="btn btn-green btn-lg btn-block" data-review data-copy-review>${icon('external')}<span data-t="Copy &amp; open Google review|कॉपी करें और Google पर जाएँ">Copy &amp; open Google review</span></button>
      <p class="rv-hint" data-t="On Google: tap the same stars, then long-press the text box and choose Paste.|Google पर: वही स्टार चुनें, फिर टेक्स्ट बॉक्स पर देर तक दबाएँ और Paste चुनें।">On Google: tap the same stars, then long-press the text box and choose Paste.</p>
    </div>
    <a class="rv-skip" data-review href="${SOCIAL.googleReview || SOCIAL.googleBusiness || HOSPITAL.reviews}" target="_blank" rel="noopener" data-t="Write on Google without suggestions →|बिना सुझाव के सीधे Google पर लिखें →">Write on Google without suggestions →</a>
    <p class="cx-thanks">${icon('checkCircle')}<span data-t="Thank you for your review!|रिव्यू के लिए धन्यवाद!">Thank you for your review!</span></p>
    <script type="application/json" id="rv-data">${JSON.stringify({ ...REVIEW_HELP, doc: DOCTOR.name, hosp: HOSPITAL.short, url: SOCIAL.googleReview || SOCIAL.googleBusiness || HOSPITAL.reviews }).replace(/</g, '\\u003c')}</script>
  </div>

  <div class="cx-step" id="cx-follow"><span class="cx-num">2</span>
    <h2 data-t="Follow for ENT health tips|ENT हेल्थ टिप्स के लिए फ़ॉलो करें">Follow for ENT health tips</h2>
    <p>Short videos on ear care, sinus, allergies, voice and children’s health.</p>
    <div class="cx-list">
      ${connectRow(SOCIAL.instagram, 'insta', 'ig', 'Instagram', 'Reels & health tips', 'Follow')}
      ${connectRow(SOCIAL.youtube, 'yt', 'yt', 'YouTube', 'Detailed videos', 'Subscribe')}
      ${connectRow(SOCIAL.facebook, 'fb', 'fb', 'Facebook', 'Updates & posts', 'Like')}
      ${!(SOCIAL.instagram || SOCIAL.youtube || SOCIAL.facebook) ? '<p class="muted">Social links coming soon.</p>' : ''}
    </div>
  </div>

  <div class="cx-more">
    <a href="${ctx.href('/')}">${icon('heart')}<span>Website</span></a>
    <a href="${ctx.href('/book-appointment/')}">${icon('calendar')}<span>Book OPD</span></a>
    <a href="${waLink('Hello, I would like to book an ENT appointment with Dr. Govind Gourh.')}" target="_blank" rel="noopener">${icon('chat')}<span>WhatsApp</span></a>
    <a href="tel:${CONTACT.deskPhone}">${icon('phone')}<span>Call</span></a>
  </div>
  <p class="cx-foot">${CONTACT.deskDisplay} · Mon–Sat OPD</p>
</div></section>`,
});

// 404
add({
  path: '/404', route: 'not-found', file: '404.html', noindex: true, noCta: true,
  title: `Page not found | ${DOCTOR.name}`, desc: 'This page could not be found.', keywords: [],
  body: (ctx) => `<section class="sec nf"><div class="wrap narrow center"><p class="nf-code">404</p><h1>This page could not be found</h1><p>It may have moved. Try one of these instead:</p><div class="row-actions center">${btn(ctx, '/', 'Home', 'btn-gold')}${btn(ctx, '/ent-treatments/', 'Treatments', 'btn-outline')}${btn(ctx, '/book-appointment/', 'Book appointment', 'btn-outline', 'calendar')}</div></div></section>`,
});

// apply short search titles/descriptions
for (const p of pages) { const m = META[p.route]; if (m) { if (m[0]) p.title = m[0]; if (m[1]) p.desc = m[1]; } }

// ── render ──────────────────────────────────────────────────
const CSS = fs.readFileSync(path.join(ROOT, 'theme/styles.css'), 'utf8');
const JS = fs.readFileSync(path.join(ROOT, 'theme/main.js'), 'utf8');
const minCss = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,>])\s*/g, '$1').replace(/;}/g, '}').trim();
const FONT = 'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap';

function headTags(ctx, p) {
  const url = `${SITE_URL}${p.path === '/404' ? '/' : p.path}`;
  const schema = [...baseSchema(), ...(p.crumbs ? [breadcrumbSchema(p.crumbs.map(([n, pp]) => [n, pp || p.path]))] : []), ...(p.schema || [])];
  const altUrls = p.lang === 'hi'
    ? `<link rel="alternate" hreflang="hi-IN" href="${url}"><link rel="alternate" hreflang="en-IN" href="${SITE_URL}/"><link rel="alternate" hreflang="x-default" href="${SITE_URL}/">`
    : `<link rel="alternate" hreflang="en-IN" href="${url}"><link rel="alternate" hreflang="x-default" href="${url}">`;
  return `<meta charset="utf-8">
<script>document.documentElement.classList.add('js')</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
${p.keywords?.length ? `<meta name="keywords" content="${esc(p.keywords.join(', '))}">` : ''}
<meta name="author" content="${esc(DOCTOR.name)}">
<meta name="robots" content="${p.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}">
<link rel="canonical" href="${url}">
${p.noindex ? '' : altUrls}
<meta name="theme-color" content="#0B3D2E">
<meta name="geo.region" content="IN-MP"><meta name="geo.placename" content="Indore"><meta name="geo.position" content="${HOSPITAL.geo.lat};${HOSPITAL.geo.lng}"><meta name="ICBM" content="${HOSPITAL.geo.lat}, ${HOSPITAL.geo.lng}">
<meta property="og:type" content="${p.ogType || 'website'}"><meta property="og:site_name" content="${esc(DOCTOR.name)} – ENT Surgeon, Indore"><meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE_URL}/og-image.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(DOCTOR.name)} – ENT, Head & Neck Surgeon, Indore">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.title)}"><meta name="twitter:description" content="${esc(p.desc)}"><meta name="twitter:image" content="${SITE_URL}/og-image.jpg">
<link rel="icon" href="${ctx.asset('favicon.svg')}" type="image/svg+xml"><link rel="apple-touch-icon" href="${ctx.asset('apple-touch-icon.png')}"><link rel="manifest" href="${ctx.asset('site.webmanifest')}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONT}">
${schema.map((s) => `<script type="application/ld+json">${JSON.stringify(s).replace(/</g, '\\u003c')}</script>`).join('\n')}`;
}

function renderPage(p) {
  const ctx = mkCtx(false);
  return `<!DOCTYPE html>
<html lang="${p.lang === 'hi' ? 'hi-IN' : 'en-IN'}">
<head>
${headTags(ctx, p)}
<link rel="stylesheet" href="/assets/site.css?v=${VERSION}">
<script src="/assets/site.js?v=${VERSION}" defer></script>${DEV ? `<script>new EventSource('/__reload').onmessage=()=>location.reload()</script>` : ''}
</head>
<body data-route="${p.route}">
<a class="skip" href="#main">Skip to content</a>
${p.bare ? '' : header(ctx, p.route)}
<main id="main">${p.body(ctx)}${p.noCta ? '' : ctaBand(ctx)}</main>
${p.bare ? '<div class="toast" role="status" aria-live="polite"></div>' : footer(ctx)}
</body>
</html>`;
}

function renderPreview() {
  const ctx = mkCtx(true);
  const home = pages[0];
  const routes = pages.map((p) => `<div class="route" data-route="${p.route}" data-title="${esc(p.title)}"${p.route === 'home' ? '' : ' hidden'}>${p.body(ctx)}${p.noCta ? '' : ctaBand(ctx)}</div>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
${headTags(ctx, home).replace(/<link rel="(icon|apple-touch-icon|manifest)"[^>]*>/g, '')}
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(fs.readFileSync(path.join(ROOT, 'public/favicon.svg'), 'utf8'))}">
<style>${minCss(CSS)}</style>
</head>
<body data-route="home" data-preview>
${header(ctx, 'home')}
<main id="main">${routes}</main>
${footer(ctx)}
<script>${JS}</script>
</body>
</html>`;
}

// ── write ───────────────────────────────────────────────────
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'assets/site.css'), minCss(CSS));
fs.writeFileSync(path.join(DIST, 'assets/site.js'), JS);
// copy /public (skip big source images and files the build generates itself)
const SKIP_PUBLIC = new Set(['dr-govind-gourh.png', 'robots.txt', 'sitemap.xml', 'index.html']);
for (const f of fs.readdirSync(path.join(ROOT, 'public'))) {
  const src = path.join(ROOT, 'public', f);
  if (SKIP_PUBLIC.has(f) || fs.statSync(src).isDirectory()) continue;
  fs.copyFileSync(src, path.join(DIST, f));
}
for (const p of pages) {
  const out = p.file ? path.join(DIST, p.file) : path.join(DIST, p.path, 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, renderPage(p));
}
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.noindex).map((p) => `  <url><loc>${SITE_URL}${p.path}</loc><lastmod>${today}</lastmod><priority>${p.path === '/' ? '1.0' : p.kind === 'treatment' ? '0.9' : p.kind === 'post' ? '0.7' : '0.8'}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\n# AI & Answer Engine Crawlers explicitly welcomed (GEO / AEO)\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: ChatGPT-User\nAllow: /\nUser-agent: GPTBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\nUser-agent: Applebot-Extended\nAllow: /\nUser-agent: bingbot\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n# LLM-readable practice & procedure index: ${SITE_URL}/llms.txt\n`);
const llmsSummary = [
  `# ${DOCTOR.name} (${DOCTOR.alias} / ${DOCTOR.hindiName}) — ENT, Head & Neck Surgeon, Indore`,
  ``,
  `> Official clinical website for ${DOCTOR.name} (${DOCTOR.degrees}), Consultant ENT, Head & Neck Surgeon at ${HOSPITAL.name}, Vijay Nagar / Nipania, Indore, Madhya Pradesh, India. Ex-Senior Resident at AIIMS Raipur (2016–2019). MPMC Reg. No. ${DOCTOR.regNumber}.`,
  ``,
  `## Practice Facts (Verified Entity Data)`,
  `- Name: ${DOCTOR.name} (also phonetically searched as "${DOCTOR.alias}" and "${DOCTOR.hindiName}")`,
  `- Qualifications: ${QUALIFICATIONS.map((q) => `${q.degree} (${q.place}, ${q.year})`).join('; ')}`,
  `- Experience: ${DOCTOR.experienceYears} years clinical ENT practice (${DOCTOR.surgicalYears} years surgical ENT focus)`,
  `- Hospital: ${HOSPITAL.department}, ${HOSPITAL.name}, ${HOSPITAL.street}, ${HOSPITAL.area}, Indore, MP ${HOSPITAL.pincode}`,
  `- OPD Hours: Mon–Fri 10:00 AM – 5:30 PM; Sat 10:00 AM – 5:00 PM; Sun Emergency on-call`,
  `- Consultation Fee: ${HOURS.fee}`,
  `- Phone & WhatsApp: ${CONTACT.directDisplay} (${CONTACT.directPhone})`,
  `- Website: ${SITE_URL}/`,
  `- Areas Served: ${HOSPITAL.areaServed.join(', ')}`,
  ``,
  `## Core Pages`,
  `- Home: ${SITE_URL}/`,
  `- About & Credentials: ${SITE_URL}/about-dr-govind-gourh/`,
  `- All 13 ENT Treatments Hub: ${SITE_URL}/ent-treatments/`,
  `- Madhya Pradesh & Central India Referral Guide: ${SITE_URL}/ent-specialist-madhya-pradesh/`,
  `- Hindi ENT Guide (हिंदी जानकारी): ${SITE_URL}/hindi-ent-guide-indore/`,
  `- Book Appointment (WhatsApp / Desk): ${SITE_URL}/book-appointment/`,
  `- Frequently Asked Questions: ${SITE_URL}/faq/`,
  `- Contact & Directions: ${SITE_URL}/contact/`,
  `- Full Markdown Context for AI Engines: ${SITE_URL}/llms-full.txt`,
  ``,
  `## 13 ENT Treatments & Surgical Pages`,
  ...TREATMENTS.map((t) => `- [${t.name}](${SITE_URL}/${t.slug}/): ${t.short}`),
  ``,
  `## Clinical Health Blog Articles (${BLOG.length} Articles)`,
  ...BLOG.map((b) => `- [${b.title}](${SITE_URL}/blog/${b.slug}/) (${b.date}): ${b.excerpt}`),
  ``,
].join('\n');
fs.writeFileSync(path.join(DIST, 'llms.txt'), llmsSummary);
const llmsFull = [
  llmsSummary,
  `## Detailed Procedure Summaries & FAQs`,
  ...TREATMENTS.map((t) => [
    `### ${t.h1} (${SITE_URL}/${t.slug}/)`,
    t.intro.join('\n\n'),
    `Quick Facts: ${t.facts.map(([k, v]) => `${k}: ${v}`).join(' | ')}`,
    ...t.faqs.map(([q, a]) => `Q: ${q}\nA: ${a}`),
    ``,
  ].join('\n')),
  `## General & Bilingual FAQs`,
  ...[...FAQS, ...HINDI_FAQS].map((f) => `Q: ${f.q}\nA: ${f.a}`),
].join('\n');
fs.writeFileSync(path.join(DIST, 'llms-full.txt'), llmsFull);
fs.writeFileSync(path.join(DIST, 'site.webmanifest'), JSON.stringify({ name: `${DOCTOR.name} – ENT Surgeon`, short_name: 'Dr. Gourh ENT', start_url: '/', display: 'standalone', background_color: '#F8F7F1', theme_color: '#0B3D2E', icons: [{ src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }, { src: '/logo.png', sizes: '512x512', type: 'image/png', purpose: 'any' }] }));
fs.writeFileSync(path.join(DIST, '_headers'), `/*\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);

if (WANT_PREVIEW) {
  fs.mkdirSync(path.join(ROOT, 'preview'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'preview/index.html'), renderPreview());
}
console.log(`Built ${pages.length} pages → dist/ ${HAS_PHOTO ? '(with doctor photo)' : '(photo placeholder – add public/' + DOCTOR.photo + ')'}${WANT_PREVIEW ? ' + preview/index.html' : ''}`);
