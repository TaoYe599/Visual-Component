#!/usr/bin/env node
// Bundles the diorama into one self-contained, offline HTML file:
//   node tools/build.mjs
// three.js + addons are bundled from Skills/teardown/node_modules (three 0.186.1);
// fonts.css (latin cuts, OFL) and style.css are inlined. No network at runtime.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const REPO = path.resolve(ROOT, '../..');
const DEPS = process.env.TEARDOWN_DEPS || path.join(REPO, 'Skills/teardown/node_modules');
const esbuild = createRequire(path.join(DEPS, 'x.js'))('esbuild');

const style = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const fonts = [fs.readFileSync(path.join(ROOT, 'fonts.css'), 'utf8')];
for (const [weight] of [[400], [500], [600]]) {
  const file = path.join(DEPS, `@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${weight}-normal.woff2`);
  const b64 = fs.readFileSync(file).toString('base64');
  fonts.push(`@font-face{font-family:'JetBrains Mono';font-weight:${weight};font-style:normal;font-display:block;src:url(data:font/woff2;base64,${b64}) format('woff2');}`);
}

const t0 = Date.now();
const res = await esbuild.build({
  entryPoints: [path.join(ROOT, 'main.js')],
  bundle: true,
  nodePaths: [DEPS],
  format: 'esm',
  minify: !process.env.JACARANDA_DEBUG,
  write: false,
  target: 'es2022',
  legalComments: 'none',
  logLevel: 'warning',
});
const js = res.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const title = 'SYDNEY — Jacaranda Days';
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#e9e2ee">
<title>${title}</title>
<meta name="description" content="An interactive architectural diorama of a November corner in Sydney — jacarandas in bloom, a three-storey 1862 corner building, and the changing light of Sydney.">
<style>
${fonts.join('\n')}
${style}
</style>
</head>
<body>
<div id="app"></div>
<script type="module">
${js}
</script>
</body>
</html>
`;
const out = path.join(ROOT, 'jacaranda-days.html');
fs.writeFileSync(out, html);
console.log(`${out}\n${(html.length / 1024).toFixed(0)} KB  ${Date.now() - t0} ms`);
