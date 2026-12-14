# Tileflow | Technical specification memo

**Scope** · The viewer in `src/`, the diagram data format and the optional command-line tools in this folder. Section identifiers belong to this memo. The examples describe the current implementation. Paths are relative to the `tileflow/` folder.

## 000 · Why Tileflow exists

Tileflow began as Method Atlas, a map of 300 software engineering techniques. Each technique was a card on a canvas. Cards sat on a staggered grid that rises and falls like a wave. Curved lines connected related techniques. A reader could pan, zoom and search the map, open a short summary and then read a full article. The layout worked well, and it did not depend on the subject. The same canvas could explain anything that consists of connected parts.

Tileflow keeps that layout and interaction and removes the subject. The content comes from data. One JSON object describes one diagram: its tiles, the connections between them, and the stories a reader can follow. Tileflow adds what Method Atlas did not need. Connections have a direction, a label and an optional secondary status. Tiles carry evidence labels, dates, sources and named views. Articles can contain code, comparison rows, short flows and questions with hidden answers.

The intended subjects are engineering explanations. Typical examples are a large pull request split into its separate changes, the root cause of a security fix, a design note, the connections between services, a release procedure and an incident reconstruction. A diagram is a presentation of an explanation that someone has already worked out. Tileflow does not read repositories, run tests or infer causes.

**Three levels of reading.** Every tile has three levels of text. The `short` sentence is visible on the map. The `summary` opens in a panel when the reader selects the tile. The `article` is a full page with sections. A reader who only scans the map still learns something. A reader who wants proof can follow the article and its sources.

**Data written by people, scripts or agents.** The author of a diagram can be a person, a program or an AI agent following a custom prompt. The author needs the shape of the data, not the renderer. For that reason the data contract, the JSON Schema, the starter file, the agent guide and this memo are part of the product. They are as important as the code. An agent that reads this memo should be able to produce a valid diagram without reading `app.js`.

**A fixed tile is a deliberate constraint.** Every tile has the same size and the same parts. The author does not calculate box sizes, draw arrowheads, choose fonts or build a page per subject. The only layout decision is an optional integer grid cell. This makes the format small enough for an agent to use correctly on the first attempt, and it makes every Tileflow diagram look familiar to a reader who has seen one before.

**A template, not a dependency.** Tileflow is meant to be copied. Copy the `tileflow/` folder, replace the example data and publish the `src/` folder. The approach is similar to presentation frameworks that ship a sample deck: you start from a working example and change it. The viewer needs no package installation, build step, server or account. It opens from the local file system. The Node.js scripts are optional helpers for validation and bundling. They use only built-in modules.

**Explicit limits.** An author must know the limits before starting. An agent that assumes a feature exists can produce a diagram that fails at the end of its work. Section **B00** lists what Tileflow can and cannot deliver. Sections **E00**, **F00** and **L00** list every field, every accepted value and the checks that do not happen. If a requirement is not described in this memo, assume Tileflow does not support it.

**What Tileflow is not.** It is not a drawing editor. Dragging pans the map and never moves a tile. It is not a graph layout engine. Automatic placement fills free cells and does not minimize crossings. It is not an access control system. Everything bundled into `src/data.js` is readable by anyone who can open the site.

## A00 · What the reader needs to decide

A reviewer opens a pull request. The patch changes one comparison. The test file adds twelve cases. The discussion says the change fixes a missing day in a report. Which case would have caught the customer's problem?

A useful review map starts with the missing day. One tile shows the dates the customer selected. A second explains the query boundary. A third gives the smallest test that distinguishes the old behavior from the proposed behavior. The reviewer can follow the three tiles, then open the query tile to inspect the exact comparison. The link to that article belongs in the review discussion.

A different reader asks who owns an order after checkout. Here the useful units are responsibilities. The order service writes a record. The ledger publishes an event. Fulfillment consumes it. A map makes the handoff visible. A list called `Operations` can collect only the parts an on-call engineer needs. Both presentations use the same tile for the ledger, so the author maintains one account of what it does.

A release lead has a third question. What should happen if a pilot fails? A straight line from build to deployment hides the decision. Give the check a tile and show a branch to the hold procedure. A story can take a new operator through the failure case without hiding the successful path on the map. The operator still has to run the check and stop the rollout.

In each case, the hard work is choosing what the reader should learn and what evidence supports it. Tileflow supplies a reusable shell for that work. A person, a script or an AI agent supplies one JSON object. The same viewer draws the map, opens the supporting articles and presents the stories. The author can change the explanation without editing the interface.

For the purpose and origin of the project, see **000**. For a working example, start at **C00**. For implementation, use **D00** through **G00**. For reader controls and links, see **H00** through **J00**. For distribution and acceptance checks, see **K00** through **M00**. For the folder layout and the copy-and-edit workflow, see **N00**.

## B00 · Decide whether the shell fits

The fixed tile is a useful constraint. An agent chooses a subject, writes a short account, supplies evidence and names the relationships. It does not need to calculate a box size, draw an arrowhead or build a page for each subject. A program can generate a new diagram after each release by writing the same fields with new values. Stable identifiers keep existing article links useful.

Check the desired output before committing to this format.

| Reader's request | What Tileflow can deliver | Boundary to agree on first |
|---|---|---|
| Explain a PR from a diff and test log | A navigable account of the change, the evidence and the open questions | An upstream author or program must read the diff. The viewer has no repository connector, model or test runner. |
| Explore a service graph | Fixed cards, labeled relationships, arrows, lists and guided reading | One edge per unordered pair. No self-loops, ports, freehand shapes, swimlane containers or custom paths. |
| Teach an operating procedure | Branches in the map, fixed routes and answers readers can reveal | No conditions, workflow execution, scoring, approvals or stored completion state. |
| Reconstruct an incident | A day-level timeline and a chosen sequence of events | No timestamp field, time axis, duration calculation or automatic causal inference. |
| Share a review | A portable JSON file or a static viewer with one or more bundled diagrams | Preview is temporary. A URL identifies content already available to that viewer. It carries no diagram data. |
| Keep two audiences apart | Separate builds containing only the material each audience may read | Views, hidden paths and collapsed answers leave the data available. The viewer provides no access control or redaction. |
| Draw or export an editable design | Manual grid positions in JSON, automatic placement and a JSON download | Dragging pans the map. There is no drag-to-place editor, layout writeback, or built-in PDF, image or diagram-format export. |

A diagram accepts 1 to 500 tiles. A valid 500-tile diagram can still be hard to read. The limit says nothing about how many paths can cross a gap or how much prose a browser can display comfortably. Split an oversized explanation at a question the reader can recognize. Edges and story steps cannot cross diagram boundaries.

## C00 · A review a reader can try

This fictional pull request changes a report that accepts inclusive calendar dates. The service stores UTC timestamps. The example uses UTC calendar days throughout. No time zone conversion is implied. The supplied change replaces an end bound at the start of the selected day with a bound at the start of the following day. The review has no test results.

Open `src/index.html`, select **Data**, replace the editor contents with the object below and select **Preview diagram**. To keep it, save the JSON as `examples/report-days.json`. The code block is a complete input file.

```json
{
  "id": "report-days",
  "title": "Does the report include Friday?",
  "focus": "friday",
  "routes": [
    { "title": "Review the date change", "steps": ["friday", "bound", "check"] },
    { "title": "Start with the test", "steps": ["check", "friday", "bound"] }
  ],
  "nodes": [
    {
      "id": "friday",
      "title": "Missing Friday",
      "group": "Behavior",
      "color": "red",
      "icon": "calendars",
      "x": 0,
      "y": 0,
      "short": "A report through Friday leaves out Friday's orders.",
      "summary": "The date picker includes both days. The old query stops at the start of Friday, so it drops every order placed that day.",
      "tags": ["inclusive end", "last day", "report"],
      "views": ["Support", "Review"],
      "evidence": "Documented",
      "article": [
        {
          "heading": "The smallest report that shows the problem",
          "text": "Select Friday, June 5, 2026 as both dates. The old query starts and stops at the same instant. Even an order at noon falls outside it."
        }
      ]
    },
    {
      "id": "bound",
      "title": "Saturday cutoff",
      "group": "Change",
      "color": "blue",
      "icon": "clock",
      "x": 1,
      "y": 0,
      "short": "Stop just before the next UTC day starts.",
      "summary": "The patch changes the upper bound to Saturday at midnight. The comparison stays strict, so the first order on Saturday belongs to the next report.",
      "views": ["Review"],
      "evidence": "Documented",
      "article": [
        {
          "heading": "Which instant belongs to which report?",
          "text": "For a Friday-only report, start at Friday midnight. Exclude Saturday midnight. This works even if the database records fractions of a second.",
          "code": "created_at >= :start_utc AND created_at < :next_day_utc",
          "rows": [
            ["Old upper bound", "June 5 at 00:00 UTC, excluded"],
            ["New upper bound", "June 6 at 00:00 UTC, excluded"]
          ]
        }
      ]
    },
    {
      "id": "check",
      "title": "Two orders",
      "group": "Verification",
      "color": "green",
      "icon": "checklist",
      "x": 2,
      "y": 0,
      "short": "Check both sides of midnight.",
      "summary": "Place one order late on Friday and another at the start of Saturday. Run the Friday report. The review still needs a recorded result.",
      "views": ["Review"],
      "tags": ["regression", "midnight"],
      "evidence": "Proposal",
      "article": [
        {
          "heading": "Which order should appear?",
          "text": "Use two UTC records. A is at 23:59:59.900 on Friday. B is at 00:00:00 on Saturday. Predict the Friday result before opening the answer.",
          "flow": ["Insert A and B", "Select Friday", "Compare order IDs"],
          "answer": "Only A. Neither record would match the old bound. Both records would match an incorrect inclusive Saturday bound."
        }
      ]
    }
  ],
  "edges": [
    { "source": "bound", "target": "friday", "direction": "forward", "label": "corrects" },
    { "source": "check", "target": "bound", "direction": "forward", "label": "would verify" },
    { "source": "check", "target": "friday", "direction": "forward", "label": "would reproduce the old symptom of", "context": true }
  ]
}
```

The first story goes right. Its two visible arrows point left. Read the claims aloud. "Saturday cutoff corrects Missing Friday." "Two orders would verify Saturday cutoff." The story follows a reader's questions. The arrows preserve the meaning of the claims. Reversing the arrows to match the story would misstate both.

Select **Two orders**. Its panel includes both relationships, even though the long path is normally hidden. Open **Read full article** and reveal the expected result. The label remains **Proposal**. The viewer has displayed a prediction. It has not run the query.

Open **Support** in the menu beside **Stories**. Only **Missing Friday** appears. Press `/` and search for `midnight regression`. **Two orders** still appears in search because search covers the whole diagram. There is no timeline for these three tiles. The dates in the test data describe records, not events in the history of the patch.

## D00 · Files in and artifacts out

Each input file is UTF-8 JSON containing one object. Use double-quoted keys, no comments and no trailing commas. Leave out optional fields you cannot supply. A blank string or `null` is not a general substitute for a missing field.

| Operation | Input | Result and side effects |
|---|---|---|
| Open the viewer | `src/index.html` and the files beside it | The browser loads the bundled diagrams. Opening the file needs no account, server or package install. External sources still need network access. |
| Preview | One object pasted into **Data** or loaded with **Open file** | The browser validates the editor text and displays a temporary diagram. The original file and bundle stay unchanged. |
| Copy or download | Current editor text | **Copy JSON** copies the text, even a draft that fails validation. **Download JSON** parses and validates it, then writes formatted JSON named after the diagram ID. |
| Build | One or more filenames passed to `node bundle.mjs` | The script validates each diagram and checks diagram IDs across files. It replaces `src/data.js` with a script that assigns an array to `globalThis.boards`. |
| Read an article | Diagram ID and tile ID | The viewer builds the article in the current HTML document. No separate article file is written. |
| Distribute | The entire `src/` directory | An offline copy or a static site. Keep the scripts, stylesheet, guide, reference files and `art/` together. The folder contains no hosting identity. |

The JSON editor expects the object in C00. Pasting `[ ... ]` around it or copying the JavaScript assignment from `data.js` into the editor fails. The wrapper belongs to the bundler.

## E00 · The authoring contract

A **text** value is a string containing at least one non-whitespace character. An **ID** matches `^[a-z][a-z0-9-]{0,62}$`. Start with a lowercase ASCII letter. Use up to 62 more lowercase letters, digits or hyphens. An ID is a durable reference. A title is a label that may change.

| Diagram field | Required | Meaning |
|---|---|---|
| `id` | Yes | ID unique in the bundle. It identifies the diagram in links and bookmark keys. |
| `title` | Yes | Text in the diagram picker and document title. |
| `nodes` | Yes | Array of 1 to 500 tiles. File order controls the unfiltered list and the default walkthrough. |
| `edges` | Yes | Array of connections. Use `[]` for independent tiles. |
| `focus` | No | Existing tile ID to center on entry. It does not choose the first story step. |
| `routes` | No | Array of objects. Each has a text `title` and a nonempty `steps` array of existing tile IDs. Omitted or empty routes give a file-order walkthrough. |

| Tile field | Required | Meaning |
|---|---|---|
| `id` | Yes | ID unique inside the diagram. The same tile ID may occur in another diagram. |
| `title` | Yes | Short text shown on the map, in lists and above the article. |
| `group` | Yes | One text label on the badge. It does not create a view or a layout lane. |
| `color` | Yes | Exactly `red`, `blue`, `green`, `purple`, `amber` or `gray`. The author assigns the meaning. |
| `icon` | Yes | One exact string key from **Icons**. The registry has 186 keys. A URL, emoji, filename or raw SVG is not an icon key. |
| `short` | Yes | Text for the map and ordinary list. Lead with the distinguishing behavior. |
| `summary` | Yes | Text for the panel, story step and article lead. Explain the consequence. |
| `article` | Yes | Nonempty array of section objects, displayed in array order. |
| `x`, `y` | Together or neither | Integers from -500 through 500 inclusive. Each explicit pair must be unique. |
| `tags` | No | Array of text strings. The panel displays them. Search can match them. There is no tag hierarchy. |
| `views` | No | Array of text strings. Each distinct name creates a list. Spelling and case matter. |
| `date` | No | A real calendar date, `YYYY-MM-DD`. Supply it for an event with a known day. |
| `evidence` | No | One of the six exact labels in F00. It applies to the whole tile. |
| `sources` | No | Array of objects with text `label` and `url`. Use an absolute URL starting with lowercase `http://` or `https://`. |

A section always needs text fields `heading` and `text`. The viewer prints the heading and paragraph first. It then prints the following optional fields in this fixed order, regardless of JSON property order.

| Field | Type | Use it for |
|---|---|---|
| `code` | Text | Literal code, configuration or an exact excerpt. Use `\n` inside a JSON string for a line break. |
| `rows` | Array of two-string arrays | Labeled comparisons. Each pair has exactly one label and one value. For three columns, use two pairs or a code block. |
| `flow` | Array of text strings | A short sequence local to the section. The last step gets visual emphasis. These strings create no tiles or links. |
| `answer` | Text | Prose behind **Reveal the answer**. The answer is already present in the file. |

Omit unused optional arrays. An empty `rows` or `flow` array can produce an empty container. Use separate sections for separate paragraphs or to change the order of examples. The viewer escapes text. Markdown links, HTML, Mermaid and embedded scripts in prose display literally. Only the dedicated source links open external pages.

## F00 · Evidence and relationships

A reviewer needs to know which parts of the map they can rely on. Label each tile according to the best evidence for its main claim. Split a measured result and a proposed fix into different tiles if a single label would blur that distinction.

| Exact label | Example of a claim that fits |
|---|---|
| `Documented` | The submitted diff changes the upper bound. Cite the file and symbol or a stable review link. |
| `Observed` | The supplied test output lists order A and omits B. Identify the run and environment. |
| `Interpretation` | The empty result is consistent with equal start and end bounds. Explain the inference. |
| `Hypothesis` | A different time zone might move the boundary. State what observation would disprove this. |
| `Proposal` | Add a pair of records on opposite sides of midnight. Give the expected result. |
| `Unknown` | The record does not say which time zone the customer selected. Name the missing evidence. |

The viewer displays the label and date in the summary and article. Source links open in a separate tab or window. It does not check whether a link supports a claim. A local path such as `src/report.ts` belongs in prose or `code`. For a clickable source, use a permitted HTTP(S) link. For example, the bundled `curl` diagram cites `{"label":"Introducing commit · 74d5a6f","url":"https://github.com/curl/curl/commit/74d5a6fb3b9a96d9f"}` on `origin-cookie`.

An edge requires `source` and `target`, two different existing tile IDs, plus text `label` and an exact `direction`. Optional `context` is a boolean. Read the source title, label and target title as one sentence. The connections list keeps that order even at the receiving end.

| Direction | Markers | Suitable sentence |
|---|---|---|
| `forward` | Dot at source, arrow at target | "Checkout submits an order to Order service." |
| `both` | Arrow at each end | "Replica A exchanges updates with Replica B." The phrase must work in reverse. |
| `none` | Dot at each end | "Report export shares a release with Invoice export." No sequence is implied. |

The renderer places the label in the SVG title and the summary and article connection lists. Do not depend on always-visible text along the curve. Use `context: true` for a secondary relationship. At rest its path is hidden. Highlighting either endpoint reveals a dashed path. The edge remains in both lists and can affect automatic placement.

Two arrows between the same pair are invalid even if one is hidden, reversed or uses another label. If a caller sends a job and the worker returns a receipt, give the receipt its own tile when that event matters. Otherwise show the response in the article. A three-tile cycle is valid. A self-loop is not.

## G00 · How the shell places a diagram

The application loads `icons.js`, `core.js`, `data.js` and `app.js` in that order. Artwork must exist before validation. At startup the viewer validates all bundled diagrams. A bad hand-edited entry can stop the application before the first map appears.

`Tileflow.validate(diagram)` checks the input and throws on the first error. Success returns the same object. `Tileflow.layout(diagram)` expects validated data and returns shallow copies of the tiles in input order. It fills grid positions on those copies. Nested sections and arrays still refer to the original content. A program that edits nested data should clone it first.

For manual placement, increase `x` to move right and `y` to move down. Use the same `y` for the main path. At 100% zoom, the viewer computes each center in canvas pixels.

```text
centerX = 348 * x
centerY = 340 * y + (x is even ? 170 : 0)
```

For C00 the three cells `(0,0)`, `(1,0)` and `(2,0)` have centers `(0,170)`, `(348,0)` and `(696,170)`. The middle card sits higher. A second path at `y = 1` follows the same wave one row lower. Each card measures 258 by 252 pixels at full scale. Its top left lies 129 pixels to the left of its center and 126 pixels above it. Authors supply neither pixel offsets nor half rows.

Without coordinates, the layout reserves every fixed cell first. It queues tiles with no incoming `forward` edge in file order. A tile with no suggested column starts at zero. It takes the first free row starting at zero in its column. The first processed source that reaches an unplaced target suggests the next column, capped at 499. An explicit coordinate pair wins. Every edge type can suggest a column, including `none` and contextual edges. If a cycle empties the queue, the first remaining tile starts the next pass.

For example, remove the positions from `src/starter.json`. The edge from `scope` to `contract` puts them at `(0,0)` and `(1,0)`. Pin `contract` at `(0,0)` and leave `scope` automatic. The earlier tile moves to `(0,1)` because the fixed cell is reserved. If position matters in a review, specify it. File order and edge order can change the result.

Automatic positions exist only in the display copy. Downloading the source after automatic placement leaves those coordinates absent. To keep an arrangement across edits, write the chosen cells into the source.

The viewer calculates all centers before drawing any edge. Nearby tiles in adjacent columns use a cubic curve. Neighbors in the same column use a vertical line. Longer links use the gaps beside and between rows. Each path is independent. The layout does not optimize crossings or reserve a lane for each connection. Check the busy parts at reading scale.

## H00 · The reading experience

The diagram picker shows each title, tile count and connection count. Choose a diagram to open its entry view. Selecting a different diagram replaces the map and ends any current story. **Explore** and the Tileflow home control return to that entry view. A `focus` tile takes priority. Without focus the viewer fits the map. On a screen narrower than 650 pixels, an initial fit below 58% instead centers the first tile for readability. **Fit map** still frames the complete diagram. This distinction matters on a map with a distant outlier.

Drag the background to pan. Use the wheel or pinch to zoom at the pointer or midpoint. The plus and minus controls scale around the center by a factor of 1.2. The percentage control restores 100%. Zoom requests are limited to scales of 0.001 through 2.4. Automatic fit has an upper limit of 1.25. The viewer moves tiles and connections together. The source coordinates stay unchanged. On resize, the viewer can refit the map, recenter the active story step or preserve a manually chosen view.

Below 49%, the map hides descriptions, badges and bookmark controls. Selecting a map tile at this scale centers it at readable size. Select it again for the summary. Below 32%, the viewer increases the icon and title sizes relative to the card. The list remains a useful alternative when many cards fit on screen.

Hovering over a tile highlights its incident paths. Selecting it at reading scale opens the summary panel. The panel contains the icon, badge, title, optional evidence and date, summary, tags, relationships and sources. Select a relationship to inspect the other tile. **Locate** leaves a story or list and centers that tile on the map. **Read full article** opens a link that can also be opened in another tab for a bundled diagram. The article adds sections, keeps the relationships and sources, and offers **Summary** and **Back to diagram**.

The bookmark control saves a tile under `tileflow/<diagram-id>/<tile-id>` in browser storage. **Saved** lists bookmarks for this diagram in this browser. Changing IDs can orphan saved items. Reusing IDs can transfer an old bookmark to unrelated content. Bookmarks do not travel with downloaded JSON. Local file settings or private browsing can prevent storage. **Help** summarizes the controls. **Icons** searches the registry by name. Select an icon to copy its key. A browser prompt offers the value if clipboard access fails.

## I00 · Four ways to reach the same tile

**Search.** Press `/` outside a dialog to focus the search box. The viewer lowercases the query and splits it on whitespace. Each term must appear as a substring somewhere in the same indexed tile. The complete phrase in a title ranks first. Up and Down move through matches, Enter selects one and Escape dismisses the results. Searching from a list still covers the whole active diagram. Searching another diagram requires switching to it.

The index is the lowercase JSON representation of a tile after grid placement. It can match keys, coordinates, code, aliases, extra metadata, answers and source URLs. Edge labels and route titles live outside the tile. To make an edge discoverable by a common phrase, include that phrase in a relevant tag or explanation. There is no semantic ranking, tag query language or search across the bundle.

**Lists.** **List** shows all tiles in file order. The menu beside **Stories** offers named lists from `views`. A tile can occur in several lists. Choose **Map** to return to the canvas. A view does not rearrange the graph. Avoid the names `Map` and `List` because they duplicate controls. Reserve `Timeline` for the date list.

**Timeline.** With at least one dated tile, the menu includes **Timeline**. It omits undated tiles, sorts the date strings in ascending order and formats them as calendar days in UTC. Equal dates keep file order. Put clock times and a zone in the text if the sequence within a day matters. A date in the article alone does not populate the timeline.

**Stories.** Choose a title under **Stories**. The map centers the current tile, dims the others and displays the step number, title and summary. Select the heading for the summary panel. Use Next, Right or Space to advance. Use Back or Left to revisit the previous step. Finish, the close control or Escape ends the story. Search and open dialogs take priority over story keys. Returning from an article in the same tab can resume the current step. A route may repeat a tile, omit tiles or compare two tiles with no connecting path. A repeated tile shows the same summary on both visits.

## J00 · What a link preserves

The part after `#` selects content inside the viewer. These examples work with the default package. Append the fragment to the address of `index.html`.

| Fragment | Result |
|---|---|
| `#curl` | Open the curl diagram. On a fresh load it centers the `start` tile. |
| `#curl/origin-cookie` | Read the article "A copy in 2001". |
| `#curl/~story/2` | Start "The file nobody chose" at its first step. |
| `#curl/~view/People%20%26%20disclosure` | Open the exact view `People & disclosure`. |
| `#curl/~view/Timeline` | Read the 14 dated curl tiles in order. |
| `#orders/storage` | Read the article for Order ledger. |

Story numbers start at 1 and refer to array positions. Reordering routes changes existing links. The automatic walkthrough has no corresponding stored route. Use `encodeURIComponent(viewName)` for named views. Matching is case-sensitive. The Stories and view menus can change the display without rewriting the address bar. Construct the desired fragment explicitly and try it in a fresh tab before sharing it.

A fragment does not capture pan, zoom, search, summary panels, expanded answers, bookmarks or the current story step. An unknown diagram ID falls back to the first bundled diagram and the viewer tries to resolve the rest there. An unknown tile usually shows the diagram. A map opening without an error does not prove the link reached the intended article.

## K00 · Preview, build and distribution

**Preview safely.** Open **Data** or use **Load JSON** in the diagram picker. The editor starts with the current authored object. Opening a file fills the editor and runs a check. Select **Preview diagram** to switch. A failed check leaves the previous preview available. The next successful preview replaces it. If its ID conflicts with a bundled diagram, the viewer assigns the first free name such as `preview-1`. Reopen **Data** to see which ID will download. Choose the intended permanent ID before bundling.

**Build in a copy.** The optional scripts need Node.js 22 or newer. No package installation is required. The scripts locate `src/` and `examples/` relative to their own folder, so they can be run from any directory. File arguments are resolved from the current directory. The commands below assume that the JSON in C00 is already saved as `examples/report-days.json`.

```sh
node bundle.mjs examples/report-days.json examples/orders.json
node check.mjs
```

The resulting picker contains only the report and orders diagrams, in that order. The report opens first. Its article link is `#report-days/bound`. Removing a file from the command removes its diagram from the next bundle. The command does not append. To restore the three packaged examples in a working copy that still contains their original JSON, run `node bundle.mjs` with no arguments. This also replaces the current bundle.

**Distribute deliberately.** Keep the editable JSON outside `src/`. Review everything inside `src/`, including `data.js`, examples embedded in the bundle, optional metadata, URLs and downloadable reference files. Share the complete directory through an approved channel. A static host needs no article rewrite rules. Apply any authentication at the host. A downloaded diagram contains content but no copy of the shell or images.

**Extend only when necessary.** The viewer uses a trusted artwork registry. Adding an icon requires changing `src/icons.js` and providing its artwork. Keep old keys stable. The 5 by 5 sprite sheet `art/objects.webp` uses physical order, and the 100 numbered WebP images use list positions. Sorting those lists changes the mapping. Run `node reference.mjs` after changing the registry or schema generator. It rewrites `src/diagram.schema.json` and `src/starter.json`, deriving the starter from the first two release tiles and first edge. It does not build the diagram bundle. A custom field needs renderer code to gain new behavior.

## L00 · What a successful check establishes

The Draft 2020-12 schema supports editors and external validators. The browser and bundler call the JavaScript validator independently. Check both. The schema alone cannot establish that every endpoint exists, every occupied cell is distinct or an inverse edge is absent. The runtime can accept values outside the intended contract.

| Input | What to do |
|---|---|
| `"date": "2024-02-31"` | Reject it. JavaScript can normalize it into March. Use a calendar check or enable schema format assertions. |
| `"icon": ["apple"]` | Replace the array with `"apple"`. The runtime can coerce a key during lookup. The schema expects a registered string. |
| `"context": null` | Omit the field or use a boolean. The runtime tolerates null here. The schema rejects it. |
| Two different tile IDs at `(1,0)` | Move one or omit both of its coordinates. Individual field checks cannot detect the collision. |
| Extra field `privateNotes` | Remove it before sharing. Extra fields can survive a download and enter the search index. |
| A source with a valid URL and an unrelated claim | Replace or remove it. Neither check reads the source. |

`node check.mjs` loads production scripts into a simulated document. It checks tile and path counts, direction markers, article navigation, story steps, the date list where applicable, sample imports and selected invalid inputs. It also exercises automatic placement using the starter. It cannot prove that a diagram tells the truth, that real images loaded, or that a panel fits on a phone. The smoke test also scans map markup for the literal words `NaN` and `undefined`. A legitimate tile about JavaScript can trigger this particular check. Inspect the generated markup before changing the explanation.

For the bundled examples, a useful baseline is 3 diagrams, 64 article routes and 186 icon keys. The curl diagram contains 54 tiles, 87 connections and six stories. Orders has six tiles and seven connections. Release has four tiles and three connections. A custom bundle should have its own counts.

## M00 · Acceptance and handoff

Ask a colleague to open the C00 example without reading the diff. They should be able to identify the missing orders, explain why the end is exclusive, predict which order survives and say whether anyone actually ran the test. If they cannot distinguish the expected result from a recorded result, revise the evidence and the summary before adding more tiles.

An agent can use this memo alone. Give it the source material, the intended reader, the decision and the authorized output. Ask for one complete JSON object per diagram. Require a visible distinction between evidence and proposals. Supply `src/diagram.schema.json` for the icon list and machine checks if available. Without the full registry, the example keys `calendars`, `clock` and `checklist` are valid. Ask for a separate record of checks only if the response can contain more than raw JSON.

The shorter `src/AGENTS.md` is the authoring guide linked from the viewer. It travels with every published copy. Give an agent both documents when it must write diagrams without supervision. No installation or modification of the viewer is required to use either document.

## N00 · Folder layout and the copy-and-edit workflow

The project has two parts. `src/` is the viewer that readers open. Everything else is for authors.

```text
tileflow/
  SPECIFICATION.md        This memo.
  README.md               Short instructions for a new copy.
  bundle.mjs              Optional. Validates JSON files and writes src/data.js.
  check.mjs               Optional. Smoke test of the viewer in a simulated document.
  reference.mjs           Optional. Regenerates src/diagram.schema.json and src/starter.json.
  .prettierrc.json        Optional formatting settings.
  examples/               Editable diagram sources: curl.json, orders.json, release.json.
  src/                    The viewer. Publish this folder.
    index.html            Entry point. Loads icons.js, core.js, data.js and app.js in order.
    app.js                Interaction, geometry, menus, stories and article pages.
    core.js               Tileflow.validate and Tileflow.layout. No DOM access.
    icons.js              Trusted artwork registry (186 keys).
    data.js               Generated bundle: globalThis.boards = [ ... ].
    style.css             Card size, palette and responsive rules.
    guide.html            Authoring guide with the icon gallery.
    AGENTS.md             Short agent instructions linked from the viewer.
    diagram.schema.json   JSON Schema generated by reference.mjs.
    starter.json          Two-tile starter generated by reference.mjs.
    art/                  objects.webp sprite sheet and 100 numbered WebP illustrations.
```

There are three ways to change the content. None of them requires a package manager.

1. **Preview only.** Open `src/index.html`, select **Data**, paste a diagram and select **Preview diagram**. Use **Download JSON** to keep it. Nothing on disk changes. The preview disappears on reload.
2. **Edit the bundle by hand.** `src/data.js` is a plain script that assigns an array of diagrams to `globalThis.boards`. Replace or add array entries with any text editor and reload the page. The viewer validates every entry at startup. A single invalid entry stops the viewer, so check the browser console after each edit. The next `node bundle.mjs` run overwrites this file.
3. **Keep sources and bundle them.** Save each diagram as a JSON file in `examples/`. Run `node bundle.mjs examples/my-map.json`, then `node check.mjs`. The bundle contains exactly the files named on the command line, in that order.

A typical new project follows these steps. Copy `tileflow/` to a new folder. Give an agent `SPECIFICATION.md`, `src/AGENTS.md`, `src/diagram.schema.json`, `src/starter.json` and the source material. Ask for one JSON object per diagram. Preview the result in the **Data** panel. Save the JSON to `examples/`, bundle it and run the check. Open `src/index.html` and read every story and connection once. Publish the `src/` folder to a static host.

The sibling folder `../method-atlas/` contains Method Atlas, the project Tileflow was extracted from. It is a separate, hand-built application with its own code and data. Tileflow does not load it. It shows how far the same card, wave and article design can go when the content is large.

The sibling folder `../tileflow-explained/` is a copy of `tileflow/` made with the steps above. Its single diagram, `examples/tileflow-explained.json`, is a how-to guide for this workflow. It uses the lane pattern described in `src/AGENTS.md`: numbered steps on row 0, reference tiles above, and pitfalls and alternatives below.
