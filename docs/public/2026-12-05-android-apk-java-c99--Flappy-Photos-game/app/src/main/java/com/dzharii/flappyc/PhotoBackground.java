package com.dzharii.flappyc;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.graphics.Paint;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class PhotoBackground implements AutoCloseable {
    enum Status {
        PERMISSION_REQUIRED,
        LOADING,
        READY,
        EMPTY,
        UNAVAILABLE
    }

    interface Listener {
        void onPhotoStateChanged();
    }

    private static final String PREFERENCES = "photo_background";
    private static final String LAST_PHOTO_ID = "last_photo_id";
    private static final float PHOTO_DURATION_SECONDS = 14.0f;
    private static final int MAX_PHOTOS = 2_000;
    private static final int MAX_IMAGE_EDGE = 2_048;

    private final ContentResolver contentResolver;
    private final SharedPreferences preferences;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Listener listener;
    private final Paint imagePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint scrimPaint = new Paint();
    private final List<Long> mediaIds = new ArrayList<>();
    private final Set<Long> failedMediaIds = new HashSet<>();
    private Bitmap current;
    private Bitmap next;
    private Status status = Status.PERMISSION_REQUIRED;
    private int generation;
    private int currentIndex;
    private int nextIndex;
    private float filmOffset;
    private boolean enabled;
    private boolean loadingInitial;
    private boolean loadingNext;

    PhotoBackground(Context context, Listener listener) {
        contentResolver = context.getApplicationContext().getContentResolver();
        preferences =
                context.getApplicationContext()
                        .getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
        this.listener = listener;
        scrimPaint.setColor(Color.argb(58, 13, 27, 31));
    }

    void setEnabled(boolean enabled) {
        if (this.enabled == enabled && status != Status.UNAVAILABLE) {
            return;
        }
        this.enabled = enabled;
        generation++;
        loadingInitial = false;
        loadingNext = false;
        mediaIds.clear();
        failedMediaIds.clear();
        recycle(current);
        recycle(next);
        current = null;
        next = null;
        filmOffset = 0.0f;
        if (enabled) {
            loadInitialAsync();
        } else {
            status = Status.PERMISSION_REQUIRED;
            notifyListener();
        }
    }

    Status status() {
        return status;
    }

    int photoCount() {
        return mediaIds.size();
    }

    void update(float elapsed, boolean playing, float viewportWidth) {
        if (!playing || status != Status.READY || current == null) {
            return;
        }

        if (next == null && !loadingNext && mediaIds.size() > 1) {
            loadNextAsync();
        }

        if (next == null && mediaIds.size() > 1) {
            return;
        }

        filmOffset += viewportWidth / PHOTO_DURATION_SECONDS * elapsed;
        if (filmOffset < viewportWidth) {
            return;
        }

        if (mediaIds.size() == 1) {
            filmOffset -= viewportWidth;
            remember(currentIndex);
            return;
        }

        recycle(current);
        current = next;
        next = null;
        currentIndex = nextIndex;
        filmOffset -= viewportWidth;
        remember(currentIndex);
        notifyListener();
        loadNextAsync();
    }

    private void drawPhotoPanel(
            Canvas canvas,
            Bitmap bitmap,
            float left,
            float width,
            float height) {
        float scale =
                Math.max(
                        width / bitmap.getWidth(),
                        height / bitmap.getHeight());
        int sourceWidth = Math.min(bitmap.getWidth(), Math.round(width / scale));
        int sourceHeight = Math.min(bitmap.getHeight(), Math.round(height / scale));
        int sourceX = (bitmap.getWidth() - sourceWidth) / 2;
        int sourceY = (bitmap.getHeight() - sourceHeight) / 2;
        canvas.drawBitmap(
                bitmap,
                new android.graphics.Rect(
                        sourceX,
                        sourceY,
                        sourceX + sourceWidth,
                        sourceY + sourceHeight),
                new android.graphics.RectF(left, 0.0f, left + width, height),
                imagePaint);
    }

    void draw(Canvas canvas, float width, float height) {
        if (current == null) {
            return;
        }

        float left = -filmOffset;
        drawPhotoPanel(canvas, current, left, width, height);
        if (mediaIds.size() == 1) {
            drawPhotoPanel(canvas, current, left + width, width, height);
        } else if (next != null) {
            drawPhotoPanel(canvas, next, left + width, width, height);
        } else {
            drawPhotoPanel(canvas, current, left + width, width, height);
        }
        canvas.drawRect(0.0f, 0.0f, width, height, scrimPaint);
    }

    @Override
    public void close() {
        generation++;
        executor.shutdownNow();
        handler.removeCallbacksAndMessages(null);
        recycle(current);
        recycle(next);
        current = null;
        next = null;
    }

    private void loadInitialAsync() {
        if (loadingInitial || !enabled) {
            return;
        }
        loadingInitial = true;
        status = Status.LOADING;
        notifyListener();
        int expectedGeneration = generation;
        executor.execute(
                () -> {
                    try {
                        List<Long> ids = queryCameraPhotos();
                        if (ids.isEmpty()) {
                            postStatus(expectedGeneration, Status.EMPTY);
                            return;
                        }
                        int startIndex = chooseStartIndex(ids);
                        Bitmap bitmap = null;
                        int loadedIndex = -1;
                        List<Long> initialFailures = new ArrayList<>();
                        for (int offset = 0; offset < ids.size(); offset++) {
                            int candidateIndex = (startIndex + offset) % ids.size();
                            try {
                                bitmap = decode(ids.get(candidateIndex));
                                loadedIndex = candidateIndex;
                                break;
                            } catch (SecurityException exception) {
                                throw exception;
                            } catch (RuntimeException exception) {
                                initialFailures.add(ids.get(candidateIndex));
                            }
                        }
                        if (bitmap == null || loadedIndex < 0) {
                            postStatus(expectedGeneration, Status.UNAVAILABLE);
                            return;
                        }
                        int finalLoadedIndex = loadedIndex;
                        Bitmap loadedBitmap = bitmap;
                        handler.post(
                                () -> {
                                    if (expectedGeneration != generation || !enabled) {
                                        recycle(loadedBitmap);
                                        return;
                                    }
                                    loadingInitial = false;
                                    mediaIds.clear();
                                    mediaIds.addAll(ids);
                                    failedMediaIds.addAll(initialFailures);
                                    currentIndex = finalLoadedIndex;
                                    current = loadedBitmap;
                                    status = Status.READY;
                                    remember(finalLoadedIndex);
                                    notifyListener();
                                    loadNextAsync();
                                });
                    } catch (SecurityException exception) {
                        postStatus(expectedGeneration, Status.PERMISSION_REQUIRED);
                    } catch (RuntimeException exception) {
                        postStatus(expectedGeneration, Status.UNAVAILABLE);
                    }
                });
    }

    private void loadNextAsync() {
        if (
                !enabled
                        || mediaIds.isEmpty()
                        || current == null
                        || loadingNext
                        || next != null
        ) {
            return;
        }
        nextIndex = findNextIndex();
        if (nextIndex < 0) {
            return;
        }
        loadingNext = true;
        long mediaId = mediaIds.get(nextIndex);
        int expectedGeneration = generation;
        executor.execute(
                () -> {
                    try {
                        Bitmap bitmap = decode(mediaId);
                        handler.post(
                                () -> {
                                    if (expectedGeneration != generation || !enabled) {
                                        recycle(bitmap);
                                        return;
                                    }
                                    loadingNext = false;
                                    next = bitmap;
                                });
                    } catch (SecurityException exception) {
                        postStatus(expectedGeneration, Status.PERMISSION_REQUIRED);
                    } catch (RuntimeException exception) {
                        handler.post(
                                () -> {
                                    if (expectedGeneration == generation) {
                                        failedMediaIds.add(mediaId);
                                        loadingNext = false;
                                        notifyListener();
                                    }
                                });
                    }
                });
    }

    private List<Long> queryCameraPhotos() {
        List<Long> ids = new ArrayList<>();
        String[] projection = {MediaStore.Images.Media._ID};
        String selection = MediaStore.Images.Media.RELATIVE_PATH + " = ?";
        String[] selectionArgs = {"DCIM/Camera/"};
        String sortOrder =
                MediaStore.Images.Media.DATE_TAKEN
                        + " DESC, "
                        + MediaStore.Images.Media.DATE_ADDED
                        + " DESC, "
                        + MediaStore.Images.Media._ID
                        + " DESC";
        try (
                Cursor cursor =
                        contentResolver.query(
                                MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                                projection,
                                selection,
                                selectionArgs,
                                sortOrder)
        ) {
            if (cursor == null) {
                return Collections.emptyList();
            }
            int idColumn = cursor.getColumnIndexOrThrow(MediaStore.Images.Media._ID);
            while (cursor.moveToNext() && ids.size() < MAX_PHOTOS) {
                ids.add(cursor.getLong(idColumn));
            }
        }
        return ids;
    }

    private Bitmap decode(long mediaId) {
        Uri uri =
                ContentUris.withAppendedId(
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                        mediaId);
        ImageDecoder.Source source = ImageDecoder.createSource(contentResolver, uri);
        try {
            return ImageDecoder.decodeBitmap(
                    source,
                    (decoder, info, sourceUri) -> {
                        decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                        int largestEdge =
                                Math.max(info.getSize().getWidth(), info.getSize().getHeight());
                        int sampleSize = 1;
                        while (largestEdge / sampleSize > MAX_IMAGE_EDGE) {
                            sampleSize *= 2;
                        }
                        decoder.setTargetSampleSize(sampleSize);
                    });
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to decode Camera photo", exception);
        }
    }

    private int chooseStartIndex(List<Long> ids) {
        long previousId = preferences.getLong(LAST_PHOTO_ID, -1L);
        if (previousId < 0L) {
            return 0;
        }

        int previousIndex = ids.indexOf(previousId);
        return previousIndex < 0 ? 0 : (previousIndex + 1) % ids.size();
    }

    private int findNextIndex() {
        for (int offset = 1; offset <= mediaIds.size(); offset++) {
            int candidate = (currentIndex + offset) % mediaIds.size();
            if (!failedMediaIds.contains(mediaIds.get(candidate))) {
                return candidate;
            }
        }
        return -1;
    }

    private void remember(int index) {
        if (index >= 0 && index < mediaIds.size()) {
            preferences.edit().putLong(LAST_PHOTO_ID, mediaIds.get(index)).apply();
        }
    }

    private void postStatus(int expectedGeneration, Status newStatus) {
        handler.post(
                () -> {
                    if (expectedGeneration != generation || !enabled) {
                        return;
                    }
                    loadingInitial = false;
                    loadingNext = false;
                    status = newStatus;
                    notifyListener();
                });
    }

    private void notifyListener() {
        if (listener != null) {
            listener.onPhotoStateChanged();
        }
    }

    private static void recycle(Bitmap bitmap) {
        if (
                bitmap != null
                        && !bitmap.isRecycled()
                        && !bitmap.getConfig().equals(Bitmap.Config.HARDWARE)
        ) {
            bitmap.recycle();
        }
    }

}

