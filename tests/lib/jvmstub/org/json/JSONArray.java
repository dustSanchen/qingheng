package org.json;

import java.util.ArrayList;

/** Test-only org.json stand-in for JSONArray; see JSONObject. Never packaged into the app. */
public class JSONArray {
    private final ArrayList<Object> list = new ArrayList<Object>();

    public JSONArray() { }

    public JSONArray put(Object value) throws JSONException {
        list.add(value == null ? JSONObject.NULL : value);
        return this;
    }

    public int length() { return list.size(); }

    public Object opt(int index) {
        return index >= 0 && index < list.size() ? list.get(index) : null;
    }

    public Object get(int index) throws JSONException {
        if (index < 0 || index >= list.size()) throw new JSONException("missing index: " + index);
        return list.get(index);
    }

    public JSONObject optJSONObject(int index) {
        Object value = opt(index);
        return value instanceof JSONObject ? (JSONObject) value : null;
    }

    public JSONObject getJSONObject(int index) throws JSONException {
        Object value = get(index);
        if (value instanceof JSONObject) return (JSONObject) value;
        throw new JSONException("not an object at index: " + index);
    }

    public String optString(int index, String fallback) {
        Object value = opt(index);
        if (value == null || value == JSONObject.NULL) return fallback;
        return value instanceof String ? (String) value : String.valueOf(value);
    }

    @Override public String toString() { return JSONObject.renderList(list); }
}
