/**
 * A tile explains one idea. An edge tells the reader how two tiles relate.
 * A route sets the reading order. A view groups tiles by topic.
 *
 * For a bug fix, connect the test to the change it verifies. A reviewer can start
 * with the test. A new team member can start with the bug report. Both routes use
 * the same tiles and edges.
 *
 * The browser and the build scripts share this module. Keep DOM access and pixel
 * calculations in app.js.
 */
globalThis.Tileflow = (() => {
  /**
   * Use one diagram per JSON file. A diagram can have separate groups, cycles and
   * isolated tiles. Use an empty edges array if there are no connections.
   *
   * Node order affects automatic placement and sets the default reading order.
   *
   * @typedef {Object} Diagram
   * @property {string} id Unique across the bundle. Keep it stable for links and bookmarks.
   * @property {string} title Name in the diagram menu.
   * @property {Tile[]} nodes Include 1 to 500 tiles.
   * @property {Connection[]} edges Each pair of tiles can have one edge.
   * @property {string} [focus] ID of the tile to center when the diagram opens.
   * @property {Story[]} [routes] Reading sequences for different questions.
   */

  /**
   * Give each tile one subject. Use short to name the behavior, summary to explain its
   * effect and article to show how to verify it.
   *
   * For example, the map says "Two taps save two items." The summary explains that the
   * first save is still in progress. The article shows the two requests and the test
   * for duplicate saves.
   *
   * @typedef {Object} Tile
   * @property {string} id Unique within the diagram.
   * @property {string} title A short name that fits on the tile.
   * @property {string} group Category on the badge.
   * @property {string} icon Exact name from the icon gallery.
   * @property {'red'|'blue'|'green'|'purple'|'amber'|'gray'} color
   * @property {string} short One sentence on the map.
   * @property {string} summary Text in the summary panel and at the start of the article.
   * @property {ArticleSection[]} article At least one section, in reading order.
   * @property {number} [x] Integer column. Supply both coordinates or omit both.
   * @property {number} [y] Integer row. Positive values move down.
   * @property {string[]} [tags] Terms and aliases that readers might search for.
   * @property {string[]} [views] Names of the lists that include this tile.
   * @property {string} [date] Day of the event in YYYY-MM-DD format.
   * @property {string} [evidence] How the author knows or qualifies the claim.
   * @property {Source[]} [sources] References for this tile.
   */

  /**
   * Write each section as plain text. The viewer displays HTML and Markdown literally.
   * After the paragraph, it shows any optional fields in the order below. JSON key
   * order has no effect.
   *
   * @typedef {Object} ArticleSection
   * @property {string} heading Name the question or subject.
   * @property {string} text Explain the answer or behavior.
   * @property {string} [code] Exact code or configuration.
   * @property {Array<[string, string]>} [rows] One label and value per row.
   * @property {string[]} [flow] Short steps in order.
   * @property {string} [answer] Answer to reveal after the reader tries the question.
   */

  /**
   * Read a forward edge as a sentence. "Order service writes to database" has a clear
   * direction even if the database sits on the left.
   *
   * Use "forward" for one way, "both" for the same relationship in both directions, and
   * "none" for an association. If a request and a response mean different things, give
   * the response its own tile or explain it in the article.
   *
   * @typedef {Object} Connection
   * @property {string} source ID of the first tile.
   * @property {string} target ID of the second tile.
   * @property {string} label A verb or phrase such as "writes to" or "verifies".
   * @property {'forward'|'both'|'none'} direction
   * @property {boolean} [context] Hide a secondary edge until a reader highlights either tile.
   */

  /**
   * Choose one question for each story. A story can skip tiles, revisit a tile or
   * compare two tiles without an edge between them.
   *
   * @typedef {Object} Story
   * @property {string} title What the reader will learn.
   * @property {string[]} steps One or more tile IDs in reading order.
   */

  /**
   * Link to the commit, discussion or result that supports this claim.
   * Check the evidence yourself. The validator checks only the label and URL.
   *
   * @typedef {Object} Source
   * @property {string} label What the reader will find at the link.
   * @property {string} url Absolute HTTP or HTTPS URL.
   */

  const colors = ['red', 'blue', 'green', 'purple', 'amber', 'gray'];
  const hasText = (value) => typeof value === 'string' && value.trim();

  /**
   * Load icons.js before validation. Validate each diagram before layout.
   * The first failed check stops the import. Extra fields stay in the data.
   * This function does not run the JSON Schema. Check the schema separately.
   * Review the claims, links and layout separately.
   *
   * @param {Diagram} diagram
   * @returns {Diagram} The same object, with no changes or default positions.
   * @throws {Error} If a field or reference fails a check.
   */
  function validateDiagram(diagram) {
    const failValidation = (value) => {
      throw Error(value);
    };

    // Use 1 to 63 lowercase ASCII letters, digits or hyphens. Start with a letter.
    // Links, HTML attributes and bookmarks share this ID. To rename a tile,
    // change the title and keep the ID.
    const isValidId = (value) => hasText(value) && /^[a-z][a-z0-9-]{0,62}$/.test(value);
    if (
      !isValidId(diagram?.id) ||
      !hasText(diagram.title) ||
      !Array.isArray(diagram.nodes) ||
      !diagram.nodes.length ||
      diagram.nodes.length > 500 ||
      !Array.isArray(diagram.edges)
    ) {
      failValidation('Supply an id, title, 1 to 500 nodes and an edges array.');
    }
    const tileIds = new Set(),
      occupiedCells = new Set(),
      connectedPairs = new Set();
    for (let tile of diagram.nodes) {
      if (!isValidId(tile?.id) || tileIds.has(tile.id)) {
        failValidation('Invalid or duplicate node ID: ' + tile?.id);
      }
      tileIds.add(tile.id);
      const checkTileField = (pass, message) => {
        if (!pass) {
          failValidation(tile.id + ' - ' + message);
        }
      };
      for (let field of ['title', 'group', 'short', 'summary']) {
        checkTileField(hasText(tile[field]), 'Missing ' + field);
      }
      checkTileField(
        colors.includes(tile.color) && Object.hasOwn(artwork, tile.icon),
        'Unknown color or icon',
      );

      // A grid cell needs both coordinates. Each integer can range from -500 to 500.
      // Omit both coordinates to let the viewer place the tile.
      if (tile.x !== undefined || tile.y !== undefined) {
        let cell = tile.x + ',' + tile.y;
        checkTileField(
          [tile.x, tile.y].every(
            (coordinate) => Number.isInteger(coordinate) && Math.abs(coordinate) <= 500,
          ) && !occupiedCells.has(cell),
          'Use unique integer grid positions from -500 to 500',
        );
        occupiedCells.add(cell);
      }

      // Set a date only if you know the day. Date.parse can accept an impossible day
      // such as February 31 and move it into March.
      if ('date' in tile) {
        checkTileField(
          /^\d{4}-\d\d-\d\d$/.test(tile.date) && !isNaN(Date.parse(tile.date)),
          'Use an ISO date',
        );
      }

      // Choose the label that describes the evidence. Documented refers to a source.
      // Observed refers to a result you saw. Interpretation is a conclusion. Hypothesis
      // needs a test. Proposal describes a future action. Use Unknown if the record does
      // not say. This check only verifies the label.
      if ('evidence' in tile) {
        checkTileField(
          [
            'Documented',
            'Interpretation',
            'Proposal',
            'Unknown',
            'Hypothesis',
            'Observed',
          ].includes(tile.evidence),
          'Unknown evidence type',
        );
      }
      if ('views' in tile) {
        checkTileField(
          Array.isArray(tile.views) && tile.views.every(hasText),
          'Use an array of view names',
        );
      }
      checkTileField(
        Array.isArray(tile.article) &&
          tile.article.length &&
          tile.article.every(
            (section) =>
              hasText(section?.heading) &&
              hasText(section.text) &&
              (!('code' in section) || hasText(section.code)),
          ),
        'Each article needs sections with heading and text',
      );
      checkTileField(
        !('tags' in tile) || (Array.isArray(tile.tags) && tile.tags.every(hasText)),
        'Invalid tags',
      );
      checkTileField(
        !('sources' in tile) ||
          (Array.isArray(tile.sources) &&
            tile.sources.every(
              (source) =>
                hasText(source?.label) &&
                hasText(source.url) &&
                /^https?:\/\//.test(source.url) &&
                URL.canParse(source.url),
            )),
        'Use labeled HTTP(S) sources',
      );
    }

    // Collect all IDs first so a reference can point to a tile later in the file.
    if ('focus' in diagram && !tileIds.has(diagram.focus)) {
      failValidation('Unknown focus node');
    }

    // Check each stop. Repeated IDs and jumps between unconnected tiles are valid.
    if (
      'routes' in diagram &&
      (!Array.isArray(diagram.routes) ||
        !diagram.routes.every(
          (story) =>
            hasText(story?.title) &&
            Array.isArray(story.steps) &&
            story.steps.length &&
            story.steps.every((tileId) => tileIds.has(tileId)),
        ))
    ) {
      failValidation('Check the route title and step IDs');
    }
    for (let tile of diagram.nodes) {
      for (let section of tile.article) {
        if (
          'rows' in section &&
          (!Array.isArray(section.rows) ||
            !section.rows.every(
              (row) => Array.isArray(row) && row.length === 2 && row.every(hasText),
            ))
        ) {
          failValidation('Use pairs of strings in rows');
        }
        if ('flow' in section && (!Array.isArray(section.flow) || !section.flow.every(hasText))) {
          failValidation('Use strings in flow');
        }
        if ('answer' in section && !hasText(section.answer)) {
          failValidation('Supply an answer string');
        }
      }
    }
    for (let edge of diagram.edges) {
      if (edge?.context != null && typeof edge.context !== 'boolean') {
        failValidation('context must be boolean');
      }
      if (
        !tileIds.has(edge?.source) ||
        !tileIds.has(edge.target) ||
        edge.source === edge.target ||
        !['forward', 'both', 'none'].includes(edge.direction) ||
        !hasText(edge.label)
      ) {
        failValidation('Every connection needs two different existing IDs, label and direction.');
      }

      // Sort a copy to detect a second edge between the same tiles in either direction.
      // Keep the original order for the arrow and its label.
      const pairKey = [edge.source, edge.target].sort().join('/');
      if (connectedPairs.has(pairKey)) {
        failValidation('Repeated connection ' + pairKey + ' (use both for two-way flows)');
      }
      connectedPairs.add(pairKey);
    }
    return diagram;
  }

  /**
   * Keep manual positions and fill empty cells for the other tiles. Start in row zero
   * and scan down the chosen column for a free cell.
   *
   * Node and edge order can change the result. Use fixed cells for the main paths when
   * crossings make a diagram hard to read. This pass does not minimize crossings.
   *
   * @param {Diagram} diagram A diagram that passed validation.
   * @returns {Array<Tile & {x: number, y: number}>} Shallow copies in input order.
   *   Nested data, including articles, still belongs to the source diagram.
   */
  function assignGridPositions(diagram) {
    // Reserve all fixed cells first. An earlier tile with no position could otherwise
    // take a cell that a later tile needs.
    const reservedCells = new Set(
      diagram.nodes.filter((tile) => tile.x != null).map((tile) => tile.x + ',' + tile.y),
    );
    const tilesById = new Map(diagram.nodes.map((tile) => [tile.id, tile])),
      pendingIds = new Set(tilesById.keys()),
      suggestedColumns = new Map(),
      hasIncomingArrow = new Set();

    // A tile starts in the queue unless it has an incoming forward edge.
    // Edges with direction "both" or "none" do not affect this choice.
    for (const edge of diagram.edges) {
      if (edge.direction === 'forward') {
        hasIncomingArrow.add(edge.target);
      }
    }
    const queue = diagram.nodes
      .filter((tile) => !hasIncomingArrow.has(tile.id))
      .map((tile) => tile.id);
    while (pendingIds.size) {
      // A cycle can leave the queue empty. Resume with the first remaining tile in file
      // order so each component gets a turn.
      let tileId = queue.shift() || pendingIds.values().next().value;
      if (!pendingIds.delete(tileId)) {
        continue;
      }
      let tile = tilesById.get(tileId),
        x = tile.x ?? (suggestedColumns.get(tileId) || 0),
        y = tile.y ?? 0;
      if (tile.x == null) {
        while (reservedCells.has(x + ',' + y)) {
          y++;
        }
        reservedCells.add(x + ',' + y);
      }
      tilesById.set(tileId, { ...tile, x, y });

      // The first source we process suggests the next column, up to column 499.
      // Even a hidden edge can suggest a column. A fixed position takes priority.
      for (const edge of diagram.edges) {
        if (
          edge.source === tileId &&
          pendingIds.has(edge.target) &&
          !suggestedColumns.has(edge.target)
        ) {
          suggestedColumns.set(edge.target, Math.min(499, x + 1));
          queue.push(edge.target);
        }
      }
    }
    return [...tilesById.values()];
  }
  return { validate: validateDiagram, colors, layout: assignGridPositions };
})();
