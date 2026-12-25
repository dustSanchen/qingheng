package cn.qingheng.health.ai;

import cn.qingheng.health.AdviceText;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Arrays;

/**
 * Pure formatting, prompt, and JSON-validation helpers for the daily advice path.
 *
 * Extracted from MainActivity so prompt rules and reply validation live in one testable class
 * independent of Android lifecycle or WebView state.
 */
public final class AdviceHelpers {
    private AdviceHelpers() { }

    public static String preferenceSuffix(JSONObject body) {
        JSONArray prefs = body == null ? null : body.optJSONArray("preferences");
        if (prefs == null || prefs.length() == 0) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < prefs.length() && sb.length() < 700; i++) {
            Object raw = prefs.opt(i);
            String item = raw instanceof JSONObject ? ((JSONObject) raw).optString("text", "").trim() : prefs.optString(i, "").trim();
            if (item.isEmpty()) continue;
            sb.append("\n- ").append(item.length() > 60 ? item.substring(0, 60) : item);
        }
        if (sb.length() == 0) return "";
        return "\n\n用户长期偏好（遵守它们，不要给出冲突建议，也不要复述这份清单）：" + sb;
    }

    /**
     * Validates the optional actionItems array against the already-normalised advice messages.
     * The model may only point at an existing text action and open a local form; it cannot write.
     */
    public static JSONArray actionItemsFromReply(String reply, JSONArray messages) {
        JSONArray out = new JSONArray();
        String text = reply == null ? "" : reply.trim();
        int start = text.indexOf('{'), end = text.lastIndexOf('}');
        if (start < 0 || end <= start) return out;
        try {
            JSONObject obj = new JSONObject(text.substring(start, end + 1));
            JSONArray raw = obj.optJSONArray("actionItems");
            JSONArray rawActions = obj.optJSONArray("actions");
            if (raw == null || rawActions == null) return out;
            String verdict = clipAdvice(obj.optString("verdict", ""), 60);
            int offset = verdict.isEmpty() ? 0 : 1;
            for (int i = 0; i < raw.length() && out.length() < 2; i++) {
                JSONObject item = raw.optJSONObject(i);
                if (item == null) continue;
                int actionIndex = item.optInt("index", -1);
                int messageIndex = actionIndex + offset;
                if (actionIndex < 0 || actionIndex >= rawActions.length() || messageIndex >= messages.length()) continue;
                String type = item.optString("type", "");
                JSONObject clean = new JSONObject();
                if ("record_meal".equals(type)) {
                    JSONObject payload = item.optJSONObject("payload");
                    String slot = payload == null ? "" : payload.optString("slot", "");
                    if (!Arrays.asList("breakfast", "lunch", "dinner", "snack").contains(slot)) continue;
                    clean.put("payload", new JSONObject().put("slot", slot));
                } else if ("record_weight".equals(type) || "record_sleep".equals(type) || "open_training".equals(type)) {
                    clean.put("payload", new JSONObject());
                } else {
                    continue;
                }
                boolean duplicate = false;
                for (int j = 0; j < out.length(); j++) {
                    JSONObject seen = out.optJSONObject(j);
                    if (seen != null && seen.optInt("index", -1) == messageIndex) { duplicate = true; break; }
                }
                if (duplicate) continue;
                clean.put("index", messageIndex).put("type", type);
                out.put(clean);
            }
        } catch (Exception ignored) { }
        return out;
    }

    public static JSONArray messagesFromReply(String reply) {
        JSONArray out = new JSONArray();
        for (String line : AdviceText.messages(reply)) out.put(line);
        return out;
    }

    public static String clipAdvice(String value, int max) {
        String text = String.valueOf(value == null ? "" : value).replaceAll("\\s+", " ").trim()
                .replaceFirst("^(?:[-*•]|\\d+[.、)])\\s*", "");
        return text.length() <= max ? text : text.substring(0, max);
    }

    public static String plainText(JSONArray messages) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < messages.length(); i++) {
            if (out.length() > 0) out.append('\n');
            out.append(messages.optString(i, ""));
        }
        return out.toString();
    }

    public static String systemPrompt() {
        return "按这个顺序判断：先看用户的身材目标与目标区间执行得怎样，再看今天已记录的摄入与区间的关系，最后参考用户长期偏好（不能推荐与偏好冲突的食材）。"
                + "接着输出 2~3 句：第一句必须是明确的评价——达标或接近就写一句肯定（例如「今天做得不错，蛋白只差一点」，不要只写「接近达标」这种中性词），差得多就说清差什么；后面 1~2 句给今天或明天能立刻执行的动作，以动词开头、不超过 40 字。"
                + "如果 body.trainingToday 存在，用其中一句点评或给一条训练建议（练得够不够、强度怎么调、要不要休息），不超过 30 字；没有训练记录时不要硬编训练，也不要因为没记录就下结论。"
                + "建议里不要点名具体食材或量词（不写「鸡胸」「两掌心」），用类别（蛋白质、主食、蔬菜、奶或豆制品）即可。"
                + "不要复述界面上已经显示的热量、蛋白质、脂肪数字——用户正看着；不要两条都说同一件事。"
                + "数据缺失就直说缺什么，不要当成 0；缺数据时不要凭空夸奖。不诊断、不处方、不推荐极端节食或断食。"
                + "只输出这几句，不要开场白、标题、免责声明、编号或 Markdown 列表符号。";
    }

    /** Keep the advice prompt small: only the newest N rows travel. */
    public static JSONArray cappedWindow(JSONArray rows, int limit) throws Exception {
        if (rows == null || rows.length() <= limit) return rows == null ? new JSONArray() : rows;
        JSONArray out = new JSONArray();
        for (int i = 0; i < limit; i++) out.put(rows.get(i));
        return out;
    }
}
