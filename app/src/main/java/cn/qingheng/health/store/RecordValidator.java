package cn.qingheng.health.store;

import android.util.Base64;
import cn.qingheng.health.PublicError;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Pure input-validation helpers for images, nutrition fields, habit/training rows, and external
 * record keys. Extracted from MainActivity so bounds stay centralised and easy to audit.
 */
public final class RecordValidator {
    private RecordValidator() { }

    public static void validateImage(String data, int maxLimit) throws Exception {
        String prefix = null;
        for (String mime : new String[]{"image/jpeg", "image/png", "image/webp"}) {
            String candidate = "data:" + mime + ";base64,";
            if (data.startsWith(candidate)) { prefix = candidate; break; }
        }
        if (prefix == null || data.length() > maxLimit - 16384) {
            throw new PublicError("图片仅支持 JPEG、PNG、WebP 的 base64 数据，且不得超过请求上限");
        }
        String encoded = data.substring(prefix.length());
        if (encoded.isEmpty() || !encoded.matches("[A-Za-z0-9+/]+={0,2}")) throw new PublicError("图片编码不正确");
        byte[] bytes;
        try { bytes = Base64.decode(encoded, Base64.NO_WRAP); } catch (Exception e) { throw new PublicError("图片编码不正确"); }
        boolean jpeg = bytes.length > 3 && (bytes[0] & 255) == 255 && (bytes[1] & 255) == 216 && (bytes[2] & 255) == 255;
        boolean png = bytes.length > 8 && bytes[0] == (byte) 137 && bytes[1] == 80 && bytes[2] == 78 && bytes[3] == 71 && bytes[4] == 13 && bytes[5] == 10 && bytes[6] == 26 && bytes[7] == 10;
        boolean webp = bytes.length > 12 && bytes[0] == 82 && bytes[1] == 73 && bytes[2] == 70 && bytes[3] == 70 && bytes[8] == 87 && bytes[9] == 69 && bytes[10] == 66 && bytes[11] == 80;
        if (!(prefix.contains("jpeg") ? jpeg : prefix.contains("png") ? png : webp)) {
            throw new PublicError("图片内容与 MIME 不匹配");
        }
    }

    public static double number(JSONObject object, String key) throws Exception {
        Object raw = object.opt(key);
        if (!(raw instanceof Number)) throw new PublicError("营养字段 " + key + " 必须为非负数");
        double n = ((Number) raw).doubleValue();
        if (Double.isNaN(n) || Double.isInfinite(n) || n < 0 || n > 1000000) {
            throw new PublicError("营养数字超出合理范围");
        }
        return n;
    }

    public static void requireHabitFields(JSONObject record) throws Exception {
        if (!validDay(record.optString("date", ""))) throw new PublicError("请选择有效的 YYYY-MM-DD 日期");
        for (String key : new String[]{"steps", "sleep", "water", "oilSpoons"}) {
            if (!record.has(key) || record.isNull(key)) continue;
            double value = number(record, key);
            double max = key.equals("steps") ? 200000 : key.equals("sleep") ? 24 : key.equals("water") ? 20000 : 30;
            if (value > max) throw new PublicError("字段 " + key + " 超出合理范围（上限 " + trim(max) + "）");
        }
        Object rawTemplate = record.opt("template");
        if (rawTemplate != null && !JSONObject.NULL.equals(rawTemplate)) {
            if (!(rawTemplate instanceof String) || !((String) rawTemplate).matches("push|pull|legs|other")) {
                throw new PublicError("训练模板只能是推、拉、腿或其他");
            }
        }
        JSONArray exercises = record.optJSONArray("exercises");
        if (exercises != null) {
            if (exercises.length() > 12) throw new PublicError("一次最多记录 12 个动作");
            for (int i = 0; i < exercises.length(); i++) {
                JSONObject item = exercises.optJSONObject(i);
                if (item == null) throw new PublicError("动作格式不正确");
                String name = item.optString("name", "").trim();
                if (name.isEmpty() || name.length() > 60) throw new PublicError("动作名称不能为空，且不超过 60 字");
                for (String key : new String[]{"sets", "reps", "weight"}) {
                    if (!item.has(key) || item.isNull(key)) continue;
                    double value = number(item, key);
                    double max = key.equals("sets") ? 30 : key.equals("reps") ? 200 : 500;
                    if (value > max) throw new PublicError("动作的 " + key + " 超出合理范围（上限 " + trim(max) + "）");
                }
                for (String key : new String[]{"distanceKm", "durationMin"}) {
                    if (!item.has(key) || item.isNull(key)) continue;
                    double value = number(item, key);
                    double max = key.equals("distanceKm") ? 200 : 600;
                    if (value > max) throw new PublicError("动作的 " + key + " 超出合理范围（上限 " + trim(max) + "）");
                }
                JSONArray setDetails = item.optJSONArray("setDetails");
                if (setDetails != null) {
                    if (setDetails.length() > 30) throw new PublicError("一个动作最多 30 组");
                    for (int s = 0; s < setDetails.length(); s++) {
                        JSONObject set = setDetails.optJSONObject(s);
                        if (set == null) throw new PublicError("组记录格式不正确");
                        Double reps = finite(set, "reps"), weight = finite(set, "weight");
                        if (reps == null || reps < 0 || reps > 200) throw new PublicError("每组的次数需在 0~200");
                        if (weight != null && (weight < 0 || weight > 500)) throw new PublicError("每组的负重需在 0~500 kg");
                    }
                }
            }
        }
    }

    public static void validateNutritionIfPresent(JSONObject record) throws Exception {
        for (String k : new String[]{"calories", "kcal", "protein", "carbs", "fat", "grams", "oilGrams", "oilSpoons", "oilAddedKcal", "oilAddedFat", "uncertaintyPercent"}) {
            if (record.has(k) && !record.isNull(k)) number(record, k);
        }
        JSONObject totals = record.optJSONObject("totals");
        if (totals != null) validateNutritionIfPresent(totals);
        JSONArray items = record.optJSONArray("items");
        if (items != null) {
            for (int i = 0; i < items.length(); i++) {
                if (items.optJSONObject(i) == null) throw new PublicError("餐食明细格式不正确");
                validateNutritionIfPresent(items.getJSONObject(i));
            }
        }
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

    private static String trim(double value) {
        return value == Math.rint(value) ? String.valueOf((long) value) : String.valueOf(value);
    }
}
