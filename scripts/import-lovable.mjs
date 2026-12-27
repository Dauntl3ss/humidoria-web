// Turns the home page designed in Lovable into plain static files for this site.
//
//   node scripts/import-lovable.mjs
//
// Lovable renders the page on its server (https://humidoria-living-atlas.lovable.app,
// source in the private repo Dauntl3ss/humidoria-living-atlas). This script saves that
// rendered HTML in both languages and copies everything it needs into this repo:
//   index.html (Czech), en/index.html (English), home/ (styles, images, fonts, animations).
// It drops Lovable's JavaScript, its analytics and the "Edit with Lovable" badge, and
// replaces Google Fonts with local copies, so the site keeps making no third-party requests.
// Run it again after every change in Lovable, check the result, then commit.

import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE = 'https://humidoria-living-atlas.lovable.app';
const SITE = 'https://humidoria.com';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const HOME = join(ROOT, 'home');
// A current browser, so Google Fonts answers with woff2 files.
const BROWSER =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

async function get(url, as = 'text') {
  const response = await fetch(url, { headers: { 'user-agent': BROWSER } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return as === 'text' ? response.text() : Buffer.from(await response.arrayBuffer());
}

async function save(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
}

const pages = {
  cs: await get(`${SOURCE}/`),
  en: await get(`${SOURCE}/?lang=en`),
};

await rm(HOME, { recursive: true, force: true });

// Styles: Lovable's compiled stylesheet.
const cssHref = pages.cs.match(/<link rel="stylesheet" href="(\/assets\/[^"]+\.css)"/)?.[1];
if (!cssHref) throw new Error('Stylesheet not found in the page.');
let css = await get(SOURCE + cssHref);
if (/url\((?!["']?data:)/.test(css)) throw new Error('The stylesheet loads files, copy them too.');

// Fonts: the same Google Fonts request, saved locally, Latin and Latin Extended (Czech) only.
const fontsHref = pages.cs
  .match(/<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com\/[^"]+)"/)?.[1]
  ?.replaceAll('&amp;', '&');
if (!fontsHref) throw new Error('Google Fonts link not found in the page.');
const fontsCss = await get(fontsHref);
const faces = [];
for (const [, subset, face] of fontsCss.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]+\})/g)) {
  if (subset !== 'latin' && subset !== 'latin-ext') continue;
  const family = face.match(/font-family: '([^']+)'/)[1].toLowerCase().replaceAll(' ', '-');
  const style = face.match(/font-style: (\w+)/)[1];
  const weight = face.match(/font-weight: (\d+)/)[1];
  const url = face.match(/url\((https:[^)]+\.woff2)\)/)[1];
  const name = `${family}-${weight}${style === 'italic' ? '-italic' : ''}-${subset}.woff2`;
  await save(join(HOME, 'fonts', name), await get(url, 'binary'));
  faces.push(face.replace(url, `/home/fonts/${name}`));
}
if (faces.length === 0) throw new Error('No fonts found.');
await save(join(HOME, 'site.css'), `${faces.join('\n')}\n${css}`);

// Images: everything Lovable serves from its own storage, plus the icons.
const images = new Map();
for (const html of Object.values(pages)) {
  for (const [path, name] of html.matchAll(/\/__l5e\/assets-v1\/[\w-]+\/([\w.-]+\.(?:png|jpe?g|webp|svg))/g)) {
    images.set(path, name);
  }
}
for (const [path, name] of images) await save(join(HOME, 'img', name), await get(SOURCE + path, 'binary'));
for (const icon of ['favicon.png', 'apple-touch-icon.png']) {
  await save(join(HOME, 'img', icon), await get(`${SOURCE}/${icon}`, 'binary'));
}

// Scroll animations without React: the same classes Lovable's Reveal component sets.
await save(
  join(HOME, 'reveal.js'),
  `// Fades blocks in as they scroll into view (Lovable's Reveal component, without React).
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var hidden = ['translate-y-6', 'opacity-0'];
  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove.apply(entry.target.classList, hidden);
        entry.target.setAttribute('data-reveal', 'shown');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -6% 0px' }
  );
  document.querySelectorAll('[data-reveal]').forEach(function (element) {
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.classList.add.apply(element.classList, hidden);
    element.setAttribute('data-reveal', 'hidden');
    observer.observe(element);
  });
})();
`
);

// Czech is the home page. Like the rest of the site, English browsers get English unless
// ?lang=cs says otherwise, and old ?lang=en links still work.
const pickLanguage = `<script>(function(){var m=location.search.match(/[?&]lang=(cs|en)\\b/);var l=m?m[1]:/^(cs|sk)\\b/i.test(navigator.language||'')?'cs':'en';if(l==='en')location.replace('/en/'+location.hash);})();</script>`;

function convert(html, language) {
  const head = html.slice(html.indexOf('<head>') + 6, html.indexOf('</head>'));
  let body = html.slice(html.indexOf('<body>') + 6, html.lastIndexOf('</body>'));

  const keep = [...head.matchAll(/<(?:title>[^<]*<\/title|meta (?:name|property)="[^"]+" content="[^"]*"\/?)>/g)]
    .map((match) => match[0])
    .filter((tag) => !tag.includes('og:image') && !tag.includes('twitter:image'));
  const url = language === 'cs' ? `${SITE}/` : `${SITE}/en/`;

  body = body
    .replace(/<script\b[\s\S]*?<\/script>/g, '')
    .replace(/<style\b[\s\S]*?<\/style>/g, '')
    .replace(/<aside\s+id="lovable-badge"[\s\S]*?<\/aside>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/ data-status="active"/g, '')
    .replace(/href="\/\?lang=en"/g, 'href="/en/"')
    .replace(/href="\/"(?=[^>]*>CZ<)/g, 'href="/?lang=cs"');
  for (const [path, name] of images) body = body.replaceAll(path, `/home/img/${name}`);
  if (/__l5e|lovable/i.test(body)) throw new Error(`Lovable leftovers in the ${language} page.`);

  return `<!doctype html>
<!-- Generated by scripts/import-lovable.mjs from the Lovable project. Do not edit here: change it in Lovable and run the script again. -->
<html lang="${language}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
${language === 'cs' ? pickLanguage + '\n' : ''}${keep.join('\n')}
<meta property="og:url" content="${url}" />
<link rel="canonical" href="${url}" />
<link rel="alternate" hreflang="cs" href="${SITE}/" />
<link rel="alternate" hreflang="en" href="${SITE}/en/" />
<link rel="icon" href="/home/img/favicon.png" type="image/png" />
<link rel="apple-touch-icon" href="/home/img/apple-touch-icon.png" />
<link rel="preload" as="image" href="/home/img/leather.jpg" fetchpriority="high" />
<link rel="stylesheet" href="/home/site.css" />
</head>
<body>${body}
<script src="/home/reveal.js"></script>
</body>
</html>
`;
}

await save(join(ROOT, 'index.html'), convert(pages.cs, 'cs'));
await save(join(ROOT, 'en', 'index.html'), convert(pages.en, 'en'));
console.log(`Saved index.html, en/index.html, ${images.size} images and ${faces.length} font files.`);
