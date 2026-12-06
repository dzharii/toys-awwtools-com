// A small transformation pipeline, presented as one intentional story.

export function summarize(path) {
  const input = readFile(path);

  const records =
    parse(input);

  const valid = records.filter(record => record.valid);
  const result = aggregate(valid);

  return result;
}
