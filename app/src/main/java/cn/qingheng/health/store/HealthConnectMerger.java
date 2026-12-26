package cn.qingheng.health.store;

import org.json.JSONArray;
import org.json.JSONObject;
import java.util.HashMap;
import java.util.Map;

/**
 * Pure JSON merger that folds read-only Health Connect records into the app's habits array while
 * retaining external record keys for idempotent re-syncs.
 */
public final class HealthConnectMerger {
    private HealthConnectMerger() { }

    public static JSONObject apply(JSONObject currentState, JSONArray incoming, int days) throws Exception {
        JSONObject next = new JSONObject(currentState.toString());
        JSONArray habits = next.optJSONArray("habits");
        if (habits == null) habits = new JSONArray();
        JSONArray external = next.optJSONArray("healthConnectRecords");
        if (external == null) external = new JSONArray();
        Map<String, JSONObject> merged = new HashMap<>();
        for (int i = 0; i < external.length(); i++) {
            JSONObject row = external.optJSONObject(i);
            if (row != null) merged.put(externalKey(row), row);
        }
        Map<String, JSONObject> daily = new HashMap<>();
        JSONArray activities = new JSONArray();
        for (int i = 0; i < incoming.length(); i++) {
            JSONObject record = incoming.optJSONObject(i);
            if (record == null) continue;
            merged.put(externalKey(record), record);
            String date = record.optString("date", "");
            if (!date.matches("\\d{4}-\\d{2}-\\d{2}")) continue;
            JSONObject summary = daily.get(date);
            if (summary == null) {
                summary = new JSONObject().put("date", date);
                daily.put(date, summary);
            }
            String type = record.optString("type", "");
            double value = record.optDouble("value", 0);
            if ("steps".equals(type)) summary.put("steps", summary.optDouble("steps", 0) + value);
            else if ("sleep".equals(type)) summary.put("sleepHours", summary.optDouble("sleepHours", 0) + value);
            else if ("activeCalories".equals(type)) summary.put("activeCalories", summary.optDouble("activeCalories", 0) + value);
            else if ("distance".equals(type)) summary.put("distanceMeters", summary.optDouble("distanceMeters", 0) + value);
            else if ("exercise".equals(type)) {
                summary.put("exerciseMinutes", summary.optDouble("exerciseMinutes", 0) + value);
                activities.put(new JSONObject(record.toString()));
            }
        }
        for (JSONObject summary : daily.values()) {
            JSONObject habit = null;
            for (int i = 0; i < habits.length(); i++) {
                JSONObject row = habits.optJSONObject(i);
                if (row != null && summary.optString("date").equals(row.optString("date", row.optString("day", "")))) {
                    habit = row;
                    break;
                }
            }
            if (habit == null) { habit = new JSONObject().put("date", summary.optString("date")); habits.put(habit); }
            if (summary.has("steps")) habit.put("steps", Math.round(summary.optDouble("steps")));
            if (summary.has("sleepHours")) habit.put("sleep", summary.optDouble("sleepHours"));
            if (summary.has("activeCalories")) habit.put("activeCalories", Math.round(summary.optDouble("activeCalories") * 10.0) / 10.0);
            if (summary.has("distanceMeters")) habit.put("distanceMeters", Math.round(summary.optDouble("distanceMeters")));
            if (summary.has("exerciseMinutes")) habit.put("exerciseMinutes", Math.round(summary.optDouble("exerciseMinutes")));
            habit.put("source", "health_connect");
        }
        JSONArray nextExternal = new JSONArray();
        for (JSONObject row : merged.values()) nextExternal.put(row);
        next.put("habits", habits).put("healthConnectRecords", nextExternal).put("activities", activities);
        next.put("healthConnect", new JSONObject()
                .put("source", "health_connect")
                .put("lastSyncAt", System.currentTimeMillis())
                .put("windowDays", days)
                .put("daily", new JSONArray(daily.values()))
                .put("records", nextExternal));
        return next;
    }

    public static String externalKey(JSONObject row) {
        return row.optString("source", "health_connect") + "|" + row.optString("sourceId", "") + "|" + row.optString("type", "");
    }
}
