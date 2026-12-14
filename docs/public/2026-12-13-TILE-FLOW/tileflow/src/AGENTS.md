# Tileflow authoring guide

Create a diagram for an engineering reader who needs to decide something. Read the supplied change, design or process first. Identify the decision, then trace its evidence. Return one JSON object without Markdown when the user wants data. When working in a project copy, write examples/my-map.json and run node bundle.mjs examples/my-map.json from the tileflow folder. This replaces the bundled examples in that copy. Do not alter the viewer or publish anything unless requested.

## Choose the story

For a pull request, begin with the behavior that changed. Trace that behavior to a specific responsibility in the old code, the change in the patch, and the evidence that distinguishes the two. Split independent changes across rows. Distinguish proposed tests from tests that actually ran. For security work, rely on published advisories, the fixing commit and maintainer guidance. Verify each PR relationship. Omit private logs, credentials, customer data and exploit instructions.

For a system map, make each tile own one responsibility. Put callers near callees and storage near its writer. Give each edge an accurate verb. For a release process, show the evidence that permits a transition, what blocks it and who decides. Treat unknown behavior as a question. Never invent a file path, observed result, release, PR or source.

## Data contract

The root contains id, title, nodes and edges. A diagram contains 1 to 500 nodes. Use stable IDs beginning with a lowercase ASCII letter and followed by lowercase letters, digits or hyphens, at most 63 characters. Keep diagram IDs unique across files. Tile IDs must be unique within a diagram.

For each node, supply id, title, group, icon, color, short, summary and article. Choose one of red, blue, green, purple, amber or gray for color. Choose the exact lowercase name from the Icons gallery or schema. Assign colors consistently by role. Use meaningful symbols or mnemonic objects. The grid accepts integer coordinates from -500 to 500, with positive x to the right and positive y down. Each position holds one card. Place closely related cards in neighboring cells.

Aim for titles under 24 characters, group labels under 20, and one vivid sentence under 85 characters for short. Write two to four sentences of summary that explain why someone should open the full page. The article is a nonempty array of objects with heading and text, plus optional code as a plain string. Provide context, evidence and a verification step. Prefer concrete observations to repeated summaries. Optional tags are searchable strings. Optional sources are objects containing label and an absolute HTTP or HTTPS url. Text is literal. HTML and Markdown are not interpreted.

Each edge has source, target, label and direction. Use forward when the relationship is asymmetric. Read source, label, target as a sentence. For example, a component calls a service, a failure is caused by a defect, or a patch fixes a defect. Use both for a reciprocal relationship with the same meaning in either direction. Use none for association without a causal or ordering claim. Use one edge per pair. To describe distinct outbound and return messages, add an intermediate event tile or explain the return in the article. Do not add arrows just to fill empty space. Relationship labels are shown in the summary and in the full article. Leave space between lanes for nonadjacent links. Inspect crowded diagrams for overlapping paths.

## Verification

Compare with diagram.schema.json. The full specification is SPECIFICATION.md in the tileflow folder. Validate the actual board with the Data preview or bundle command as well, because JSON Schema alone cannot verify unique coordinates or edge references. Read every connection in order. Check sources, claims and whether each tile answers a different question. Test the article link, search and fit view. Local previews disappear on reload. To keep a diagram, download the JSON and include it in the bundle. A preview ID may be renamed to avoid replacing a built-in diagram.

## Example request to an agent

Review the supplied diff and test report for the team deciding whether to merge. Return one Tileflow JSON object. Give each independent user-visible change its own row. Connect observed behavior, root cause, proposed correction and verification. Cite the relevant files and PR where supplied. Explicitly label assumptions and unrun checks. Validate identifiers, icon names, grid positions and edge direction before returning only JSON.

## Layout

Every board uses the original Method Atlas wave. Give a card x and y together to select a cell. Omit both for automatic placement. One horizontal step is 348 pixels. One vertical step is 340 pixels. Even columns sit 170 pixels lower than odd columns, including when y is zero. A horizontal chain at the same y therefore curves up and down. Never add your own half steps. For highly connected maps prefer manual coordinates. The automatic placement is a convenience, not a crossing optimizer.

The optional root focus is an existing node ID. Use it to open a readable neighborhood of a large graph. The optional root routes array contains objects with a title and a nonempty steps array of node IDs. Write a sequence that tells a particular story. Revisiting a node can be useful if the second visit resolves an earlier question. Without routes the viewer offers a walkthrough in file order.

A node can have date in YYYY-MM-DD for a specific event, views as an array of named collections like Architecture or Review, and evidence as one of Documented, Observed, Interpretation, Proposal, Hypothesis or Unknown. Timeline uses dated tiles automatically. Choose a date only when you can say what happened that day. Label proposed tests separately from recorded outcomes. Name contributors by their documented role. Keep source URLs local to the relevant claim.

Any article section may add rows as an array of two-string pairs, flow as an ordered array of short strings, answer as concealed prose beneath a review question, or code as literal text. Use rows for comparisons, before/after behavior, timelines, file responsibilities, decision tables and test matrices. Use flow for a short sequence of events or a transition between states. Split longer sequences across cards.

For a secondary edge add "context": true. It will show up on hover or selection and in the connections list. Keep the primary path visible. Use a short verb phrase to make every edge readable as a sentence. One direction means source to target. Two arrowheads mean reciprocal flow. A dot at each end means a non-directional association.

## Starting prompt

Using the supplied material, create a Tileflow board that explains an engineering decision from the original motivation through review and verification. Produce one JSON object only. Start with the question a reader should come away able to answer. Include named routes for a newcomer and a reviewer, a shared concept if evidence supports it, and source links. Make adjacent cards useful even when read independently. Keep distinct roles, chronology, rationale and proposed tests separate. Use only listed icons. Label evidence honestly. Never invent a researcher, discovery method, quote, contribution or test result. Validate the JSON and referential integrity before delivery.
