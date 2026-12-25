package cn.qingheng.health;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import java.util.ArrayList;
import java.util.Locale;

/**
 * In-app SpeechRecognizer wrapper so the WebView can display its own listening sheet with live
 * partial text, explicit stop/cancel, and clean Activity teardown without cluttering MainActivity.
 */
public final class VoiceInputHelper {
    public interface Listener {
        void onState(String state, String message);
        void onPartial(String target, String text);
        void onResult(String target, String text);
    }

    private final Activity activity;
    private final Listener listener;
    private SpeechRecognizer recognizer;
    private String voiceTarget;

    public VoiceInputHelper(Activity activity, Listener listener) {
        this.activity = activity;
        this.listener = listener;
    }

    /** True when this device can recognise speech in-process, so the custom sheet is worth opening. */
    public boolean isAvailable() {
        try { return SpeechRecognizer.isRecognitionAvailable(activity); }
        catch (Exception e) { return false; }
    }

    public boolean startIfPossible(String target) {
        if (!isAvailable()) return false;
        start(target);
        return true;
    }

    public void start(final String target) {
        activity.runOnUiThread(() -> {
            if (!isAvailable()) {
                emitState("unavailable", null);
                return;
            }
            try {
                if (recognizer == null) {
                    recognizer = SpeechRecognizer.createSpeechRecognizer(activity);
                    recognizer.setRecognitionListener(new VoiceListener());
                }
                voiceTarget = safeTarget(target);
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.SIMPLIFIED_CHINESE.toString());
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
                recognizer.startListening(intent);
                emitState("listening", null);
            } catch (Exception e) {
                emitState("unavailable", null);
            }
        });
    }

    public void stop() {
        activity.runOnUiThread(() -> {
            if (recognizer == null) return;
            try { recognizer.stopListening(); } catch (Exception ignored) { }
        });
    }

    public void cancel() {
        activity.runOnUiThread(() -> {
            voiceTarget = null;
            if (recognizer == null) return;
            try { recognizer.cancel(); } catch (Exception ignored) { }
        });
    }

    public void destroy() {
        voiceTarget = null;
        if (recognizer != null) {
            try { recognizer.destroy(); } catch (Exception ignored) { }
            recognizer = null;
        }
    }

    private void emitState(String state, String message) {
        if (listener != null) listener.onState(state, message);
    }

    private static String safeTarget(String target) {
        return "chat".equals(target) || "advice".equals(target) || "quick".equals(target) ? target : "meal";
    }

    private final class VoiceListener implements RecognitionListener {
        private void deliver(Bundle results) {
            String best = firstResult(results);
            String target = safeTarget(voiceTarget);
            voiceTarget = null;
            if (best == null || best.trim().isEmpty()) {
                emitState("empty", "没有听清，可以再说一次或直接输入。");
                return;
            }
            emitState("done", null);
            if (listener != null) listener.onResult(target, best);
        }

        private String firstResult(Bundle results) {
            if (results == null) return null;
            ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            return matches == null || matches.isEmpty() ? null : matches.get(0);
        }

        @Override public void onReadyForSpeech(Bundle params) { emitState("ready", null); }
        @Override public void onBeginningOfSpeech() { emitState("speaking", null); }
        @Override public void onRmsChanged(float rms) { }
        @Override public void onBufferReceived(byte[] buffer) { }
        @Override public void onEndOfSpeech() { emitState("processing", null); }

        @Override public void onError(int error) {
            voiceTarget = null;
            String message;
            switch (error) {
                case SpeechRecognizer.ERROR_NO_MATCH:
                case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: message = "没有听清，可以再说一次或直接输入。"; break;
                case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: message = "没有麦克风权限，请允许后重试。"; break;
                case SpeechRecognizer.ERROR_NETWORK:
                case SpeechRecognizer.ERROR_NETWORK_TIMEOUT: message = "语音服务需要网络，当前无法连接。"; break;
                case SpeechRecognizer.ERROR_RECOGNIZER_BUSY: message = "语音服务正忙，请稍后重试。"; break;
                default: message = "语音识别失败，可以再说一次或直接输入。";
            }
            emitState("error", message);
        }

        @Override public void onResults(Bundle results) { deliver(results); }

        @Override public void onPartialResults(Bundle partial) {
            if (partial == null) return;
            ArrayList<String> matches = partial.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (matches != null && !matches.isEmpty() && listener != null) {
                listener.onPartial(safeTarget(voiceTarget), matches.get(0));
            }
        }

        @Override public void onEvent(int type, Bundle params) { }
    }
}
