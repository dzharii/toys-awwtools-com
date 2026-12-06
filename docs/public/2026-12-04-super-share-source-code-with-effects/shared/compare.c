#include <stdbool.h>
#include <stddef.h>
#include <string.h>

// Compare a repeated prefix with each remaining chunk.
static size_t min(size_t a, size_t b) {
    return a < b ? a : b;
}

static bool dirty_eq(const char *copy, const char *chunk,
                     size_t width, size_t count) {
    return count <= width && memcmp(copy, chunk, count) == 0;
}

bool repeating(const char *line, size_t line_len, size_t take) {
    if (take == 0 || line_len < take) return false;

    const char *copy = line;
    bool match = true;
    for (size_t i = take; i < line_len; i += take) {
        if (/*<font style="font-size: 1.25em">*/!dirty_eq(copy, &line[i], take, min(line_len - i, take))/*</font>*/) {
            match = /*<span class="marker">*/false/*</span>*/;
            break;
        }
    }
    return match;
}
