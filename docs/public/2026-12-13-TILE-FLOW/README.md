# Tileflow and Method Atlas

This folder holds two static websites that share one visual design. Cards sit on a wave grid and curved lines connect them. Selecting a card opens a short summary, and the summary links to a full article. Both sites run from disk in a modern browser. There is no installation, no server and no build step.

Open `index.html` for a one-page overview with screenshots.

| Folder          | What it is                                                                                                                                                                                                                                         |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tileflow/`     | The reusable template. A diagram is one JSON object with tiles, labeled edges, stories and optional views. The viewer turns it into a map, summaries and articles. Start here if you want to build your own diagram.                                  |
| `method-atlas/` | The original project. It is a hand-built map of 50 software engineering techniques with reference articles and illustrated essays. Tileflow was generalized from it. It does not use Tileflow code and you do not need it to use Tileflow. |
| `tileflow-explained/` | A worked example: a copy of `tileflow/` whose one diagram is a step-by-step guide to building a Tileflow diagram. It was made by following the template's own instructions. |
| `assets/`       | Screenshots for the overview page.                                                                                                                                                                                                                 |

## Use Tileflow as a template

1. Copy the `tileflow` folder.
2. Open `tileflow/src/index.html` to see the curl security example. Two smaller examples, an order service and a release process, are in the picker.
3. Write your own diagram as JSON. You can do it by hand from `src/starter.json` and `src/diagram.schema.json`. You can also give an AI agent `SPECIFICATION.md`, `src/AGENTS.md` and your source material.
4. Preview it with **Data** in the viewer. To keep it, save it in `examples/` and run `node bundle.mjs examples/my-map.json`. Without Node.js, replace the array in `src/data.js` by hand.
5. Publish the contents of `src/` on any static host.

Open `tileflow-explained/index.html` to see these steps as a Tileflow diagram, with checks and common mistakes for each step.

Node.js 22 or newer is optional. It is only needed for the bundle, check and reference scripts, which use built-in modules only.

See `tileflow/README.md` for daily use and `tileflow/SPECIFICATION.md` for the full design memo: the data model, the layout rules, the article composition and the reasons behind them.
