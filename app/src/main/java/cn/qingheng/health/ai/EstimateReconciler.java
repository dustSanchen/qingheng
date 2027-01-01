package cn.qingheng.health.ai;

import cn.qingheng.health.PublicError;
import cn.qingheng.health.store.NutritionMath;
import cn.qingheng.health.store.RecordValidator;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Pure post-processing for meal nutrition estimates returned by an external model:
 * applies deterministic local arithmetic for printed nutrition-facts labels (kJ ÷ 4.184 & scaling),
 * infers missing carbs, aligns item calories to 4/4/9 (fiber at 2 kcal/g), checks model totals
 * against derived totals, adds non-mutating physical sanity notes, and builds display bounds.
 */
public final class EstimateReconciler {
    private EstimateReconciler() { }

    /**
     * If an item includes raw printed `label` fields from a nutrition facts table, compute calories,
     * macros and grams deterministically on device (avoiding mental-math errors by vision models).
     * Returns true when the label values were valid and applied.
     */
    public static boolean applyLabelMath(JSONObject item) {
        if (item == null) return false;
        JSONObject label = item.optJSONObject("label");
        if (label == null) return false;
        String basis = label.optString("basis", "").trim().toLowerCase();
        String unit = label.optString("energy_unit", "").trim().toLowerCase();
        Double energyVal = finite(label, "energy_value");
        if (energyVal == null || energyVal < 0) return false;
        if (!"kj".equals(unit) && !"kcal".equals(unit)) return false;

        double factor = Double.NaN;
        double computedGrams = Double.NaN;
        Double consumedG = finite(label, "consumed_g");
        Double servings = finite(label, "servings");
        Double servingG = finite(label, "serving_g");
        if ("100g".equals(basis) || "100ml".equals(basis)) {
            if (consumedG != null && consumedG > 0 && consumedG <= 20000) {
                factor = consumedG / 100.0;
                computedGrams = consumedG;
            } else {
                Double itemGrams = finite(item, "grams");
                if (itemGrams != null && itemGrams > 0 && itemGrams <= 20000) {
                    factor = itemGrams / 100.0;
                    computedGrams = itemGrams;
                }
            }
        } else if ("serving".equals(basis)) {
            if (servingG != null && servingG > 0 && servingG <= 10000 && consumedG != null && consumedG > 0 && consumedG <= 20000) {
                factor = consumedG / servingG;
                computedGrams = consumedG;
            } else if (servings != null && servings > 0 && servings <= 50) {
                factor = servings;
                if (servingG != null && servingG > 0 && servingG <= 10000) computedGrams = servingG * servings;
            } else if (servingG != null && servingG > 0 && servingG <= 10000) {
                factor = 1.0;
                computedGrams = servingG;
            }
        }
        if (Double.isNaN(factor) || Double.isInfinite(factor) || factor <= 0) return false;

        double perUnitKcal = "kj".equals(unit) ? energyVal / NutritionMath.KJ_PER_KCAL : energyVal;
        double kcal = NutritionMath.round1(perUnitKcal * factor);
        Double p = finite(label, "protein"), c = finite(label, "carbs"), f = finite(label, "fat"), fib = finite(label, "fiber");
        try {
            item.put("calories", Math.max(0, kcal));
            if (p != null && p >= 0) item.put("protein", NutritionMath.round1(p * factor));
            if (c != null && c >= 0) item.put("carbs", NutritionMath.round1(c * factor));
            if (f != null && f >= 0) item.put("fat", NutritionMath.round1(f * factor));
            if (fib != null && fib >= 0) {
                double maxCarbs = item.optDouble("carbs", fib * factor);
                item.put("fiber", Math.min(NutritionMath.round1(fib * factor), Math.max(0, maxCarbs)));
            }
            if (!Double.isNaN(computedGrams) && computedGrams > 0) item.put("grams", NutritionMath.round1(computedGrams));
            item.put("fromLabel", true);
            item.put("labelUnit", unit);
            item.put("oilIncluded", true);
            item.remove("label");
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Returns a short non-mutating warning if energy/fat density contradicts basic physics or cooking method. */
    public static String physicalSanityWarning(JSONObject item) {
        if (item == null) return "";
        double grams = item.optDouble("grams", 0);
        double kcal = item.optDouble("calories", 0);
        double fat = item.optDouble("fat", 0);
        if (!(grams >= 10) || Double.isNaN(kcal) || Double.isNaN(fat)) return "";
        double kcalPer100 = kcal / grams * 100.0;
        double fatPer100 = fat / grams * 100.0;
        String name = item.optString("name", "该项").trim();
        String method = item.optString("method", "").trim();
        if (kcalPer100 > 920) return name + "能量密度超过纯油（>900 kcal/100g），请核对克重与单位";
        if (item.optBoolean("fromLabel", false)) return "";
        if ((method.equals("炸") || method.equals("干锅") || method.equals("油淋")) && fatPer100 < 5 && grams >= 50)
            return name + "标为" + method + "但脂肪偏低（<5g/100g），请核对";
        if ((method.equals("蒸") || method.equals("白灼")) && fatPer100 > 22 && grams >= 50 && !name.contains("五花") && !name.contains("蹄") && !name.contains("肥"))
            return name + "标为" + method + "但脂肪偏高（>22g/100g），请核对";
        return "";
    }

    public static JSONObject buildDraft(JSONObject parsed, JSONArray items, JSONObject totals, String draftId) throws Exception {
        Object notesObj = parsed.opt("notes");
        if (!(notesObj instanceof String) || ((String) notesObj).length() > 4000) {
            throw new PublicError("估算说明格式不正确，请重试。");
        }
        String notes = (String) notesObj;
        double topOil = 0;
        if (parsed.has("oilGrams") && !parsed.isNull("oilGrams")) topOil = RecordValidator.number(parsed, "oilGrams");
        if (topOil > 500) throw new PublicError("估算的用油量异常，请重试。");
        // 新算法不再单独叠加烹调用油：每道菜的 calories/fat 直接视为成品数据（含正常用油与可见脂肪），
        // 避免与菜品本身、包装标签或官方营养成分表重复计算。
        double oilGrams = 0;
        double oilToAdd = 0;

        double[][] itemValues = new double[items.length()][NutritionMath.FIELDS];
        double[] fiberPerItem = new double[items.length()];
        boolean[] fromLabel = new boolean[items.length()];
        boolean hasFiber = false;
        boolean hasLabel = false;
        boolean hasKjLabel = false;
        boolean labelMacroWarn = false;
        String sanityNote = "";
        for (int i = 0; i < items.length(); i++) {
            JSONObject item = items.getJSONObject(i);
            if (applyLabelMath(item)) {
                fromLabel[i] = true;
                hasLabel = true;
                if ("kj".equals(item.optString("labelUnit", ""))) hasKjLabel = true;
            }
            Double kcal = finite(item, "calories"), protein = finite(item, "protein");
            Double carbs = finite(item, "carbs"), fat = finite(item, "fat");
            itemValues[i][NutritionMath.CALORIES] = kcal == null ? 0 : kcal;
            itemValues[i][NutritionMath.PROTEIN] = protein == null ? 0 : protein;
            itemValues[i][NutritionMath.CARBS] = carbs == null ? 0 : carbs;
            itemValues[i][NutritionMath.FAT] = fat == null ? 0 : fat;
            Double fiber = finite(item, "fiber");
            fiberPerItem[i] = fiber == null ? 0 : Math.max(0, fiber);
            if (fiberPerItem[i] > 0) hasFiber = true;
            if (sanityNote.isEmpty()) sanityNote = physicalSanityWarning(item);
        }

        boolean carbsInferred = false;
        for (int i = 0; i < itemValues.length; i++) {
            if (fromLabel[i]) continue;
            double[] row = itemValues[i];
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
            if (fromLabel[i]) {
                double macroKcal = fiberPerItem[i] > 0
                        ? NutritionMath.caloriesFromMacros(row[NutritionMath.PROTEIN], row[NutritionMath.CARBS], row[NutritionMath.FAT], fiberPerItem[i])
                        : NutritionMath.caloriesFromMacros(row[NutritionMath.PROTEIN], row[NutritionMath.CARBS], row[NutritionMath.FAT]);
                if (NutritionMath.energyMismatchLabel(row[NutritionMath.CALORIES], macroKcal)) {
                    labelMacroWarn = true;
                }
                continue;
            }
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

        if (hasLabel) notes = notes + (hasKjLabel ? "；已按营养成分表原文换算（kJ÷4.184）" : "；已按营养成分表原文换算");
        if (labelMacroWarn) notes = notes + "；标签能量与三大营养素偏差超过 5%，请核对是否漏抄或看错每份/每100g";
        if (!sanityNote.isEmpty()) notes = notes + "；" + sanityNote;
        if (mismatch) notes = notes + "；" + NutritionMath.mismatchNote(oilToAdd);
        if (carbsInferred) notes = notes + "；有食物没给碳水，已按剩余热量反推";
        if (energyReconciled) notes = notes + "；有食物的热量与三大营养素对不上，已按 4/4/9 重算";
        if (energyReconciled && hasFiber) notes = notes + "（膳食纤维按 2 kcal/g）";

        JSONObject draft = new JSONObject().put("items", items).put("totals", cleanTotals).put("notes", new JSONArray().put(notes))
                .put("oilGrams", oilGrams).put("oilIncluded", true).put("uncertaintyPercent", uncertainty)
                .put("source", "api").put("draftId", draftId).put("confidence", "low").put("needsConfirmation", true);
        // 数值自检旗标（机器可读，仅供 estimate() 决定是否升档复核；前端忽略未知字段）：
        // 标签 4/4/9 偏差超标、物理异常（能量密度/做法-脂肪矛盾）、label 因缺单位/数值被丢弃。
        int droppedLabels = Math.max(0, parsed.optInt("droppedLabels", 0));
        if (labelMacroWarn || !sanityNote.isEmpty() || droppedLabels > 0) {
            JSONObject sanity = new JSONObject();
            if (labelMacroWarn) sanity.put("labelMacroMismatch", true);
            if (!sanityNote.isEmpty()) sanity.put("physicalSanity", true);
            if (droppedLabels > 0) sanity.put("labelUnreadable", droppedLabels);
            draft.put("sanity", sanity);
        }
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
