import { readFile, writeFile } from 'node:fs/promises';
const pages = [
  'index.html',
  'personal-trainer-sydney-cbd/index.html',
  'personal-training-over-40-sydney/index.html',
  'online-coaching/index.html',
  'womens-strength-training-sydney/index.html',
  'thank-you/index.html'
];
const marker = '<!-- sbt-ads-measurement-v1 -->';
const tags = marker + '\n<link rel="stylesheet" href="/assets/ads-measurement.v2.css">\n<script defer src="/assets/ads-measurement.v2.js"></script>\n';
for (const page of pages) {
  const file = new URL('../' + page, import.meta.url);
  let html = await readFile(file, 'utf8');
  if (html.includes(marker)) continue;
  if (!/<\/head>/i.test(html)) throw new Error('Missing head in ' + page);
  html = html.replace(/<\/head>/i, tags + '</head>');
  await writeFile(file, html, 'utf8');
}
