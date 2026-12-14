# Tileflow explained

A Tileflow diagram that explains how to build a Tileflow diagram. On a web server, open the folder; `index.html` redirects to `src/#tileflow-explained`. From disk, open `src/index.html`. No installation is needed.

This folder is an unmodified copy of `../tileflow/` with one diagram added. It was made by following the template's own instructions, so it tests them:

```sh
cp -r tileflow tileflow-explained
cd tileflow-explained
# write examples/tileflow-explained.json
node bundle.mjs examples/tileflow-explained.json
node check.mjs
```

`check.mjs` reported 31 article routes and 1 diagram. The picker shows only this diagram. The packaged examples (`curl`, `orders`, `release`) are still in `examples/` and come back with `node bundle.mjs`.

## How the diagram is organized

The diagram is a hands-on guide from an empty folder to a published map. It uses lanes, so the position of a card tells the reader what kind of card it is.

| Row | Color | Group | Contents |
|---|---|---|---|
| 0 | amber, blue | Goal, Step 1–10 | The procedure, left to right, joined by "comes before" |
| −1, −2 | purple | Reference | Concepts a step needs, placed in or next to that step's column |
| 1, 2 | red | Pitfall | Mistakes that are easy to make at that step |
| 1 | gray | Alternative | Other routes: asking an agent, editing `data.js` without Node.js |

Each step article follows the same shape: **Do this** (the command or action), **You should see**, and **Check yourself** with a hidden answer. Five stories cover the full procedure, the data format, the agent route, the route without Node.js and the common mistakes. Four views (Steps, Reference, Pitfalls, Alternatives) list each lane. There are no dates, because a how-to describes repeatable steps, not events.

Most tiles are labelled `Documented` because they restate `SPECIFICATION.md`. **Bundle and check** is `Observed` because its article quotes the actual `check.mjs` output from this copy.

## What building it changed in the template

Building this copy exposed some gaps in the instructions. They are now covered in `../tileflow/src/AGENTS.md` (also copied into `src/AGENTS.md` here):

- a "Working in a copy" section covering the folder name, keeping `examples/`, replacing the README, linking from other pages, and how to read `check.mjs` output;
- a pattern for how-to guides (the lane layout above);
- sources must be absolute URLs, so a file in the copy cannot be linked as a source;
- code blocks do not wrap;
- edges that skip columns should be marked `context`.

## Files

Everything except `index.html`, `README.md`, `examples/tileflow-explained.json` and the generated `src/data.js` is identical to `../tileflow/`. See `SPECIFICATION.md` for the data format and `src/AGENTS.md` for the authoring guide.
