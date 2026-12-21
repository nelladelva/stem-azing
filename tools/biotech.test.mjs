import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, text } from './site.mjs';

// Biotech packages Nella approved on 20 Dec 2026; invoice form like the other services (21 Dec).
// No NeuroPenetrance in these sections.
const section = (f) => { const h = read(f); const i = h.indexOf('id="biotech"'); assert.ok(i > 0, `${f}: biotech section`); return h.slice(i, h.indexOf('</section>', i)); };

for (const [f, prices, booking] of [
  ['services.html', ['from €2,500', 'from €5,000', 'from €1,500', 'from €2,000 / month', '€800–€1,500', '€150–€220', '€700 / day'], '/booking.html'],
  ['de/services.html', ['ab 2.500 €', 'ab 5.000 €', 'ab 1.500 €', 'ab 2.000 € / Monat', '800 €–1.500 €', '150 €–220 €', '700 € / Tag'], '/de/booking.html'],
]) {
  test(`${f}: biotech packages and prices`, () => {
    const s = section(f), t = text(s);
    for (const p of prices) assert.ok(t.includes(p), p);
    assert.equal((s.match(/<article\b/g) || []).length, 4, 'four packages');
    assert.equal((s.match(new RegExp(`href="${booking}"`, 'g')) || []).length, 4, 'each has Ask first');
    const form = booking.replace('booking', 'request/biotech');
    assert.equal((s.match(new RegExp(`class="[^"]*pay-btn[^"]*" href="${form}"`, 'g')) || []).length, 4, 'each requests an invoice');
    assert.ok(!/data-service/.test(s), 'kept out of the six-service price check');
    assert.ok(!/neuropenetrance/i.test(s));
    assert.ok(read(f).includes('<a href="#biotech">'), 'jump link');
  });
}

for (const [f, href] of [['about.html', '/proteomics-data-analysis.html'], ['de/about.html', '/proteomics-data-analysis.html']]) {
  test(`${f}: for biotech teams`, () => {
    const s = section(f);
    assert.ok(s.includes(`href="${href}"`));
    assert.ok(!/neuropenetrance/i.test(s));
  });
}

for (const [f, href, prices] of [['index.html', '/proteomics-data-analysis.html', ['from €2,500', 'from €5,000']], ['de/index.html', '/proteomics-data-analysis.html', ['ab 2.500 €', 'ab 5.000 €']]]) {
  test(`${f}: biotech card on the home page`, () => {
    const h = read(f);
    assert.ok(h.includes(`href="${href}"`));
    for (const p of prices) assert.ok(text(h).includes(p), p);
  });
}

test('llms.txt: summary for AI tools, live links, no prices', async () => {
  const { existsSync } = await import('node:fs');
  const t = read('llms.txt');
  assert.ok(t.startsWith('# STEM-azing\n\n> '));
  for (const m of t.matchAll(/\(https:\/\/stem-azing\.com\/([^)#]*)/g)) {
    const f = m[1] === '' ? 'index.html' : m[1].endsWith('/') ? m[1] + 'index.html' : m[1];
    assert.ok(existsSync(new URL('../' + f, import.meta.url)), `llms.txt links to missing ${f}`);
  }
  assert.ok(!/[€$]\s?\d|\d\s?€/.test(t), 'no prices');
});

test('blog posts point readers to the matching service', () => {
  const want = { 'organoids-vs-animal-models': 'PROTEO', 'bdnf-therapeutic-target-depression': '#research', 'true-cost-of-a-phd': '#educators', 'research-without-borders': '#writing' };
  for (const [slug, hash] of Object.entries(want))
    assert.ok(read(`posts/${slug}.html`).includes(`<a class="btn btn--primary" href="${hash === 'PROTEO' ? '/proteomics-data-analysis.html' : '/services.html' + hash}">`), slug);
});
