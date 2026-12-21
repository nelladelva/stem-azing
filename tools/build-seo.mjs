// Search and sharing details for every page in the sitemap. Run: npm run build:seo (seo-build.test.mjs checks it is current).
// - Link previews (Open Graph + Twitter card) with the branded image img/og-card.png
// - Structured data: BlogPosting on posts, ProfilePage on the biographies, Service + FAQPage on the landing pages
// - The FAQ section on the landing pages, from tools/faq-data.mjs
// - <lastmod> dates in sitemap.xml, from git (today for files with uncommitted changes)
// The home and services pages keep their own structured data from build-schema.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { ROOT } from './site.mjs';
import { FAQ } from './faq-data.mjs';

const SITE = 'https://stem-azing.com/';
const IMAGE = SITE + 'img/og-card.png';
const START = '<!-- seo:start (npm run build:seo) -->', END = '<!-- seo:end -->';
const FAQ_START = '<!-- faq:start (npm run build:seo) -->', FAQ_END = '<!-- faq:end -->';

export const LANDING = {
  'proteomics-data-analysis.html': { name: 'Proteomics data analysis and biomarker discovery', serviceType: 'Proteomics and omics data analysis' },
  'manuscript-editing.html': { name: 'Manuscript editing for neuroscience and biology', serviceType: 'Scientific editing' },
  'de/manuscript-editing.html': { name: 'Englisches Lektorat für Biologie und Neurowissenschaften', serviceType: 'Wissenschaftliches Lektorat' },
  'fulbright-phd-application-mentoring.html': { name: 'Fulbright, PhD and fellowship application mentoring', serviceType: 'Application mentoring' },
};

const AUTHOR = { '@type': 'Person', '@id': SITE + '#nella', name: 'Nella C. Delva', honorificPrefix: 'Dr.', url: SITE + 'biography.html' };
const PUBLISHER = { '@type': 'Organization', '@id': SITE + '#stem-azing', name: 'STEM-azing', url: SITE };

const PERSON = {
  ...AUTHOR,
  jobTitle: 'Neuroscientist, science writer and omics data analyst',
  worksFor: { '@id': SITE + '#stem-azing' },
  alumniOf: [
    { '@type': 'CollegeOrUniversity', name: 'Florida State University' },
    { '@type': 'CollegeOrUniversity', name: 'University of South Carolina' },
    { '@type': 'CollegeOrUniversity', name: 'Barry University' },
  ],
  hasCredential: [
    { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: 'PhD, Biomedical Sciences (Neuroscience), Florida State University, 2025' },
    { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: 'MSc, Biological Sciences, University of South Carolina, 2015' },
    { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: 'BSc, Biology, Barry University, 2012' },
  ],
  award: [
    'Fulbright Postdoctoral Fellowship, Germany (2024–2025)',
    'Germanistic Society of America Neuroscience Research Fellowship (2024)',
    'McKnight Doctoral Fellowship, Florida Education Fund (2023–2024)',
    'Academic Leadership Award, FSU College of Medicine (2023)',
    'Bryan Robinson Neuroscience Award (2022)',
    'Society for Neuroscience, Neuroscience Scholars Program Associate (2020)',
  ],
  knowsLanguage: ['en', 'fr', 'ht', 'de'],
  knowsAbout: ['Neuroscience', 'Molecular biology', 'Oncology research', 'Proteomics data analysis', 'Biomarker discovery',
    'Scientific editing', 'Grant writing', 'Science communication', 'STEM education', 'Mentoring'],
  sameAs: ['https://www.linkedin.com/in/nelladelva', 'https://x.com/NellaDelva', 'https://scholar.google.com/citations?user=in0k0HcAAAAJ'],
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const decode = s => s.replace(/<[^>]*>/g, '').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&middot;/g, '·')
  .replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const one = (h, re, f) => { const m = h.match(re); if (!m) throw new Error(`${f}: no match for ${re}`); return m[1]; };

export function sitemapPages() {
  return [...readFileSync(join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/stem-azing\.com\/([^<]*)<\/loc>/g)]
    .map(m => (m[1] === '' || m[1].endsWith('/')) ? m[1] + 'index.html' : m[1]);
}

function postData(h, f, url, title) {
  // meta line: "By <authors> · <date> · <n> min read"; dates can be "March 3, 2026", "May 2022" or "Research note · 2023"
  const meta = decode(one(h, /<p class="meta">([\s\S]*?)<\/p>/, f));
  const full = meta.match(/\b([A-Z][a-z]+) (\d{1,2}), (\d{4})\b/), month = meta.match(/\b([A-Z][a-z]+) (\d{4})\b/), year = meta.match(/\b(\d{4})\b/);
  const mm = m => String(MONTHS.indexOf(m) + 1).padStart(2, '0');
  const date = full && MONTHS.includes(full[1]) ? `${full[3]}-${mm(full[1])}-${full[2].padStart(2, '0')}`
    : month && MONTHS.includes(month[1]) ? `${month[2]}-${mm(month[1])}` : year ? year[1] : null;
  if (!date) throw new Error(`${f}: no date in "${meta}"`);
  const coAuthors = (meta.match(/^By (.*?) ·/) || [, ''])[1].split(/ & | and /).map(n => n.trim()).filter(n => n && !/Delva/.test(n));
  return {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: decode(one(h, /<h1[^>]*>([\s\S]*?)<\/h1>/, f)),
    description: decode(one(h, /<meta name="description" content="([^"]*)"/, f)), datePublished: date,
    author: coAuthors.length ? [AUTHOR, ...coAuthors.map(name => ({ '@type': 'Person', name }))] : AUTHOR, publisher: PUBLISHER, mainEntityOfPage: url, image: IMAGE, inLanguage: 'en', isPartOf: { '@type': 'Blog', name: 'STEM-azing blog', url: SITE + 'writing.html' },
  };
}

function landingData(f, url, desc, lang) {
  const l = LANDING[f], faq = FAQ[f];
  const graph = [{ '@type': 'Service', '@id': url + '#service', name: l.name, serviceType: l.serviceType, description: desc, url,
    provider: PUBLISHER, areaServed: 'Worldwide', availableChannel: { '@type': 'ServiceChannel', serviceUrl: url } }];
  if (faq) graph.push({ '@type': 'FAQPage', '@id': url + '#faq', inLanguage: lang, mainEntity: faq.items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  return { '@context': 'https://schema.org', '@graph': graph };
}

export function seoBlock(f, h) {
  const lang = one(h, /<html lang="(\w+)"/, f);
  const url = one(h, /<link rel="canonical" href="([^"]*)"/, f);
  const titleRaw = one(h, /<title>([\s\S]*?)<\/title>/, f), descRaw = one(h, /<meta name="description" content="([^"]*)"/, f);
  const title = decode(titleRaw), desc = decode(descRaw);
  const isPost = f.startsWith('posts/');
  const lines = [START,
    '<meta property="og:site_name" content="STEM-azing">',
    `<meta property="og:type" content="${isPost ? 'article' : 'website'}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:locale" content="${lang === 'de' ? 'de_DE' : 'en_US'}">`,
    `<meta property="og:image" content="${IMAGE}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="STEM-azing: Science made clear, for every classroom, page and lab. Dr. Nella C. Delva, Berlin.">',
    '<meta name="twitter:card" content="summary_large_image">'];
  let data = null;
  if (isPost) data = postData(h, f, url, title);
  else if (f === 'biography.html' || f === 'de/biography.html') data = { '@context': 'https://schema.org', '@type': 'ProfilePage', url, inLanguage: lang, mainEntity: PERSON };
  else if (LANDING[f]) data = landingData(f, url, desc, lang);
  if (data) lines.push(`<script type="application/ld+json">${JSON.stringify(data)}</script>`);
  lines.push(END);
  return lines.join('\n');
}

export function faqSection(f) {
  const q = FAQ[f];
  const items = q.items.map(([qq, a]) => `        <div class="faq-item">\n          <h3>${esc(qq)}</h3>\n          <p>${esc(a)}</p>\n        </div>`).join('\n');
  return `${FAQ_START}\n  <section class="section section--white" id="faq">\n    <div class="wrap">\n      <p class="kicker">${q.kicker}</p>\n      <h2>${q.heading}</h2>\n      <div class="grid-2 faq">\n${items}\n      </div>\n    </div>\n  </section>\n  ${FAQ_END}`;
}

export function render(f, h) {
  // drop any older hand-written preview tags, then (re)write our block after the canonical link
  h = h.replace(new RegExp(`\\n?${START.replace(/[()]/g, '\\$&')}[\\s\\S]*?${END}`), '');
  h = h.replace(/^<meta (property="og:[^"]*"|name="twitter:[^"]*") content="[^"]*">\n/gm, '');
  h = h.replace(/(<link rel="canonical" href="[^"]*">)/, `$1\n${seoBlock(f, h)}`);
  if (FAQ[f]) {
    h = h.replace(new RegExp(`${FAQ_START.replace(/[()]/g, '\\$&')}[\\s\\S]*?${FAQ_END}\\n  `), '');
    // the FAQ goes just before the closing call-to-action, which is the last <section> on the page
    const i = h.lastIndexOf('\n  <section>');
    if (i < 0) throw new Error(`${f}: no closing <section>`);
    h = h.slice(0, i + 1) + '  ' + faqSection(f) + '\n' + h.slice(i + 1);
  }
  return h;
}

const today = () => new Date().toISOString().slice(0, 10);
export function lastmod(f) {
  const dirty = execFileSync('git', ['status', '--porcelain', '--', f], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (dirty) return today();
  return execFileSync('git', ['log', '-1', '--format=%cs', '--', f], { cwd: ROOT, encoding: 'utf8' }).trim() || today();
}

export function renderSitemap(xml, dates) {
  return xml.replace(/<url><loc>(https:\/\/stem-azing\.com\/([^<]*))<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?<\/url>/g, (_, loc, p) => {
    const f = (p === '' || p.endsWith('/')) ? p + 'index.html' : p;
    return `<url><loc>${loc}</loc><lastmod>${dates[f]}</lastmod></url>`;
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pages = sitemapPages();
  for (const f of pages) {
    const p = join(ROOT, f), h = readFileSync(p, 'utf8'), out = render(f, h);
    if (out !== h) { writeFileSync(p, out); console.log('updated', f); }
  }
  const dates = Object.fromEntries(pages.map(f => [f, lastmod(f)]));
  const sm = join(ROOT, 'sitemap.xml'), xml = readFileSync(sm, 'utf8'), out = renderSitemap(xml, dates);
  if (out !== xml) { writeFileSync(sm, out); console.log('updated sitemap.xml'); }
}
