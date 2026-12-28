const fs = require('fs'),
  build = require('esbuild'),
  path = require('path');
const read = (p) => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
const embed = (file, type) =>
  'data:' +
  type +
  ';base64,' +
  fs.readFileSync('public/' + file).toString('base64');
const styles = read('app/style.css').replace(
  /url\(\/(\w+\.ttf)\)/g,
  (_, f) => 'url(' + embed(f, 'font/ttf') + ')',
);
const assets = { '/fa.png': embed('fa.png', 'image/png') };
for (const theme of ['light', 'dark'])
  for (const n of require('../app/atlas.json').flatMap((g) => g.nodes)) {
    const file = 'frames/' + theme + '/' + n.id + '.webp';
    assets['/' + file] = embed(file, 'image/webp');
  }
const script = build.buildSync({
  write: false,
  bundle: true,
  jsx: 'automatic',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  stdin: {
    resolveDir: path.resolve('.'),
    loader: 'jsx',
    contents:
      'import App from "./app/page";import {createRoot} from "react-dom/client";createRoot(document.getElementById("app")).render(<App/>);',
  },
}).outputFiles[0].text;
const licenses = [
  'public/Inter-license.txt',
  'node_modules/lucide-react/LICENSE',
  'node_modules/react/LICENSE',
  'node_modules/react-dom/LICENSE',
]
  .map(read)
  .join('\n');
fs.writeFileSync(
  'Fani-Aqfal.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fani Aqfal | Wireframes</title><style>' +
    styles +
    '</style><div id="app"></div><script>window.embedded=' +
    JSON.stringify(assets) +
    ';' +
    script.replaceAll('</script', '<\\/script') +
    '</script><!--' +
    licenses.replaceAll('--', '- -') +
    '--></html>',
);
