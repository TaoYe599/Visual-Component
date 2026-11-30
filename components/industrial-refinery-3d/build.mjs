import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const templatePath = path.join(root, 'src', 'template.html');
const stylesPath = path.join(root, 'src', 'styles.css');
const conceptPath = path.join(root, 'design', 'concept-v1.webp');
const outputPath = path.join(root, 'index.html');
const watch = process.argv.includes('--watch');

const result = await build({
  entryPoints: [path.join(root, 'src', 'main.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2022'],
  write: false,
  legalComments: 'none',
  sourcemap: false
});

const [template, styles, concept] = await Promise.all([
  readFile(templatePath, 'utf8'),
  readFile(stylesPath, 'utf8'),
  readFile(conceptPath)
]);

const script = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = template
  .replace('__STYLES__', () => styles)
  .replaceAll('__CONCEPT__', () => `data:image/webp;base64,${concept.toString('base64')}`)
  .replace('__BUNDLE__', () => script);

await writeFile(outputPath, html);
console.log(`Built ${path.relative(root, outputPath)} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB)`);

if (watch) {
  console.log('Watching source files. Re-run npm run build after edits; offline output is index.html.');
}
