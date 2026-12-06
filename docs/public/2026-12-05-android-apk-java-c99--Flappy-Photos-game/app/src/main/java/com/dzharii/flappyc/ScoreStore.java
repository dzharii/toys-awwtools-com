package com.dzharii.flappyc;

import android.content.Context;
import android.content.SharedPreferences;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

final class ScoreStore {
    private static final String PREFERENCES = "scoreboard";
    private static final String SCORES = "scores";
    private static final int MAX_SCORES = 5;

    private final SharedPreferences preferences;

    ScoreStore(Context context) {
        preferences =
                context.getApplicationContext()
                        .getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
    }

    void record(int score) {
        if (score <= 0) {
            return;
        }
        List<Integer> scores = scores();
        scores.add(score);
        scores.sort(Collections.reverseOrder());
        while (scores.size() > MAX_SCORES) {
            scores.remove(scores.size() - 1);
        }
        StringBuilder serialized = new StringBuilder();
        for (int value : scores) {
            if (serialized.length() > 0) {
                serialized.append(',');
            }
            serialized.append(value);
        }
        preferences.edit().putString(SCORES, serialized.toString()).apply();
    }

    List<Integer> scores() {
        String value = preferences.getString(SCORES, "");
        List<Integer> scores = new ArrayList<>();
        if (value.isEmpty()) {
            return scores;
        }
        for (String item : value.split(",")) {
            try {
                scores.add(Integer.parseInt(item.trim()));
            } catch (NumberFormatException ignored) {
                preferences.edit().remove(SCORES).apply();
                return scores();
            }
        }
        scores.sort(Collections.reverseOrder());
        return scores;
    }

    int best() {
        List<Integer> scores = scores();
        return scores.isEmpty() ? 0 : scores.get(0);
    }

    static String leaderboardLine(int rank, int score) {
        return String.format(Locale.US, "%d. %d", rank, score);
    }
}

