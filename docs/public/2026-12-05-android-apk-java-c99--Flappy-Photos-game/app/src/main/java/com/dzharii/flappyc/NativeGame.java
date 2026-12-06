package com.dzharii.flappyc;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;

final class NativeGame implements AutoCloseable {
    private static final int FRAME_BYTES = 48;

    static {
        System.loadLibrary("flappyandroid");
    }

    private final ByteBuffer frameBuffer =
            ByteBuffer.allocateDirect(FRAME_BYTES).order(ByteOrder.nativeOrder());
    private long handle;

    NativeGame(float width, float height) {
        handle = nativeCreate(width, height);
    }

    void resize(float width, float height) {
        requireOpen();
        nativeResize(handle, width, height);
    }

    Frame step(float elapsedSeconds, boolean flap) {
        requireOpen();
        int written =
                nativeStep(handle, elapsedSeconds, flap, frameBuffer, frameBuffer.capacity());
        if (written != FRAME_BYTES) {
            throw new IllegalStateException("Native frame size mismatch: " + written);
        }

        frameBuffer.rewind();
        float birdX = frameBuffer.getFloat();
        float birdY = frameBuffer.getFloat();
        float birdRadius = frameBuffer.getFloat();
        float pipeX = frameBuffer.getFloat();
        float pipeWidth = frameBuffer.getFloat();
        float pipeGapY = frameBuffer.getFloat();
        float pipeGapHeight = frameBuffer.getFloat();
        float groundY = frameBuffer.getFloat();
        int score = frameBuffer.getInt();
        int status = frameBuffer.getInt();
        int eventBits = frameBuffer.getInt();
        int birdFrame = frameBuffer.getInt();
        return new Frame(
                birdX,
                birdY,
                birdRadius,
                pipeX,
                pipeWidth,
                pipeGapY,
                pipeGapHeight,
                groundY,
                score,
                status,
                eventBits,
                birdFrame);
    }

    @Override
    public void close() {
        if (handle != 0) {
            nativeDestroy(handle);
            handle = 0;
        }
    }

    private void requireOpen() {
        if (handle == 0) {
            throw new IllegalStateException("Native game is closed");
        }
    }

    record Frame(
            float birdX,
            float birdY,
            float birdRadius,
            float pipeX,
            float pipeWidth,
            float pipeGapY,
            float pipeGapHeight,
            float groundY,
            int score,
            int status,
            int eventBits,
            int birdFrame) {
        boolean hasEvent(int eventBit) {
            return (eventBits & eventBit) != 0;
        }
    }

    private static native long nativeCreate(float width, float height);

    private static native void nativeResize(long handle, float width, float height);

    private static native int nativeStep(
            long handle,
            float elapsedSeconds,
            boolean flap,
            ByteBuffer frameBuffer,
            int capacity);

    private static native void nativeDestroy(long handle);
}
