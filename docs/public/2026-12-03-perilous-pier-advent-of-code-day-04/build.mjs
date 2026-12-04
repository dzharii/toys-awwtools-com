import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const source = path => readFile(new URL('src/' + path, root), 'utf8');

function insert(template, marker, content) {
  const token = '/*' + marker + '*/';
  if (template.indexOf(token) === -1 || template.indexOf(token) !== template.lastIndexOf(token)) {
    throw new Error('Expected one ' + token + ' placeholder');
  }
  return template.replace(token, () => content);
}

const texture = await readFile(new URL('src/assets/printer-grain.jpg', root));
const scene = insert(await source('scene.js'), 'PRINTER_GRAIN', 'data:image/jpeg;base64,' + texture.toString('base64'));
const sections = [
  ['STYLE', await source('style.css')],
  ['SOLVER', await source('solver.js')],
  ['ICONS', await source('icons.js')],
  ['SOUND', await source('sound.js')],
  ['SCENE', scene],
  ['APP', await source('app.js')],
];

let page = await source('station.html');
for (const [name, content] of sections) {
  page = insert(page, name, content);
}
await writeFile(new URL('index.html', root), page);
