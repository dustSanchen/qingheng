package cn.qingheng.health.export;

import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/**
 * Pure Markdown export over a health-state snapshot. No Android types, no settings or API keys:
 * it only formats records already stored in the JSON state.
 */
public final class MarkdownExporter {
    private MarkdownExporter() {}

    public static JSONObject export(JSONObject root) throws Exception { return markdownPayload(root); }

    // ---- Markdown export -----------------------------------------------------------------------
    // Built only from the stored health state. Settings, provider configuration, API keys and the
    // free-text notes fields of meals are never read here, so nothing credential-shaped can leak.
    
    private static final String DASH = "—";
    private static final String UNSET = "未设置";
    private static final String UNRECORDED = "未记录";
    private static final int MARKDOWN_MEAL_LIMIT = 60;
    private static final int MARKDOWN_HABIT_LIMIT = 30;
    private static final int MARKDOWN_CELL_LIMIT = 160;
    
    /** POST/GET /api/export-markdown: {"filename":"qingheng-<yyyy-MM-dd>.md","markdown":"..."}. */
    
    private static JSONObject markdownPayload(JSONObject root) throws Exception {
        String today = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new java.util.Date());
        return new JSONObject().put("filename", "qingheng-" + today + ".md").put("markdown", buildMarkdown(root, today));
    }
    
    private static String buildMarkdown(JSONObject root, String today) throws Exception {
        JSONObject source = root == null ? new JSONObject() : root;
        JSONObject profile = source.optJSONObject("profile");
        if (profile == null) profile = new JSONObject();
        JSONArray measurements = sortedByDate(source.optJSONArray("measurements"), true);
        StringBuilder md = new StringBuilder(8192);
    
        md.append("# 轻衡个人健康记录\n\n");
        md.append("导出日期：").append(cell(today)).append("\n\n");
    
        md.append("## 个人档案与目标\n\n");
        md.append("- 性别：").append(sexText(profile)).append('\n');
        md.append("- 身高：").append(profileNumber(profile, "height", "cm")).append('\n');
        md.append("- 年龄：").append(profileNumber(profile, "age", "岁")).append('\n');
        md.append("- 目标：").append(goalText(profile)).append('\n');
        md.append("- 每日热量目标：").append(profileNumber(profile, "calorieTarget", "kcal")).append('\n');
        md.append("- 参考热量：").append(profileNumber(profile, "referenceCalories", "kcal")).append('\n');
        md.append("- 蛋白质：").append(rangeText(profile, "proteinMin", "proteinMax", "g")).append('\n');
        md.append("- 脂肪：").append(rangeText(profile, "fatMin", "fatMax", "g")).append("\n\n");
    
        md.append("## 身体成分趋势\n\n");
        md.append("| 日期 | 体重 | 腰围 | 体脂率 | 肌肉量 | 内脏脂肪 | 基础代谢 |\n");
        md.append("| --- | --- | --- | --- | --- | --- | --- |\n");
        for (int i = 0; i < measurements.length(); i++) {
            JSONObject row = measurements.optJSONObject(i);
            if (row == null) continue;
            md.append("| ").append(cell(recordDate(row))).append(" | ").append(mdNumber(row.opt("weight")))
                    .append(" | ").append(mdNumber(row.opt("waist")))
                    .append(" | ").append(mdNumber(row.opt("bodyFat")))
                    .append(" | ").append(mdNumber(row.opt("muscle")))
                    .append(" | ").append(mdNumber(row.opt("visceralFat")))
                    .append(" | ").append(mdNumber(row.opt("bmr"))).append(" |\n");
        }
        if (measurements.length() == 0) md.append("\n暂无身体成分测量记录。\n");
        md.append('\n');
    
        md.append(weightSummary(measurements));
        md.append(dietSection(source.optJSONArray("meals")));
        md.append(habitSection(source.optJSONArray("habits")));
    
        md.append("---\n\n");
        md.append("本文件为你本机保存的个人健康记录导出，仅供个人参考，不构成医疗建议，也不能替代医生的诊断或处方。\n");
        return md.toString();
    }
    
    private static String weightSummary(JSONArray measurements) throws Exception {
        List<JSONObject> weighed = new ArrayList<>();
        for (int i = 0; i < measurements.length(); i++) {
            JSONObject row = measurements.optJSONObject(i);
            if (row == null || mdNumber(row.opt("weight")).equals(DASH)) continue;
            weighed.add(row);
        }
        StringBuilder md = new StringBuilder();
        md.append("## 体重摘要\n\n");
        md.append("- 记录条数：").append(weighed.size()).append(" 条（测量记录共 ").append(measurements.length()).append(" 条）\n");
        if (weighed.isEmpty()) {
            md.append("- 首次 / 最近体重：数据不足\n");
            md.append("- 最低 / 最高：数据不足\n");
            md.append("- 最近 7 次平均：数据不足（少于 2 条体重记录）\n\n");
            return md.toString();
        }
        JSONObject first = weighed.get(0), last = weighed.get(weighed.size() - 1);
        md.append("- 首次体重（").append(cell(recordDate(first))).append("）：").append(mdNumber(first.opt("weight"))).append(" kg\n");
        md.append("- 最近体重（").append(cell(recordDate(last))).append("）：").append(mdNumber(last.opt("weight"))).append(" kg\n");
        double min = Double.POSITIVE_INFINITY, max = Double.NEGATIVE_INFINITY;
        for (JSONObject row : weighed) {
            double value = ((Number) row.opt("weight")).doubleValue();
            min = Math.min(min, value); max = Math.max(max, value);
        }
        md.append("- 最低 / 最高：").append(mdNumber(min)).append(" / ").append(mdNumber(max)).append(" kg\n");
        if (weighed.size() < 2) {
            md.append("- 最近 7 次平均：数据不足（少于 2 条体重记录）\n\n");
            return md.toString();
        }
        int from = Math.max(0, weighed.size() - 7);
        double sum = 0;
        for (int i = from; i < weighed.size(); i++) sum += ((Number) weighed.get(i).opt("weight")).doubleValue();
        md.append("- 最近 7 次平均：").append(mdNumber(sum / (weighed.size() - from))).append(" kg（按日期取最近 ")
                .append(weighed.size() - from).append(" 条）\n\n");
        return md.toString();
    }
    
    private static String dietSection(JSONArray meals) throws Exception {
        JSONArray sorted = sortedByDate(meals, false);
        StringBuilder md = new StringBuilder();
        md.append("## 饮食记录\n\n");
        if (sorted.length() == 0) {
            md.append("暂无饮食记录。\n\n");
            return md.toString();
        }
        int shown = Math.min(sorted.length(), MARKDOWN_MEAL_LIMIT);
        if (sorted.length() > shown) {
            md.append("（共 ").append(sorted.length()).append(" 条餐食记录，以下仅列出最近 ").append(shown).append(" 条。）\n\n");
        }
        String currentDate = null;
        for (int i = 0; i < shown; i++) {
            JSONObject meal = sorted.optJSONObject(i);
            if (meal == null) continue;
            String date = recordDate(meal);
            if (!date.equals(currentDate)) {
                currentDate = date;
                md.append("### ").append(cell(date)).append("\n\n");
            }
            md.append("- ").append(cell(optionalText(meal, "mealType"))).append(" · ")
                    .append(cell(optionalText(meal, "name"))).append(" · ")
                    .append(mdNumber(meal.opt("calories"))).append(" kcal · 蛋白质 ").append(mdNumber(meal.opt("protein")))
                    .append(" g · 脂肪 ").append(mdNumber(meal.opt("fat")))
                    .append(" g · 碳水 ").append(mdNumber(meal.opt("carbs"))).append(" g\n");
            JSONArray items = meal.optJSONArray("items");
            if (items != null) {
                for (int j = 0; j < items.length() && j < 12; j++) {
                    JSONObject item = items.optJSONObject(j);
                    if (item == null) continue;
                    md.append("  - ").append(cell(optionalText(item, "name")))
                            .append("：").append(mdNumber(item.opt("calories"))).append(" kcal\n");
                }
            }
        }
        md.append('\n');
        return md.toString();
    }
    
    private static String habitSection(JSONArray habits) throws Exception {
        JSONArray sorted = sortedByDate(habits, false);
        StringBuilder md = new StringBuilder();
        md.append("## 日常习惯\n\n");
        md.append("| 日期 | 训练 | 步数 | 睡眠 | 饮水 |\n");
        md.append("| --- | --- | --- | --- | --- |\n");
        int shown = Math.min(sorted.length(), MARKDOWN_HABIT_LIMIT);
        for (int i = 0; i < shown; i++) {
            JSONObject habit = sorted.optJSONObject(i);
            if (habit == null) continue;
            md.append("| ").append(cell(recordDate(habit)))
                    .append(" | ").append(cell(trainingText(habit)))
                    .append(" | ").append(habitNumber(habit, "steps", "步"))
                    .append(" | ").append(habitNumber(habit, "sleep", "小时"))
                    .append(" | ").append(habitNumber(habit, "water", "ml")).append(" |\n");
        }
        if (sorted.length() == 0) md.append("\n暂无日常习惯记录。\n");
        else if (sorted.length() > shown) md.append("\n（共 ").append(sorted.length()).append(" 条习惯记录，表中仅列出最近 ").append(shown).append(" 条。）\n");
        md.append('\n');
        return md.toString();
    }
    
    /** Records carrying a usable date first, newest first; undated records sort last. */
    public static JSONArray sortedByDate(JSONArray records, boolean ascending) throws Exception {
        List<JSONObject> list = new ArrayList<>();
        if (records != null) for (int i = 0; i < records.length(); i++) {
            JSONObject record = records.optJSONObject(i);
            if (record != null) list.add(record);
        }
        Collections.sort(list, (a, b) -> {
            String left = sortKey(a), right = sortKey(b);
            return ascending ? left.compareTo(right) : right.compareTo(left);
        });
        JSONArray out = new JSONArray();
        for (JSONObject record : list) out.put(record);
        return out;
    }
    
    private static String sortKey(JSONObject record) {
        String date = recordDate(record);
        return date.isEmpty() ? "9999-99-99" : date;
    }
    
    /** Formats a stored number for Markdown; {@code —} for null, missing or non-finite values. */
    private static String mdNumber(Object raw) {
        if (!(raw instanceof Number)) return DASH;
        double value = ((Number) raw).doubleValue();
        if (!Double.isFinite(value)) return DASH;
        if (value == Math.rint(value) && Math.abs(value) <= 9.0e15) return String.valueOf((long) value);
        return String.valueOf(Math.round(value * 100.0) / 100.0);
    }
    
    /** One Markdown cell/line fragment: flattened and pipe-escaped so tables stay valid. */
    private static String cell(String text) {
        if (text == null) return DASH;
        String flat = text.replace("\r", " ").replace("\n", " ").replace("\t", " ").replace("|", "\\|").trim();
        if (flat.isEmpty()) return DASH;
        return flat.length() > MARKDOWN_CELL_LIMIT ? flat.substring(0, MARKDOWN_CELL_LIMIT) + "…" : flat;
    }
    
    private static String profileNumber(JSONObject profile, String key, String unit) {
        String value = mdNumber(profile.opt(key));
        return DASH.equals(value) ? UNSET : value + " " + unit;
    }
    
    private static String rangeText(JSONObject profile, String minKey, String maxKey, String unit) {
        String min = mdNumber(profile.opt(minKey)), max = mdNumber(profile.opt(maxKey));
        boolean hasMin = !DASH.equals(min), hasMax = !DASH.equals(max);
        if (hasMin && hasMax) return min + "–" + max + " " + unit;
        if (hasMin) return "≥ " + min + " " + unit;
        if (hasMax) return "≤ " + max + " " + unit;
        return UNSET;
    }
    
    private static String sexText(JSONObject profile) {
        String raw = optionalText(profile, "sex").trim();
        if (raw.isEmpty()) return UNSET;
        if (raw.equalsIgnoreCase("male")) return "男 (male)";
        if (raw.equalsIgnoreCase("female")) return "女 (female)";
        return cell(raw);
    }
    
    public static String goalText(JSONObject profile) {
        String raw = optionalText(profile, "goal").trim();
        if (raw.isEmpty()) return UNSET;
        String label = null;
        if (raw.equals("gain")) label = "增肌";
        else if (raw.equals("cut")) label = "减脂";
        else if (raw.equals("recomp")) label = "增肌同时减脂";
        else if (raw.equals("maintain")) label = "保持身材";
        else if (raw.equals("lean")) label = "薄肌（线条）";
        return label == null ? cell(raw) : label + " (" + cell(raw) + ")";
    }
    
    private static String trainingText(JSONObject habit) {
        Object raw = habit.opt("training");
        if (raw instanceof Boolean) return ((Boolean) raw) ? "已训练" : "休息日";
        String text = optionalText(habit, "training").trim();
        if (text.equalsIgnoreCase("true")) return "已训练";
        if (text.equalsIgnoreCase("false")) return "休息日";
        return text.isEmpty() ? UNRECORDED : cell(text);
    }
    
    private static String habitNumber(JSONObject habit, String key, String unit) {
        String value = mdNumber(habit.opt(key));
        return DASH.equals(value) ? UNRECORDED : value + " " + unit;
    }

    /** A record's effective day: "date" first, legacy "day" as fallback, "" when neither is set. */
    private static String recordDate(JSONObject record) {
        String date = optionalText(record, "date").trim();
        return date.isEmpty() ? optionalText(record, "day").trim() : date;
    }

    /** Reads text without letting a JSON null turn into the literal string "null". */
    private static String optionalText(JSONObject object, String key) {
        Object raw = object.opt(key);
        if (raw == null || raw == JSONObject.NULL) return "";
        return raw instanceof String ? (String) raw : String.valueOf(raw);
    }
}
