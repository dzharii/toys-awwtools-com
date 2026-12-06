---
name: source-folio-formatting
description: >
  Enhance source code for human reading using Source Folio's
  formatting effects. Identify interesting, important, subtle,
  or easily overlooked parts of an implementation and emphasize
  them in a visually meaningful and readable way.
---

# Source Folio formatting

## What this skill does

Make source code easier and more interesting to read by visually emphasizing the parts that deserve attention.

Ordinary syntax highlighting tells the reader what kind of code they are looking at. Author formatting can tell them why a particular piece of code matters.

Sometimes the interesting part is an elegant mathematical expression. Sometimes it is a surprising implementation detail, an easily overlooked condition, a clever use of a language feature, or a relationship between two distant operations.

Think about what you would point to if you were explaining the implementation to someone sitting next to you. Those passages are often good candidates for formatting.

Formatting can be practical, expressive, or playful. Choose treatments that complement the implementation, help readers discover its interesting details, and give the presentation some personality.

You do not need to format every interesting line. If everything receives emphasis, nothing receives emphasis.


## What to notice in source code

Read the source before formatting it. Try to understand what the implementation does, how it works, and what makes it interesting.

Look beyond the structure of the programming language. A return statement might contain the central mathematical insight of an algorithm, or it might simply return a routine value. A conditional expression might establish an important invariant, or it might perform an ordinary check. Consider what the expression actually contributes.

Some things worth looking for:

- **Central ideas:** Formulas, transformations, recurrences, and operations that express the main implementation technique.
- **Clever details:** Concise expressions, unusual idioms, interesting language features, or elegant solutions.
- **Subtle conditions:** Boundary checks, inclusive versus exclusive comparisons, special cases, and assumptions that are easy to overlook.
- **State changes:** Operations that establish, update, restore, or invalidate important state.
- **Relationships:** Expressions that work together, corresponding operations, initialization and cleanup, or two sides of an important comparison.
- **Ordering:** Operations that need to happen in a particular sequence, especially in asynchronous or concurrent code.
- **Optimizations:** Interesting ways of avoiding repeated work, unnecessary allocations, or expensive calculations.
- **Review observations:** Possible problems, confirmed defects, maintenance concerns, or opportunities for improvement.

These are suggestions for what to look for, not categories that every source file needs to contain.

The nature of the source influences what deserves attention. In an algorithm, the interesting part might be a recurrence or an invariant. In application code, it might be a state transition. In a library, it might be a cleanup function or an ownership relationship. In asynchronous code, it might be an operation that prevents an outdated result from being published.

The same implementation can also be formatted differently depending on what you want the reader to discover. A binary search implementation could be presented to explain its midpoint calculation, its search interval, or the way its boundaries converge.

Ordinary setup, imports, boilerplate, straightforward assignments, and predictable operations often need no additional emphasis. Their neutral appearance helps the more interesting passages stand out.

When the significance of an expression is unclear, consider its surrounding code, callers, comments, or related implementation details.

Ask yourself what the formatting helps the reader notice. If the answer is unclear, the passage may not need formatting.


## Formatting syntax

Source Folio recognizes formatting instructions embedded in source comments. When a published file is opened, recognized formatting markers are removed from the editable source, and the enclosed passage receives the requested visual treatment.

For example, the published source:

```js
const result = /*<mark>*/calculate(input)/*</mark>*/;
```

Appears in the reader with `calculate(input)` highlighted. The clean source remains:

```js
const result = calculate(input);
```

Add formatting without changing the original implementation, comments, whitespace, or line breaks.

**Basic formatting tags:**

```js
/*<b>*/bold text/*</b>*/

/*<strong>*/bold text/*</strong>*/

/*<i>*/italic text/*</i>*/

/*<em>*/italic text/*</em>*/

/*<u>*/underlined text/*</u>*/

/*<s>*/struck-through text/*</s>*/

/*<mark>*/highlighted text/*</mark>*/

/*<font color="#A4D3C6" size="large">*/custom text/*</font>*/

/*<span class="marker">*/named effect/*</span>*/
```

The `b`, `strong`, `i`, `em`, `u`, `s`, and `mark` tags accept an optional `style` attribute.

The `font` tag accepts `color`, `size`, and `style`.

The `span` tag accepts `class` and `style`. Use it to apply the named effects described in this skill.

Attribute values must be quoted. Closing tags do not accept attributes.

**Comment forms:** Source Folio supports C-style block comments and HTML comments.

```js
/*<span class="marker">*/calculate(input)/*</span>*/
```

```html
<!--<span class="marker">-->Important text<!--</span>-->
```

Ordinary hash comments, such as those used by Python and shell scripts, are not recognized as formatting markers. For languages without compatible comment syntax, consider using a separate Source Folio presentation copy rather than modifying the executable source.

**Custom styles:** The following properties are supported:

- `color`: Named colors, hexadecimal colors, RGB/RGBA, and HSL/HSLA.
- `background-color`: The same supported color formats.
- `font-size`: Values from `0.1em` to `2em`, or `small`, `medium`, `large`, and `larger`.
- `font-weight`: `normal`, `bold`, or `100` through `900` in increments of 100.
- `font-style`: `normal` or `italic`.
- `text-decoration-line`: `underline`, `overline`, or `line-through`.
- `text-decoration-color`: Supported color values.
- `text-decoration-style`: `solid`, `double`, `dotted`, `dashed`, or `wavy`.
- `--fx-cycle`: `0.5s`, `1s`, `2s`, `4s`, `6s`, or `8s`.

For example:

```js
/*<span style="font-weight: bold; color: #A4D3C6">*/result/*</span>*/
```

```js
/*<span style="font-size: 1.2em">*/result/*</span>*/
```

```js
/*<span class="pulse" style="--fx-cycle: 8s">*/result/*</span>*/
```

The numeric `size` attribute of the `font` tag supports values from `1` through `7`, corresponding to `0.75em`, `0.85em`, `1em`, `1.2em`, `1.4em`, `1.7em`, and `2em`. Named sizes are `small`, `medium`, and `large`.

Larger text can give a short expression, formula, or identifier extra prominence. Avoid making ordinary source smaller merely to make another passage stand out.

**Combining formatting:** Multiple named effects can be assigned to the same span.

```js
/*<span class="large underline">*/result/*</span>*/
```

Formatting tags can also be nested:

```js
/*<b>*/process(/*<mark>*/input/*</mark>*/)/*</b>*/
```

Effects can complement one another. For example, enlargement and underlining may work well together. Be mindful of combinations involving elaborate backgrounds, borders, decorative symbols, or animations, because their visual properties may interfere.

Nested tags must close in the correct order.

Valid:

```js
/*<b>*//*<i>*/value/*</i>*//*</b>*/
```

Invalid:

```js
/*<b>*//*<i>*/value/*</b>*//*</i>*/
```

**Formatting boundaries:** Insert markers between valid source tokens, not inside identifiers, string literals, or existing comments.

Incorrect:

```js
const message = "User /*<mark>*/not found/*</mark>*/";
```

Correct:

```js
const message = /*<mark>*/"User not found"/*</mark>*/;
```

Be particularly careful around macros, regular expressions, template literals, and other constructs where inserted comments might change the language's interpretation.

Unknown tags, unsupported classes, invalid attributes, and unmatched markers may remain visible as ordinary source.

If the Source Folio parser is available, use it to check that the formatted source produces the original clean code.


## Available effects

Source Folio provides 32 named effects. Each has its own visual character and possible uses.

The following descriptions are intended to inspire formatting decisions rather than prescribe one correct effect for every situation.

### Practical effects

**Marker (`marker`):** A muted olive background highlight. Useful for central expressions, important calculations, significant conditions, and implementation details.

```js
const offset = /*<span class="marker">*/(y * width + x) * 4/*</span>*/;
```

Here, the marker emphasizes the transformation from two-dimensional coordinates to a linear byte offset.

**Underline (`underline`):** A straightforward underline that distinguishes an expression without substantially changing its appearance. Useful for supporting details, meaningful operations, and related passages.

```js
return () => /*<span class="underline">*/listeners.delete(listener)/*</span>*/;
```

**Warning (`warning`):** An amber wavy underline. Useful for delicate assumptions, questionable conditions, or operations that deserve closer inspection.

```js
return items[/*<span class="warning">*/index + 1/*</span>*/];
```

This might draw attention to an uncertain boundary assumption. Correct but unfamiliar code does not necessarily require a warning.

**Strikeout (`strike`):** A line through the source while keeping it readable. Useful for superseded expressions, obsolete alternatives, or explanations of discarded approaches.

```js
/*<span class="strike">*/legacyHandler()/*</span>*/;
```

**Large type (`large`):** Enlarges the source to approximately 125% of its ordinary size. Useful for short formulas, important constants, or expressions that deserve additional visual prominence.

```js
return /*<span class="large">*/dx * dx + dy * dy/*</span>*/;
```

**Diff addition (`added`):** A green treatment with a side rule. Useful for identifying additions in an implementation comparison.

```js
/*<span class="added">*/indexedItems.has(value)/*</span>*/
```

**Diff removal (`removed`):** A red patterned treatment with strike-through. Useful for identifying expressions being removed or replaced.

```js
/*<span class="removed">*/items.includes(value)/*</span>*/
```

The addition and removal effects are author-applied visual annotations, not automatically calculated diffs.

**Breakpoint (`breakpoint`):** A red breakpoint-style dot. Useful for identifying a place where the reader should pause and consider the current state or behavior.

```js
/*<span class="breakpoint">*/process(request)/*</span>*/;
```

This is a visual inspection point, not an actual debugger breakpoint.


### Expressive effects

**Spotlight (`spotlight`):** Soft illumination behind an expression. Useful for establishing a distinctive focal point without animation.

```js
return /*<span class="spotlight">*/calculateFinalScore()/*</span>*/;
```

**Scanner (`scan`):** An animated band of light that travels over the source. Can work well when emphasizing inspection, processing, validation, or a passage that the reader should examine closely.

```js
/*<span class="scan">*/validateChecksum(buffer)/*</span>*/;
```

**Pulse (`pulse`):** A slowly varying halo around the source. Useful for an important state, condition, expression, or result that deserves recurring attention.

```js
if (/*<span class="pulse">*/state.ready/*</span>*/) {
    startProcessing();
}
```

**Pen stroke (`draw`):** An animated underline resembling a hand-drawn annotation. Useful for giving a significant operation a more expressive editorial treatment.

```js
const normalized = /*<span class="draw">*/normalize(input)/*</span>*/;
```

**Marching ants (`march`):** Moving dashed boundaries above and below a passage. Can suggest selection, an active range, or an expression currently being discussed.

```js
const selected = /*<span class="march">*/items.slice(start, end)/*</span>*/;
```


### Code-review effects

Review effects communicate observations about the implementation. Use them when their meaning matches what you have discovered in the code.

**Code smell (`smell`):** Rising green stink lines. Useful for drawing attention to a questionable design pattern or an implementation that deserves discussion.

```js
/*<span class="smell">*/mutateGlobalState()/*</span>*/;
```

A code smell suggests a concern, not necessarily a defect.

**Poo code (`poop`):** A deliberately humorous poop symbol. Can work in informal explanations or playful reviews of particularly awkward workarounds.

```js
/*<span class="poop">*/retryWithSleep()/*</span>*/;
```

Consider the audience and tone of the presentation.

**Confirmed bug (`bug`):** A red bug symbol. Useful for identifying a demonstrably incorrect expression or a reproduced defect.

```c
for (size_t i = 0; /*<span class="bug">*/i <= n/*</span>*/; i++) {
    result += values[i];
}
```

If `n` is the number of elements, the condition permits an out-of-bounds access when `i == n`.

**Slow path (`slow`):** A snail symbol. Useful for drawing attention to expensive operations, repeated work, or potential performance bottlenecks.

```js
return ids.map(id =>
    /*<span class="slow">*/users.find(user => user.id === id)/*</span>*/
);
```

The repeated linear search may be worth examining for large inputs. The effect does not imply that execution time has been measured.

**Technical debt (`debt`):** A folded amber note. Useful for known maintenance obligations, temporary compromises, and compatibility workarounds.

```js
// Retained until the legacy client is retired.
return /*<span class="debt">*/parseLegacyResponse(response)/*</span>*/;
```

Not all old or backward-compatible code represents technical debt.

**Unreachable path (`dead`):** A skull symbol that leaves the source readable. Useful for identifying demonstrably unreachable operations.

```js
return value.trim();

/*<span class="dead">*/console.log("Completed");/*</span>*/
```

Unlikely and unreachable are different properties.

**Refactor idea (`idea`):** A light bulb symbol. Useful for drawing attention to a possible improvement, alternative technique, or opportunity to simplify an implementation.

```js
const normalized = /*<span class="idea">*/input.trim().toLowerCase()/*</span>*/;
```

Review effects are most useful when they communicate something meaningful rather than merely expressing dislike for unfamiliar code.


### Pointers

**Printer's hand (`manicule`):** A traditional pointing-hand symbol. Useful for directing the reader toward an important entry point or exact operation.

```js
const routes = createRoutes(config);
const middleware = createMiddleware(config);

/*<span class="manicule">*/startServer(routes, middleware)/*</span>*/;
```

**Bouncing arrow (`big-arrow`):** A large, gently moving arrow. Useful when the reader should focus on a particular operand, condition, or expression within surrounding code.

```js
const limit = Math.min(requested, /*<span class="big-arrow">*/available/*</span>*/);
```

**Viewfinder (`viewfinder`):** A softly fading inspection frame. Useful for presenting a specific value or expression as something under examination.

```js
if (/*<span class="viewfinder">*/response.status/*</span>*/ === 304) {
    return cached;
}
```

Pointers work particularly well when the exact location matters. A pointing hand or arrow beside every significant statement would quickly lose its usefulness.


### Print-inspired effects

**Pencil circle (`pencil-circle`):** An irregular red ellipse resembling a handwritten annotation. Particularly useful for drawing attention to an exact constant, operand, or short expression.

```js
const midpoint = Math.floor((left + right + /*<span class="pencil-circle">*/1/*</span>*/) / 2);
```

Here, the additional `1` changes the calculation to produce the upper midpoint. The circle identifies the precise adjustment.

**Coupon edge (`coupon`):** A perforated-looking border. Useful for a reusable expression, a self-contained operation, or a fragment being presented as a recognizable technique.

```js
const clamp = (x, min, max) =>
    /*<span class="coupon">*/Math.min(max, Math.max(min, x))/*</span>*/;
```

**Ribbon (`ribbon`):** A folded editorial ribbon. Gives a short identifier or constant a headline-like visual presence.

```js
const /*<span class="ribbon">*/DEFAULT_TIMEOUT/*</span>*/ = 5000;
```

These effects have distinctive shapes. They often work best on reasonably short passages where the shape remains recognizable.


### Signs and early web

**Marquee bulbs (`bulbs`):** Rows of warm lights that fade in staggered groups. Useful for a deliberately theatrical presentation of an important result or decisive expression.

```js
return /*<span class="bulbs">*/winner/*</span>*/;
```

**Radar beacon (`radar`):** A beacon with expanding animated rings. A natural choice for emphasizing the origin of an event, signal, or notification.

```js
/*<span class="radar">*/emit("connected", client)/*</span>*/;
```


### Playful effects

**Confetti (`confetti`):** Small animated decorative particles. Can celebrate a successful operation, a satisfying result, or a deliberately playful moment.

```js
if (solved) {
    return /*<span class="confetti">*/solution/*</span>*/;
}
```

**Satellite (`orbit`):** A small animated light traveling around a passage. Can give an interesting expression, state variable, or central value a distinctive appearance.

```js
const /*<span class="orbit">*/currentState/*</span>*/ = getState();
```

**Sparkle (`sparkle`):** Small decorative glints. Useful for giving an elegant expression, interesting optimization, or particularly satisfying result some personality.

```js
const result = /*<span class="sparkle">*/x ^ (x >> 1)/*</span>*/;
```

For example, this expression converts an integer to its binary-reflected Gray code.


### Materials and light

**Fire (`fire`):** A warm animated edge and glow. Can visually suggest heat, urgency, an intensive operation, or a computational hot path.

```js
/*<span class="fire">*/rebuildIndex()/*</span>*/;
```

Expressive and playful effects can make source presentation more memorable. They work especially well when their visual metaphor has a recognizable relationship to the code.

The presence of an effect does not establish a technical fact. Fire does not mean an operation has been profiled, and Confetti does not mean a result has been verified.

The animated effects are `scan`, `pulse`, `draw`, `march`, `smell`, `big-arrow`, `viewfinder`, `bulbs`, `radar`, `confetti`, `orbit`, `sparkle`, and `fire`. Their movement can be disabled in the reader.


## Examples and interpretation

The following examples demonstrate different ways to discover interesting passages and communicate their significance visually.

There is not always one correct formatting choice. Consider the meaning of the source, the intended audience, and the surrounding visual composition.


**Example: Power-of-two detection**

Ordinary source:

```c
#include <stdbool.h>

bool is_power_of_two(unsigned value) {
    if (value == 0) {
        return false;
    }

    return (value & (value - 1)) == 0;
}
```

The most interesting part is the bitwise identity. A positive power of two contains exactly one set bit. Subtracting one clears that bit and sets the less significant bits, so the bitwise AND of the two values produces zero.

However, zero also satisfies the final expression. The initial check is therefore an important exception.

Formatted source:

```c
#include <stdbool.h>

bool is_power_of_two(unsigned value) {
    if (/*<u>*/value == 0/*</u>*/) {
        return false;
    }

    return /*<mark>*/(value & (value - 1)) == 0/*</mark>*/;
}
```

The marker establishes the mathematical identity as the main focal point. The underline identifies the supporting zero check.

Highlighting only the `&` operator would not communicate the complete relationship. Highlighting the entire function would include too much routine source.

An enlarged expression could also work in a presentation that gives particular prominence to mathematical techniques:

```c
return /*<span class="large underline">*/(value & (value - 1)) == 0/*</span>*/;
```


**Example: Binary search**

```js
function lowerBound(nums, target) {
    let lo = 0;
    let hi = nums.length;

    while (lo < hi) {
        const mid = lo + Math.floor((hi - lo) / 2);

        if (/*<u>*/nums[mid] < target/*</u>*/) {
            lo = /*<mark>*/mid + 1/*</mark>*/;
        } else {
            hi = /*<mark>*/mid/*</mark>*/;
        }
    }

    return lo;
}
```

This implementation finds the first position where the target can be inserted without violating sorted order.

Its search interval is half-open: `[lo, hi)`.

The interesting relationship is the asymmetry between the two boundary updates. One advances beyond the midpoint, while the other retains it as a possible boundary.

Applying the same marker to both expressions helps the reader recognize them as a conceptual pair. The underlined comparison explains which update takes place.

If the presentation instead concerns how the midpoint is calculated, it would be equally reasonable to emphasize:

```js
const mid = /*<mark>*/lo + Math.floor((hi - lo) / 2)/*</mark>*/;
```

The formatting changes with the subject of the explanation.


**Example: A subtle numerical adjustment**

Consider an upper-midpoint calculation:

```js
const midpoint = Math.floor((left + right + 1) / 2);
```

Several formatting choices are reasonable.

To emphasize the complete formula:

```js
const midpoint = /*<mark>*/Math.floor((left + right + 1) / 2)/*</mark>*/;
```

To draw attention to the exact adjustment:

```js
const midpoint = Math.floor((left + right + /*<span class="pencil-circle">*/1/*</span>*/) / 2);
```

To give the adjustment a stronger typographic presence:

```js
const midpoint = Math.floor((left + right + /*<span class="large underline">*/1/*</span>*/) / 2);
```

The first treatment presents the calculation as a whole. The second and third draw attention to the specific value that causes the result to round toward the upper midpoint.

The choice depends on what you want the reader to notice.


**Example: Sliding window**

```js
function lengthOfLongestSubstring(s) {
    const seen = new Set();
    let left = 0;
    let best = 0;

    for (let right = 0; right < s.length; right++) {
        while (/*<u>*/seen.has(s[right])/*</u>*/) {
            /*<u>*/seen.delete(s[left++])/*</u>*/;
        }

        seen.add(s[right]);
        best = Math.max(best, /*<mark>*/right - left + 1/*</mark>*/);
    }

    return best;
}
```

The implementation maintains a window containing no repeated characters.

The two underlined passages communicate a relationship: a duplicate is detected, and characters are removed from the left until the duplicate can be accommodated.

The highlighted length calculation draws attention to the fact that both window endpoints are included.

Notice that the nested loop is not automatically a performance problem. Both window boundaries advance monotonically. With typical constant-time Set operations, the algorithm has linear expected time complexity in the number of processed string positions.

A Slow path annotation would be misleading if applied merely because the source contains nested loops.


**Example: Dynamic programming**

```js
function rob(nums) {
    const n = nums.length;

    if (n === 0) return 0;
    if (n === 1) return nums[0];

    const dp = new Array(n);
    dp[0] = nums[0];
    dp[1] = Math.max(nums[0], nums[1]);

    for (let i = 2; i < n; i++) {
        dp[i] = /*<mark>*/Math.max(dp[i - 1], dp[i - 2] + nums[i])/*</mark>*/;
    }

    return dp[n - 1];
}
```

The recurrence is the central idea. It compares two mutually exclusive choices: skipping the current house or robbing it and combining its value with the best result from two positions earlier.

One marker can communicate where the important reasoning happens.

Alternatively, matching underlines can distinguish the two choices:

```js
dp[i] = Math.max(/*<u>*/dp[i - 1]/*</u>*/, /*<u>*/dp[i - 2] + nums[i]/*</u>*/);
```

This alternative is particularly useful when the explanation concerns the relationship between the two arguments rather than the recurrence as a whole.


**Example: Recursive backtracking**

```js
function subsets(nums) {
    const result = [];
    const path = [];

    function visit(index) {
        if (index === nums.length) {
            result.push(/*<u>*/[...path]/*</u>*/);
            return;
        }

        path.push(nums[index]);
        visit(index + 1);
        /*<mark>*/path.pop()/*</mark>*/;

        visit(index + 1);
    }

    visit(0);
    return result;
}
```

Two relatively small operations are important here.

The array spread creates a snapshot of the current path. Without that copy, the stored result would reference mutable state.

The `path.pop()` operation restores the path after exploring one recursive branch, allowing the other branch to begin with the correct state.

Neither operation looks particularly remarkable with ordinary syntax highlighting. Author formatting makes their significance easier to discover.


**Example: An elegant bitwise expression**

```js
function grayCode(n) {
    const result = [];

    for (let i = 0; i < 2 ** n; i++) {
        result.push(/*<span class="sparkle">*/i ^ (i >> 1)/*</span>*/);
    }

    return result;
}
```

The XOR expression is an elegant way to convert a binary integer to its binary-reflected Gray code.

An expressive Sparkle treatment can be appropriate in an informal algorithm presentation because the expression is compact, surprising, and mathematically interesting.

For a quieter presentation, Marker or Large type could communicate the same significance.

This is an example where a playful effect can complement an interesting implementation rather than distract from it.


**Example: Asynchronous stale-response prevention**

```js
let latestRequest = 0;

async function search(query) {
    const requestId = /*<u>*/++latestRequest/*</u>*/;
    const result = await fetchData(query);

    if (/*<mark>*/requestId !== latestRequest/*</mark>*/) return;

    render(result);
}
```

Asynchronous requests may complete in a different order from the order in which they were started.

The generation counter identifies the most recently initiated request. The highlighted comparison prevents an older successful request from overwriting a newer result.

The two annotations help the reader connect an earlier state change to a later correctness condition.

There is no particular reason to highlight every `async` or `await` keyword. The reader's syntax highlighting already identifies them.


**Example: Related lifecycle operations**

```js
function subscribe(listener) {
    /*<u>*/listeners.add(listener)/*</u>*/;

    return function unsubscribe() {
        /*<u>*/listeners.delete(listener)/*</u>*/;
    };
}
```

The registration and removal operations describe opposite ends of the same lifecycle.

Matching formatting helps communicate their relationship, even though the operations appear in different functions.

This technique can also work for allocation and release, initialization and cleanup, lock acquisition and release, or transaction commit and rollback.


**Example: Resource cleanup**

```js
async function readDocument(path) {
    const file = await openFile(path);

    try {
        return await file.read();
    } finally {
        /*<mark>*/await file.close()/*</mark>*/;
    }
}
```

The important behavior is the cleanup attempt after a file has been successfully opened, regardless of whether reading succeeds or fails.

Highlighting the cleanup operation helps the reader notice the lifecycle guarantee without unnecessarily emphasizing the surrounding control-flow keywords.


**Example: Authorization boundary**

```js
function updateDocument(user, document, changes) {
    if (/*<mark>*/user.id !== document.ownerId && !user.isAdmin/*</mark>*/) {
        throw new Error("Forbidden");
    }

    Object.assign(document, changes);
    return document;
}
```

The highlighted condition determines who may reach the mutation operation.

It is an important decision rather than necessarily a problematic one. Marker is therefore a natural treatment. Warning would be more appropriate if a particular assumption or weakness deserved investigation.


**Example: Event origin**

```js
function publishTemperature(value) {
    state.temperature = value;

    /*<span class="radar">*/emit("temperature", value)/*</span>*/;
}
```

Radar beacon provides a visual metaphor for the origin of an event.

In an event-driven implementation, this may help the reader distinguish the operation that publishes a notification from the surrounding state management.

A simple underline would also work. The choice is between understated emphasis and a more expressive presentation.


**Example: A verified defect**

```c
int sum(const int *values, size_t n) {
    int result = 0;

    for (size_t i = 0; /*<span class="bug">*/i <= n/*</span>*/; i++) {
        result += values[i];
    }

    return result;
}
```

Assuming `n` is the number of elements, valid indices range from zero through `n - 1`.

The loop permits `i == n`, which causes an out-of-bounds access.

The Bug effect identifies the causal condition without labeling the entire implementation as defective.

The task here is to present the defect, not silently fix it.


**Example: A possible performance concern**

```js
function matchUsers(ids, users) {
    return ids.map(id =>
        /*<span class="slow">*/users.find(user => user.id === id)/*</span>*/
    );
}
```

The implementation may perform a linear search of the users array for each requested ID.

For large collections, the repeated search may become expensive. Building an index once could be worth considering.

Slow path communicates the observation visually. For small collections, however, this implementation may be entirely appropriate.

Use review effects thoughtfully rather than treating every possible optimization as a problem.


**Example: Comparing implementations**

Before:

```js
const exists = /*<span class="removed">*/items.includes(value)/*</span>*/;
```

After:

```js
const exists = /*<span class="added">*/indexedItems.has(value)/*</span>*/;
```

The two effects communicate an explicit replacement in an implementation comparison.

Label the versions clearly instead of relying entirely on red and green. This makes the comparison easier to understand for readers with different color perception.


**Example: When no formatting is needed**

```js
function getDisplayName(user) {
    return `${user.firstName} ${user.lastName}`;
}
```

This is a straightforward operation with no particularly surprising implementation details.

Unless the presentation specifically concerns template literals or display-name construction, additional formatting may not improve it.

Leaving the source unchanged is a perfectly reasonable decision.


## Visual balance and readability

Consider the presentation as a whole, not just the individual effects.

Not every important expression needs the same amount of emphasis. An underline can quietly distinguish a supporting operation, while a marker, spotlight, circle, or larger text can establish a more recognizable focal point.

Choose a formatting range that captures the interesting part of the code without unnecessarily including its surroundings. Sometimes that is a complete expression. Sometimes it is a single operand. Sometimes several related lines form one meaningful operation.

Leave enough ordinary source around emphasized passages for the emphasis to remain effective.

For example, this presentation is overdone:

```js
/*<mark>*/const input = read();/*</mark>*/
/*<u>*/const parsed = parse(input);/*</u>*/
/*<span class="spotlight">*/const result = evaluate(parsed);/*</span>*/
/*<span class="large">*/return result;/*</span>*/
```

Every statement receives a different visual treatment. It becomes difficult to understand which operation is supposed to be the most interesting.

A more selective presentation might be:

```js
const input = read();
const parsed = parse(input);
const result = /*<span class="spotlight">*/evaluate(parsed)/*</span>*/;
return result;
```

The evaluation operation now has a recognizable visual presence because its surroundings remain neutral.

Similarly, repeatedly highlighting every occurrence of an identifier rarely helps:

```js
const /*<mark>*/count/*</mark>*/ = items.length;

if (/*<mark>*/count/*</mark>*/ > 0) {
    process(/*<mark>*/count/*</mark>*/);
}

return /*<mark>*/count/*</mark>*/;
```

If the important detail is the condition that prevents processing an empty collection, a more meaningful treatment would be:

```js
const count = items.length;

if (/*<u>*/count > 0/*</u>*/) {
    process(count);
}

return count;
```

Combinations of effects can be interesting, but accumulating too many treatments on one expression often makes the result less attractive:

```js
const result = /*<span class="large pulse sparkle bulbs marker">*/calculate()/*</span>*/;
```

A simpler combination may communicate the same idea more effectively:

```js
const result = /*<span class="large underline">*/calculate()/*</span>*/;
```

There is no fixed number of annotations that a source file should contain. A short algorithm might have several interesting expressions, while a much longer implementation might benefit from only a few landmarks.

Reuse visual treatments when they communicate similar ideas. Introduce different treatments when the distinction itself is useful or when an expression genuinely benefits from a different visual character.

**Color and readability:** Readers perceive visual information differently. Some have difficulty distinguishing particular colors, while others benefit from stronger visual landmarks or less visual noise.

Avoid relying entirely on color to communicate an important distinction. Bold text, underlines, circles, borders, changes in size, and strike-through provide additional recognizable cues.

Avoid arbitrary color assignments such as:

```js
const /*<font color="#ff0000">*/input/*</font>*/ = read();
const /*<font color="#00ff00">*/parsed/*</font>*/ = parse(input);
const /*<font color="#0000ff">*/output/*</font>*/ = transform(parsed);
```

These colors have no apparent relationship to the implementation. Some may also be difficult to distinguish against the reader's background.

Custom colors can be useful when they complement the existing palette and communicate a meaningful distinction. Prefer readable foreground and background combinations.

**Attention and animation:** Visual landmarks can help a reader return to an important expression after losing their place. Animation can attract attention, but several moving effects may compete with one another and make concentration more difficult.

Static effects are usually a good starting point. Animated effects can add personality when their movement contributes to the presentation. Slower movement is generally calmer.

Consider how the source looks with animation disabled as well as enabled. An annotation should ideally remain useful in its stationary state.

**Reviewing the result:** Preview the formatted source when possible. Notice whether the important passages stand out, whether related expressions are recognizable, and whether any effect creates awkward spacing or obscures neighboring code.

If something feels excessive, simplify it. If an interesting expression still disappears into its surroundings, consider a more distinctive treatment.

If the source already contains author formatting, take its existing visual composition into account before adding more.

The aim is to help the reader discover what makes the implementation interesting while keeping the source comfortable to read. A carefully chosen expressive effect can be just as valuable as a simple underline.


## Further reading

The following resources provide useful background on readable visual presentation, cognitive accessibility, color perception, contrast, and motion:

- [W3C: Making Content Usable for People with Cognitive and Learning Disabilities](https://www.w3.org/TR/coga-usable/)
- [W3C: Understanding Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
- [W3C: Understanding Contrast Minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [W3C: Understanding Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)

For the current formatting capabilities, consult the Source Folio guide and its actual parser and effect definitions.