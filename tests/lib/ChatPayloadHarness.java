package cn.qingheng.health;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Offline behaviour harness for ChatCompletion.buildPayload. Runs on a desktop JVM with the
 * test-only org.json stand-ins in tests/lib/jvmstub, so no network call or API key is involved.
 */
public final class ChatPayloadHarness {
    private static int checks, failures;

    private static void check(String label, boolean ok) {
        checks++;
        if (!ok) {
            failures++;
            System.out.println("FAIL " + label);
        }
    }

    private static JSONObject config(String baseUrl) throws Exception {
        return new JSONObject().put("baseUrl", baseUrl);
    }

    private static JSONArray messages() throws Exception {
        return new JSONArray().put(new JSONObject().put("role", "user").put("content", "hi"));
    }

    private static JSONObject jsonFormat() throws Exception {
        return new JSONObject().put("type", "json_object");
    }

    private static String typeOf(JSONObject object, String key) {
        JSONObject nested = object.optJSONObject(key);
        return nested == null ? "" : nested.optString("type");
    }

    public static void main(String[] args) throws Exception {
        JSONArray m = messages();
        String deepseek = "https://api.deepseek.com";

        JSONObject low = ChatCompletion.buildPayload(config(deepseek), "deepseek-flash", m, null, 4096, true, 0.0,
                ChatCompletion.EFFORT_LOW, jsonFormat(), true);
        check("low effort is sent as reasoning_effort", "low".equals(low.optString("reasoning_effort")));
        check("low effort explicitly enables thinking", "enabled".equals(typeOf(low, "thinking")));
        check("reasoning never sends thinking disabled", !"disabled".equals(typeOf(low, "thinking")));
        check("DeepSeek reasoning omits temperature", !low.has("temperature"));
        check("response_format json_object is attached", "json_object".equals(typeOf(low, "response_format")));
        check("max_tokens 4096 is attached", low.optInt("max_tokens", -1) == 4096);
        check("stream flag reaches the payload", low.optBoolean("stream", false));
        check("DeepSeek streaming asks for usage", low.optJSONObject("stream_options") != null
                && low.optJSONObject("stream_options").optBoolean("include_usage", false));
        check("messages are attached unchanged", low.optJSONArray("messages") != null && low.optJSONArray("messages").length() == 1);
        check("no api key is ever placed in the payload", !low.toString().contains("apiKey") && !low.has("Authorization"));

        JSONObject high = ChatCompletion.buildPayload(config(deepseek), "deepseek-flash", m, null, 8192, true, 0.0,
                ChatCompletion.EFFORT_HIGH, jsonFormat(), false);
        check("high effort is sent as reasoning_effort", "high".equals(high.optString("reasoning_effort")));
        check("high effort enables thinking", "enabled".equals(typeOf(high, "thinking")));
        check("high effort omits temperature", !high.has("temperature"));
        check("high effort max_tokens 8192", high.optInt("max_tokens", -1) == 8192);
        check("buffered request has no stream_options", high.optJSONObject("stream_options") == null);

        JSONObject none = ChatCompletion.buildPayload(config(deepseek), "deepseek-flash", m, null, 900, true, 0.2,
                ChatCompletion.EFFORT_NONE, null, false);
        check("effort none disables thinking", "disabled".equals(typeOf(none, "thinking")));
        check("effort none keeps temperature", none.has("temperature") && Math.abs(none.optDouble("temperature", -1) - 0.2) < 1e-9);
        check("effort none sends no reasoning_effort", !none.has("reasoning_effort"));

        JSONObject legacyOff = ChatCompletion.buildPayload(config(deepseek), "deepseek-flash", m, null, 900, false, 0.0,
                null, null, false);
        check("legacy thinking=false still disables thinking", "disabled".equals(typeOf(legacyOff, "thinking")));
        check("legacy thinking=false keeps temperature", legacyOff.has("temperature"));

        JSONObject legacyOn = ChatCompletion.buildPayload(config(deepseek), "deepseek-flash", m, null, 900, true, 0.2,
                null, null, false);
        check("legacy thinking=true sends no thinking field", !legacyOn.has("thinking"));
        check("legacy thinking=true keeps temperature", legacyOn.has("temperature"));
        check("legacy call has no reasoning_effort", !legacyOn.has("reasoning_effort"));

        JSONObject other = ChatCompletion.buildPayload(config("https://api.b.ai/v1"), "some-model", m, null, 4096, true, 0.2,
                ChatCompletion.EFFORT_LOW, jsonFormat(), false);
        check("non-DeepSeek gets no thinking field", !other.has("thinking"));
        check("non-DeepSeek gets no reasoning_effort", !other.has("reasoning_effort"));
        check("non-DeepSeek keeps temperature", other.has("temperature"));
        check("response_format is still forwarded", "json_object".equals(typeOf(other, "response_format")));

        JSONObject clamped = ChatCompletion.buildPayload(config(deepseek), "deepseek-flash", m, null, 0, true, 9.0,
                null, null, false);
        check("temperature is clamped to 2.0", Math.abs(clamped.optDouble("temperature", -1) - 2.0) < 1e-9);
        JSONObject fallbackTemp = ChatCompletion.buildPayload(config(deepseek), "deepseek-flash", m, null, 0, true, Double.NaN,
                null, null, false);
        check("non-finite temperature falls back to 0.2", Math.abs(fallbackTemp.optDouble("temperature", -1) - 0.2) < 1e-9);
        check("max_tokens is omitted when 0", !fallbackTemp.has("max_tokens"));

        boolean invalidEffort = false;
        try {
            ChatCompletion.buildPayload(config(deepseek), "deepseek-flash", m, null, 0, true, 0.2, "medium", null, false);
        } catch (PublicError e) {
            invalidEffort = e.getMessage().contains("推理强度仅支持");
        }
        check("invalid reasoning effort is refused", invalidEffort);

        boolean invalidFormat = false;
        try {
            JSONObject bad = new JSONObject().put("type", "text");
            ChatCompletion.buildPayload(config(deepseek), "deepseek-flash", m, null, 0, true, 0.2, null, bad, false);
        } catch (PublicError e) {
            invalidFormat = e.getMessage().contains("responseFormat 仅支持");
        }
        check("unsupported responseFormat is refused", invalidFormat);

        System.out.println("checks=" + checks + " failures=" + failures);
        if (failures > 0) System.exit(1);
    }
}
