/**
 * Run node check.mjs after building the bundle. These checks load the viewer in a
 * Node.js VM and inspect the HTML it generates. They cover data import, navigation,
 * stories and tile positions.
 *
 * Use a browser to check CSS, gestures, keyboard focus, image loading and whether
 * arrows cross tiles.
 */
import fs from 'node:fs';
process.chdir(import.meta.dirname);
import vm from 'node:vm';
import assert from 'node:assert/strict';
const readViewerFile = (filename) => fs.readFileSync('src/' + filename, 'utf8');

// Return the same object for each selector so the tests can read what the viewer
// wrote. This stub does not parse HTML or calculate layout.
const elements = {};
const document = {
  querySelectorAll: () => [],
  querySelector: (selector) =>
    (elements[selector] ??= {
      clientWidth: 1440,
      clientHeight: 828,
      style: {},
      value: '',
      classList: { toggle() {}, remove() {}, add() {} },
      focus() {},
      blur() {},
      showModal() {
        this.open = true;
      },
      close() {
        this.open = false;
      },
      addEventListener() {},
    }),
  addEventListener() {},
};
const viewer = {
  document,
  URL,
  location: { hash: '' },
  localStorage: { getItem() {} },
  innerWidth: 1440,
  innerHeight: 900,
  setTimeout,
  clearTimeout,
  addEventListener() {},
  assert,
};
viewer.window = viewer;
vm.createContext(viewer);

// Match the script order in index.html so the tests use the same globals at startup.
for (let name of ['icons', 'core', 'data', 'app']) {
  vm.runInContext(readViewerFile(name + '.js'), viewer);
}
viewer.escapeHtml = vm.runInContext('escapeHtml', viewer);
let articleCount = 0;
for (let diagram of viewer.boards) {
  viewer.renderDiagram(diagram);
  let mapHtml = elements['#world'].innerHTML;
  assert.equal((mapHtml.match(/class="tile /g) || []).length, diagram.nodes.length);
  assert.equal((mapHtml.match(/marker-end=/g) || []).length, diagram.edges.length);
  assert(!/NaN|undefined/.test(mapHtml));

  // Check the markers on each edge. A different path with the right arrowheads could
  // hide a mistake if we searched the whole SVG.
  const paths = [
    ...mapHtml.matchAll(
      /<g data-context="(true|false)" data-from="([^"]+)" data-to="([^"]+)">.*?<path [^>]+>/gs,
    ),
  ];
  assert.equal(paths.length, diagram.edges.length);
  for (const [index, edge] of diagram.edges.entries()) {
    const [path, context, source, target] = paths[index];
    assert.equal(source, edge.source);
    assert.equal(target, edge.target);
    assert.equal(context, String(Boolean(edge.context)));
    assert(
      path.includes(
        'marker-start="url(#' +
          (edge.direction === 'both' ? 'head' : 'dot') +
          ')" marker-end="url(#' +
          (edge.direction === 'none' ? 'dot' : 'head') +
          ')"',
      ),
    );
  }
  for (let tile of diagram.nodes) {
    viewer.openTileSummary(tile.id);
    assert(elements['#body'].innerHTML.includes('#' + diagram.id + '/' + tile.id));
    viewer.location.hash = '#' + diagram.id + '/' + tile.id;
    viewer.navigateToHash();
    assert(!elements['#page'].hidden);
    assert(elements['#page'].innerHTML.includes(viewer.escapeHtml(tile.article[0].text)));
    viewer.location.hash = '#' + diagram.id;
    viewer.navigateToHash();
    assert(elements['#page'].hidden);
    articleCount++;
  }
}

// Use a separate copy of the valid starter for each invalid input. Otherwise a
// previous error could make the next check pass for the wrong reason.
let starter = JSON.parse(readViewerFile('starter.json'));
viewer.Tileflow.validate(starter);
assert.equal(Object.keys(viewer.artwork).length, new Set(Object.values(viewer.artwork)).size);
for (let makeInvalid of [
  (candidate) => candidate.nodes.push(candidate.nodes[0]),
  (candidate) => (candidate.nodes[0].x = 1),
  (candidate) => (candidate.nodes[0].icon = 'missing'),
  (candidate) => (candidate.edges[0].target = 'missing'),
  (candidate) => (candidate.edges[0].direction = 'bad'),
  (candidate) => (candidate.nodes[0].sources = [{ label: 'bad', url: 'javascript:test' }]),
  (candidate) => (candidate.nodes[0].article = []),
]) {
  let candidate = structuredClone(starter);
  makeInvalid(candidate);
  assert.throws(() => viewer.Tileflow.validate(candidate));
}

// Preview adds one diagram to the end of boards. Exclude that last entry when
// counting and testing the bundled diagrams.
viewer.openDiagramEditor();
elements.textarea.value = JSON.stringify(starter);
elements['#preview'].onclick();
assert(elements['#world'].innerHTML.includes(viewer.escapeHtml(starter.nodes[0].title)));
assert(viewer.escapeHtml('<svg onload="test">').startsWith('&lt;'));
console.log(
  'Verified',
  articleCount,
  'article routes,',
  viewer.boards.length - 1,
  'diagrams,',
  Object.keys(viewer.artwork).length,
  'unique icons, arrow modes, imports and negative validation cases.',
);
for (let diagram of viewer.boards.slice(0, -1)) {
  viewer.renderDiagram(diagram);
  for (let story of diagram.routes || []) {
    viewer.testRoute = story;
    vm.runInContext('activeStory = testRoute', viewer);
    for (let stepIndex = 0; stepIndex < story.steps.length; stepIndex++) {
      viewer.showStoryStep(stepIndex);
      const tile = diagram.nodes.find((item) => item.id === story.steps[stepIndex]);
      assert(elements['#tour'].innerHTML.includes(viewer.escapeHtml(tile.title)));
    }
    viewer.endStory();
  }
  if (diagram.nodes.some((tile) => tile.date)) {
    viewer.showTileList('Timeline');
    assert(elements['#rows'].innerHTML.includes('Timeline'));
  }
  for (let tile of diagram.nodes) {
    assert(!tile.sources?.some((source) => !source.url.startsWith('http')));
  }
}

// Remove both positions to test the default wave. The edge puts the second tile in
// column one. At row zero the centers sit at 170 and 0 px. Subtract half the tile
// height (126 px) to get top positions of 44 and -126 px.
const testBoard = structuredClone(starter);
for (let tile of testBoard.nodes) {
  delete tile.x;
  delete tile.y;
}

const placedTiles = viewer.Tileflow.layout(viewer.Tileflow.validate(testBoard));
assert.equal(placedTiles[1].x, 1);
viewer.renderDiagram(testBoard);
assert(elements['#world'].innerHTML.includes(' C'));
assert(elements['#world'].innerHTML.includes('top:44px'));
assert(elements['#world'].innerHTML.includes('top:-126px'));
console.log('Verified stories, wave offset, curved paths, timeline and automatic placement');
