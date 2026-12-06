package com.dzharii.flappyc;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.os.Debug;
import android.os.Process;
import android.view.MotionEvent;

import java.util.Locale;

final class PerformanceOverlay {
    private static final String PREFERENCES = "performance_overlay";
    private static final String EXPANDED = "expanded";
    private static final int SAMPLE_COUNT = 48;
    private static final long SAMPLE_INTERVAL_NANOS = 500_000_000L;

    private final SharedPreferences preferences;
    private final float density;
    private final Paint panelPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint borderPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint fpsChartPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint cpuChartPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint memoryChartPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path chartPath = new Path();
    private final RectF panelRect = new RectF();
    private final RectF toggleRect = new RectF();
    private final float[] fpsSamples = new float[SAMPLE_COUNT];
    private final float[] cpuSamples = new float[SAMPLE_COUNT];
    private final float[] memorySamples = new float[SAMPLE_COUNT];
    private final int processorCount;
    private long sampleStartNanos;
    private long lastCpuTimeMillis;
    private int frameCount;
    private int sampleSize;
    private int sampleIndex;
    private float fps;
    private float cpuPercent;
    private float memoryMb;
    private boolean expanded;

    PerformanceOverlay(Context context) {
        density = context.getResources().getDisplayMetrics().density;
        preferences =
                context.getApplicationContext()
                        .getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
        expanded = preferences.getBoolean(EXPANDED, true);
        processorCount = Math.max(1, Runtime.getRuntime().availableProcessors());

        panelPaint.setColor(Color.argb(205, 7, 18, 20));
        panelPaint.setStyle(Paint.Style.FILL);
        borderPaint.setColor(Color.argb(180, 70, 255, 128));
        borderPaint.setStyle(Paint.Style.STROKE);
        borderPaint.setStrokeWidth(dp(1.0f));

        textPaint.setTypeface(Typeface.MONOSPACE);
        textPaint.setColor(Color.rgb(91, 255, 144));
        textPaint.setShadowLayer(dp(1.0f), 0.0f, 0.0f, Color.rgb(8, 70, 34));
        textPaint.setTextSize(dp(10.0f));

        fpsChartPaint.set(textPaint);
        fpsChartPaint.setColor(Color.rgb(91, 255, 144));
        fpsChartPaint.setStyle(Paint.Style.STROKE);
        fpsChartPaint.setStrokeWidth(dp(1.0f));
        cpuChartPaint.set(fpsChartPaint);
        cpuChartPaint.setColor(Color.rgb(97, 224, 255));
        memoryChartPaint.set(fpsChartPaint);
        memoryChartPaint.setColor(Color.rgb(255, 205, 92));
    }

    void onFrame() {
        long now = System.nanoTime();
        if (sampleStartNanos == 0L) {
            sampleStartNanos = now;
            lastCpuTimeMillis = Process.getElapsedCpuTime();
        }
        frameCount++;
        long elapsedNanos = now - sampleStartNanos;
        if (elapsedNanos < SAMPLE_INTERVAL_NANOS) {
            return;
        }

        fps = (float)(frameCount * 1_000_000_000.0 / elapsedNanos);
        long cpuTimeMillis = Process.getElapsedCpuTime();
        long elapsedMillis = Math.max(1L, elapsedNanos / 1_000_000L);
        float cpuMillis =
                Math.max(0L, cpuTimeMillis - lastCpuTimeMillis)
                        * 100.0f;
        cpuPercent = cpuMillis / elapsedMillis / processorCount;

        Debug.MemoryInfo memoryInfo = new Debug.MemoryInfo();
        Debug.getMemoryInfo(memoryInfo);
        memoryMb = memoryInfo.getTotalPss() / 1024.0f;

        fpsSamples[sampleIndex] = fps;
        cpuSamples[sampleIndex] = cpuPercent;
        memorySamples[sampleIndex] = memoryMb;
        sampleIndex = (sampleIndex + 1) % SAMPLE_COUNT;
        sampleSize = Math.min(sampleSize + 1, SAMPLE_COUNT);

        sampleStartNanos = now;
        lastCpuTimeMillis = cpuTimeMillis;
        frameCount = 0;
    }

    boolean onTouch(MotionEvent event) {
        if (event.getAction() != MotionEvent.ACTION_DOWN) {
            return false;
        }
        RectF active =
                expanded
                        ? toggleRect
                        : panelRect;
        if (!active.contains(event.getX(), event.getY())) {
            return false;
        }
        expanded = !expanded;
        preferences.edit().putBoolean(EXPANDED, expanded).apply();
        return true;
    }

    boolean isExpanded() {
        return expanded;
    }

    void draw(Canvas canvas) {
        float margin = dp(6.0f);
        if (!expanded) {
            panelRect.set(
                    margin,
                    margin,
                    margin + dp(64.0f),
                    margin + dp(27.0f));
            drawPanel(canvas, panelRect);
            textPaint.setTextSize(dp(10.0f));
            canvas.drawText(
                    "PERF +",
                    panelRect.left + dp(8.0f),
                    panelRect.top + dp(18.0f),
                    textPaint);
            return;
        }

        float panelWidth = Math.min(dp(176.0f), canvas.getWidth() - margin * 2.0f);
        panelRect.set(
                margin,
                margin,
                margin + panelWidth,
                margin + dp(106.0f));
        drawPanel(canvas, panelRect);

        toggleRect.set(
                panelRect.right - dp(48.0f),
                panelRect.top + dp(3.0f),
                panelRect.right - dp(3.0f),
                panelRect.top + dp(23.0f));
        borderPaint.setColor(Color.argb(120, 91, 255, 144));
        canvas.drawRoundRect(toggleRect, dp(4.0f), dp(4.0f), borderPaint);

        textPaint.setTextSize(dp(9.0f));
        canvas.drawText(
                "PERF / LIVE",
                panelRect.left + dp(7.0f),
                panelRect.top + dp(16.0f),
                textPaint);
        canvas.drawText(
                "HIDE",
                toggleRect.left + dp(7.0f),
                toggleRect.top + dp(14.0f),
                textPaint);

        drawMetricRow(
                canvas,
                1,
                String.format(Locale.US, "FPS %.1f", fps),
                fpsSamples,
                120.0f,
                fpsChartPaint);
        drawMetricRow(
                canvas,
                2,
                String.format(Locale.US, "CPU %.1f%%", cpuPercent),
                cpuSamples,
                100.0f,
                cpuChartPaint);
        drawMetricRow(
                canvas,
                3,
                String.format(Locale.US, "RAM %.1f MB", memoryMb),
                memorySamples,
                0.0f,
                memoryChartPaint);
    }

    private void drawPanel(Canvas canvas, RectF rect) {
        borderPaint.setColor(Color.argb(180, 70, 255, 128));
        canvas.drawRoundRect(rect, dp(5.0f), dp(5.0f), panelPaint);
        canvas.drawRoundRect(rect, dp(5.0f), dp(5.0f), borderPaint);
    }

    private void drawMetricRow(
            Canvas canvas,
            int row,
            String label,
            float[] samples,
            float fixedMaximum,
            Paint linePaint) {
        float rowTop = panelRect.top + dp(24.0f) + (row - 1) * dp(24.0f);
        textPaint.setTextSize(dp(10.0f));
        canvas.drawText(
                label,
                panelRect.left + dp(7.0f),
                rowTop + dp(15.0f),
                textPaint);

        float chartLeft = panelRect.right - dp(64.0f);
        float chartRight = panelRect.right - dp(6.0f);
        float chartTop = rowTop + dp(4.0f);
        float chartBottom = rowTop + dp(19.0f);
        float maximum = fixedMaximum;
        if (maximum <= 0.0f) {
            maximum = 1.0f;
            for (float value : samples) {
                maximum = Math.max(maximum, value);
            }
        }
        drawSeries(
                canvas,
                samples,
                chartLeft,
                chartTop,
                chartRight,
                chartBottom,
                maximum,
                linePaint);
    }

    private void drawSeries(
            Canvas canvas,
            float[] samples,
            float left,
            float top,
            float right,
            float bottom,
            float maximum,
            Paint paint) {
        if (sampleSize < 2) {
            return;
        }
        chartPath.reset();
        int start = (sampleIndex - sampleSize + SAMPLE_COUNT) % SAMPLE_COUNT;
        for (int point = 0; point < sampleSize; point++) {
            float value = samples[(start + point) % SAMPLE_COUNT];
            float x = left + (right - left) * point / Math.max(1, sampleSize - 1);
            float y = bottom - (bottom - top) * Math.min(1.0f, value / maximum);
            if (point == 0) {
                chartPath.moveTo(x, y);
            } else {
                chartPath.lineTo(x, y);
            }
        }
        canvas.drawPath(chartPath, paint);
    }

    private float dp(float value) {
        return value * density;
    }
}

