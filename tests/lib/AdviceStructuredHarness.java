import cn.qingheng.health.AdviceText;
import java.util.List;

/**
 * Focused pure-Java harness for AdviceText's structured presentation API and the legacy helpers.
 * Run from the repository root after compiling with the project's JDK.
 */
public final class AdviceStructuredHarness {
    private static int checks, failures;

    private static void check(String label, boolean ok) {
        checks++;
        if (!ok) {
            failures++;
            System.out.println("FAIL " + label);
        }
    }

    private static boolean hasJsonLeak(AdviceText.Presentation p) {
        for (String value : allText(p)) {
            if (value.indexOf('{') >= 0 || value.indexOf('}') >= 0 || value.indexOf('[') >= 0
                    || value.indexOf(']') >= 0 || value.contains("\"verdict\"")
                    || value.contains("\"actions\"") || value.contains("actionItems")) return true;
        }
        return false;
    }

    private static String[] allText(AdviceText.Presentation p) {
        String[] values = new String[p.actions.size() + 1];
        values[0] = p.verdict;
        for (int i = 0; i < p.actions.size(); i++) values[i + 1] = p.actions.get(i);
        return values;
    }

    public static void main(String[] args) {
        String json = "{\"verdict\":\"今天蛋白还差一点\",\"actions\":[\"下一餐补蛋白\",\"晚上别加甜点\",\"第三项不显示\"],"
                + "\"actionItems\":[{\"index\":0,\"type\":\"record_meal\"}]}";
        AdviceText.Presentation p = AdviceText.presentation(json);
        check("json verdict", "今天蛋白还差一点".equals(p.verdict));
        check("json at most two actions", p.actions.size() == 2);
        check("json action order", "下一餐补蛋白".equals(p.actions.get(0)) && "晚上别加甜点".equals(p.actions.get(1)));
        check("json no actionItems leak", !hasJsonLeak(p));
        boolean immutable = false;
        try { p.actions.add("x"); } catch (UnsupportedOperationException expected) { immutable = true; }
        check("actions immutable", immutable);

        // Legacy helpers must stay compatible with existing callers/tests.
        List<String> lines = AdviceText.messages(json);
        check("messages unchanged", lines.size() == 3 && "今天蛋白还差一点".equals(lines.get(0))
                && "下一餐补蛋白".equals(lines.get(1)) && "晚上别加甜点".equals(lines.get(2)));
        check("plain unchanged", "今天蛋白还差一点\n下一餐补蛋白\n晚上别加甜点".equals(AdviceText.plain(json)));
        check("condensed unchanged", "这一句很长。".equals(AdviceText.condensed("  这一句很长。  ", 58)));

        AdviceText.Presentation escaped = AdviceText.presentation(
                "{\"verdict\":\"say \\\"hi\\\" now\",\"actions\":[\"a-1\",\"a-2\"]}");
        check("escaped quotes verdict", "say \"hi\" now".equals(escaped.verdict));
        check("escaped quotes actions", escaped.actions.size() == 2 && "a-1".equals(escaped.actions.get(0)));

        AdviceText.Presentation fenced = AdviceText.presentation(
                "```json\n{\"verdict\":\"ok\",\"actions\":[\"one\"]}\n```");
        check("fenced json", "ok".equals(fenced.verdict) && fenced.actions.size() == 1 && "one".equals(fenced.actions.get(0)));

        String prose = "\n\n今天不错。\n- 多喝水\n## 小结\n- 第三行\n- 第四行";
        AdviceText.Presentation proseResult = AdviceText.presentation(prose);
        check("prose verdict", "今天不错。".equals(proseResult.verdict));
        check("prose two actions", proseResult.actions.size() == 2
                && "多喝水".equals(proseResult.actions.get(0)) && "小结".equals(proseResult.actions.get(1)));
        check("messages prose unchanged", AdviceText.messages(prose).size() == 5);

        String[] malformed = {
                "{\"verdict\":",
                "{\"verdict\":\"x\"",
                "```json\n{\"verdict\":\"x\"",
                "好的，{\"verdict\":\"x\"",
                "{\"foo\":\"bar\"}",
                "{\"verdict\":123,\"actions\":[\"有效动作\"]}",
                "{\"verdict\":\"ok\",\"actions\":[{\"bad\":\"x\"},\"真实动作\"]}",
                "{\"verdict\":\"ok\",\"actions\":\"not-an-array\"]",
                "\"verdict\": \"x\",\n\"actions\": [\"a\""
        };
        for (int i = 0; i < malformed.length; i++) {
            try {
                AdviceText.Presentation bad = AdviceText.presentation(malformed[i]);
                check("malformed " + i + " no json leak", !hasJsonLeak(bad));
            } catch (RuntimeException e) {
                check("malformed " + i + " never throws", false);
            }
        }
        AdviceText.Presentation wrongType = AdviceText.presentation("{\"verdict\":123,\"actions\":[\"有效动作\"]}");
        check("wrong verdict type is empty", wrongType.verdict.isEmpty());
        check("wrong verdict type keeps valid action", wrongType.actions.size() == 1 && "有效动作".equals(wrongType.actions.get(0)));
        AdviceText.Presentation nested = AdviceText.presentation(
                "{\"verdict\":\"ok\",\"actions\":[{\"bad\":\"x\"},\"真实动作\"]}");
        check("nested action skipped", nested.actions.size() == 1 && "真实动作".equals(nested.actions.get(0)));

        AdviceText.Presentation empty = AdviceText.presentation(null);
        check("null empty", "".equals(empty.verdict) && empty.actions.isEmpty());
        AdviceText.Presentation blank = AdviceText.presentation("  \n\t ");
        check("blank empty", "".equals(blank.verdict) && blank.actions.isEmpty());
        AdviceText.Presentation malformedOnly = AdviceText.presentation("{\"verdict\":");
        check("malformed returns empty instead of raw json", malformedOnly.verdict.isEmpty() && malformedOnly.actions.isEmpty());

        System.out.println((failures == 0 ? "ALL_OK" : "FAILED=" + failures) + " checks=" + checks);
        if (failures != 0) System.exit(1);
    }
}
