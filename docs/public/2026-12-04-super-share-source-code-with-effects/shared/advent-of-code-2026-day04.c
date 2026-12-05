/*
 * Advent of Code 2026, Day 4
 * Problem: https://adventofcode.com/2026/day/4
 *
 * These are the two original solutions presented as separate chapters in one
 * Source Folio file. Compile Part 1 or Part 2 separately; the concatenation is
 * for comparison, not for compiling as one translation unit.
 *
 * Part 1 tests the shortest repeated prefix independently for every input
 * line. Part 2 keeps the same brute-force search, but first removes line
 * boundaries and stores the entire input in one contiguous string.
 */

/*
 * PART 1 - process one line at a time
 * Compile from the original project as:
 * cc -std=c99 -fdiagnostics-color=never day04.c -o day04 && ./day04
 */

#include <stdlib.h>
#include <stdio.h>
#include <stdbool.h>
#include <string.h>

#define min(a, b) (((a) > (b)) ? (b) : (a))


bool /*<anchor id="p1-wildcard-compare">*/dirty_eq/*</anchor>*/(char* source, const char* target, size_t source_count, size_t target_count) {
  size_t min_count = min(source_count, target_count);

  for (size_t i = 0; i < min_count; i++) {
    if (source[i] != target[i]) {
      if (target[i] == '?') continue;

      if (source[i] == '?') {
        /*<value ref="wildcard-example">*//*<note ref="wildcard-merge">*/source[i] = target[i];/*</note>*//*</value>*/
        continue;
      }
      return false;
    }
  }
  return true;
}


/*<scope id="p1-search" label="Part 1: every width, one line at a time">*/
/*<anchor id="p1-kernel">*/
// For this line, try every prefix width from 1 through line_len - 1.
int compute_min_instructions(const char* line) {
  bool found_newline = false;
  size_t line_len = 0;

  for (const char* p = line; *p; p++) {
    if (*p == '\r' || *p == '\n') {
      found_newline = true;
      break;
    }
    line_len++;
  }

  if (/*<note ref="p1-final-line">*/!found_newline/*</note>*/) return -1; // error

  char copy[line_len + 1];

  for (size_t /*<anchor id="p1-candidate">*/take/*</anchor>*/ = 1; take < line_len; take++) {
    memcpy(copy, line, take);
    copy[take] = '\0';

    bool match = true;

    for (size_t i = take; i < line_len; i += take) {
      if (/*<note ref="p1-brute-force">*//*<anchor id="p1-chunk-check">*/!dirty_eq(copy, &line[i], take, min(line_len - i, take))/*</anchor>*//*</note>*/) {
        match = false;
        break;
      }
    }

    if (match) /*<span class="underline">*/return take/*</span>*/;
  }

  return line_len;
}
/*</anchor>*/
/*</scope>*/


int main(void) {
  FILE *f = fopen("input.txt", "r");
  if (!f) return EXIT_FAILURE;

  char line[256];

  int total_instructions = 0;

  while (/*<anchor id="p1-input-line">*/fgets(line, sizeof(line), f)/*</anchor>*/) {
    int current_instructions = /*<anchor id="p1-call">*/compute_min_instructions(line)/*</anchor>*/;

    if (current_instructions < 0) {
      fprintf(stderr, "line buffer size was too small :(\n");
      fclose(f);
      return EXIT_FAILURE;
    }

    total_instructions += current_instructions;
  }

  fclose(f);

  printf("total_instructions = %d\n", total_instructions);

  return EXIT_SUCCESS;
}


/*
 * PART 2 - build one contiguous source string, then run the same search
 * Compile from the original project as:
 * cc -std=c99 -fdiagnostics-color=never day04p2.c -o day04p2 && ./day04p2
 *
 * The prefix-comparison loop and the brute-force idea below are unchanged.
 * The meaningful change is the input model: all lines become one string, with
 * CR/LF removed, before compute_min_instructions receives it.
 */

/*<fold id="p2-shared-helper" label="Unchanged setup and dirty_eq (same as Part 1)" collapsed="true">*/
#include <stdlib.h>
#include <stdio.h>
#include <stdbool.h>
#include <string.h>

#define min(a, b) (((a) > (b)) ? (b) : (a))


bool /*<anchor id="p2-wildcard-compare">*/dirty_eq/*</anchor>*/(char* source, const char* target, size_t source_count, size_t target_count) {
  size_t min_count = min(source_count, target_count);

  for (size_t i = 0; i < min_count; i++) {
    if (source[i] != target[i]) {
      if (target[i] == '?') continue;

      if (source[i] == '?') {
        source[i] = target[i];
        continue;
      }
      return false;
    }
  }
  return true;
}
/*</fold>*/


/*<scope id="p2-search" label="Part 2: same kernel, whole input as one string">*/
/*<anchor id="p2-kernel">*/
int compute_min_instructions(const char* source) {
  size_t source_len = strlen(source);

  char /*<note ref="p2-vla">*//*<anchor id="p2-copy">*/copy[source_len + 1]/*</anchor>*//*</note>*/;

  for (size_t take = 1; take < source_len; take++) {
    memcpy(copy, source, take);
    copy[take] = '\0';

    bool match = true;

    for (size_t i = take; i < source_len; i += take) {
      if (/*<note ref="p2-same-kernel">*/!dirty_eq(copy, &source[i], take, min(source_len - i, take))/*</note>*/) {
        match = false;
        break;
      }
    }

    if (match) return take;
  }

  return source_len;
}
/*</anchor>*/
/*</scope>*/


int main(void) {
  FILE *f = fopen("input.txt", "r");
  if (!f) return EXIT_FAILURE;

  char line[256];

  /* This empty allocation is grown until it owns the complete input. */
  size_t source_len = 0;
  char* /*<anchor id="p2-buffer">*/source/*</anchor>*/ = malloc(1);

  if (!source) {
    fclose(f);
    return EXIT_FAILURE;
  }

  source[0] = '\0';

  /*<scope id="p2-load" label="Changed input model: concatenate lines in memory">*/
  while (/*<anchor id="p2-input-line">*/fgets(line, sizeof(line), f)/*</anchor>*/) {
    size_t line_len = strcspn(line, "\r\n");

    char* /*<anchor id="p2-append">*//*<note ref="p2-memory">*/next = realloc(source, source_len + line_len + 1)/*</note>*//*</anchor>*/;

    if (!next) {
      free(source);
      fclose(f);
      return EXIT_FAILURE;
    }

    source = next;

    memcpy(&source[source_len], line, line_len);
    source_len += line_len;
    source[source_len] = '\0';
  }
  /*</scope>*/

  fclose(f);

  /* The expensive search is unchanged; only the object being searched changed. */
  int total_instructions = /*<anchor id="p2-call">*/compute_min_instructions(source)/*</anchor>*/;

  free(source);

  printf("total_instructions = %d\n", total_instructions);

  return EXIT_SUCCESS;
}
