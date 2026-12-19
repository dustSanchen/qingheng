package cn.qingheng.health.store;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Pure JSON operations for unconfirmed estimate drafts. The activity remains responsible for
 * scrubbing and committing the returned next state, so persistence/security rules stay in one place.
 */
public final class DraftStore {
    public static final String KEY = "estimateDrafts";
    public static final int LIMIT = 5;

    private DraftStore() {}

    public static JSONArray stored(JSONObject state) {
        JSONArray saved = state == null ? null : state.optJSONArray(KEY);
        return saved == null ? new JSONArray() : saved;
    }

    public static boolean exists(JSONObject state, String id) {
        JSONArray saved = state == null ? null : state.optJSONArray(KEY);
        if (saved == null) return false;
        for (int i = 0; i < saved.length(); i++) {
            JSONObject row = saved.optJSONObject(i);
            if (row != null && id != null && id.equals(row.optString("id"))) return true;
        }
        return false;
    }

    public static JSONArray without(JSONArray saved, String id) throws Exception {
        JSONArray next = new JSONArray();
        if (saved == null) return next;
        for (int i = 0; i < saved.length(); i++) {
            JSONObject row = saved.optJSONObject(i);
            if (row != null && (id == null || !id.equals(row.optString("id")))) next.put(row);
        }
        return next;
    }

    /** Returns the new bounded draft list (new/updated draft first, other rows preserved). */
    public static JSONArray upsert(JSONObject state, JSONObject cleanDraft, String id, long savedAt) throws Exception {
        JSONObject clean = new JSONObject(cleanDraft.toString());
        clean.put("id", id).put("savedAt", savedAt);
        JSONArray next = new JSONArray().put(clean);
        JSONArray saved = stored(state);
        for (int i = 0; i < saved.length() && next.length() < LIMIT; i++) {
            JSONObject row = saved.optJSONObject(i);
            if (row != null && !id.equals(row.optString("id"))) next.put(row);
        }
        return next;
    }

    /** Shallow copy of the state root carrying the given draft list. */
    public static JSONObject rootWith(JSONObject state, JSONArray drafts) throws Exception {
        return new JSONObject(state.toString()).put(KEY, drafts);
    }

    public static JSONObject response(JSONArray drafts) throws Exception {
        return new JSONObject().put("drafts", drafts);
    }
}
