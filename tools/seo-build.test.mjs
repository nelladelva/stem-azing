import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from './site.mjs';
import { sitemapPages, render, LANDING } from './build-seo.mjs';
import { FAQ } from './faq-data.mjs';

// Nella approved the four search changes on 21 Dec 2026: link previews, structured data, sitemap dates, FAQs.
const pages = sitemapPages();

test('search details are current on every sitemap page (run npm run build:seo)', () => {
  for (const f of pages) assert.equal(render(f, read(f)), read(f), f);
});

test('every sitemap page has a link preview with the branded image', () => {
  assert.ok(existsSync(join(ROOT, 'img/og-card.png')));
  for (const f of pages) {
    const h = read(f);
    for (const tag of ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card']) assert.ok(h.includes(`"${tag}"`), `${f}: ${tag}`);
    assert.equal((h.match(/property="og:title"/g) || []).length, 1, `${f}: one og:title`);
  }
});

test('structured data parses, posts name the author and a date', () => {
  for (const f of pages) {
    for (const m of read(f).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
    if (!f.startsWith('posts/')) continue;
    const d = JSON.parse(read(f).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(d['@type'], 'BlogPosting', f);
    assert.match(d.datePublished, /^\d{4}(-\d{2}(-\d{2})?)?$/, f);
    assert.ok(JSON.stringify(d.author).includes('Nella C. Delva'), f);
  }
  const bio = JSON.parse(read('biography.html').match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(bio.mainEntity.alumniOf.length, 3);
  assert.ok(bio.mainEntity.award.some(a => a.startsWith('Fulbright')));
});

test('landing pages show an FAQ that matches their FAQPage data, with no prices', () => {
  for (const f of Object.keys(LANDING)) {
    const h = read(f);
    assert.ok(h.includes('id="faq"'), f);
    for (const [q, a] of FAQ[f].items) { assert.ok(!/€|\$\d|\d+ ?%/.test(q + a), `${f}: price in FAQ`); }
    const graph = JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const faq = graph.find(n => n['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, FAQ[f].items.length, f);
    assert.ok(graph.some(n => n['@type'] === 'Service'), f);
  }
});

test('every sitemap URL has a lastmod date', () => {
  const xml = read('sitemap.xml');
  const urls = xml.match(/<url>[\s\S]*?<\/url>/g);
  for (const u of urls) assert.match(u, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/, u);
});
