import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, text } from './site.mjs';

// One page per search people really type (Nella, 21 Dec 2026). Titles carry the search phrase.
const PAGES = {
  'proteomics-data-analysis.html': { title: 'Proteomics Data Analysis', from: 'services.html', form: '/request/biotech.html' },
  'fulbright-phd-application-mentoring.html': { title: 'Fulbright', from: 'services.html', form: '/request/tutoring.html' },
  'manuscript-editing.html': { title: 'Manuscript Editing', from: 'services.html', form: '/request/writing.html' },
  'de/manuscript-editing.html': { title: 'Englisches Lektorat', from: 'de/services.html', form: '/de/request/writing.html' },
};

for (const [f, p] of Object.entries(PAGES)) {
  test(`landing page ${f}`, () => {
    const h = read(f);
    const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1].replace(/&amp;/g, '&');
    assert.ok(title.includes(p.title), `${f}: title "${title}"`);
    assert.ok(title.length <= 70, `${f}: title ${title.length} chars`);
    const d = (h.match(/<meta name="description" content="([^"]*)">/) || [])[1];
    assert.ok(d.length >= 70 && d.length <= 160, `${f}: description ${d.length}`);
    assert.ok(h.includes(`<link rel="canonical" href="https://stem-azing.com/${f}">`));
    assert.ok(h.includes(`href="${p.form}"`), `${f}: links to its form`);
    assert.ok(read(p.from).includes(`href="/${f}"`), `${p.from} links to ${f}`);
    assert.ok(read('sitemap.xml').includes(`<loc>https://stem-azing.com/${f}</loc>`), `${f} in sitemap`);
    assert.ok(read('llms.txt').includes(`https://stem-azing.com/${f}`), `${f} in llms.txt`);
    assert.equal((h.match(/<h1\b/g) || []).length, 1, 'one h1');
    if (f.startsWith('de/')) assert.equal(text(h).match(/\b(du|dich|dir|dein\w*)\b/i), null, 'formal German');
  });
}

test('landing pages: no NeuroPenetrance', () => {
  for (const f of Object.keys(PAGES)) assert.ok(!/neuropenetrance/i.test(read(f)), f);
});

test('footer lists the service pages on every page', async () => {
  const { createRequire } = await import('node:module');
  const nav = createRequire(import.meta.url)('../nav.js');
  for (const lang of ['en', 'de']) {
    const hrefs = nav.serviceLinks(lang).map(l => l.href);
    for (const f of ['/proteomics-data-analysis.html', '/fulbright-phd-application-mentoring.html']) assert.ok(hrefs.includes(f), `${lang}: ${f}`);
    assert.ok(hrefs.includes(lang === 'de' ? '/de/manuscript-editing.html' : '/manuscript-editing.html'));
  }
});

test('home service names link to their pages', () => {
  for (const [f, pre] of [['index.html', ''], ['de/index.html', '/de']]) {
    const h = read(f);
    for (const href of ['/proteomics-data-analysis.html', `${pre}/manuscript-editing.html`, '/fulbright-phd-application-mentoring.html'])
      assert.ok(h.includes(`href="${href}"`), `${f}: ${href}`);
  }
});

test('writing samples have a Biotech filter with the biotech posts', () => {
  for (const f of ['writing.html', 'de/writing.html']) {
    const h = read(f);
    assert.ok(h.includes('data-filter="biotech"'), `${f}: chip`);
    const biotech = [...h.matchAll(/<article class="card sample" data-tags="([^"]*)">[\s\S]*?href="\/posts\/([^"]+)"/g)].filter(m => m[1].split(' ').includes('biotech')).map(m => m[2]);
    for (const s of ['proteomics-data-quality-checks.html', 'why-biomarker-candidates-fail.html', 'public-data-due-diligence.html', 'organoids-vs-animal-models.html'])
      assert.ok(biotech.includes(s), `${f}: ${s}`);
  }
});
