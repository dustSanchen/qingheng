package org.json;

/** Minimal checked exception so ChatCompletion's org.json calls compile on a desktop JVM. */
public class JSONException extends Exception {
    public JSONException(String message) { super(message); }
}
