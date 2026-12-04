/* cc -std=c99 -fdiagnostics-color=never day04.c -o day04 && ./day04 */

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


// returns -1 if no newline found
// this means the line buffer was too short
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

    if (match) return take;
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
