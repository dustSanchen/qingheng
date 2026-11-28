package cn.qingheng.health;

import java.util.ArrayList;
import java.util.List;

/**
 * 把一次模型回复变成可读文案（2026-11-29）。
 *
 * 模型按提示词返回 {"verdict":"…","actions":[…],"actionItems":[…]}，旧版本或兜底时是散文。
 * 这里不依赖 org.json：① 推送在后台服务里跑，能少一层解析就少一处失败点；② 让这段逻辑可以在
 * 纯 JVM 上跑真值测试（tools 里的 Java harness 直接调用它）。只认 verdict / actions 两个键，
 * actionItems 等结构化字段一律丢弃——通知栏里绝不能出现 JSON 原文。
 */
public final class AdviceText {
    private static final int VERDICT_MAX = 60;
    private static final int ACTION_MAX = 40;
    private static final int MAX_LINES = 12;

    private AdviceText() { }

    /** 规范化的文案行：JSON 时是「评价 + 最多两条动作」，否则退回散文逐行。 */
    public static List<String> messages(String reply) {
        List<String> out = new ArrayList<>();
        String text = reply == null ? "" : reply.trim();
        int start = text.indexOf('{');
        int end = matchObjectEnd(text, start);
        if (start >= 0 && end > start) {
            String body = text.substring(start + 1, end);
            String verdict = clip(stringValue(body, "verdict"), VERDICT_MAX);
            List<String> actions = stringArray(body, "actions", 2, ACTION_MAX);
            if (!verdict.isEmpty()) out.add(verdict);
            out.addAll(actions);
        }
        if (out.isEmpty()) out.addAll(prose(text));
        return out;
    }

    /** 多行纯文本（通知展开态、历史建议都用它）。 */
    public static String plain(String reply) {
        StringBuilder sb = new StringBuilder();
        for (String line : messages(reply)) {
            if (sb.length() > 0) sb.append('\n');
            sb.append(line);
        }
        return sb.toString();
    }

    /** 通知栏的单行摘要：压平空白、去掉 markdown 记号，尽量切在句末。 */
    public static String condensed(String text, int limit) {
        if (text == null) return "";
        String flat = text.replace("\r", "\n")
                .replaceAll("(?m)^\\s*(?:[-*•·]|\\d+[.)、])\\s*", "")
                .replaceAll("[`#*>_]", "")
                .replaceAll("\\s+", " ")
                .trim();
        if (limit <= 0) return flat;
        if (flat.length() <= limit) return flat;
        int cut = -1;
        for (int i = Math.min(limit, flat.length()) - 1; i >= 12; i--) {
            char c = flat.charAt(i);
            if (c == '。' || c == '！' || c == '？' || c == '；') { cut = i + 1; break; }
        }
        if (cut < 0) cut = limit;
        return flat.substring(0, cut).trim() + "…";
    }

    // ---- JSON 扫描：只读字符串值与字符串数组，任意位置遇到畸形就返回空（交给散文兜底） ----

    private static int matchObjectEnd(String text, int start) {
        if (start < 0 || start >= text.length() || text.charAt(start) != '{') return -1;
        int depth = 0;
        boolean inString = false;
        for (int i = start; i < text.length(); i++) {
            char c = text.charAt(i);
            if (inString) {
                if (c == '\\') { i++; continue; }
                if (c == '"') inString = false;
                continue;
            }
            if (c == '"') { inString = true; continue; }
            if (c == '{') depth++;
            else if (c == '}') { depth--; if (depth == 0) return i; }
        }
        return -1;
    }

    private static String stringValue(String body, String key) {
        int at = keyIndex(body, key);
        if (at < 0) return "";
        int quote = body.indexOf('"', at);
        if (quote < 0) return "";
        return readString(body, quote);
    }

    private static List<String> stringArray(String body, String key, int max, int clipTo) {
        List<String> out = new ArrayList<>();
        int at = keyIndex(body, key);
        if (at < 0) return out;
        int open = body.indexOf('[', at);
        if (open < 0) return out;
        int i = open + 1;
        while (i < body.length() && out.size() < max) {
            char c = body.charAt(i);
            if (c == '"') {
                String item = clip(readString(body, i), clipTo);
                if (!item.isEmpty()) out.add(item);
                int close = closingQuote(body, i);
                if (close < 0) break;
                i = close + 1;
                continue;
            }
            if (c == ']') break;
            i++;
        }
        return out;
    }

    /** "key" 后面紧跟冒号才算命中，避免 "actionItems" 里的 "actions" 之类误配。 */
    private static int keyIndex(String body, String key) {
        String needle = "\"" + key + "\"";
        int from = 0;
        while (true) {
            int at = body.indexOf(needle, from);
            if (at < 0) return -1;
            int i = at + needle.length();
            while (i < body.length() && Character.isWhitespace(body.charAt(i))) i++;
            if (i < body.length() && body.charAt(i) == ':') return i;
            from = at + needle.length();
        }
    }

    private static int closingQuote(String body, int quoteAt) {
        for (int i = quoteAt + 1; i < body.length(); i++) {
            char c = body.charAt(i);
            if (c == '\\') { i++; continue; }
            if (c == '"') return i;
        }
        return -1;
    }

    private static String readString(String body, int quoteAt) {
        int close = closingQuote(body, quoteAt);
        if (close < 0) return "";
        return unescape(body.substring(quoteAt + 1, close));
    }

    private static String unescape(String raw) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c != '\\' || i + 1 >= raw.length()) { sb.append(c); continue; }
            char next = raw.charAt(++i);
            switch (next) {
                case '"': sb.append('"'); break;
                case '\\': sb.append('\\'); break;
                case '/': sb.append('/'); break;
                case 'b': sb.append('\b'); break;
                case 'f': sb.append('\f'); break;
                case 'n': sb.append('\n'); break;
                case 'r': sb.append('\r'); break;
                case 't': sb.append('\t'); break;
                case 'u':
                    if (i + 4 < raw.length()) {
                        try {
                            sb.append((char) Integer.parseInt(raw.substring(i + 1, i + 5), 16));
                            i += 4;
                        } catch (NumberFormatException ignored) { /* 保留原文 */ }
                    }
                    break;
                default: sb.append(next); break;
            }
        }
        return sb.toString();
    }

    // ---- 散文兜底：与旧实现同一套前缀清理规则 ----

    private static List<String> prose(String text) {
        List<String> out = new ArrayList<>();
        String[] lines = text.replace("\r", "\n").split("\n+");
        for (String raw : lines) {
            String line = raw.trim()
                    .replaceFirst("^(?:以下是|建议如下|给你的一点建议)\\s*[:：]?\\s*", "")
                    .replaceFirst("^(?:[-*•]|\\d+[.、)])\\s*", "")
                    .replaceFirst("^#{1,6}\\s*", "")
                    .trim();
            if (line.isEmpty()) continue;
            out.add(line);
            if (out.size() >= MAX_LINES) break;
        }
        return out;
    }

    private static String clip(String value, int max) {
        String text = String.valueOf(value == null ? "" : value)
                .replace("\r", "\n").replace("\n", " ")
                .replaceAll("\\s+", " ").trim()
                .replaceFirst("^(?:[-*•]|\\d+[.、)])\\s*", "");
        return text.length() <= max ? text : text.substring(0, max);
    }
}
