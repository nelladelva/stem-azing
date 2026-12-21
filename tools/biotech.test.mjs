import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, text } from './site.mjs';

// Biotech packages Nella approved on 20 Dec 2026. Euro only, not on the € / $ switch,
// booked through a scoping call (no invoice form). No NeuroPenetrance in these sections.
const section = (f) => { const h = read(f); const i = h.indexOf('id="biotech"'); assert.ok(i > 0, `${f}: biotech section`); return h.slice(i, h.indexOf('</section>', i)); };

for (const [f, prices, booking] of [
  ['services.html', ['from €2,500', 'from €5,000', 'from €1,500', '€2,000–3,000', '€800–1,500', '€150–220', '€700 / day'], '/booking.html'],
  ['de/services.html', ['ab 2.500 €', 'ab 5.000 €', 'ab 1.500 €', '2.000–3.000 €', '800–1.500 €', '150–220 €', '700 € / Tag'], '/de/booking.html'],
]) {
  test(`${f}: biotech packages and prices`, () => {
    const s = section(f), t = text(s);
    for (const p of prices) assert.ok(t.includes(p), p);
    assert.equal((s.match(/<article\b/g) || []).length, 4, 'four packages');
    assert.equal((s.match(new RegExp(`href="${booking}"`, 'g')) || []).length, 4, 'each books a call');
    assert.ok(!/data-eur|pay-btn|data-service/.test(s), 'euro only, no invoice form');
    assert.ok(!/neuropenetrance/i.test(s));
    assert.ok(read(f).includes('<a href="#biotech">'), 'jump link');
  });
}

for (const [f, href] of [['about.html', '/services.html#biotech'], ['de/about.html', '/de/services.html#biotech']]) {
  test(`${f}: for biotech teams`, () => {
    const s = section(f);
    assert.ok(s.includes(`href="${href}"`));
    assert.ok(!/neuropenetrance/i.test(s));
  });
}
