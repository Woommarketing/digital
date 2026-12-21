const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const partials = new Set(['header.html', 'footer.html']);
const pages = fs.readdirSync(root).filter(file => file.endsWith('.html') && !partials.has(file)).sort();
const documents = new Map(
  pages.map(page => [page, fs.readFileSync(path.join(root, page), 'utf8')])
);

const count = (html, pattern) => [...html.matchAll(pattern)].length;
const textOf = (html, pattern) => html.match(pattern)?.[1].replace(/\s+/g, ' ').trim() || '';

for (const [page, html] of documents) {
  test(`${page}: has one descriptive H1 and no H5/H6`, () => {
    assert.equal(count(html, /<h1\b/g), 1, 'Each page must have exactly one H1');
    assert.ok(textOf(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/).length > 20, 'H1 must be descriptive');
    assert.equal(count(html, /<h[56]\b/g), 0, 'Use H1-H4 for the document hierarchy');
  });

  test(`${page}: has a unique, descriptive title and meta description`, () => {
    assert.ok(textOf(html, /<title>(.*?)<\/title>/).length >= 25);
    const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1] || '';
    assert.ok(description.length >= 80, 'Meta description should be meaningful');
    assert.ok(description.length <= 200, 'Meta description should stay concise');
  });

  test(`${page}: IDs are unique`, () => {
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML IDs are not allowed');
  });

  test(`${page}: internal files and fragment links resolve`, () => {
    const cleanHtml = html.replace(/<!--[\s\S]*?-->/g, '');
    for (const match of cleanHtml.matchAll(/\shref="([^"]+)"/g)) {
      const href = match[1];
      if (href.startsWith('#')) {
        if (href === '#') continue; // Legal dialogs are handled by site.js.
        assert.ok(html.includes(`id="${href.slice(1)}"`), `Missing same-page target ${href}`);
        continue;
      }
      if (/^(https?:|mailto:|tel:)/.test(href)) continue;
      const [targetPage, fragment] = href.split('#');
      assert.ok(fs.existsSync(path.join(root, targetPage)), `Missing linked file ${targetPage}`);
      if (fragment) {
        assert.ok(documents.has(targetPage), `Fragment links must target an HTML page: ${href}`);
        assert.ok(documents.get(targetPage).includes(`id="${fragment}"`), `Missing target ${href}`);
      }
    }
  });
}

test('page titles and meta descriptions are unique across the website', () => {
  const titles = pages.map(page => textOf(documents.get(page), /<title>(.*?)<\/title>/));
  const descriptions = pages.map(page => documents.get(page).match(/<meta\s+name="description"\s+content="([^"]+)"/)?.[1]);
  assert.equal(new Set(titles).size, pages.length);
  assert.equal(new Set(descriptions).size, pages.length);
});

test('known fabricated claims and placeholder contact details stay removed', () => {
  const website = pages.map(page => documents.get(page)).join('\n');
  const forbidden = [
    /StyleCraft|NutriPure|TechEdge/i,
    /Vikram Malhotra|Ananya Deshmukh|Karan Singhal|Rhea Sen Gupta/i,
    /Priya Mehta|Arjun Kapoor|Sneha Reddy/i,
    /Google Premier Partner|Meta Business Certified|ISO 27001 Data Security Certified/i,
    /₹38Cr|180\+ Enterprise|99\.2%|12,000\+/i,
    /Tech Boulevard|\+91 98765 43210|120 4567890/i,
    /Zero Data Loss Attribution|Zero-Data-Loss Architecture/i
  ];
  for (const pattern of forbidden) assert.doesNotMatch(website, pattern);
});

test('example roadmaps are explicitly labelled as hypothetical', () => {
  const home = documents.get('index.html');
  const roadmap = home.match(/<section class="section" id="case-studies">([\s\S]*?)<\/section>/)?.[1] || '';
  assert.match(roadmap, /hypothetical examples/i);
  assert.match(roadmap, /not client case studies/i);
});
