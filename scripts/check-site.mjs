// Checks the built site the way GitHub Pages serves it. Run after `pnpm build`.
//  1. Every URL in scripts/legacy-urls.txt resolves to a file.
//  2. Every internal href, src and #fragment in the built HTML resolves.
//  3. Every sitemap and feed link resolves, and sitemap links match canonical URLs.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://kartikjagdale.github.io';
const dist = fileURLToPath(new URL('../dist', import.meta.url));
const legacyList = fileURLToPath(new URL('./legacy-urls.txt', import.meta.url));

// Compared as strings, so a wrong letter case fails on macOS as it would on GitHub Pages.
const files = new Set(
  readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/')),
);

const read = (file) => readFileSync(join(dist, file), 'utf8');

/** The file GitHub Pages serves for a URL path, or undefined. */
function resolve(pathname) {
  const path = decodeURIComponent(pathname).slice(1);
  const candidates =
    path === '' || path.endsWith('/')
      ? [`${path}index.html`]
      : [path, `${path}.html`, `${path}/index.html`];
  return candidates.find((candidate) => files.has(candidate));
}

const decodeEntities = (value) =>
  value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, number) => String.fromCodePoint(Number(number)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const TAG = /<([a-z][\w:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/gi;
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function parsePage(html) {
  // Comments, scripts and styles can contain text that looks like markup.
  const markup = html.replace(/<!--[\s\S]*?-->|(<(script|style)\b[^>]*>)[\s\S]*?<\/\2>/gi, '$1');
  const ids = new Set();
  const links = [];
  let canonical;
  for (const [, tag, rawAttributes] of markup.matchAll(TAG)) {
    const attributes = {};
    for (const [, name, double, single, bare] of rawAttributes.matchAll(ATTRIBUTE)) {
      attributes[name.toLowerCase()] = decodeEntities(double ?? single ?? bare ?? '');
    }
    if (attributes.id !== undefined) ids.add(attributes.id);
    if (tag === 'a' && attributes.name !== undefined) ids.add(attributes.name);
    if (attributes.href !== undefined) links.push(attributes.href);
    if (attributes.src !== undefined) links.push(attributes.src);
    if (tag === 'meta' && attributes.content?.startsWith(`${SITE}/`)) links.push(attributes.content);
    if (tag === 'link' && attributes.rel === 'canonical') canonical = attributes.href;
  }
  return { ids, links, canonical };
}

const pages = new Map(
  [...files].filter((file) => file.endsWith('.html')).map((file) => [file, parsePage(read(file))]),
);

const failures = [];

function check(link, from, base) {
  const url = new URL(link, base);
  if (url.origin !== SITE) return;
  const file = resolve(url.pathname);
  if (file === undefined) {
    failures.push(`${from}: ${link} does not resolve to a file`);
    return;
  }
  // PDF fragments such as #toolbar=0 are viewer options, so only HTML targets are checked.
  const fragment = decodeURIComponent(url.hash.slice(1));
  if (fragment && pages.has(file) && !pages.get(file).ids.has(fragment)) {
    failures.push(`${from}: ${link} has no element with id "${fragment}"`);
  }
  return file;
}

const legacy = readFileSync(legacyList, 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'));
for (const path of legacy) check(path, 'legacy-urls.txt', SITE);

let linkCount = 0;
for (const [file, page] of pages) {
  const base = `${SITE}/${file.replace(/index\.html$/, '').replace(/\.html$/, '')}`;
  for (const link of page.links) {
    linkCount += 1;
    check(link, file, base);
  }
}

for (const file of files) {
  if (file === 'feed.xml') {
    for (const [, link] of read(file).matchAll(/<link>([^<]*)<\/link>/g)) check(link, file, SITE);
  }
  if (/^sitemap-\d+\.xml$/.test(file)) {
    for (const [, link] of read(file).matchAll(/<loc>([^<]*)<\/loc>/g)) {
      const target = check(link, file, SITE);
      // The privacy policy is a hand-written page with no canonical tag.
      const canonical = pages.get(target)?.canonical;
      if (canonical !== undefined && canonical !== link) {
        failures.push(`${file}: ${link} differs from the canonical URL ${canonical}`);
      }
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  console.error(`\ncheck-site: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log(
  `check-site: ${legacy.length} legacy URLs and ${linkCount} links across ${pages.size} pages all resolve`,
);
