package cn.qingheng.health.store;

import android.content.SharedPreferences;
import cn.qingheng.health.AdviceText;
import cn.qingheng.health.PublicError;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Shared advice-history writer for manual in-app advice (coexists with scheduled push slots).
 */
public final class AdviceHistoryStore {
    private static final int CAP = 60;

    private AdviceHistoryStore() { }

    public static void saveManual(SharedPreferences prefs, String day, JSONArray messages, String source) throws Exception {
        if (prefs == null || messages == null || messages.length() == 0) return;
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < messages.length(); i++) {
            String line = messages.optString(i, "").trim();
            if (line.isEmpty()) continue;
            if (sb.length() > 0) sb.append("\n");
            sb.append(line);
        }
        if (sb.length() == 0) return;
        JSONArray history = new JSONArray();
        try {
            String saved = prefs.getString("adviceHistory", "");
            if (!saved.isEmpty()) history = new JSONArray(saved);
        } catch (Exception ignored) { history = new JSONArray(); }
        String id = day + "-manual";
        AdviceText.Presentation shown = AdviceText.presentation(sb.toString());
        JSONArray presentationActions = new JSONArray();
        for (String action : shown.actions) presentationActions.put(action);
        JSONObject presentation = new JSONObject().put("version", 1)
                .put("verdict", shown.verdict).put("actions", presentationActions);
        JSONObject record = new JSONObject()
                .put("id", id).put("date", day).put("slot", "manual")
                .put("createdAt", System.currentTimeMillis()).put("source", source).put("message", sb.toString())
                .put("presentation", presentation);
        JSONArray next = new JSONArray();
        boolean replaced = false;
        for (int i = 0; i < history.length(); i++) {
            JSONObject old = history.optJSONObject(i);
            if (old == null) continue;
            if (id.equals(old.optString("id"))) { next.put(record); replaced = true; } else { next.put(old); }
        }
        if (!replaced) next.put(record);
        int start = Math.max(0, next.length() - CAP);
        JSONArray capped = new JSONArray();
        for (int i = start; i < next.length(); i++) capped.put(next.get(i));
        if (!prefs.edit().putString("adviceHistory", capped.toString()).commit()) {
            throw new PublicError("建议未能保存到本机，请重试。");
        }
    }
}
