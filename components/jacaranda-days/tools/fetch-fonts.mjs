#!/usr/bin/env node
// Downloads the latin woff2 cuts this diorama needs and writes fonts.css with them
// embedded as data URIs, so the built page has no external font request.
//   node tools/fetch-fonts.mjs
// Fonts: Playfair Display, Cormorant Garamond, Ephesis (all SIL OFL 1.1).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const FAMILIES = [
  ['Playfair+Display', 'ital,wght@0,400;0,500;0,600;0,700;1,400', 'Playfair Display'],
  ['Cormorant+Garamond', 'ital,wght@0,400;0,500;0,600;1,400', 'Cormorant Garamond'],
  ['Ephesis', 'ital,wght@0,400', 'Ephesis'],
];

const unicodeOf = (block) => (/unicode-range:\s*([^;]+);/.exec(block) || [])[1] || '';
const isLatin = (range) => range.includes('U+0000-00FF');

let css = `/* Bundled webfonts — latin subset only. Playfair Display, Cormorant Garamond, Ephesis:
   Copyright the respective authors, SIL Open Font License 1.1 (https://openfontlicense.org). */\n`;
for (const [query, spec, label] of FAMILIES) {
  const url = `https://fonts.googleapis.com/css2?family=${query}:${spec}&display=swap`;
  const res = await fetch(url, {headers: {'User-Agent': UA}});
  if (!res.ok) throw new Error(`${label}: ${res.status}`);
  const text = await res.text();
  const blocks = [...text.matchAll(/@font-face\s*\{([^}]+)\}/g)].map((m) => m[1]);
  let kept = 0;
  for (const block of blocks) {
    if (!isLatin(unicodeOf(block))) continue;
    const family = /font-family:\s*'([^']+)'/.exec(block)[1];
    const style = /font-style:\s*([^;]+);/.exec(block)[1].trim();
    const weight = /font-weight:\s*([^;]+);/.exec(block)[1].trim();
    const src = /url\((https:[^)]+)\)/.exec(block)[1];
    const font = await fetch(src);
    if (!font.ok) throw new Error(`${label} ${weight}: ${font.status}`);
    const buf = Buffer.from(await font.arrayBuffer());
    const b64 = buf.toString('base64');
    css += `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${b64}) format('woff2');}\n`;
    kept++;
  }
  console.log(`${label}: ${kept} face(s)`);
}
fs.writeFileSync(path.join(ROOT, 'fonts.css'), css);
console.log(`fonts.css ${(css.length / 1024).toFixed(0)} KB`);
