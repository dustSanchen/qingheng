package cn.qingheng.health.ai;

import cn.qingheng.health.ChatCompletion;
import cn.qingheng.health.WebSearch;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.HashSet;
import java.util.Set;

/**
 * Search-query heuristics and multi-query URL deduplication for web-augmented AI chat answers.
 */
public final class WebSearchHelper {
    private WebSearchHelper() { }

    public static boolean isSingleQueryCandidate(String text) {
        String question = text == null ? "" : text.trim();
        if (question.isEmpty() || question.length() > 14) return false;
        for (String word : new String[]{"吗", "多少", "怎么", "如何", "为什么", "要不要", "请问", "帮我", "该"}) {
            if (question.contains(word)) return false;
        }
        return true;
    }

    public static JSONObject searchAll(JSONArray queries) throws Exception {
        JSONArray merged = new JSONArray();
        JSONArray tried = new JSONArray();
        Set<String> seen = new HashSet<>();
        String via = "";
        boolean connected = false;
        for (int i = 0; i < queries.length() && i < 3; i++) {
            String q = queries.optString(i, "").trim();
            if (q.isEmpty()) continue;
            JSONObject one = WebSearch.search(q);
            JSONArray rows = one.optJSONArray("results");
            if (one.optBoolean("connected") && rows != null && rows.length() > 0) {
                connected = true;
                if (via.isEmpty()) via = one.optString("via", "");
            }
            JSONArray steps = one.optJSONArray("tried");
            if (steps != null) for (int s = 0; s < steps.length(); s++) tried.put(steps.get(s));
            if (rows == null) continue;
            for (int r = 0; r < rows.length(); r++) {
                JSONObject row = rows.optJSONObject(r);
                if (row == null) continue;
                String url = ChatCompletion.text(row, "url");
                if (url.isEmpty() || !seen.add(url)) continue;
                merged.put(row);
            }
        }
        return new JSONObject().put("connected", connected).put("via", via).put("results", merged).put("tried", tried);
    }
}
