#include "flappy_game.h"

#include <jni.h>
#include <stdlib.h>
#include <string.h>

static void jni_throw_illegal_state(JNIEnv *env, const char *message) {
    jclass type = (*env)->FindClass(env, "java/lang/IllegalStateException");
    if (type != NULL) {
        (*env)->ThrowNew(env, type, message);
    }
}

JNIEXPORT jlong JNICALL
Java_com_dzharii_flappyc_NativeGame_nativeCreate(
        JNIEnv *env, jclass type, jfloat width, jfloat height) {
    (void)type;
    GAME_STATE *state = (GAME_STATE *)calloc(1, sizeof(*state));
    if (state == NULL) {
        jni_throw_illegal_state(env, "Unable to allocate game state");
        return 0;
    }

    if (!game_init(state, width, height, NULL)) {
        free(state);
        jni_throw_illegal_state(env, "Invalid game dimensions");
        return 0;
    }
    return (jlong)(intptr_t)state;
}

JNIEXPORT void JNICALL
Java_com_dzharii_flappyc_NativeGame_nativeResize(
        JNIEnv *env, jclass type, jlong handle, jfloat width, jfloat height) {
    (void)type;
    GAME_STATE *state = (GAME_STATE *)(intptr_t)handle;
    if (state == NULL) {
        jni_throw_illegal_state(env, "Native game is not initialized");
        return;
    }
    game_resize(state, width, height);
}

JNIEXPORT jint JNICALL
Java_com_dzharii_flappyc_NativeGame_nativeStep(
        JNIEnv *env,
        jclass type,
        jlong handle,
        jfloat elapsed_seconds,
        jboolean flap,
        jobject direct_buffer,
        jint capacity) {
    (void)type;
    GAME_STATE *state = (GAME_STATE *)(intptr_t)handle;
    GAME_FRAME frame = {0};
    void *address = NULL;
    jlong buffer_capacity = 0;

    if (state == NULL) {
        jni_throw_illegal_state(env, "Native game is not initialized");
        return 0;
    }
    if (direct_buffer == NULL || capacity < (jint)sizeof(GAME_FRAME)) {
        jni_throw_illegal_state(env, "Frame buffer is too small");
        return 0;
    }

    address = (*env)->GetDirectBufferAddress(env, direct_buffer);
    buffer_capacity = (*env)->GetDirectBufferCapacity(env, direct_buffer);
    if (address == NULL || buffer_capacity < (jlong)sizeof(GAME_FRAME)) {
        jni_throw_illegal_state(env, "Frame buffer must be direct");
        return 0;
    }

    game_step(state, elapsed_seconds, flap == JNI_TRUE);
    game_make_frame(state, &frame);
    memcpy(address, &frame, sizeof(frame));
    return (jint)sizeof(GAME_FRAME);
}

JNIEXPORT void JNICALL
Java_com_dzharii_flappyc_NativeGame_nativeDestroy(
        JNIEnv *env, jclass type, jlong handle) {
    (void)env;
    (void)type;
    free((GAME_STATE *)(intptr_t)handle);
}
