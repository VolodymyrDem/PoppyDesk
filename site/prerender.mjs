// Fills the built index.html with the page rendered once, so it reads without scripts; the
// scripts then take it over where it stands.
import {readFileSync, writeFileSync, rmSync} from 'node:fs';
import {resolve} from 'node:path';

const here = import.meta.dirname, page = resolve(here, '../index.html'), ssr = resolve(here, '.ssr');
const {render, faqSchema} = await import(resolve(ssr, 'entry-server.js'));
const html = readFileSync(page, 'utf8')
  .replace('<div id="root"></div>', `<div id="root">${render()}</div>`)
  .replace('</head>', `  <script type="application/ld+json">${faqSchema()}</script>\n</head>`);
writeFileSync(page, html);
rmSync(ssr, {recursive: true, force: true});
console.log(`prerendered ${(html.length / 1024).toFixed(0)} kB`);
