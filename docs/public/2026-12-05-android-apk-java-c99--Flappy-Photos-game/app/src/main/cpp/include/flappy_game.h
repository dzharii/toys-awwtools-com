#ifndef FLAPPY_GAME_H
#define FLAPPY_GAME_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define GAME_FIXED_STEP_SECONDS (1.0f / 120.0f)
#define GAME_FRAME_BYTE_SIZE 48u

typedef enum GAME_STATUS {
    GAME_STATUS_READY = 0,
    GAME_STATUS_PLAYING = 1,
    GAME_STATUS_OVER = 2
} GAME_STATUS;

typedef enum GAME_EVENT_BITS {
    GAME_EVENT_START = 1 << 0,
    GAME_EVENT_FLAP = 1 << 1,
    GAME_EVENT_SCORE = 1 << 2,
    GAME_EVENT_HIT = 1 << 3
} GAME_EVENT_BITS;

typedef struct GAME_CONFIG {
    float gravity;
    float flap_velocity;
    float pipe_speed;
    float bird_radius_ratio;
    float pipe_width_ratio;
    float pipe_gap_ratio;
    float ground_y_ratio;
} GAME_CONFIG;

typedef struct GAME_STATE {
    GAME_CONFIG config;
    float world_width;
    float world_height;
    float bird_y;
    float bird_velocity;
    float pipe_x;
    float pipe_gap_y;
    float accumulator;
    float flap_animation_elapsed;
    uint32_t random_state;
    uint32_t event_bits;
    int32_t score;
    GAME_STATUS status;
    bool pipe_scored;
} GAME_STATE;

typedef struct GAME_FRAME {
    float bird_x;
    float bird_y;
    float bird_radius;
    float pipe_x;
    float pipe_width;
    float pipe_gap_y;
    float pipe_gap_height;
    float ground_y;
    int32_t score;
    int32_t status;
    int32_t event_bits;
    int32_t bird_frame;
} GAME_FRAME;

int game_init(GAME_STATE *state, float width, float height, const GAME_CONFIG *config);
void game_resize(GAME_STATE *state, float width, float height);
void game_reset(GAME_STATE *state);
void game_step(GAME_STATE *state, float elapsed_seconds, bool flap);
void game_make_frame(const GAME_STATE *state, GAME_FRAME *frame);

#ifdef __cplusplus
}
#endif

#endif
