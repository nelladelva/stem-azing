import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './site.mjs';

export const REDIRECTS = { 'portfolio.html': '/consulting-portfolio.html', 'blog.html': '/writing.html' };

// Old Wix addresses Google still knew (Search Console 404 report, 21 Dec 2026). Old merch
// product pages are left as 404 on purpose: there is nothing to send them to.
export const WIX = {
  'post/closing-one-chapter-opening-another-embracing-the-journey-as-a-scientist.html': '/posts/closing-one-chapter-opening-another.html',
  'post/redefining-freedom-identity-and-belonging-what-living-in-germany-taught-me.html': '/posts/redefining-freedom-identity-belonging.html',
  'post/the-true-cost-of-a-phd-understanding-opportunity-cost.html': '/posts/true-cost-of-a-phd.html',
  'post/brain-derived-neurotrophic-factor-a-therapeutic-target-for-depression.html': '/posts/bdnf-therapeutic-target-depression.html',
  'post/the-future-of-personalized-medicine-targeting-psychological-disorders-with-precision-pharmacology.html': '/posts/future-of-personalized-medicine.html',
  'post/my-journey-in-leadership-and-research-embracing-strength-in-stem.html': '/posts/leadership-and-research.html',
  'post/full-circle-how-my-fulbright-fellowship-shaped-the-scientist-and-person-i-am-becoming.html': '/posts/full-circle-fulbright.html',
  'post/being-a-scientist-abroad-observations-on-work-life-balance-in-germany-vs-the-usa.html': '/posts/scientist-abroad-work-life-balance.html',
  'post/my-research-journey.html': '/posts/my-research-journey.html',
  'post/regulation-of-mood-by-interneuron-dopamine-d1-receptors.html': '/posts/regulation-of-mood-interneuron-d1-receptors.html',
  'post/cardiovascular-biomarkers-associated-with-cardiac-abnormalities-in-patients-with-turner-syndrome.html': '/writing.html',
  'post/let-s-chat-about-power-of-nutrition-in-diabetes.html': '/writing.html',
  'post/academic-program-and-career-goals.html': '/writing.html',
  'post/fulbright-fellowship-embracing-my-identity-culture-and-leadership-potential.html': '/writing.html',
  'blog/categories/friends.html': '/writing.html',
  'blog/categories/graduate-life.html': '/writing.html',
  'blog/categories/bench-work.html': '/writing.html',
  'blank-page.html': '/',
  'cv.html': '/biography.html',
};
Object.assign(REDIRECTS, WIX);

test('old pages redirect and keep the #hash', () => {
  for (const [from, to] of Object.entries(REDIRECTS)) {
    const h = read(from);
    assert.ok(h.includes(`<meta http-equiv="refresh" content="0; url=${to}">`), `${from} refresh`);
    assert.ok(h.includes(`<link rel="canonical" href="https://stem-azing.com${to}">`), `${from} canonical`);
    assert.ok(h.includes('<meta name="robots" content="noindex">'), `${from} noindex`);
    assert.ok(h.includes(`<a href="${to}">`), `${from} visible link`);
    assert.ok(h.includes(`location.replace('${to}' + location.hash)`), `${from} keeps hash`);
  }
});

test('every real page names its own main address (canonical)', async () => {
  const { htmlFiles } = await import('./site.mjs');
  for (const f of htmlFiles()) {
    const h = read(f);
    if (h.includes('http-equiv="refresh"')) continue;
    const c = [...h.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map(m => m[1]);
    const own = 'https://stem-azing.com/' + (f.endsWith('index.html') ? f.slice(0, -'index.html'.length) : f);
    assert.deepEqual(c, [own], `${f}: canonical`);
  }
});
