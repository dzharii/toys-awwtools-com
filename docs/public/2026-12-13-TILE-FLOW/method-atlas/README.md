# Method Atlas

Method Atlas is a map of 50 software engineering techniques, from the Socratic method and Fermi estimation to mutation testing, canary releases and blameless postmortems. Each technique is a card on a pannable, zoomable canvas. Each card opens a reference article and a narrative essay.

Open `index.html` in a modern browser. No installation, build step or server is needed.

## What it contains

- **Map and list.** 50 technique cards on a staggered wave grid with curved connections between related techniques. Search by name or tag, filter by nested category, or switch to a list.
- **Articles.** One page per technique (`<slug>.html`): what it is, worked examples, how to apply it, prompts to try with an AI assistant and related techniques.
- **Essays.** One illustrated story per technique (`story-<slug>.html`), collected in `stories.html` under the title *Second Thoughts*.
- **Paths, saved items and Surprise me** for browsing without a goal.

## Relationship to Tileflow

Method Atlas came first. Its card size, wave layout, curved connections and summary-then-article reading pattern were later extracted into [Tileflow](../tileflow/), a generic viewer driven by JSON data.

Method Atlas is not built on Tileflow. It is a hand-built application with its own code and content, and its articles are rich HTML pages with illustrations, which Tileflow does not render. Use Method Atlas as a reference for how far the design can go. Use Tileflow when you want to build your own diagram from data.

## Files

| Path | Purpose |
|---|---|
| `index.html`, `app.js`, `style.css` | The map, search, filters, paths and saved items. |
| `catalog.js` | All technique data: names, categories, tags, summaries, prompts and connections. |
| `<slug>.html`, `article.css`, `article.js` | The 50 technique articles. |
| `stories.html`, `story-<slug>.html`, `essays.css`, `essays.js` | The 50 essays. |
| `icons/` | One SVG icon per technique. |
| `ink/` | Article illustrations (AVIF). |
| `essays/` | Essay illustrations (AVIF). |

Every file in this folder is referenced by the published site.

## Scope

This copy is a sample. Earlier versions had 300 techniques. It keeps a 10 by 5 block from the center of the original hand-built map. Those 50 techniques had the most complete content: long articles, comic strip illustrations and illustrated essays. The other 250 had shorter articles and no illustrations and were removed.
