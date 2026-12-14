# Tileflow 003

Open dist/index.html in a modern browser. This is an independent copy of the diagram viewer. No account, installation, network access or server is required for the included maps. External sources open only when selected. Clipboard and bookmark behavior for local files depends on the browser.

## Read a map

Drag, scroll, pinch or use the zoom controls. Explore returns to the diagram's entry point. Fit shows the entire map. Press / to search titles, descriptions, tags, evidence or sources. Select a card for a summary, labeled connections, sources and its full article. A bookmark stays on this browser. Use the picker beside Tileflow to switch examples.

Stories opens guided paths. Use Space or the right key to advance, the left key to go back and Escape to finish. Click the story heading for the current article summary. The menu beside Stories opens the timeline and named views. List displays every tile. Cross-references drawn as dashed curves appear on focus or hover. All relationships are in the summary even when their paths are hidden.

The default curl investigation uses 54 cards and 87 connections. Start with the overview or try the story of two opposite TLS issues. The other maps illustrate a fictional order service and release process. Historical claims are attributed to their linked records. The researcher workflow is marked unknown where the primary report text could not be verified. Upstream tests described here were not run. Proposed checks are examples for discussion.

## Make a new project

Copy this folder. The archive omits hosting identity and version-control metadata. Keep dist/art with the rest of dist. Open Data to paste JSON or open a file and select Preview diagram. An in-tab preview is temporary and can receive a temporary ID if it conflicts with a bundled diagram. Download your JSON before leaving.

Give an agent dist/AGENTS.md, dist/diagram.schema.json, dist/starter.json and the source material for your diagram. It can use any of the 186 named assets. For a minimal project, supply the resulting file as the only argument to the bundler.

    node bundle.mjs examples/my-map.json
    node check.mjs

These optional tools require Node.js 22 or newer and no additional packages. Pass multiple JSON files in display order to include multiple diagrams. Run node bundle.mjs without arguments to restore the three examples. Edit the JSON files to keep your changes. Each build replaces dist/data.js. For a private work project inspect the contents of dist before sharing.

Publish the contents of dist on a new static site. Use a separate deployment identity. A web server needs no rewrite rules. Link directly to #curl/start, #curl/~story/3 or #curl/~view/Timeline. Story numbers start at 1. The hosted sample and local copy use the same data contract.

## Extend the renderer

dist/app.js handles interaction, geometry, menus, story controls and article composition. dist/style.css contains the original Atlas card dimensions, palette and responsive rules. dist/core.js checks the board and assigns omitted coordinates. dist/icons.js registers trusted SVG symbols, the Atlas illustration sheet and the spot art in dist/art. Add trusted artwork there, then run node reference.mjs to update the schema and example file. User JSON is treated as text, never executable HTML or SVG.

Designed for curated diagrams. Automatic placement follows outgoing links and uses the next available slot. It does not minimize crossings. Give dense graphs explicit positions and set context on secondary edges. A direct hash to a preview is not portable until the data is bundled.

## Format and check the source

Run the following commands from the project root. The first two commands restore the bundled examples and regenerate the reference files. Skip the first two commands if you want to keep a custom bundle.

    node reference.mjs
    node bundle.mjs
    npx prettier@3.6.2 --write "*.mjs" "dist/*.{css,html,js,json}" "examples/*.json" .prettierrc.json
    node check.mjs

The viewer and build scripts work without Prettier. Only the formatting command needs it.
