// A small transformation pipeline, presented as one intentional story.
/*<scope id="pipeline" label="Transform one batch">*/
export function summarize(path) {
  const /*<anchor id="raw-input">*/input/*</anchor>*/ = readFile(path);

  const /*<anchor id="parsed-records">*/records/*</anchor>*/ =
    /*<note ref="boundary-note">*/parse(input)/*</note>*/;

  /*<value ref="record-count">*/const valid = records.filter(record => record.valid)/*</value>*/;
  const /*<anchor id="result">*/result/*</anchor>*/ = aggregate(valid);

  return /*<span class="favorite">*/result/*</span>*/;
}
/*</scope>*/

/*
@folio
[boundary-note]:
    type: note
    tone: warning
    title: Parse at the boundary
    body: |
        The raw file is converted once. Later stages never need
        to reinterpret text, which keeps validation and aggregation
        easy to read independently.
[record-count]:
    type: value
    label: Example input
    value: 12 valid records
[input-flow]:
    type: connection
    from: raw-input
    to: parsed-records
    label: Raw bytes
    route: auto
    effect: particles
    color: mint
[result-flow]:
    type: connection
    from: parsed-records
    to: result
    label: Valid records
    route: auto
    effect: particles
    color: blue
[calm-treatment]:
    type: effect
    target: result
    effects: sunlight, glow
[pipeline-tour]:
    type: tour
    title: Follow one batch
    step: raw-input | text=Start with the single immutable file read.
    step: parsed-records | note=boundary-note | text=Validate the boundary before the value flows inward.
    step: result | activate=result-flow | text=Finish with a compact value that callers can trust.
*/
