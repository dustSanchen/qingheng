package cn.qingheng.health.ai;

import cn.qingheng.health.PublicError;
import cn.qingheng.health.store.NutritionMath;
import cn.qingheng.health.store.RecordValidator;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Pure post-processing for meal nutrition estimates returned by an external model:
 * reconciles oil (per-dish vs top-level), infers missing carbs, aligns item calories to 4/4/9
 * (fiber at 2 kcal/g), checks model totals against derived totals, and builds display bounds.
 */
public final class EstimateReconciler {
    private EstimateReconciler() { }

    public static JSONObject buildDraft(JSONObject parsed, JSONArray items, JSONObject totals, String draftId) throws Exception {
        Object notesObj = parsed.opt("notes");
        if (!(notesObj instanceof String) || ((String) notesObj).length() > 4000) {
            throw new PublicError("估算说明格式不正确，请重试。");
        }
        String notes = (String) notesObj;
        double topOil = 0;
        if (parsed.has("oilGrams") && !parsed.isNull("oilGrams")) topOil = RecordValidator.number(parsed, "oilGrams");
        if (topOil > 500) throw new PublicError("估算的用油量异常，请重试。");
        double itemsOil = 0;
        for (int i = 0; i < items.length(); i++) {
            Double value = finite(items.getJSONObject(i), "oilGrams");
            if (value != null && value > 0) itemsOil += value;
        }
        double oilGrams = itemsOil > 0 ? itemsOil : topOil;
        double oilToAdd = itemsOil > 0 ? 0 : topOil;

        double[][] itemValues = new double[items.length()][NutritionMath.FIELDS];
        double[] fiberPerItem = new double[items.length()];
        boolean hasFiber = false;
        for (int i = 0; i < items.length(); i++) {
            JSONObject item = items.getJSONObject(i);
            Double kcal = finite(item, "calories"), protein = finite(item, "protein");
            Double carbs = finite(item, "carbs"), fat = finite(item, "fat");
            itemValues[i][NutritionMath.CALORIES] = kcal == null ? 0 : kcal;
            itemValues[i][NutritionMath.PROTEIN] = protein == null ? 0 : protein;
            itemValues[i][NutritionMath.CARBS] = carbs == null ? 0 : carbs;
            itemValues[i][NutritionMath.FAT] = fat == null ? 0 : fat;
            Double fiber = finite(item, "fiber");
            fiberPerItem[i] = fiber == null ? 0 : Math.max(0, fiber);
            if (fiberPerItem[i] > 0) hasFiber = true;
        }

        boolean carbsInferred = false;
        for (double[] row : itemValues) {
            if (NutritionMath.carbsMissing(row[NutritionMath.CALORIES], row[NutritionMath.PROTEIN],
                    row[NutritionMath.CARBS], row[NutritionMath.FAT])) {
                row[NutritionMath.CARBS] = NutritionMath.inferredCarbs(row[NutritionMath.CALORIES],
                        row[NutritionMath.PROTEIN], row[NutritionMath.FAT]);
                carbsInferred = true;
            }
        }

        boolean energyReconciled = false;
        for (int i = 0; i < itemValues.length; i++) {
            double[] row = itemValues[i];
            double fixed = NutritionMath.reconciledKcal(row[NutritionMath.CALORIES], row[NutritionMath.PROTEIN],
                    row[NutritionMath.CARBS], row[NutritionMath.FAT], fiberPerItem[i]);
            if (fixed != row[NutritionMath.CALORIES]) {
                row[NutritionMath.CALORIES] = fixed;
                energyReconciled = true;
            }
        }

        double[] derived = NutritionMath.totals(itemValues, oilToAdd);
        String[] keys = {"calories", "protein", "carbs", "fat"};
        boolean mismatch = false;
        for (int i = 0; i < keys.length; i++) {
            Double supplied = totals == null ? null : finite(totals, keys[i]);
            if (supplied != null && NutritionMath.differs(supplied, derived[i])) mismatch = true;
        }
        double[] stored = NutritionMath.rounded(derived);
        JSONObject cleanTotals = new JSONObject();
        for (int i = 0; i < keys.length; i++) cleanTotals.put(keys[i], stored[i]);

        double uncertainty = 15;
        if (parsed.has("uncertaintyPercent") && !parsed.isNull("uncertaintyPercent")) {
            uncertainty = RecordValidator.number(parsed, "uncertaintyPercent");
            if (uncertainty <= 0 || uncertainty > 60) uncertainty = 15;
        }

        if (mismatch) notes = notes + "；" + NutritionMath.mismatchNote(oilToAdd);
        if (carbsInferred) notes = notes + "；有食物没给碳水，已按剩余热量反推";
        if (energyReconciled) notes = notes + "；有食物的热量与三大营养素对不上，已按 4/4/9 重算";
        if (energyReconciled && hasFiber) notes = notes + "（膳食纤维按 2 kcal/g）";

        JSONObject draft = new JSONObject().put("items", items).put("totals", cleanTotals).put("notes", new JSONArray().put(notes))
                .put("oilGrams", oilGrams).put("oilIncluded", oilGrams > 0).put("uncertaintyPercent", uncertainty)
                .put("source", "api").put("draftId", draftId).put("confidence", "low").put("needsConfirmation", true);
        for (String k : keys) {
            double value = cleanTotals.getDouble(k);
            draft.put(k + "Low", Math.max(0, Math.round(value * (1 - uncertainty / 100))));
            draft.put(k + "High", Math.round(value * (1 + uncertainty / 100)));
        }
        return draft;
    }

    private static Double finite(JSONObject obj, String key) {
        Object raw = obj.opt(key);
        if (!(raw instanceof Number)) return null;
        double n = ((Number) raw).doubleValue();
        return Double.isNaN(n) || Double.isInfinite(n) ? null : n;
    }
}
