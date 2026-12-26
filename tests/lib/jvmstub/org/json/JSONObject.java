package org.json;

import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Test-only org.json stand-in: enough of JSONObject for ChatCompletion.buildPayload to run on a
 * desktop JVM, where android.jar's org.json classes are stubs. It is never packaged into the app.
 */
public class JSONObject {
    public static final Object NULL = new Object() {
        @Override public String toString() { return "null"; }
    };
    private final LinkedHashMap<String, Object> map = new LinkedHashMap<String, Object>();

    public JSONObject() { }

    public JSONObject(String source) throws JSONException {
        throw new JSONException("jvmstub parser is not implemented");
    }

    public JSONObject put(String key, Object value) throws JSONException {
        map.put(key, value == null ? NULL : value);
        return this;
    }

    public Object opt(String key) { return map.get(key); }
    public boolean has(String key) { return map.containsKey(key); }
    public int length() { return map.size(); }
    public Iterator<String> keys() { return map.keySet().iterator(); }

    public JSONObject optJSONObject(String key) {
        Object value = map.get(key);
        return value instanceof JSONObject ? (JSONObject) value : null;
    }

    public JSONArray optJSONArray(String key) {
        Object value = map.get(key);
        return value instanceof JSONArray ? (JSONArray) value : null;
    }

    public String optString(String key) { return optString(key, ""); }

    public String optString(String key, String fallback) {
        Object value = map.get(key);
        if (value == null || value == NULL) return fallback;
        return value instanceof String ? (String) value : String.valueOf(value);
    }

    public int optInt(String key, int fallback) {
        Object value = map.get(key);
        if (value instanceof Number) return ((Number) value).intValue();
        try { return Integer.parseInt(optString(key)); } catch (Exception e) { return fallback; }
    }

    public double optDouble(String key, double fallback) {
        Object value = map.get(key);
        if (value instanceof Number) return ((Number) value).doubleValue();
        try { return Double.parseDouble(optString(key)); } catch (Exception e) { return fallback; }
    }

    public boolean optBoolean(String key, boolean fallback) {
        Object value = map.get(key);
        return value instanceof Boolean ? (Boolean) value : fallback;
    }

    public String getString(String key) throws JSONException {
        Object value = map.get(key);
        if (value instanceof String) return (String) value;
        throw new JSONException("missing string: " + key);
    }

    public JSONArray getJSONArray(String key) throws JSONException {
        Object value = map.get(key);
        if (value instanceof JSONArray) return (JSONArray) value;
        throw new JSONException("missing array: " + key);
    }

    public JSONObject getJSONObject(String key) throws JSONException {
        Object value = map.get(key);
        if (value instanceof JSONObject) return (JSONObject) value;
        throw new JSONException("missing object: " + key);
    }

    @Override public String toString() { return renderMap(map); }

    static String render(Object value) {
        if (value == null || value == NULL) return "null";
        if (value instanceof String) return quote((String) value);
        if (value instanceof Number || value instanceof Boolean) return String.valueOf(value);
        if (value instanceof JSONObject) return ((JSONObject) value).toString();
        if (value instanceof JSONArray) return ((JSONArray) value).toString();
        return quote(String.valueOf(value));
    }

    static String quote(String text) {
        StringBuilder sb = new StringBuilder("\"");
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c == '"' || c == '\\') sb.append('\\').append(c);
            else if (c == '\n') sb.append("\\n");
            else if (c == '\r') sb.append("\\r");
            else if (c == '\t') sb.append("\\t");
            else sb.append(c);
        }
        return sb.append('"').toString();
    }

    static String renderMap(Map<String, Object> values) {
        StringBuilder sb = new StringBuilder("{");
        boolean first = true;
        for (Map.Entry<String, Object> entry : values.entrySet()) {
            if (!first) sb.append(',');
            first = false;
            sb.append(quote(entry.getKey())).append(':').append(render(entry.getValue()));
        }
        return sb.append('}').toString();
    }

    static String renderList(java.util.List<Object> values) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < values.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(render(values.get(i)));
        }
        return sb.append(']').toString();
    }
}
