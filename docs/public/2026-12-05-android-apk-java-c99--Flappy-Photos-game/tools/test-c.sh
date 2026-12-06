#!/usr/bin/env sh
set -eu

project_dir=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
output_dir="${TMPDIR:-/tmp}/flappy-c99-tests"
mkdir -p "$output_dir"

cc \
    -std=c99 \
    -Wall \
    -Wextra \
    -Wpedantic \
    -Werror \
    -fsanitize=address,undefined \
    -I"$project_dir/app/src/main/cpp/include" \
    "$project_dir/tests/c/test_flappy_game.c" \
    "$project_dir/app/src/main/cpp/game/flappy_game.c" \
    -o "$output_dir/test_flappy_game"

"$output_dir/test_flappy_game"
