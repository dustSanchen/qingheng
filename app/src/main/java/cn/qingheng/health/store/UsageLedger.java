package cn.qingheng.health.store;

import android.content.SharedPreferences;
import cn.qingheng.health.PublicError;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;

/**
 * Local token-usage ledger (stores only timestamp, model name, and token counts — never prompts
 * or replies) plus the optional provider balance query.
 */
public final class UsageLedger {
    public static final int CAP = 800;

    private UsageLedger() { }

    public static void record(SharedPreferences prefs, JSONObject usage, String model) {
        if (prefs == null || usage == null) return;
        int in = usage.optInt("prompt_tokens", usage.optInt("input_tokens", -1));
        int out = usage.optInt("completion_tokens", usage.optInt("output_tokens", -1));
        if (in < 0 && out < 0) return;
        try {
            JSONArray log = new JSONArray(prefs.getString("usageLog", "[]"));
            log.put(new JSONObject().put("t", System.currentTimeMillis())
                    .put("model", model == null ? "" : model)
                    .put("in", Math.max(0, in)).put("out", Math.max(0, out)));
            JSONArray kept = new JSONArray();
            for (int i = Math.max(0, log.length() - CAP); i < log.length(); i++) kept.put(log.get(i));
            prefs.edit().putString("usageLog", kept.toString()).apply();
        } catch (Exception ignored) { }
    }

    public static JSONObject read(SharedPreferences prefs, String provider) throws Exception {
        JSONObject out = new JSONObject();
        JSONArray log = new JSONArray();
        try { log = new JSONArray(prefs.getString("usageLog", "[]")); } catch (Exception ignored) { }
        out.put("log", log);
        out.put("provider", provider);
        return out;
    }

    /** DeepSeek balance endpoint: GET {baseUrl}/user/balance with Bearer key. */
    public static JSONObject fetchDeepSeekBalance(String provider, String key, String baseUrl) throws Exception {
        if (!"deepseek".equals(provider)) {
            throw new PublicError("余额查询目前只支持 DeepSeek；其他服务商请到对应控制台查看。");
        }
        if (key == null || key.trim().isEmpty()) throw new PublicError("请先保存 DeepSeek 密钥");
        String base = baseUrl == null ? "" : baseUrl.trim().replaceAll("/+$", "");
        if (base.endsWith("/v1")) base = base.substring(0, base.length() - 3);
        if (base.isEmpty()) throw new PublicError("请先保存 DeepSeek 的 API 地址");
        HttpsURLConnection conn = (HttpsURLConnection) new URL(base + "/user/balance").openConnection();
        try {
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(20000);
            conn.setRequestMethod("GET");
            conn.setRequestProperty("Authorization", "Bearer " + key);
            conn.setRequestProperty("Accept", "application/json");
            int code = conn.getResponseCode();
            if (code != 200) throw new PublicError("余额查询失败（HTTP " + code + "），请检查密钥与服务商");
            String text;
            try (InputStream in = conn.getInputStream()) { text = readText(in, 1 << 20); }
            JSONObject json = new JSONObject(text);
            JSONArray infos = json.optJSONArray("balance_infos");
            JSONObject info = infos != null && infos.length() > 0 ? infos.optJSONObject(0) : null;
            return new JSONObject().put("provider", provider)
                    .put("available", json.optBoolean("is_available"))
                    .put("currency", info == null ? "" : info.optString("currency", ""))
                    .put("total", info == null ? "" : info.optString("total_balance", ""))
                    .put("granted", info == null ? "" : info.optString("granted_balance", ""))
                    .put("topped", info == null ? "" : info.optString("topped_up_balance", ""));
        } finally {
            conn.disconnect();
        }
    }

    private static String readText(InputStream in, int limit) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int total = 0, n;
        while ((n = in.read(buf)) != -1) {
            total += n;
            if (total > limit) throw new PublicError("响应超出上限");
            out.write(buf, 0, n);
        }
        return new String(out.toByteArray(), StandardCharsets.UTF_8);
    }
}
