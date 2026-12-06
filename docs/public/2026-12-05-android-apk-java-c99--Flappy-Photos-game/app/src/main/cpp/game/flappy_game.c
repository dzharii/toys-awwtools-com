#include "flappy_game.h"

#include <stddef.h>

static float game_value_or_default(float value, float default_value) {
    return value == 0.0f ? default_value : value;
}

static uint32_t game_random_next(GAME_STATE *state) {
    state->random_state = state->random_state * UINT32_C(1664525) + UINT32_C(1013904223);
    return state->random_state;
}

static float game_random_unit(GAME_STATE *state) {
    return (float)game_random_next(state) / (float)UINT32_MAX;
}

static void game_set_defaults(GAME_STATE *state, const GAME_CONFIG *config) {
    GAME_CONFIG source = config == NULL ? (GAME_CONFIG){0} : *config;

    state->config.gravity = game_value_or_default(source.gravity, 1800.0f);
    state->config.flap_velocity =
            game_value_or_default(source.flap_velocity, -620.0f);
    state->config.pipe_speed = game_value_or_default(source.pipe_speed, 260.0f);
    state->config.bird_radius_ratio =
            game_value_or_default(source.bird_radius_ratio, 0.045f);
    state->config.pipe_width_ratio =
            game_value_or_default(source.pipe_width_ratio, 0.18f);
    state->config.pipe_gap_ratio =
            game_value_or_default(source.pipe_gap_ratio, 0.28f);
    state->config.ground_y_ratio =
            game_value_or_default(source.ground_y_ratio, 0.90f);
}

static void game_reposition_pipe(GAME_STATE *state) {
    state->pipe_x = state->world_width;
    state->pipe_gap_y =
            state->world_height * (0.30f + game_random_unit(state) * 0.35f);
    state->pipe_scored = false;
}

static int32_t game_bird_frame(const GAME_STATE *state) {
    if (state->flap_animation_elapsed < 0.045f) {
        return 1;
    }
    if (state->flap_animation_elapsed < 0.090f) {
        return 2;
    }
    if (state->flap_animation_elapsed < 0.135f) {
        return 3;
    }
    if (state->flap_animation_elapsed < 0.180f) {
        return 1;
    }
    return 0;
}

static void game_step_once(GAME_STATE *state) {
    float bird_x = state->world_width * 0.28f;
    float bird_radius =
            state->world_width * state->config.bird_radius_ratio;
    float pipe_width = state->world_width * state->config.pipe_width_ratio;
    float pipe_gap_height =
            state->world_height * state->config.pipe_gap_ratio;
    float ground_y = state->world_height * state->config.ground_y_ratio;
    float previous_pipe_right = state->pipe_x + pipe_width;

    state->bird_velocity += state->config.gravity * GAME_FIXED_STEP_SECONDS;
    state->bird_y += state->bird_velocity * GAME_FIXED_STEP_SECONDS;
    state->pipe_x -= state->config.pipe_speed * GAME_FIXED_STEP_SECONDS;
    state->flap_animation_elapsed += GAME_FIXED_STEP_SECONDS;

    if (state->pipe_x + pipe_width < 0.0f) {
        game_reposition_pipe(state);
    }

    bool inside_pipe_x =
            bird_x + bird_radius > state->pipe_x
            && bird_x - bird_radius < state->pipe_x + pipe_width;
    bool outside_gap =
            state->bird_y - bird_radius
                    < state->pipe_gap_y - pipe_gap_height * 0.5f
            || state->bird_y + bird_radius
                    > state->pipe_gap_y + pipe_gap_height * 0.5f;
    bool hit_boundary =
            state->bird_y - bird_radius < 0.0f
            || state->bird_y + bird_radius > ground_y;

    if (hit_boundary || (inside_pipe_x && outside_gap)) {
        state->status = GAME_STATUS_OVER;
        state->event_bits |= GAME_EVENT_HIT;
        return;
    }

    if (!state->pipe_scored
            && previous_pipe_right >= bird_x
            && state->pipe_x + pipe_width < bird_x) {
        state->score += 1;
        state->pipe_scored = true;
        state->event_bits |= GAME_EVENT_SCORE;
    }
}

int game_init(
        GAME_STATE *state,
        float width,
        float height,
        const GAME_CONFIG *config) {
    if (state == NULL || width <= 0.0f || height <= 0.0f) {
        return 0;
    }

    *state = (GAME_STATE){0};
    state->world_width = width;
    state->world_height = height;
    state->random_state = UINT32_C(0xC0FFEE);
    game_set_defaults(state, config);
    game_reset(state);
    return 1;
}

void game_resize(GAME_STATE *state, float width, float height) {
    if (state == NULL || width <= 0.0f || height <= 0.0f) {
        return;
    }

    state->world_width = width;
    state->world_height = height;
    game_reset(state);
}

void game_reset(GAME_STATE *state) {
    if (state == NULL) {
        return;
    }

    state->bird_y = state->world_height * 0.45f;
    state->bird_velocity = 0.0f;
    state->pipe_x = state->world_width;
    state->pipe_gap_y = state->world_height * 0.50f;
    state->accumulator = 0.0f;
    state->flap_animation_elapsed = 0.180f;
    state->event_bits = 0;
    state->score = 0;
    state->status = GAME_STATUS_READY;
    state->pipe_scored = false;
}

void game_step(GAME_STATE *state, float elapsed_seconds, bool flap) {
    if (state == NULL) {
        return;
    }

    state->event_bits = 0;
    if (flap) {
        GAME_STATUS previous_status = state->status;
        if (previous_status == GAME_STATUS_OVER) {
            game_reset(state);
        }
        state->status = GAME_STATUS_PLAYING;
        state->bird_velocity = state->config.flap_velocity;
        state->flap_animation_elapsed = 0.0f;
        state->event_bits |=
                previous_status == GAME_STATUS_PLAYING
                        ? GAME_EVENT_FLAP
                        : GAME_EVENT_START;
    }

    if (state->status != GAME_STATUS_PLAYING) {
        return;
    }

    if (elapsed_seconds < 0.0f) {
        elapsed_seconds = 0.0f;
    } else if (elapsed_seconds > 0.1f) {
        elapsed_seconds = 0.1f;
    }

    state->accumulator += elapsed_seconds;
    while (state->accumulator >= GAME_FIXED_STEP_SECONDS
            && state->status == GAME_STATUS_PLAYING) {
        game_step_once(state);
        state->accumulator -= GAME_FIXED_STEP_SECONDS;
    }
}

void game_make_frame(const GAME_STATE *state, GAME_FRAME *frame) {
    if (state == NULL || frame == NULL) {
        return;
    }

    *frame = (GAME_FRAME){
        .bird_x = state->world_width * 0.28f,
        .bird_y = state->bird_y,
        .bird_radius = state->world_width * state->config.bird_radius_ratio,
        .pipe_x = state->pipe_x,
        .pipe_width = state->world_width * state->config.pipe_width_ratio,
        .pipe_gap_y = state->pipe_gap_y,
        .pipe_gap_height =
                state->world_height * state->config.pipe_gap_ratio,
        .ground_y = state->world_height * state->config.ground_y_ratio,
        .score = state->score,
        .status = (int32_t)state->status,
        .event_bits = (int32_t)state->event_bits,
        .bird_frame = game_bird_frame(state),
    };
}
