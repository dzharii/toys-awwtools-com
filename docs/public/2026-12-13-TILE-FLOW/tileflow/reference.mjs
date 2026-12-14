/**
 * Run node reference.mjs after changing the diagram fields, colors, icon names or
 * release example. It generates the editor schema and starter diagram.
 *
 * Keep the schema and Tileflow.validate in sync. The browser runs its own checks. It
 * also checks references and duplicate positions across tiles.
 */
import fs from 'node:fs';
process.chdir(import.meta.dirname);
import './src/icons.js';
import './src/core.js';
const nonEmptyText = { type: 'string', minLength: 1, pattern: '\\S' },
  identifier = { type: 'string', pattern: '^[a-z][a-z0-9-]{0,62}$' },
  coordinate = { type: 'integer', minimum: -500, maximum: 500 };

// List optional keys explicitly. All other declared keys are required. Leave room
// for extra metadata so authors can use their own fields.
function objectSchema(properties, optional = []) {
  return {
    type: 'object',
    required: Object.keys(properties).filter((fieldName) => !optional.includes(fieldName)),
    properties,
  };
}

const arraySchema = (items, extra) => ({ type: 'array', items, ...extra });
const sectionSchema = objectSchema(
  {
    heading: nonEmptyText,
    text: nonEmptyText,
    code: nonEmptyText,
    flow: arraySchema(nonEmptyText),
    rows: arraySchema(arraySchema(nonEmptyText, { minItems: 2, maxItems: 2 })),
    answer: nonEmptyText,
  },
  ['code', 'flow', 'rows', 'answer'],
);
const sourceSchema = objectSchema({
  label: nonEmptyText,
  url: { type: 'string', format: 'uri', pattern: '^https?://' },
});
const tileSchema = objectSchema(
  {
    id: identifier,
    title: nonEmptyText,
    group: nonEmptyText,
    icon: { enum: Object.keys(artwork).sort() },
    color: { enum: Tileflow.colors },
    x: coordinate,
    y: coordinate,
    views: arraySchema(nonEmptyText),
    date: { type: 'string', format: 'date' },
    evidence: {
      enum: ['Documented', 'Interpretation', 'Proposal', 'Unknown', 'Hypothesis', 'Observed'],
    },
    short: nonEmptyText,
    summary: nonEmptyText,
    article: arraySchema(sectionSchema, { minItems: 1 }),
    tags: arraySchema(nonEmptyText),
    sources: arraySchema(sourceSchema),
  },
  ['sources', 'tags', 'views', 'date', 'evidence', 'x', 'y'],
);

// Allow automatic placement or an exact cell. A single coordinate leaves the other
// axis undefined.
tileSchema.dependentRequired = { x: ['y'], y: ['x'] };
const edgeSchema = objectSchema(
  {
    source: identifier,
    target: identifier,
    label: nonEmptyText,
    direction: { enum: ['forward', 'both', 'none'] },
    context: { type: 'boolean' },
  },
  ['context'],
);
let schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Tileflow diagram',
  ...objectSchema(
    {
      id: identifier,
      title: nonEmptyText,
      nodes: arraySchema(tileSchema, { minItems: 1, maxItems: 500 }),
      edges: arraySchema(edgeSchema),
      focus: identifier,
      routes: arraySchema(
        objectSchema({ title: nonEmptyText, steps: arraySchema(identifier, { minItems: 1 }) }),
      ),
    },
    ['focus', 'routes'],
  ),
};
schema.description =
  'Use one diagram per file. Give each tile one subject and each edge a clear meaning.';
schema.$comment =
  'Run Tileflow.validate to check references, duplicate positions and repeated connections.';
// These fields share the ID rules. Give each field its own description so
// an editor shows the right instructions for each use of an ID.
function describeId(description) {
  return { ...identifier, description };
}

schema.properties.id = describeId(
  'Choose a stable diagram ID. Each diagram in a bundle needs a different ID.',
);
tileSchema.properties.id = describeId(
  'Use a unique ID within this diagram. Keep it when you change the title.',
);
edgeSchema.properties.source = describeId('Name the tile where the connection starts.');
edgeSchema.properties.target = describeId(
  'Name the other tile. A forward arrow points to this tile.',
);
schema.properties.routes.items.properties.steps.items = describeId(
  'Use an existing tile ID for each step in the story.',
);
schema.properties.focus = describeId(
  'Open the map at this tile ID. Use it to give readers a starting point on a large map.',
);
schema.properties.routes.description =
  'Choose a question for each story. Steps can revisit tiles or jump between tiles without a direct connection.';
const fields = tileSchema.properties;
fields.short = {
  ...nonEmptyText,
  description: 'Write one sentence that identifies the behavior on the map.',
  examples: ['Two quick taps can save the same item twice.'],
};
fields.summary = {
  ...nonEmptyText,
  description: 'Explain why the behavior matters and what the article will show.',
  examples: [
    'The first save is still in progress when the shopper taps again. The server treats the two requests as separate additions.',
  ],
};
fields.article.description =
  'Explain the behavior in reading order. Show the evidence and how to check the result.';
fields.x = {
  ...coordinate,
  description:
    'Increase the column by one to continue a story to the right. Set both coordinates or omit both for automatic placement.',
};
fields.y = {
  ...coordinate,
  description:
    'Keep the same row for a horizontal story. Tileflow shifts even columns down half a row.',
};
edgeSchema.properties.direction.description =
  'Use forward for one way, both for the same relationship in both directions and none for an association.';
edgeSchema.properties.label = {
  ...nonEmptyText,
  description: 'Read the source title, this phrase and the target title as a sentence.',
  examples: ['calls', 'writes to', 'is caused by', 'is corrected by', 'is verified by'],
};
edgeSchema.properties.context.description =
  'Use true to show a secondary path only when a reader highlights either end. Keep the main path visible.';
fs.writeFileSync('src/diagram.schema.json', JSON.stringify(schema, null, 2) + '\n');

// The starter uses the first two release tiles and their first edge. If the example
// changes, keep every reference in the starter within those two tiles.
let starter = JSON.parse(fs.readFileSync('examples/release.json', 'utf8'));
starter.nodes = starter.nodes.slice(0, 2);
starter.edges = starter.edges.slice(0, 1);
starter.id = 'starter';
starter.title = 'Shopping list';
Tileflow.validate(starter);
fs.writeFileSync('src/starter.json', JSON.stringify(starter, null, 2) + '\n');
