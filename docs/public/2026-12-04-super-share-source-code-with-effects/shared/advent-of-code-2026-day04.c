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


bool dirty_eq(char* source, const char* target, size_t source_count, size_t target_count) {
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

  if (!found_newline) return -1; // error

  char copy[line_len + 1];

  for (size_t take = 1; take < line_len; take++) {
    memcpy(copy, line, take);
    copy[take] = '\0';

    bool match = true;

    for (size_t i = take; i < line_len; i += take) {
      if (!dirty_eq(copy, &line[i], take, min(line_len - i, take))) {
        match = false;
        break;
      }
    }

    if (match) /*<span class="underline">*/return take/*</span>*/;
  }

  return line_len;
}




int main(void) {
  FILE *f = fopen("input.txt", "r");
  if (!f) return EXIT_FAILURE;

  char line[256];

  int total_instructions = 0;

  while (fgets(line, sizeof(line), f)) {
    int current_instructions = compute_min_instructions(line);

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


#include <stdlib.h>
#include <stdio.h>
#include <stdbool.h>
#include <string.h>

#define min(a, b) (((a) > (b)) ? (b) : (a))


bool dirty_eq(char* source, const char* target, size_t source_count, size_t target_count) {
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





int compute_min_instructions(const char* source) {
  size_t source_len = strlen(source);

  char copy[source_len + 1];

  for (size_t take = 1; take < source_len; take++) {
    memcpy(copy, source, take);
    copy[take] = '\0';

    bool match = true;

    for (size_t i = take; i < source_len; i += take) {
      if (!dirty_eq(copy, &source[i], take, min(source_len - i, take))) {
        match = false;
        break;
      }
    }

    if (match) return take;
  }

  return source_len;
}




int main(void) {
  FILE *f = fopen("input.txt", "r");
  if (!f) return EXIT_FAILURE;

  char line[256];

  /* This empty allocation is grown until it owns the complete input. */
  size_t source_len = 0;
  char* source = malloc(1);

  if (!source) {
    fclose(f);
    return EXIT_FAILURE;
  }

  source[0] = '\0';


  while (fgets(line, sizeof(line), f)) {
    size_t line_len = strcspn(line, "\r\n");

    char* next = realloc(source, source_len + line_len + 1);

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


  fclose(f);

  /* The expensive search is unchanged; only the object being searched changed. */
  int total_instructions = compute_min_instructions(source);

  free(source);

  printf("total_instructions = %d\n", total_instructions);

  return EXIT_SUCCESS;
}
