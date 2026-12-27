// Gives every script and the stylesheet an address that changes with its content, so a browser
// never mixes files of two versions. Run it with: npm run stamp
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const version = async (path) => createHash('sha256').update(await read(path)).digest('hex').slice(0, 8);

export async function stamped() {
  const files = (await readdir(new URL('app/', root), { recursive: true }))
    .map((file) => `app/${file}`).filter((file) => file.endsWith('.js') && !file.includes('/vendor/')).sort();
  const imports = {};
  for (const file of files) imports[`./${file}`] = `./${file}?v=${await version(file)}`;
  const css = `css/site.css?v=${await version('css/site.css')}`;
  return (await read('index.html'))
    .replace(/\n {2}<script type="importmap">.*?<\/script>/s, '')
    .replace(/css\/site\.css[^"]*/, css)
    .replace(/<script type="module" src="[^"]*">/, `<script type="module" src="${imports['./app/main.js'].slice(2)}">`)
    .replace('\n</head>', `\n  <script type="importmap">${JSON.stringify({ imports })}</script>\n</head>`);
}

if (process.argv[1]?.endsWith('stamp.js')) await writeFile(new URL('index.html', root), await stamped());
