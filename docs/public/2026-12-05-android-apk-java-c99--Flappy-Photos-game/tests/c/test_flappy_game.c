#include "flappy_game.h"

#include <stdio.h>

#define CHECK(condition)                                                       \
    do {                                                                       \
        if (!(condition)) {                                                    \
            fprintf(stderr, "check failed at line %d: %s\n", __LINE__,         \
                    #condition);                                                \
            return 1;                                                          \
        }                                                                      \
    } while (0)

static int test_initial_frame(void) {
    GAME_STATE state = {0};
    GAME_FRAME frame = {0};

    CHECK(game_init(&state, 1080.0f, 2340.0f, NULL));
    game_make_frame(&state, &frame);

    CHECK(state.status == GAME_STATUS_READY);
    CHECK(frame.status == GAME_STATUS_READY);
    CHECK(frame.bird_x > 0.0f);
    CHECK(frame.pipe_x == 1080.0f);
    CHECK(frame.score == 0);
    CHECK(frame.event_bits == 0);
    CHECK(frame.bird_frame == 0);
    CHECK(sizeof(frame) == GAME_FRAME_BYTE_SIZE);
    return 0;
}

static int test_flap_and_collision(void) {
    GAME_STATE state = {0};
    GAME_FRAME frame = {0};

    CHECK(game_init(&state, 1080.0f, 2340.0f, NULL));
    game_step(&state, 0.0f, true);
    CHECK(state.status == GAME_STATUS_PLAYING);
    CHECK(state.bird_velocity < 0.0f);
    CHECK((state.event_bits & GAME_EVENT_START) != 0);
    game_make_frame(&state, &frame);
    CHECK(frame.bird_frame == 1);

    for (int tick = 0; tick < 1200 && state.status == GAME_STATUS_PLAYING; tick++) {
        game_step(&state, GAME_FIXED_STEP_SECONDS, false);
    }
    CHECK(state.status == GAME_STATUS_OVER);
    CHECK((state.event_bits & GAME_EVENT_HIT) != 0);

    game_step(&state, 0.0f, true);
    game_make_frame(&state, &frame);
    CHECK(frame.status == GAME_STATUS_PLAYING);
    CHECK(frame.score == 0);
    CHECK((frame.event_bits & GAME_EVENT_START) != 0);

    game_step(&state, GAME_FIXED_STEP_SECONDS, false);
    CHECK(state.event_bits == 0);
    game_step(&state, 0.0f, true);
    CHECK((state.event_bits & GAME_EVENT_FLAP) != 0);
    return 0;
}

static int test_deterministic_updates(void) {
    GAME_STATE first = {0};
    GAME_STATE second = {0};
    GAME_FRAME first_frame = {0};
    GAME_FRAME second_frame = {0};
    bool flap = true;

    CHECK(game_init(&first, 800.0f, 1400.0f, NULL));
    CHECK(game_init(&second, 800.0f, 1400.0f, NULL));

    for (int tick = 0; tick < 240; tick++) {
        if (tick % 18 == 0) {
            flap = true;
        }
        game_step(&first, 1.0f / 60.0f, flap);
        game_step(&second, 1.0f / 60.0f, flap);
        flap = false;
    }

    game_make_frame(&first, &first_frame);
    game_make_frame(&second, &second_frame);
    CHECK(first.score == second.score);
    CHECK(first.status == second.status);
    CHECK(first_frame.bird_y == second_frame.bird_y);
    CHECK(first_frame.pipe_x == second_frame.pipe_x);
    CHECK(first.random_state == second.random_state);
    return 0;
}

static int test_resize_resets_scene(void) {
    GAME_STATE state = {0};
    GAME_FRAME frame = {0};

    CHECK(game_init(&state, 800.0f, 1400.0f, NULL));
    game_step(&state, 0.0f, true);
    game_resize(&state, 1080.0f, 2340.0f);
    game_make_frame(&state, &frame);

    CHECK(frame.pipe_x == 1080.0f);
    CHECK(frame.status == GAME_STATUS_READY);
    CHECK(frame.bird_y == 1053.0f);
    return 0;
}

static int test_pipe_crossing_scores_once(void) {
    GAME_STATE state = {0};
    float bird_x;
    float pipe_width;

    CHECK(game_init(&state, 1080.0f, 2340.0f, NULL));
    state.status = GAME_STATUS_PLAYING;
    state.bird_y = state.pipe_gap_y;
    bird_x = state.world_width * 0.28f;
    pipe_width = state.world_width * state.config.pipe_width_ratio;
    state.pipe_x =
            bird_x - pipe_width + state.config.pipe_speed * GAME_FIXED_STEP_SECONDS
            * 0.5f;

    game_step(&state, GAME_FIXED_STEP_SECONDS, false);
    CHECK(state.score == 1);
    CHECK((state.event_bits & GAME_EVENT_SCORE) != 0);

    game_step(&state, GAME_FIXED_STEP_SECONDS, false);
    CHECK(state.score == 1);
    CHECK((state.event_bits & GAME_EVENT_SCORE) == 0);
    return 0;
}

int main(void) {
    int failed = 0;
    failed += test_initial_frame();
    failed += test_flap_and_collision();
    failed += test_deterministic_updates();
    failed += test_resize_resets_scene();
    failed += test_pipe_crossing_scores_once();
    if (failed == 0) {
        puts("C99 game core tests passed");
    }
    return failed == 0 ? 0 : 1;
}
