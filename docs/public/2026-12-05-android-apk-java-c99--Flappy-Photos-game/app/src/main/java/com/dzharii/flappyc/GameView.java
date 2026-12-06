package com.dzharii.flappyc;

import android.content.Context;
import android.content.res.Resources;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.media.AudioAttributes;
import android.media.SoundPool;
import android.view.MotionEvent;
import android.view.View;

final class GameView extends View implements PhotoBackground.Listener {
    private static final int BIRD_FRAME_SIZE = 24;
    private static final int BIRD_FRAME_COUNT = 4;
    private static final int STATUS_READY = 0;
    private static final int STATUS_PLAYING = 1;
    private static final int STATUS_OVER = 2;
    private static final int EVENT_START = 1 << 0;
    private static final int EVENT_FLAP = 1 << 1;
    private static final int EVENT_SCORE = 1 << 2;
    private static final int EVENT_HIT = 1 << 3;

    private static final float FLAP_VOLUME = 0.20f;
    private static final float SCORE_VOLUME = 0.44f;
    private static final float HIT_VOLUME = 0.52f;
    private static final float START_VOLUME = 0.40f;

    private final Paint pixelPaint = new Paint();
    private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Rect birdSource = new Rect();
    private final Rect backgroundSource = new Rect();
    private final RectF drawTarget = new RectF();
    private final Bitmap background;
    private final Bitmap birdSheet;
    private final Bitmap obstacleCap;
    private final Bitmap obstacleBody;
    private final Bitmap groundSurface;
    private final Bitmap groundFill;
    private final ScoreStore scoreStore;
    private final PerformanceOverlay performanceOverlay;
    private PhotoBackground photoBackground;
    private NativeGame nativeGame;
    private NativeGame.Frame frame;
    private SoundPool soundPool;
    private long previousFrameNanos;
    private double backgroundPhase;
    private float groundOffset;
    private boolean pendingFlap;
    private int flapSound;
    private int scoreSound;
    private int hitSound;
    private int startSound;

    GameView(Context context) {
        super(context);
        Resources resources = getResources();
        background = decodeBitmap(resources, R.drawable.game_background);
        birdSheet = decodeBitmap(resources, R.drawable.bird_flap_sheet);
        obstacleCap = decodeBitmap(resources, R.drawable.obstacle_cap);
        obstacleBody = decodeBitmap(resources, R.drawable.obstacle_body);
        groundSurface = decodeBitmap(resources, R.drawable.ground_surface);
        groundFill = decodeBitmap(resources, R.drawable.ground_fill);
        scoreStore = new ScoreStore(context);
        performanceOverlay = new PerformanceOverlay(context);
        photoBackground = new PhotoBackground(context, this);
        pixelPaint.setAntiAlias(false);
        pixelPaint.setFilterBitmap(false);
        setKeepScreenOn(true);
        setFocusable(true);
        setContentDescription("Tap to flap");
    }

    @Override
    protected void onSizeChanged(int width, int height, int oldWidth, int oldHeight) {
        super.onSizeChanged(width, height, oldWidth, oldHeight);
        if (nativeGame == null) {
            nativeGame = new NativeGame(width, height);
        } else {
            nativeGame.resize(width, height);
        }
        frame = nativeGame.step(0.0f, false);
        invalidate();
    }

    @Override
    protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        previousFrameNanos = 0;
        initializeAudio();
        if (nativeGame == null && getWidth() > 0 && getHeight() > 0) {
            nativeGame = new NativeGame(getWidth(), getHeight());
            frame = nativeGame.step(0.0f, false);
        }
        postOnAnimation(this::advanceFrame);
    }

    @Override
    protected void onDetachedFromWindow() {
        super.onDetachedFromWindow();
        if (nativeGame != null) {
            nativeGame.close();
            nativeGame = null;
        }
        if (soundPool != null) {
            soundPool.release();
            soundPool = null;
        }
        if (photoBackground != null) {
            photoBackground.close();
            photoBackground = null;
        }
    }

    @Override
    public boolean onTouchEvent(MotionEvent event) {
        if (performanceOverlay.onTouch(event)) {
            announceForAccessibility(
                    performanceOverlay.isExpanded()
                            ? "Performance diagnostics expanded"
                            : "Performance diagnostics collapsed");
            performClick();
            invalidate();
            return true;
        }
        if (event.getAction() == MotionEvent.ACTION_DOWN) {
            pendingFlap = true;
            performClick();
            return true;
        }
        return super.onTouchEvent(event);
    }

    @Override
    public boolean performClick() {
        super.performClick();
        return true;
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        int width = getWidth();
        int height = getHeight();

        NativeGame.Frame current = frame;
        if (current == null) {
            canvas.drawColor(Color.rgb(210, 232, 229));
            return;
        }

        drawBackground(canvas, width, current.groundY());
        drawCloudOverlay(canvas, width, current.groundY());
        drawPipes(canvas, current);
        drawGround(canvas, width, height, current.groundY());
        drawBird(canvas, current);

        textPaint.setColor(Color.WHITE);
        textPaint.setTextAlign(Paint.Align.CENTER);
        textPaint.setTextSize(width * 0.09f);
        textPaint.setShadowLayer(3.0f, 0.0f, 2.0f, Color.rgb(38, 60, 67));
        canvas.drawText(
                Integer.toString(current.score()),
                width * 0.5f,
                height * 0.1f,
                textPaint);

        if (current.status() == STATUS_READY || current.status() == STATUS_OVER) {
            String message =
                    current.status() == STATUS_OVER
                            ? "Game over - tap to retry"
                            : "Tap to flap";
            RectF panel =
                    current.status() == STATUS_OVER
                            ? new RectF(
                                    width * 0.09f,
                                    height * 0.37f,
                                    width * 0.91f,
                                    height * 0.68f)
                            : new RectF(
                                    width * 0.12f,
                                    height * 0.4f,
                                    width * 0.88f,
                                    height * 0.49f);
            textPaint.setColor(Color.argb(205, 255, 255, 255));
            canvas.drawRoundRect(panel, 20.0f, 20.0f, textPaint);
            textPaint.setColor(Color.rgb(38, 60, 67));
            textPaint.clearShadowLayer();
            textPaint.setTextSize(width * 0.05f);
            float titleY =
                    current.status() == STATUS_OVER
                            ? height * 0.43f
                            : height * 0.46f;
            canvas.drawText(message, width * 0.5f, titleY, textPaint);
            if (current.status() == STATUS_OVER) {
                drawLeaderboard(canvas, width, height);
            }
        }
        textPaint.clearShadowLayer();
        drawPhotoStatus(canvas, width, current.groundY());
        performanceOverlay.draw(canvas);
    }

    private void advanceFrame() {
        long now = System.nanoTime();
        float elapsedSeconds =
                previousFrameNanos == 0
                        ? 0.0f
                        : Math.min(
                                (now - previousFrameNanos) / 1_000_000_000.0f,
                                0.1f);
        previousFrameNanos = now;

        if (nativeGame != null) {
            performanceOverlay.onFrame();
            frame = nativeGame.step(elapsedSeconds, pendingFlap);
            pendingFlap = false;
            if (frame.status() == STATUS_PLAYING) {
                groundOffset +=
                        elapsedSeconds * Math.max(40.0f, getWidth() * 0.09f);
                backgroundPhase += elapsedSeconds * 0.12;
                if (photoBackground != null) {
                    photoBackground.update(elapsedSeconds, true, getWidth());
                }
            } else if (photoBackground != null) {
                photoBackground.update(elapsedSeconds, false, getWidth());
            }

            if (frame.hasEvent(EVENT_START)) {
                playSound(startSound, START_VOLUME);
            } else if (frame.hasEvent(EVENT_FLAP)) {
                playSound(flapSound, FLAP_VOLUME);
            }
            if (frame.hasEvent(EVENT_SCORE)) {
                playSound(scoreSound, SCORE_VOLUME);
                announceForAccessibility("Score " + frame.score());
            }
            if (frame.hasEvent(EVENT_HIT)) {
                scoreStore.record(frame.score());
                playSound(hitSound, HIT_VOLUME);
                announceForAccessibility("Game over. Score " + frame.score());
            }
            invalidate();
        }

        if (isAttachedToWindow()) {
            postOnAnimation(this::advanceFrame);
        }
    }

    void setPhotoAccessGranted(boolean granted) {
        if (photoBackground != null) {
            photoBackground.setEnabled(granted);
            invalidate();
        }
    }

    @Override
    public void onPhotoStateChanged() {
        postInvalidate();
    }

    private static Bitmap decodeBitmap(Resources resources, int resourceId) {
        Bitmap bitmap = BitmapFactory.decodeResource(resources, resourceId);
        if (bitmap == null) {
            throw new IllegalStateException("Unable to decode bitmap " + resourceId);
        }
        return bitmap;
    }

    private void initializeAudio() {
        if (soundPool != null) {
            return;
        }
        AudioAttributes attributes =
                new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build();
        soundPool =
                new SoundPool.Builder()
                        .setMaxStreams(3)
                        .setAudioAttributes(attributes)
                        .build();
        flapSound = soundPool.load(getContext(), R.raw.flap, 1);
        scoreSound = soundPool.load(getContext(), R.raw.score, 1);
        hitSound = soundPool.load(getContext(), R.raw.hit, 1);
        startSound = soundPool.load(getContext(), R.raw.start, 1);
    }

    private void playSound(int soundId, float volume) {
        if (soundPool != null && soundId != 0) {
            soundPool.play(soundId, volume, volume, 1, 0, 1.0f);
        }
    }

    private void drawBackground(Canvas canvas, int width, float groundY) {
        if (photoBackground != null) {
            PhotoBackground.Status status = photoBackground.status();
            if (status == PhotoBackground.Status.READY) {
                photoBackground.draw(canvas, width, groundY);
                return;
            }
        }
        float scale =
                Math.max(
                        width / (float)background.getWidth(),
                        groundY / background.getHeight());
        int sourceWidth = Math.min(background.getWidth(), Math.round(width / scale));
        int sourceHeight =
                Math.min(background.getHeight(), Math.round(groundY / scale));
        int horizontalRange = background.getWidth() - sourceWidth;
        int sourceX =
                (int)Math.round(
                        horizontalRange * (0.5 + 0.5 * Math.sin(backgroundPhase)));
        int sourceY = (background.getHeight() - sourceHeight) / 2;
        backgroundSource.set(
                sourceX,
                sourceY,
                sourceX + sourceWidth,
                sourceY + sourceHeight);
        drawTarget.set(0.0f, 0.0f, width, groundY);
        canvas.drawBitmap(background, backgroundSource, drawTarget, pixelPaint);
    }

    private void drawCloudOverlay(Canvas canvas, int width, float groundY) {
        if (photoBackground == null || photoBackground.status() != PhotoBackground.Status.READY) {
            return;
        }
        Paint cloudPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        cloudPaint.setColor(Color.argb(34, 255, 255, 255));
        float travel = width * 1.4f;
        float drift = (float)((backgroundPhase * width * 0.04f) % travel);
        float firstX = width * 0.08f - drift;
        float secondX = width * 0.62f - drift;
        if (firstX + width * 0.25f < 0.0f) {
            firstX += travel;
        }
        if (secondX + width * 0.18f < 0.0f) {
            secondX += travel;
        }
        drawCloud(canvas, cloudPaint, firstX, groundY * 0.14f, width * 0.25f);
        drawCloud(canvas, cloudPaint, secondX, groundY * 0.23f, width * 0.18f);
    }

    private static void drawCloud(
            Canvas canvas,
            Paint paint,
            float left,
            float top,
            float width) {
        float height = width * 0.26f;
        canvas.drawRoundRect(left, top + height * 0.35f, left + width, top + height, height, height, paint);
        canvas.drawOval(left + width * 0.14f, top, left + width * 0.48f, top + height, paint);
        canvas.drawOval(left + width * 0.36f, top - height * 0.15f, left + width * 0.72f, top + height, paint);
        canvas.drawOval(left + width * 0.58f, top + height * 0.18f, left + width * 0.9f, top + height, paint);
    }

    private void drawLeaderboard(Canvas canvas, int width, int height) {
        textPaint.setTextAlign(Paint.Align.CENTER);
        textPaint.setColor(Color.rgb(38, 60, 67));
        textPaint.setTextSize(width * 0.032f);
        canvas.drawText("BEST RUNS", width * 0.5f, height * 0.49f, textPaint);
        int rank = 0;
        for (int score : scoreStore.scores()) {
            rank++;
            canvas.drawText(
                    ScoreStore.leaderboardLine(rank, score),
                    width * 0.5f,
                    height * (0.525f + (rank - 1) * 0.025f),
                    textPaint);
        }
        if (rank == 0) {
            canvas.drawText("No completed runs yet", width * 0.5f, height * 0.54f, textPaint);
        }
    }

    private void drawPhotoStatus(Canvas canvas, int width, float groundY) {
        if (photoBackground == null) {
            return;
        }
        String message = switch (photoBackground.status()) {
            case LOADING -> "Loading Camera photos...";
            case EMPTY -> "No Camera photos found";
            case UNAVAILABLE -> "Camera photos unavailable";
            default -> "";
        };
        if (message.isEmpty()) {
            return;
        }
        textPaint.setTextAlign(Paint.Align.CENTER);
        textPaint.setTextSize(width * 0.025f);
        textPaint.setColor(Color.argb(205, 38, 60, 67));
        canvas.drawRoundRect(
                width * 0.25f,
                groundY - width * 0.08f,
                width * 0.75f,
                groundY - width * 0.025f,
                width * 0.025f,
                width * 0.025f,
                textPaint);
        textPaint.setColor(Color.WHITE);
        canvas.drawText(
                message,
                width * 0.5f,
                groundY - width * 0.043f,
                textPaint);
    }

    private void drawPipes(Canvas canvas, NativeGame.Frame current) {
        float pipeX = current.pipeX();
        float pipeWidth = current.pipeWidth();
        float gapTop = current.pipeGapY() - current.pipeGapHeight() * 0.5f;
        float gapBottom = current.pipeGapY() + current.pipeGapHeight() * 0.5f;
        float capHeight = pipeWidth * obstacleCap.getHeight() / obstacleCap.getWidth();
        float bodyWidth = pipeWidth * 0.8f;
        float bodyX = pipeX + (pipeWidth - bodyWidth) * 0.5f;
        float bodyHeight = bodyWidth * obstacleBody.getHeight() / obstacleBody.getWidth();

        float topCapY = gapTop - capHeight;
        for (float y = topCapY - bodyHeight; y > -bodyHeight; y -= bodyHeight) {
            drawTile(canvas, obstacleBody, bodyX, y, bodyWidth, bodyHeight);
        }
        drawTile(canvas, obstacleCap, pipeX, topCapY, pipeWidth, capHeight);

        drawTile(canvas, obstacleCap, pipeX, gapBottom, pipeWidth, capHeight);
        for (float y = gapBottom + capHeight; y < current.groundY(); y += bodyHeight) {
            float remaining = Math.min(bodyHeight, current.groundY() - y);
            drawTile(canvas, obstacleBody, bodyX, y, bodyWidth, remaining);
        }
    }

    private void drawGround(
            Canvas canvas,
            int width,
            int height,
            float groundY) {
        float tileSize = Math.max(32.0f, width / 22.5f);
        float offset = (groundOffset % tileSize + tileSize) % tileSize;
        for (float x = -tileSize - offset; x < width; x += tileSize) {
            drawTile(canvas, groundSurface, x, groundY, tileSize, tileSize);
            for (float y = groundY + tileSize; y < height; y += tileSize) {
                drawTile(canvas, groundFill, x, y, tileSize, tileSize);
            }
        }
    }

    private void drawBird(Canvas canvas, NativeGame.Frame current) {
        int frameIndex = current.birdFrame();
        frameIndex = Math.min(frameIndex, BIRD_FRAME_COUNT - 1);
        birdSource.set(
                frameIndex * BIRD_FRAME_SIZE,
                0,
                frameIndex * BIRD_FRAME_SIZE + BIRD_FRAME_SIZE,
                BIRD_FRAME_SIZE);
        float frameSize = current.birdRadius() * 2.4f;
        drawTarget.set(
                current.birdX() - frameSize * 0.5f,
                current.birdY() - frameSize * 0.5f,
                current.birdX() + frameSize * 0.5f,
                current.birdY() + frameSize * 0.5f);
        canvas.drawBitmap(birdSheet, birdSource, drawTarget, pixelPaint);
    }

    private void drawTile(
            Canvas canvas,
            Bitmap tile,
            float x,
            float y,
            float width,
            float height) {
        if (height <= 0.0f || width <= 0.0f) {
            return;
        }
        drawTarget.set(x, y, x + width, y + height);
        canvas.drawBitmap(tile, null, drawTarget, pixelPaint);
    }
}
