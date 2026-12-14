/**
 * The viewer reads the boards array in data.js. It can also open one temporary
 * preview. Both work offline.
 *
 * Validate the data before rendering. renderDiagram calls Tileflow.layout to fill
 * empty grid positions. It then calculates tile centers in pixels. renderConnection
 * uses these centers to draw each edge.
 *
 * To pan or zoom, move the whole diagram with one CSS transform. Keep the original
 * data for the editor and downloads.
 */
const selectElement = (selector) => document.querySelector(selector);
const controlPaths = {
  book: 'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
  search: 'M17 17l5 5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
  save: 'M5 4Q5 2 7 2H17Q19 2 19 4V22L12 17 5 22Z',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17h.01',
  route:
    'M8 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 5h9a3.5 3.5 0 1 1 0 7H7a3.5 3.5 0 1 0 0 7h9',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
  list: 'M8 5h14M8 12h14M8 19h14M2 5h1M2 12h1M2 19h1',
  fit: 'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  dice: 'M6 2h12q4 0 4 4v12q0 4-4 4H6q-4 0-4-4V6q0-4 4-4M7 7h.4M17 7h.4M12 12h.4M7 17h.4M17 17h.4',
  filter:
    'M2 7H6M10 7H22M2 17H14M18 17H22M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  down: 'M6 9l6 6 6-6',
  close: 'M5 5l14 14M5 19L19 5',
  copy: 'M9 9H21V22H9ZM5 16H3V2H15V5',
  link: 'M10 14l4-4M9 8l4-4a5 5 0 0 1 7 7l-4 4M15 16l-4 4a5 5 0 0 1-7-7l4-4',
};
Object.assign(controlPaths, {
  grid: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  code: 'M7 6L2 12 7 18M17 6L22 12 17 18M14 3L10 21',
});

function renderControlIcon(iconName) {
  return (
    '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
    (iconName == 'dice' ? 2.3 : 1.8) +
    '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    controlPaths[iconName] +
    '"/></svg>'
  );
}

document
  .querySelectorAll('[data-i]')
  .forEach((element) => (element.innerHTML = renderControlIcon(element.dataset.i)));
const canvas = selectElement('#canvas'),
  world = selectElement('#world'),
  dialog = selectElement('#panel'),
  body = selectElement('#body'),
  searchInput = selectElement('#q'),
  results = selectElement('#results'),
  page = selectElement('#page');

// Escape diagram text before inserting it into HTML or a double-quoted attribute.
// This helper cannot check a URL or make CSS or JavaScript safe. The validator
// checks source URLs and limits IDs, colors and icon names. Only the local icon
// registry supplies SVG markup.
const escapeHtml = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const renderTileIcon = (tile) => artwork[tile.icon],
  renderGroupBadge = (tile) => '<span class="badge">' + escapeHtml(tile.group) + '</span>';

// Keep the original diagram separate from items. Each item has a center in pixels
// and a search index. Pan offsets use screen pixels. A zoom scale of 1 means 100%.
// On resize, fitView tells the viewer to fit the diagram again.
// resultIndex tracks keyboard selection in search. previewDiagram holds the only
// temporary diagram. A reload discards it.
let currentDiagram, items;
let zoomScale = 1,
  panX = 0,
  panY = 0,
  animationTimer,
  fitView = true;
let resultIndex = 0,
  listVisible = false,
  lastOpenedId = null,
  previewDiagram;

boards.forEach((diagram) => Tileflow.validate(diagram));

function findItemById(id) {
  return items.find((item) => item.id === id);
}

function renderTileRow(tile, note = tile.short) {
  return (
    '<button class="row ' +
    tile.color +
    '" data-open="' +
    tile.id +
    '">' +
    renderTileIcon(tile) +
    '<span>' +
    escapeHtml(tile.title) +
    '<small>' +
    escapeHtml(note) +
    '</small></span>' +
    renderGroupBadge(tile) +
    '</button>'
  );
}

// Include both IDs in the bookmark key. Two diagrams can each have a tile called
// "database". If the browser blocks storage, the reader can still explore the map.
function isBookmarked(tile) {
  try {
    return localStorage.getItem('tileflow/' + currentDiagram.id + '/' + tile.id) === 'yes';
  } catch {
    return false;
  }
}

function renderBookmarkButton(tile) {
  return (
    '<button class="mark ' +
    (isBookmarked(tile) ? 'marked' : '') +
    '" aria-label="Save ' +
    escapeHtml(tile.title) +
    '" aria-pressed="' +
    isBookmarked(tile) +
    '" data-save="' +
    tile.id +
    '">' +
    renderControlIcon('save') +
    '</button>'
  );
}

/**
 * At 100% zoom, adjacent grid columns are 348 px apart and rows are 340 px apart. A
 * tile measures 258 by 252 px. This leaves 90 px between columns and 88 px between
 * rows for connections.
 *
 * Measure each tile from its center. Subtract half its width and height to find its
 * top left corner. If you change .tile in style.css, update both halves here. The
 * arrows and the Fit control use them too.
 */
const COLUMN_SPACING = 348,
  ROW_SPACING = 340,
  HALF_TILE_WIDTH = 129,
  HALF_TILE_HEIGHT = 126;
let activeStory = null,
  currentStep = 0,
  activeView = '',
  storyActive = false;
const formatEventDate = (tile) =>
  tile.date
    ? new Date(tile.date + 'T00:00:00Z').toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '';

/**
 * Draw the path from the source tile to the target, even when it runs to the left or
 * up. Use "forward" for an arrow at the target, "both" for an arrow at each end
 * and "none" for a dot at each end.
 *
 * Use a curve for neighbors in adjacent columns. Use a vertical line for
 * neighbors in the same column. Longer paths go through the gaps. Paths can
 * overlap because each calculation considers only one edge at a time.
 *
 * @param {Connection} edge Both endpoints must have centers in items.
 * @returns {string} One SVG group with a title and a path.
 */
function renderConnection(edge) {
  const source = findItemById(edge.source),
    target = findItemById(edge.target),
    dx = target.x - source.x,
    dy = target.y - source.y,
    horizontalDirection = Math.sign(dx),
    verticalDirection = Math.sign(dy);
  let path;

  // Start and end the curve horizontally at the facing sides of the tiles. The
  // half-row shift gives adjacent tiles their wave shape.
  if (dx && Math.abs(dx) === COLUMN_SPACING && Math.abs(dy) <= ROW_SPACING / 2) {
    const startX = source.x + horizontalDirection * (HALF_TILE_WIDTH + 3),
      endX = target.x - horizontalDirection * (HALF_TILE_WIDTH + 3),
      startY = source.y + verticalDirection * 47,
      endY = target.y - verticalDirection * 47,
      offset = (endX - startX) * 0.57;
    path =
      'M' +
      startX +
      ' ' +
      startY +
      ' C' +
      [startX + offset, startY, endX - offset, endY, endX, endY].join(' ');
  } else if (!dx && Math.abs(dy) === ROW_SPACING) {
    path =
      'M' +
      source.x +
      ' ' +
      (source.y + verticalDirection * (HALF_TILE_HEIGHT + 3)) +
      ' V' +
      (target.y - verticalDirection * (HALF_TILE_HEIGHT + 3));
  } else {
    let currentX = source.x + (horizontalDirection || 1) * (HALF_TILE_WIDTH + 3),
      currentY = source.y + verticalDirection * 54;
    path = 'M' + currentX + ' ' + currentY;
    const curveTo = (tx, ty) => {
      let curveWidth = (tx - currentX) * 0.62;
      path += ' C' + [currentX + curveWidth, currentY, tx - curveWidth, ty, tx, ty].join(' ');
      currentX = tx;
      currentY = ty;
    };
    if (dx) {
      // Find where a direct line would cross each column. Move the crossing to the nearest
      // gap between rows. Use the same half-row shift as renderDiagram or the path can cut
      // through a tile.
      for (let index = 1; index < Math.abs(dx) / COLUMN_SPACING; index++) {
        let columnX = source.x + index * COLUMN_SPACING * horizontalDirection,
          offset = (columnX / COLUMN_SPACING) % 2 ? 0 : ROW_SPACING / 2,
          crossingY = source.y + (dy * index) / Math.abs(dx / COLUMN_SPACING);
        let gapY =
          Math.round((crossingY - offset - ROW_SPACING / 2) / ROW_SPACING) * ROW_SPACING +
          offset +
          ROW_SPACING / 2;
        curveTo(columnX - horizontalDirection * (HALF_TILE_WIDTH + 8), gapY);
        curveTo(columnX + horizontalDirection * (HALF_TILE_WIDTH + 8), gapY);
      }
      curveTo(
        target.x - horizontalDirection * (HALF_TILE_WIDTH + 3),
        target.y - verticalDirection * 54,
      );
    } else {
      const gapX = source.x + COLUMN_SPACING / 2;
      path +=
        ' Q' +
        gapX +
        ' ' +
        currentY +
        ' ' +
        gapX +
        ' ' +
        (currentY + verticalDirection * 40) +
        ' L' +
        gapX +
        ' ' +
        (target.y - verticalDirection * 94) +
        ' Q' +
        gapX +
        ' ' +
        (target.y - verticalDirection * 54) +
        ' ' +
        currentX +
        ' ' +
        (target.y - verticalDirection * 54);
    }
  }
  return (
    '<g data-context="' +
    !!edge.context +
    '" data-from="' +
    source.id +
    '" data-to="' +
    target.id +
    '"><title>' +
    escapeHtml(source.title + ' · ' + edge.label + ' · ' + target.title) +
    '</title><path d="' +
    path +
    '" fill="none" stroke="#909b99" stroke-width="1.85" stroke-linejoin="round" marker-start="url(#' +
    (edge.direction === 'both' ? 'head' : 'dot') +
    ')" marker-end="url(#' +
    (edge.direction === 'none' ? 'dot' : 'head') +
    ')"/></g>'
  );
}

/**
 * To make a wave, keep the same row and increase the column by one. The viewer moves
 * even columns down half a row. Start a parallel story on the next row.
 *
 *   Grid cell    Tile center at 100% zoom
 *   (0, 0)       (0, 170)
 *   (1, 0)       (348, 0)
 *   (2, 0)       (696, 170)
 *
 * Calculate all centers before drawing edges. A target can come later in the file.
 *
 * @param {Diagram} board A diagram that passed validation.
 */
function renderDiagram(board) {
  currentDiagram = board;
  endStory();
  activeView = '';

  // Index each tile once per load. Keep the calculated coordinates and index on the
  // display copy so a download preserves the author's grid choices.
  items = Tileflow.layout(currentDiagram).map((tile) => ({
    ...tile,
    x: tile.x * COLUMN_SPACING,
    y: (tile.y + (tile.x % 2 ? 0 : 0.5)) * ROW_SPACING,
    index: JSON.stringify(tile).toLowerCase(),
  }));
  selectElement('#switch span').textContent = currentDiagram.title;
  document.title = currentDiagram.title + ' | Tileflow';
  world.innerHTML =
    '<svg class="wires" width="1" height="1"><defs><marker id="head" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse"><path d="M0 0L7 3.5 0 7 1.8 3.5Z" fill="#697573"/></marker><marker id="dot" markerWidth="5" markerHeight="5" refX="2.5" refY="2.5"><circle cx="2.5" cy="2.5" r="1.9" fill="#7f8987"/></marker></defs>' +
    currentDiagram.edges.map(renderConnection).join('') +
    '</svg>' +
    items
      .map(
        (tile) =>
          '<div class="tile ' +
          tile.color +
          '" data-node="' +
          tile.id +
          '" style="left:' +
          (tile.x - HALF_TILE_WIDTH) +
          'px;top:' +
          (tile.y - HALF_TILE_HEIGHT) +
          'px"><button class="open" data-open="' +
          tile.id +
          '" aria-label="' +
          escapeHtml(tile.title) +
          '">' +
          renderGroupBadge(tile) +
          renderTileIcon(tile) +
          '<strong>' +
          escapeHtml(tile.title) +
          '</strong><span class="desc">' +
          escapeHtml(tile.short) +
          '</span></button>' +
          renderBookmarkButton(tile) +
          '</div>',
      )
      .join('');
  selectElement('#rows').innerHTML = items.map((tile) => renderTileRow(tile)).join('');
  selectElement('#rows').scrollTop = 0;
  setListVisible(false);
  setInitialView();
}

function setListVisible(visible) {
  listVisible = visible;
  selectElement('#map').classList.toggle('on', !visible);
  selectElement('#list').classList.toggle('on', visible);
  selectElement('#rows').hidden = !visible;
  selectElement('#zoom').hidden = visible;
  canvas.style.visibility = visible ? 'hidden' : 'visible';
}

/**
 * Include the outer half of each boundary tile and leave space for the controls. On
 * a narrow screen, a full view can make the text too small. In that case an initial
 * fit shows the first tile instead. The reader can still select Fit to see all tiles.
 */
function fitDiagram(smooth = true) {
  let centersX = items.map((tile) => tile.x),
    centersY = items.map((tile) => tile.y);
  let left = Math.min(...centersX),
    right = Math.max(...centersX),
    top = Math.min(...centersY),
    bottom = Math.max(...centersY);
  let availableWidth = canvas.clientWidth,
    availableHeight = canvas.clientHeight - 144;
  let scale = Math.min(
    1.25,
    (availableWidth - 48) / (right - left + 2 * HALF_TILE_WIDTH),
    (availableHeight - 35) / (bottom - top + 2 * HALF_TILE_HEIGHT),
  );
  if (innerWidth < 650 && !smooth && scale < 0.58) {
    centerOnTile(items[0], Math.min(1, (availableWidth - 32) / (2 * HALF_TILE_WIDTH)), false);
    fitView = false;
    return;
  }
  zoomScale = Math.max(0.001, scale);
  panX = availableWidth / 2 - ((left + right) * zoomScale) / 2;
  panY = availableHeight / 2 + 72 - ((top + bottom) * zoomScale) / 2;
  applyCameraTransform(smooth);
  fitView = true;
}

/**
 * For each axis, screen position = world position * zoom scale + pan offset.
 * Keep the CSS origin at (0, 0). Changing the transform order would scale the pan
 * offset too. At low zoom, hide details without moving the tiles.
 */
function applyCameraTransform(smooth = false) {
  world.classList.toggle('mini', zoomScale < 0.49);
  clearTimeout(animationTimer);
  canvas.classList.toggle('animate', smooth);
  world.style.transform = 'translate(' + panX + 'px,' + panY + 'px) scale(' + zoomScale + ')';
  canvas.style.backgroundPosition = panX + 'px ' + panY + 'px';
  canvas.style.backgroundSize =
    22 * Math.max(0.7, zoomScale) + 'px ' + 22 * Math.max(0.7, zoomScale) + 'px';
  selectElement('#percent').textContent = Math.round(zoomScale * 100) + '%';
  world.classList.toggle('tiny', zoomScale < 0.32);
  if (smooth) {
    animationTimer = setTimeout(() => canvas.classList.remove('animate'), 360);
  }
}

function centerOnTile(tile, scale = 1, smooth = true) {
  fitView = false;
  zoomScale = scale;
  panX = canvas.clientWidth / 2 - tile.x * zoomScale;
  panY = canvas.clientHeight / 2 - tile.y * zoomScale;
  applyCameraTransform(smooth);
}

/**
 * Keep the same point under the cursor as the scale changes. In canvas pixels,
 *
 *   worldX = (anchorX - panX) / zoomScale
 *   newPanX = anchorX - worldX * newScale
 *
 * Apply the same calculation to Y. The toolbar uses the canvas center. The wheel
 * uses the cursor. A pinch uses the midpoint of the two fingers.
 */
function zoomAtPoint(
  newScale,
  anchorX = canvas.clientWidth / 2,
  anchorY = canvas.clientHeight / 2,
  smooth = true,
) {
  fitView = false;
  newScale = Math.max(0.001, Math.min(2.4, newScale));
  panX = anchorX + ((panX - anchorX) * newScale) / zoomScale;
  panY = anchorY + ((panY - anchorY) * newScale) / zoomScale;
  zoomScale = newScale;
  applyCameraTransform(smooth);
}

canvas.onwheel = (event) => {
  event.preventDefault();
  zoomAtPoint(
    zoomScale * Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0016)),
    event.clientX,
    event.clientY - canvas.getBoundingClientRect().top,
    false,
  );
};

// Track the last position of each pointer by ID. One finger pans. With two fingers,
// use the change in midpoint to pan and the ratio of distances to zoom. Measure the
// old positions before updating the moving pointer.
let activePointers = new Map(),
  didDrag = false,
  gestureStart;
canvas.onpointerdown = (event) => {
  if (event.button) {
    return;
  }
  if (!activePointers.size) {
    didDrag = false;
    gestureStart = event;
  }
  activePointers.set(event.pointerId, event);
  if (activePointers.size > 1) {
    didDrag = true;
  }
};

function measureGesture() {
  let [first, second] = [...activePointers.values()];
  return second
    ? [
        (first.clientX + second.clientX) / 2,
        (first.clientY + second.clientY) / 2,
        Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY),
      ]
    : [first.clientX, first.clientY, 1];
}

window.addEventListener('pointermove', (event) => {
  if (!activePointers.has(event.pointerId)) {
    return;
  }

  // Treat movement under five pixels as a tap so a small slip still opens the tile.
  if (
    !didDrag &&
    Math.hypot(event.clientX - gestureStart.clientX, event.clientY - gestureStart.clientY) < 5
  ) {
    return;
  }
  didDrag = true;
  canvas.classList.add('drag');
  canvas.setPointerCapture(event.pointerId);
  let [oldX, oldY, oldDistance] = measureGesture();
  activePointers.set(event.pointerId, event);
  let [newX, newY, newDistance] = measureGesture();
  panX += newX - oldX;
  panY += newY - oldY;
  zoomAtPoint(
    (zoomScale * newDistance) / (oldDistance || 1),
    newX,
    newY - canvas.getBoundingClientRect().top,
    false,
  );
});

function releasePointer(event) {
  activePointers.delete(event.pointerId);
  if (!activePointers.size) {
    canvas.classList.remove('drag');
  }
}

window.addEventListener('pointerup', releasePointer);
window.addEventListener('pointercancel', releasePointer);
let lastWidth = innerWidth,
  lastHeight = innerHeight;
window.onresize = () => {
  if (!page.hidden) {
    return;
  }
  if (storyActive) {
    showStoryStep(currentStep);
  } else if (fitView) {
    fitDiagram(false);
  } else {
    panX += (innerWidth - lastWidth) / 2;
    panY += (innerHeight - lastHeight) / 2;
    applyCameraTransform();
  }
  lastWidth = innerWidth;
  lastHeight = innerHeight;
};
selectElement('#map').onclick = () => setListVisible(false);
selectElement('#list').onclick = () => showTileList('');
selectElement('#plus').onclick = () => zoomAtPoint(zoomScale * 1.2);
selectElement('#minus').onclick = () => zoomAtPoint(zoomScale / 1.2);
selectElement('#percent').onclick = () => zoomAtPoint(1);
selectElement('#fit').onclick = () => fitDiagram();

function showDialog(title, html, side = false) {
  dialog.classList.toggle('side', side);
  selectElement('.head b').textContent = title;
  body.innerHTML = html;
  if (!dialog.open) {
    dialog.showModal();
  }
  dialog.scrollTop = 0;
  selectElement('#close').focus({ preventScroll: true });
}

dialog.onclose = () => {
  if (!storyActive) {
    highlightTileConnections('');
  }
};
selectElement('#close').onclick = () => dialog.close();
dialog.onclick = (event) => {
  if (event.target === dialog) {
    let rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      dialog.close();
    }
  }
};

/**
 * Include every edge, even if the map hides it. Keep the sentence in source order.
 * If the order service writes to the database, the database panel must show the same
 * sentence and mark the edge as incoming.
 */
function renderConnections(tile) {
  const edges = currentDiagram.edges.filter(
    (edge) => edge.source === tile.id || edge.target === tile.id,
  );
  return edges.length
    ? '<h2>Connections</h2>' +
        edges
          .map((edge) => {
            const outgoing = tile.id === edge.source,
              other = findItemById(outgoing ? edge.target : edge.source);
            return renderTileRow(
              other,
              (edge.direction === 'both'
                ? 'Both ways'
                : edge.direction === 'none'
                  ? 'Related'
                  : outgoing
                    ? 'Outgoing'
                    : 'Incoming') +
                ' · ' +
                findItemById(edge.source).title +
                ' ' +
                edge.label +
                ' ' +
                findItemById(edge.target).title,
            );
          })
          .join('')
    : '';
}

function renderTileHeader(tile) {
  return (
    '<div class="hero ' +
    tile.color +
    '">' +
    renderTileIcon(tile) +
    renderGroupBadge(tile) +
    '<h1>' +
    escapeHtml(tile.title) +
    '</h1></div>'
  );
}

function renderSources(tile) {
  return tile.sources?.length
    ? '<h2>Sources</h2>' +
        tile.sources
          .map(
            (source) =>
              '<a target="_blank" rel="noopener noreferrer" class="src" href="' +
              escapeHtml(source.url) +
              '">' +
              escapeHtml(source.label) +
              '</a>',
          )
          .join('')
    : '';
}

function diagramHash(id = '', board = currentDiagram) {
  return '#' + board.id + (id ? '/' + id : '');
}

// Open a summary without adding a browser history entry. Only the full article needs
// a link that the reader can share or open in a new tab.
function openTileSummary(id) {
  let tile = findItemById(id);
  if (!tile) {
    return;
  }
  lastOpenedId = id;
  if (page.hidden && !listVisible && !storyActive) {
    highlightTileConnections(id);
  }
  showDialog(
    currentDiagram.title,
    renderTileHeader(tile) +
      renderTileFacts(tile) +
      '<p>' +
      escapeHtml(tile.summary) +
      '</p><div class="meta">' +
      (tile.tags || [])
        .map((text) => '<span class="pill">' + escapeHtml(text) + '</span>')
        .join('') +
      '</div><div class="tools"><a id="read" class="action dark" href="' +
      diagramHash(tile.id) +
      '">' +
      renderControlIcon('book') +
      'Read full article</a><button id="locate">' +
      renderControlIcon('map') +
      'Locate</button></div>' +
      renderConnections(tile) +
      renderSources(tile),
    true,
  );
  selectElement('#read').onclick = (event) => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) {
      dialog.close();
      if (location.hash === diagramHash(tile.id)) {
        navigateToHash();
      }
    }
  };
  selectElement('#locate').onclick = () => {
    dialog.close();
    returnToDiagram(false);
    endStory();
    setListVisible(false);
    centerOnTile(tile);
  };
}

/**
 * The URL fragment lets a static site open articles without server routes.
 *
 *   #curl                            Diagram
 *   #curl/origin-cookie              Article
 *   #curl/~story/2                   Second route in the file
 *   #curl/~view/Architecture         Named list
 *   #curl/~view/People%20%26%20disclosure   View name with spaces and an ampersand
 *   #curl/~view/Timeline             Dated tiles
 *
 * Story links start at 1. Reordering routes changes these links. Encode view names
 * exactly, including case. Reserve Timeline for the date list.
 *
 * If the diagram ID is unknown, try the first diagram. If the tile is missing, show
 * the diagram or resume its active story.
 */
function navigateToHash() {
  let [diagramId, tileId, parameter] = location.hash.slice(1).split('/');
  let board = boards.find((diagram) => diagram.id === diagramId) || boards[0];
  if (board !== currentDiagram) {
    selectElement('main').hidden = false;
    renderDiagram(board);
  }
  if (dialog.open) {
    dialog.close();
  }
  let tile = findItemById(tileId);
  if (tileId === '~story' && board.routes?.[Number(parameter) - 1]) {
    page.hidden = true;
    selectElement('main').hidden = false;
    setListVisible(false);
    activeStory = board.routes[Number(parameter) - 1];
    showStoryStep(0);
    return;
  }
  if (tileId === '~view' && parameter) {
    let name =
      parameter === 'Timeline'
        ? 'Timeline'
        : items
            .flatMap((tile) => tile.views || [])
            .find((viewName) => encodeURIComponent(viewName) === parameter);
    if (name) {
      page.hidden = true;
      selectElement('main').hidden = false;
      showTileList(name);
      return;
    }
  }
  page.hidden = !tile;
  selectElement('main').hidden = !!tile;
  if (!tile) {
    if (storyActive) {
      showStoryStep(currentStep);
    }
    document.title = currentDiagram.title + ' | Tileflow';
    return;
  }
  document.title = tile.title + ' | ' + currentDiagram.title;
  page.innerHTML =
    '<article><div class="tools"><a class="action" href="' +
    diagramHash() +
    '">' +
    renderControlIcon('map') +
    'Back to diagram</a><button data-open="' +
    tile.id +
    '">' +
    renderControlIcon('list') +
    'Summary</button></div>' +
    renderTileHeader(tile) +
    renderTileFacts(tile) +
    '<p class="lead">' +
    escapeHtml(tile.summary) +
    '</p>' +
    tile.article
      .map(
        (section) =>
          '<h2>' +
          escapeHtml(section.heading) +
          '</h2><p>' +
          escapeHtml(section.text) +
          '</p>' +
          renderSectionDetails(section),
      )
      .join('') +
    renderConnections(tile) +
    renderSources(tile) +
    '</article>';
  page.scrollTop = 0;
}

function returnToDiagram(reset = true) {
  page.hidden = true;
  selectElement('main').hidden = false;
  if (location.hash !== diagramHash()) {
    location.hash = diagramHash();
  }
  if (reset) {
    endStory();
    setListVisible(false);
    setInitialView();
  }
}

selectElement('#home').onclick = () => returnToDiagram();
window.onhashchange = navigateToHash;

function switchDiagram(board) {
  dialog.close();
  page.hidden = true;
  selectElement('main').hidden = false;
  renderDiagram(board);
  if (location.hash === diagramHash()) {
    navigateToHash();
  } else {
    location.hash = diagramHash();
  }
}

selectElement('#switch').onclick = () => {
  showDialog(
    'Diagrams',
    boards
      .map(
        (diagram, index) =>
          '<button class="row" data-board="' +
          index +
          '">' +
          renderControlIcon('map') +
          '<span>' +
          escapeHtml(diagram.title) +
          '<small>' +
          diagram.nodes.length +
          ' tiles · ' +
          diagram.edges.length +
          ' connections</small></span>' +
          (currentDiagram === diagram ? '<b>✓</b>' : '') +
          '</button>',
      )
      .join('') + '<div class="tools"><button id="new">Load JSON</button></div>',
  );
  selectElement('#new').onclick = openDiagramEditor;
};
selectElement('#saved').onclick = () =>
  showDialog(
    'Saved in this diagram',
    items
      .filter(isBookmarked)
      .map((tile) => renderTileRow(tile))
      .join('') || '<p>Use the bookmark on a tile to keep it here on this browser.</p>',
  );
selectElement('#help').onclick = () =>
  showDialog(
    'Explore Tileflow',
    '<p>Drag the canvas to pan. Scroll or pinch to zoom. Fit map frames every tile. Press / to search names, tags, articles and source references.</p><p>Read arrows from the round end toward the point. Two points mean both directions. Two dots connect related ideas without implying a direction.</p><p>Click a tile for its summary and connections. Read full article opens a dedicated view. Choose a diagram beside the logo to switch examples.</p><p>Stories presents guided routes. Use Space or the left and right keys. The menu beside Stories opens other views, including a timeline when dates are supplied. Hover or select a tile to reveal its cross-references. Use Icons to copy an icon name. Data accepts a diagram as JSON. Preview stays in this tab until reload. Download the JSON to keep it.</p><a class="src" href="guide.html" target="_blank">Authoring guide</a>',
  );

async function copyToClipboard(text, button) {
  try {
    await navigator.clipboard.writeText(text);
    const originalLabel = button.innerHTML;
    button.textContent = 'Copied';
    setTimeout(() => (button.innerHTML = originalLabel), 900);
  } catch {
    window.prompt('Copy this value', text);
  }
}

selectElement('#icons').onclick = () => {
  showDialog(
    'Icon library · ' + Object.keys(artwork).length,
    '<p>Choose an icon to copy its name for your JSON.</p><input class="input" id="iconSearch" placeholder="Find an icon" aria-label="Find an icon"><div id="iconsGrid"></div>',
  );
  let input = selectElement('#iconSearch');
  input.oninput = () =>
    (selectElement('#iconsGrid').innerHTML =
      Object.keys(artwork)
        .sort()
        .filter((iconName) => iconName.includes(input.value.trim().toLowerCase()))
        .map(
          (iconName) =>
            '<button data-icon="' + iconName + '">' + artwork[iconName] + iconName + '</button>',
        )
        .join('') || 'No icons found');
  input.oninput();
  input.focus();
};

/**
 * The editor accepts one diagram object. Opening a file fills the editor. Preview
 * keeps the diagram in this tab until the next preview or reload. Download the JSON
 * to keep it. Only the bundle contains an array of diagrams.
 */
function openDiagramEditor() {
  showDialog(
    'Diagram data',
    '<p>Paste one diagram or load a JSON file. Preview changes in this tab only. A conflicting diagram ID gets a temporary name. Download to keep edits.</p><div class="tools"><button id="load">Open file</button><button id="download">Download JSON</button><a class="action" target="_blank" href="guide.html">Agent guide</a></div><textarea aria-label="Diagram JSON" spellcheck="false"></textarea><div id="error" role="alert"></div><div class="tools"><button id="preview" class="dark">Preview diagram</button><button id="copy">Copy JSON</button></div>',
  );
  const input = selectElement('textarea'),
    file = selectElement('#file');
  input.value = JSON.stringify(currentDiagram, null, 2);
  const parseDiagramInput = () => {
    try {
      let diagram = Tileflow.validate(JSON.parse(input.value));
      selectElement('#error').textContent = '';
      return diagram;
    } catch (error) {
      selectElement('#error').textContent = error.message;
    }
  };
  selectElement('#load').onclick = () => {
    file.value = '';
    file.click();
  };
  file.onchange = async () => {
    if (file.files[0]) {
      input.value = await file.files[0].text();
      parseDiagramInput();
    }
  };
  selectElement('#download').onclick = () => {
    let diagram = parseDiagramInput();
    if (!diagram) {
      return;
    }
    const downloadLink = document.createElement('a');
    downloadLink.download = diagram.id + '.json';
    downloadLink.href = URL.createObjectURL(
      new Blob([JSON.stringify(diagram, null, 2)], { type: 'application/json' }),
    );
    downloadLink.click();
    setTimeout(() => URL.revokeObjectURL(downloadLink.href), 1000);
  };
  selectElement('#copy').onclick = (event) => copyToClipboard(input.value, event.currentTarget);

  // Validate before removing the last working preview. Give a conflicting preview a
  // temporary ID so links to a bundled diagram still work.
  selectElement('#preview').onclick = () => {
    let diagram = parseDiagramInput();
    if (!diagram) {
      return;
    }
    if (previewDiagram) {
      boards.splice(boards.indexOf(previewDiagram), 1);
    }
    if (boards.some((board) => board.id === diagram.id)) {
      let index = 1;
      while (boards.some((board) => board.id === 'preview-' + index)) {
        index++;
      }
      diagram.id = 'preview-' + index;
    }
    previewDiagram = diagram;
    boards.push(diagram);
    switchDiagram(diagram);
  };
}

selectElement('#data').onclick = openDiagramEditor;

/**
 * Search all tiles in this diagram, even in a filtered list. Each word must occur in
 * the same tile, in any field or letter case. A search for "cookie regression" can
 * match the title and an article paragraph. Show titles that contain the full query first.
 *
 * The index includes field names, metadata and source URLs. It excludes edge labels
 * and route titles because they live outside the tile.
 */
function searchTiles() {
  let query = searchInput.value.trim().toLowerCase();
  resultIndex = 0;
  const terms = query.split(/\s+/);
  const found = items
    .filter((tile) => terms.every((term) => tile.index.includes(term)))
    .sort(
      (left, right) =>
        Number(right.title.toLowerCase().includes(query)) -
        Number(left.title.toLowerCase().includes(query)),
    );
  results.innerHTML =
    found.map((tile) => renderTileRow(tile, tile.group)).join('') ||
    '<p style="padding:12px">No matching tiles</p>';
  results.hidden = false;
  results.scrollTop = 0;
  results.firstElementChild.classList.add('pick');
}

searchInput.onfocus = searchInput.oninput = searchInput.onclick = searchTiles;

// Leave shortcuts to the open dialog first. While the reader types in search or
// reads an article, the story must not take the arrow keys or the space bar.
document.onkeydown = (event) => {
  if (dialog.open) {
    return;
  }
  if (storyActive && page.hidden && event.target !== searchInput) {
    if (event.key === 'Escape') {
      endStory();
      return;
    }
    if (event.key === ' ' || event.key === 'ArrowRight') {
      event.preventDefault();
      selectElement('#next').click();
      return;
    }
    if (event.key === 'ArrowLeft') {
      showStoryStep(currentStep - 1);
      return;
    }
  }
  if (event.key === '/' && event.target !== searchInput) {
    event.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
  if (event.key === 'Escape') {
    results.hidden = true;
    searchInput.blur();
  }
  if (event.target !== searchInput || results.hidden) {
    return;
  }
  let buttons = results.querySelectorAll('button');
  if (!buttons.length) {
    return;
  }
  if (event.key === 'Enter') {
    buttons[resultIndex].click();
  }
  if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault();
    buttons[resultIndex].classList.remove('pick');
    resultIndex =
      (resultIndex + buttons.length + (event.key === 'ArrowDown' ? 1 : -1)) % buttons.length;
    buttons[resultIndex].classList.add('pick');
    buttons[resultIndex].scrollIntoView({ block: 'nearest' });
  }
};
document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('#finder')) {
    results.hidden = true;
  }
});

// Rendering replaces buttons in several views. Read the action from the clicked
// button so new controls work without new listeners.
document.addEventListener('click', (event) => {
  let button = event.target.closest('button');
  if (!button) {
    return;
  }
  let action = button.dataset;

  // Ignore the click a browser can send after a drag. Keyboard activation has detail
  // zero and must still open the tile.
  if (canvas.contains(button) && didDrag && event.detail) {
    return;
  }
  if (action.save) {
    let tile = findItemById(action.save);
    try {
      localStorage.setItem(
        'tileflow/' + currentDiagram.id + '/' + tile.id,
        isBookmarked(tile) ? 'no' : 'yes',
      );
      button.outerHTML = renderBookmarkButton(tile);
    } catch {
      showDialog('Storage unavailable', 'Enable local storage to save tiles.');
    }
  }
  if (action.icon) {
    copyToClipboard(action.icon, button);
  }
  if (action.board != null) {
    switchDiagram(boards[+action.board]);
  }
  if (action.open) {
    let tile = findItemById(action.open);
    if (results.contains(button)) {
      results.hidden = true;
      searchInput.value = '';
      searchInput.blur();
      if (page.hidden && !listVisible) {
        endStory();
        centerOnTile(tile);
      }
    }
    if (canvas.contains(button) && zoomScale < 0.49) {
      centerOnTile(tile);
      return;
    }
    openTileSummary(tile.id);
  }
});

/**
 * A section can combine code, comparison rows, a sequence and a hidden answer.
 * Render them in that order. If a step needs its own explanation or connections,
 * give it a tile.
 *
 * @param {ArticleSection} section
 * @returns {string} HTML to display after the section paragraph.
 */
function renderSectionDetails(section) {
  let html = '';
  if (section.code) {
    html += '<pre><code>' + escapeHtml(section.code) + '</code></pre>';
  }
  if (section.rows) {
    html +=
      '<dl>' +
      section.rows
        .map(
          ([label, value]) =>
            '<div><dt>' + escapeHtml(label) + '</dt><dd>' + escapeHtml(value) + '</dd></div>',
        )
        .join('') +
      '</dl>';
  }
  if (section.flow) {
    html +=
      '<ol class="flow">' +
      section.flow.map((label) => '<li>' + escapeHtml(label) + '</li>').join('') +
      '</ol>';
  }
  if (section.answer) {
    html +=
      '<details><summary>Reveal the answer</summary><p>' +
      escapeHtml(section.answer) +
      '</p></details>';
  }
  return html;
}

function renderTileFacts(tile) {
  return (
    '<div class="facts">' +
    [tile.evidence, formatEventDate(tile)].filter(Boolean).map(escapeHtml).join(' · ') +
    '</div>'
  );
}

// Use focus to open a readable part of a large diagram. It changes only the starting
// camera position. Fit still shows the full diagram.
function setInitialView() {
  if (currentDiagram.focus) {
    let tile = findItemById(currentDiagram.focus);
    centerOnTile(
      tile,
      innerWidth < 650
        ? 0.91
        : Math.max(0.65, Math.min(0.86, canvas.clientWidth / 1740, canvas.clientHeight / 980)),
      false,
    );
  } else {
    fitDiagram(false);
  }
}

// Highlight both incoming and outgoing paths. CSS reveals hidden context edges when
// their group has the selected class. Reuse the existing paths.
function highlightTileConnections(id) {
  for (let element of document.querySelectorAll('.tile')) {
    element.classList.toggle('selected', element.dataset.node === id);
  }
  for (let element of document.querySelectorAll('.wires g')) {
    let touchesTile = id && (element.dataset.from === id || element.dataset.to === id);
    element.classList.toggle('selected', !!touchesTile);
  }
}

function endStory() {
  activeStory = null;
  currentStep = 0;
  selectElement('#tour').hidden = true;
  storyActive = false;
  canvas.classList.remove('touring');
  highlightTileConnections('');
  selectElement('.controls').classList.remove('away');
}

/**
 * Select a route before calling this function. Move the camera and leave each tile
 * in place so readers can follow the map. Keep the current step while an article is
 * open so the reader can resume the story.
 *
 * @param {number} stepIndex Position in the route, starting at zero.
 */
function showStoryStep(stepIndex) {
  currentStep = Math.max(0, Math.min(stepIndex, activeStory.steps.length - 1));
  let tile = findItemById(activeStory.steps[currentStep]),
    storyPanel = selectElement('#tour');
  storyActive = true;
  storyPanel.hidden = false;
  storyPanel.innerHTML =
    '<div><small>' +
    escapeHtml(activeStory.title) +
    ' · ' +
    (currentStep + 1) +
    ' / ' +
    activeStory.steps.length +
    '</small><button data-open="' +
    tile.id +
    '">' +
    escapeHtml(tile.title) +
    '</button><p>' +
    escapeHtml(tile.summary) +
    '</p></div><div class="actions"><button id="prev" ' +
    (!currentStep ? 'disabled' : '') +
    '>Back</button><button id="next" class="dark">' +
    (currentStep === activeStory.steps.length - 1 ? 'Finish' : 'Next') +
    '</button><button id="stop" aria-label="End story">' +
    renderControlIcon('close') +
    '</button></div>';
  selectElement('#prev').onclick = () => showStoryStep(currentStep - 1);
  selectElement('#next').onclick = () =>
    currentStep === activeStory.steps.length - 1 ? endStory() : showStoryStep(currentStep + 1);
  selectElement('#stop').onclick = endStory;
  selectElement('.controls').classList.add('away');
  canvas.classList.add('touring');

  // Measure the panel after the summary wraps. Center the tile in the space above the
  // panel. Keep the scale above the 0.49 threshold so the description stays visible.
  let availableHeight = canvas.clientHeight - (storyPanel.offsetHeight || 170) - 65;
  zoomScale = Math.max(0.52, Math.min(0.94, availableHeight / 300));
  panX = canvas.clientWidth / 2 - tile.x * zoomScale;
  panY = availableHeight / 2 + 55 - tile.y * zoomScale;
  fitView = false;
  applyCameraTransform(true);
  highlightTileConnections(tile.id);
}

// An empty name lists all tiles in file order. A tile can appear in more than one
// named list. Timeline sorts dated tiles by YYYY-MM-DD. Filtering the list leaves
// the map and its data intact.
function showTileList(name) {
  endStory();
  activeView = name;
  let subset =
    name === 'Timeline'
      ? items.filter((tile) => tile.date).sort((left, right) => left.date.localeCompare(right.date))
      : name
        ? items.filter((tile) => tile.views?.includes(name))
        : items;
  selectElement('#rows').innerHTML =
    (name ? '<h1>' + escapeHtml(name) + '</h1>' : '') +
    subset
      .map((tile) =>
        renderTileRow(
          tile,
          (name === 'Timeline' ? formatEventDate(tile) + ' · ' : '') + tile.short,
        ),
      )
      .join('');
  selectElement('#rows').scrollTop = 0;
  setListVisible(true);
}

selectElement('#explore').onclick = () => returnToDiagram();
selectElement('#stories').onclick = () => {
  // Without routes, walk through the tiles in file order. Following arrows could skip
  // an isolated tile or lead back to an earlier one.
  const stories = currentDiagram.routes?.length
    ? currentDiagram.routes
    : [{ title: currentDiagram.title, steps: items.map((tile) => tile.id) }];
  showDialog(
    'Guided stories',
    '<p>Follow a story on the canvas. Use Space to advance or open any highlighted tile for the full article.</p>' +
      stories
        .map(
          (story, index) =>
            '<button class="row" data-tour="' +
            index +
            '">' +
            renderTileIcon(findItemById(story.steps[0])) +
            '<span>' +
            escapeHtml(story.title) +
            '<small>' +
            story.steps.length +
            ' stops</small></span></button>',
        )
        .join(''),
  );
  for (let button of body.querySelectorAll('[data-tour]')) {
    button.onclick = () => {
      dialog.close();
      setListVisible(false);
      activeStory = stories[+button.dataset.tour];
      showStoryStep(0);
    };
  }
};
selectElement('#views').onclick = () => {
  let modes = [
    ...(items.some((tile) => tile.date) ? ['Timeline'] : []),
    ...new Set(items.flatMap((tile) => tile.views || [])),
  ];
  showDialog(
    'Browse diagram',
    ['Map', 'List', ...modes]
      .map(
        (name, index) =>
          '<button class="row" data-mode="' +
          index +
          '">' +
          renderControlIcon(index ? 'list' : 'map') +
          escapeHtml(name) +
          '</button>',
      )
      .join(''),
  );
  for (let button of body.querySelectorAll('[data-mode]')) {
    button.onclick = () => {
      dialog.close();
      let index = +button.dataset.mode;
      if (!index) {
        selectElement('#explore').click();
      } else {
        showTileList(modes[index - 2] || '');
      }
    };
  }
};
canvas.addEventListener('pointerover', (event) => {
  let hoveredTile = event.target.closest('.tile');
  if (!storyActive && !didDrag && !dialog.open) {
    highlightTileConnections(hoveredTile?.dataset.node || '');
  }
});
canvas.addEventListener('pointerleave', () => {
  if (!storyActive && !dialog.open) {
    highlightTileConnections('');
  }
});

navigateToHash();
