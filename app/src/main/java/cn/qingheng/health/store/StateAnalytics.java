package cn.qingheng.health.store;

import org.json.JSONArray;
import org.json.JSONObject;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Pure JSON state analytics used when building AI chat and training contexts:
 * weekly weight means, per-set exercise volume, training log windows, and cooking oil lookup.
 */
public final class StateAnalytics {
    private StateAnalytics() { }

    public static JSONObject weeklyWeightMeans(JSONObject state, String day) throws Exception {
        Map<String, List<Double>> byWeek = new TreeMap<>();
        JSONArray measurements = state == null ? null : state.optJSONArray("measurements");
        if (measurements != null) {
            for (int i = 0; i < measurements.length(); i++) {
                JSONObject row = measurements.optJSONObject(i);
                if (row == null) continue;
                String date = row.optString("date", row.optString("day", ""));
                Double weight = finite(row, "weight");
                if (!validDay(date) || weight == null || date.compareTo(day) > 0) continue;
                String week = LocalDate.parse(date).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).toString();
                byWeek.computeIfAbsent(week, key -> new ArrayList<>()).add(weight);
            }
        }
        JSONObject out = new JSONObject();
        for (Map.Entry<String, List<Double>> entry : byWeek.entrySet()) {
            double sum = 0;
            for (Double value : entry.getValue()) sum += value;
            out.put(entry.getKey(), Math.round(sum / entry.getValue().size() * 10) / 10.0);
        }
        return out;
    }

    /** Training volume (kg): uses per-set setDetails when present, else sets × reps × weight. */
    public static double exerciseVolumeKg(JSONObject item) {
        if (item == null) return 0;
        JSONArray details = item.optJSONArray("setDetails");
        if (details != null && details.length() > 0) {
            double volume = 0;
            for (int i = 0; i < details.length(); i++) {
                JSONObject set = details.optJSONObject(i);
                if (set == null) continue;
                Double reps = finite(set, "reps"), weight = finite(set, "weight");
                if (reps == null || weight == null || weight <= 0) continue;
                volume += reps * weight;
            }
            return volume;
        }
        Double sets = finite(item, "sets"), reps = finite(item, "reps"), weight = finite(item, "weight");
        if (sets == null || reps == null || weight == null || weight <= 0) return 0;
        return sets * reps * weight;
    }

    public static JSONArray trainingLog(JSONObject state, String day, int days) throws Exception {
        JSONArray out = new JSONArray();
        JSONArray habits = state == null ? null : state.optJSONArray("habits");
        if (habits == null) return out;
        String from = LocalDate.parse(day).minusDays(days - 1L).toString();
        for (int i = 0; i < habits.length(); i++) {
            JSONObject row = habits.optJSONObject(i);
            if (row == null) continue;
            String date = row.optString("date", "");
            if (!validDay(date) || date.compareTo(from) < 0 || date.compareTo(day) > 0) continue;
            JSONArray exercises = row.optJSONArray("exercises");
            if (exercises == null || exercises.length() == 0) continue;
            JSONObject entry = new JSONObject().put("date", date).put("template", row.optString("template", ""));
            JSONArray names = new JSONArray();
            double volume = 0;
            boolean anyVolume = false;
            for (int j = 0; j < exercises.length(); j++) {
                JSONObject item = exercises.optJSONObject(j);
                if (item == null) continue;
                String name = item.optString("name", "").trim();
                if (name.isEmpty()) continue;
                names.put(name);
                double kg = exerciseVolumeKg(item);
                if (kg > 0) { volume += kg; anyVolume = true; }
            }
            entry.put("exercises", names);
            if (anyVolume) entry.put("volume", Math.round(volume));
            out.put(entry);
        }
        return out;
    }

    public static JSONObject weeklyVolumeByExercise(JSONObject state, String day) throws Exception {
        Map<String, Map<String, Double>> byExercise = new TreeMap<>();
        JSONArray habits = state == null ? null : state.optJSONArray("habits");
        if (habits == null) return new JSONObject();
        String from = LocalDate.parse(day).minusDays(13).toString();
        for (int i = 0; i < habits.length(); i++) {
            JSONObject row = habits.optJSONObject(i);
            if (row == null) continue;
            String date = row.optString("date", "");
            JSONArray exercises = row.optJSONArray("exercises");
            if (!validDay(date) || exercises == null || date.compareTo(from) < 0 || date.compareTo(day) > 0) continue;
            String week = LocalDate.parse(date).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).toString();
            for (int j = 0; j < exercises.length(); j++) {
                JSONObject item = exercises.optJSONObject(j);
                if (item == null) continue;
                String name = item.optString("name", "").trim();
                if (name.isEmpty()) continue;
                double kg = exerciseVolumeKg(item);
                if (kg <= 0) continue;
                byExercise.computeIfAbsent(name, key -> new TreeMap<>()).merge(week, kg, Double::sum);
            }
        }
        JSONObject out = new JSONObject();
        for (Map.Entry<String, Map<String, Double>> entry : byExercise.entrySet()) {
            JSONObject weeks = new JSONObject();
            for (Map.Entry<String, Double> week : entry.getValue().entrySet()) {
                weeks.put(week.getKey(), Math.round(week.getValue()));
            }
            if (weeks.length() >= 1) out.put(entry.getKey(), weeks);
        }
        return out;
    }

    public static Double oilSpoonsOn(JSONObject state, String day) {
        JSONArray habits = state == null ? null : state.optJSONArray("habits");
        if (habits == null) return null;
        for (int i = 0; i < habits.length(); i++) {
            JSONObject row = habits.optJSONObject(i);
            if (row == null || !day.equals(row.optString("date", ""))) continue;
            Double value = finite(row, "oilSpoons");
            if (value != null) return value;
        }
        return null;
    }

    private static boolean validDay(String value) {
        return value != null && value.matches("\\d{4}-\\d{2}-\\d{2}");
    }

    private static Double finite(JSONObject obj, String key) {
        Object raw = obj.opt(key);
        if (!(raw instanceof Number)) return null;
        double n = ((Number) raw).doubleValue();
        return Double.isNaN(n) || Double.isInfinite(n) ? null : n;
    }
}
