// Generates app/src/main/assets/food-models.js.
// Ingredient rows come from the USDA FoodData Central SR Legacy CSV release
// (public-domain US federal data) joined to tools/usda-catalogue.json by fdc_id.
// Mixed-dish rows stay illustrative app-authored estimates (USDA has no such entries).
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const csvDir = process.env.USDA_CSV_DIR || path.resolve(root, '..', 'codex', 'artifacts', 'usda',
  'FoodData_Central_sr_legacy_food_csv_2018-04');
const csvFile = name => path.join(csvDir, name);
if (!existsSync(csvFile('food.csv'))) {
  console.error('USDA CSV release not found at ' + csvDir + ' - set USDA_CSV_DIR.');
  process.exit(1);
}
function parseCsv(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (ch !== '\r') field += ch;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}
function table(name) {
  const raw = parseCsv(readFileSync(csvFile(name), 'utf8'));
  const header = raw[0];
  return raw.slice(1).filter(r => r.length === header.length)
    .map(r => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}const ENERGY = '1008', PROTEIN = '1003', FAT = '1004', CARBS = '1005';
const descriptions = new Map(table('food.csv').map(r => [r.fdc_id, r.description]));
const nutrients = new Map();
for (const r of table('food_nutrient.csv')) {
  if (![ENERGY, PROTEIN, FAT, CARBS].includes(r.nutrient_id)) continue;
  const n = nutrients.get(r.fdc_id) || {};
  n[r.nutrient_id] = Number(r.amount);
  nutrients.set(r.fdc_id, n);
}
const catalogue = JSON.parse(readFileSync(path.join(here, 'usda-catalogue.json'), 'utf8'));
const round = v => Math.round(v * 100) / 100;
const ingredients = catalogue.map(([name, aliases, category, basis, portion, fdcId, note]) => {
  const n = nutrients.get(String(fdcId));
  if (!n) throw new Error('fdc_id ' + fdcId + ' has no nutrients (' + name + ')');
  for (const k of [ENERGY, PROTEIN, FAT, CARBS]) {
    if (!Number.isFinite(n[k])) throw new Error('fdc_id ' + fdcId + ' missing nutrient ' + k + ' (' + name + ')');
  }
  const description = descriptions.get(String(fdcId));
  if (!description) throw new Error('fdc_id ' + fdcId + ' not in food.csv (' + name + ')');
  return {name, aliases, category, basis, portion, fdcId: String(fdcId), description,
    per100: [round(n[ENERGY]), round(n[PROTEIN]), round(n[FAT]), round(n[CARBS])], note};
});
const seen = new Set();
for (const r of ingredients) {
  for (const alias of [r.name, ...r.aliases]) {
    const key = alias.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, '');
    if (!key) throw new Error('empty alias');
    if (seen.has(key)) throw new Error('duplicate alias: ' + alias);
    seen.add(key);
  }
}
writeFileSync(path.join(here, 'usda-ingredients.resolved.json'), JSON.stringify(ingredients, null, 2) + '\n', 'utf8');
console.log('resolved ' + ingredients.length + ' ingredient rows, ' + seen.size + ' aliases');
console.log('USDA source: https://fdc.nal.usda.gov/ | cross-check: https://ostsc.cn/');
// ---- Mixed dishes: illustrative app-authored estimates, not USDA data ----
const dishes = [
  ['番茄炒蛋', ['西红柿炒鸡蛋','西红柿炒蛋','番茄炒鸡蛋'], [105,6,7,4.5], [75,165], 200, '鸡蛋、番茄、少量食用油和调味混合炒制'],
  ['宫保鸡丁', [], [185,15,11,7], [130,280], 200, '鸡肉、花生、蔬菜、糖和油炒制，比例可变'],
  ['鱼香肉丝', [], [170,10,10,10], [110,260], 200, '猪肉丝、蔬菜、糖醋酱和油混合炒制'],
  ['青椒肉丝', ['青椒炒肉丝'], [145,12,9,4], [95,220], 200, '瘦猪肉、青椒和油混合炒制'],
  ['回锅肉', [], [290,12,24,6], [200,420], 180, '肥瘦猪肉、青椒或蒜苗、酱料和油炒制'],
  ['红烧肉', [], [350,12,30,8], [240,480], 150, '肥瘦猪肉、糖、酱油及油焖烧，肥瘦和收汁程度可变'],
  ['麻婆豆腐', [], [125,8,8,5], [80,200], 200, '豆腐、少量肉末、豆瓣酱和油混合烧制'],
  ['家常豆腐', [], [155,9,10,7], [100,240], 200, '豆腐、蔬菜和油煎炒，吸油量可变'],
  ['地三鲜', [], [155,2,10,15], [90,260], 200, '土豆、茄子、青椒和油炒制，吸油量可变'],
  ['清炒西兰花', ['炒西兰花'], [65,3,4,6], [40,120], 150, '西兰花、少量蒜与油炒制'],
  ['蒜蓉菠菜', ['清炒菠菜','炒菠菜'], [60,3,4,3], [35,110], 150, '菠菜、蒜与少量油炒制'],
  ['酸辣土豆丝', ['炒土豆丝'], [110,2,4,17], [80,180], 200, '土豆丝、醋、辣椒与油炒制'],
  ['木须肉', ['木樨肉'], [150,11,10,4], [100,230], 200, '猪肉、鸡蛋、木耳、黄瓜与油炒制'],
  ['糖醋里脊', [], [260,13,14,20], [190,360], 180, '里脊肉、淀粉、糖醋汁及煎炸油'],
  ['蛋炒饭', ['鸡蛋炒饭'], [180,5,6,27], [140,260], 250, '熟米饭、鸡蛋、少量蔬菜和油炒制'],
  ['炒面', ['家常炒面'], [190,6,7,26], [140,280], 250, '熟面条、蔬菜、少量肉与油炒制'],
  ['猪肉白菜饺子', ['白菜猪肉饺子'], [190,8,7,24], [150,260], 200, '面皮、猪肉、白菜及馅料油水煮'],
  ['猪肉包子', ['鲜肉包子'], [230,8,8,31], [180,310], 100, '发面皮、猪肉馅及少量馅料油蒸制'],
  ['馄饨', ['猪肉馄饨'], [150,7,5,19], [100,220], 200, '面皮、猪肉馅及少量油，按沥汤可食部估算'],
  ['牛肉面', [], [110,6,3,15], [70,180], 450, '熟面条、牛肉、青菜、汤与少量油，按整碗含汤重量'],
  // ---- 国内高频外卖/快餐/卤味/茶饮/家常成品（P2-3 扩充；均为示例估算，非官方检测值）----
  ['黄焖鸡', ['黄焖鸡米饭'], [170,14,11,4], [110,260], 300, '鸡腿肉、香菇、土豆或青椒、酱油糖与油焖炖，带汁'],
  ['麻辣烫', [], [95,5,4.5,9], [55,170], 450, '蔬菜、丸滑/豆制品/肉片混合煮制，按含汤整碗估算，芝麻酱另计'],
  ['麻辣香锅', [], [185,7,13,11], [120,320], 350, '蔬菜、肉类与豆制品混合干炒，含较多用油'],
  ['凉皮', ['凉拌凉皮'], [130,4,3,22], [95,190], 250, '面皮、黄瓜丝、面筋与辣油调料拌制'],
  ['肉夹馍', [], [250,9,11,30], [190,330], 150, '白吉馍夹卤猪肉，肥瘦比例可变'],
  ['煎饼果子', [], [230,8,9,30], [170,320], 220, '绿豆面糊、鸡蛋、薄脆与酱料，薄脆量可变'],
  ['手抓饼', [], [310,6,16,35], [240,420], 120, '起酥面饼煎制，含油量随用油与加料变化'],
  ['酸辣粉', [], [120,3,4,18], [80,190], 400, '红薯粉、酸辣汤底与花生碎，按含汤整碗估算'],
  ['螺蛳粉', [], [130,4,4.5,19], [90,220], 450, '米粉、酸笋、腐竹、花生与汤底，按含汤整碗估算'],
  ['过桥米线', ['米线'], [110,5,3,16], [70,190], 500, '米线、肉片、蔬菜与鸡骨汤，按含汤整碗估算'],
  ['沙县拌面', ['拌面'], [190,6,7,26], [140,280], 200, '碱水面、花生酱/酱油与少量油拌制'],
  ['蒸饺', [], [180,8,6,24], [130,260], 200, '烫面皮、肉馅或素馅蒸制'],
  ['小笼包', ['灌汤包'], [220,8,9,26], [170,300], 200, '发面或烫面皮、猪肉馅蒸制，含汤汁'],
  ['油条', [], [390,7,18,47], [330,470], 60, '面胚油炸，吸油量较高'],
  ['豆腐脑', ['豆花'], [50,3,2,4], [30,90], 300, '嫩豆腐淋卤汁，卤汁与辣油另计'],
  ['卤鸡腿', [], [190,18,11,3], [140,260], 120, '鸡腿卤制，带皮或去皮差异大'],
  ['卤蛋', [], [150,12,10,3], [120,180], 55, '鸡蛋卤制，每个约 55 g'],
  ['烤肠', ['烤香肠'], [280,10,22,8], [220,340], 50, '含肉肠或淀粉肠烤制，含脂量随配方变化'],
  ['关东煮', [], [90,6,3,9], [55,150], 300, '萝卜、豆腐、鱼丸等煮制，按混合一碗估算'],
  ['卤肉饭', [], [185,8,8,20], [140,260], 350, '米饭、卤猪肉与卤汁，肥瘦比例可变'],
  ['咖喱鸡饭', ['咖喱饭'], [155,8,5,19], [110,230], 400, '米饭、鸡肉、土豆胡萝卜与咖喱汁'],
  ['炸鸡腿', ['炸鸡'], [290,19,18,11], [230,380], 120, '鸡腿裹粉油炸，含油量较高'],
  ['鸡排', ['炸鸡排'], [300,18,19,14], [240,400], 150, '鸡胸肉裹粉油炸，厚度与含油量可变'],
  ['薯条', ['炸薯条'], [310,4,16,38], [260,420], 110, '土豆条油炸，吸油量较高'],
  ['香辣鸡腿堡', ['鸡腿堡'], [240,12,12,24], [190,320], 190, '面包、炸鸡腿、生菜与酱料，速食快餐通用估算'],
  ['牛肉汉堡', ['芝士汉堡'], [250,13,11,26], [200,330], 180, '面包、牛肉饼、芝士与酱料，速食快餐通用估算'],
  ['披萨', ['比萨'], [260,11,10,30], [200,340], 120, '饼底、芝士与配料烘烤，芝士用量可变'],
  ['鸡肉沙拉', ['蔬菜鸡肉沙拉','鸡肉蔬菜沙拉'], [90,9,3,6], [60,150], 300, '鸡胸肉、生菜等蔬菜与油醋汁或沙拉酱，酱汁另计'],
  ['三明治', [], [220,10,8,26], [170,300], 150, '切片面包、火腿蛋或鸡肉与酱料'],
  ['珍珠奶茶', ['奶茶'], [90,1,3.5,13], [60,150], 500, '茶底、奶精/牛奶、糖浆与珍珠，按 500 ml 全糖估算'],
  ['柠檬茶', ['冰柠檬茶'], [35,0.2,0,9], [20,70], 500, '红茶、柠檬与糖，按 500 ml 少糖至常规糖估算'],
  ['水果茶', [], [30,0.2,0,7.5], [15,60], 500, '茶底与水果、糖浆，按 500 ml 估算'],
  ['拿铁咖啡', ['拿铁'], [50,2.5,2.8,3.8], [35,90], 350, '浓缩咖啡加牛奶，按 350 ml 杯型估算'],
  ['美式咖啡', ['美式'], [2,0.3,0,0.3], [1,6], 350, '浓缩咖啡加水，不加糖奶'],
  ['可乐鸡翅', [], [210,16,13,6], [160,300], 180, '鸡翅与可乐、酱油焖烧，收汁程度可变'],
  ['辣子鸡', [], [240,18,16,6], [180,340], 180, '鸡丁油炸后与干辣椒炒制，含油量高'],
  ['白切鸡', [], [180,20,11,2], [140,260], 120, '整鸡浸熟切块，带皮；姜葱蘸料另计'],
  ['酱牛肉', ['卤牛肉'], [200,25,10,4], [160,260], 100, '牛腱卤制切片'],
  ['拍黄瓜', ['凉拌黄瓜'], [45,1.5,3.5,3], [25,80], 150, '黄瓜拍碎拌蒜醋辣油，用油量可变'],
  ['凉拌木耳', [], [50,1.5,3,5], [30,90], 150, '泡发木耳焯水拌调料，用油量可变'],
  ['清蒸鲈鱼', [], [120,20,4,1], [90,170], 200, '鲈鱼清蒸淋豉油，按可食鱼肉估算'],
  ['水煮鱼', [], [165,14,11,3], [110,260], 300, '鱼片在辣椒油汤中汆烫，含油量高'],
  ['干锅花菜', [], [140,4,11,8], [90,240], 250, '花菜与五花肉/腊肉干锅炒制，含油量高'],
  ['手撕包菜', [], [90,2,5,9], [55,160], 200, '包菜干辣椒快炒，含油量中等'],
  ['西红柿炖牛腩', ['番茄牛腩'], [120,11,7,4], [80,200], 300, '牛腩与番茄慢炖，带汤汁'],
  ['土豆炖牛肉', ['土豆烧牛肉'], [130,10,7,8], [90,210], 300, '牛肉块、土豆与酱汁炖制'],
  ['排骨炖豆角', ['豆角炖排骨'], [150,10,10,5], [100,240], 300, '猪排骨与豆角炖制，含骨按可食部估算'],
  ['清炒时蔬', ['炒青菜'], [60,2,4,4], [35,110], 200, '时令绿叶菜与少量油蒜炒制'],
  ['凉面', [], [140,5,4,21], [100,220], 250, '熟面条拌麻酱或辣油调料'],
  ['蛋挞', [], [300,5,16,34], [250,380], 60, '起酥皮与蛋奶液烘烤，每个约 60 g'],
];
// ---- Official published per-serving rows (source URL + date; serving grams is a labelled reference) ----
// 麦当劳中国官网产品页营养计算器数据（2026-01 抓取；页面标注更新 2025-04）：能量 kJ ÷ 4.184 换算 kcal。
const officialRows = [
  ['巨无霸', ['巨无霸汉堡'], 2146, {protein: 27, fat: 26, carbs: 42}, 215, 'https://www.mcdonalds.com.cn/product/Big-Mac', '2025-04'],
  ['麦辣鸡腿汉堡', ['麦辣鸡腿堡'], 2029, {protein: 24, fat: 24, carbs: 42}, 205, 'https://www.mcdonalds.com.cn/product/Spicy-Chicken-Filet', '2025-04'],
  ['板烧鸡腿堡', ['板烧鸡腿汉堡'], 1638, {protein: 23, fat: 17, carbs: 35}, 195, 'https://www.mcdonalds.com.cn/product/Grilled-Chicken-Sandwich', '2025-04'],
  ['麦香鸡', ['麦香鸡汉堡'], 1546, {protein: 15, fat: 17, carbs: 39}, 170, 'https://www.mcdonalds.com.cn/product/McChicken', '2025-04'],
  ['麦乐鸡（4块）', ['麦乐鸡'], 712, {protein: 10, fat: 10, carbs: 11}, 68, 'https://www.mcdonalds.com.cn/product/chicken-mcnuggets-happy-meal-4pcs', '2025-04'],
  ['麦辣鸡翅', [], 937, {protein: 13, fat: 15, carbs: 9}, 105, 'https://www.mcdonalds.com.cn/product/Spicy-McWings', '2025-04'],
  ['麦香鱼', [], 1359, {protein: 16, fat: 13, carbs: 35}, 140, 'https://www.mcdonalds.com.cn/product/Filet-O-Fish', '2025-04'],
  ['双层吉士汉堡', ['双层芝士汉堡'], 1796, {protein: 27, fat: 22, carbs: 31}, 165, 'https://www.mcdonalds.com.cn/product/Double-Cheeseburger', '2025-04'],
  ['脆薯饼', [], 612, {protein: 1, fat: 9, carbs: 14}, 60, 'https://www.mcdonalds.com.cn/product/Hash-Brown', '2025-04'],
  ['奥利奥麦旋风', ['麦旋风'], 1115, {protein: 5, fat: 9, carbs: 40}, 165, 'https://www.mcdonalds.com.cn/product/oreo-mcflurry', '2025-04'],
];
const dishLines = dishes.map(d => {
  const [name, aliases, values, range, portion, recipe] = d;
  return `  dish(${JSON.stringify(name)}, ${JSON.stringify(aliases)}, ${JSON.stringify(values)}, `
    + `${JSON.stringify(range)}, ${portion}, ${JSON.stringify(recipe)});`;
}).join('\n');
const officialLines = officialRows.map(o => {
  const [name, aliases, energyKj, serving, servingGrams, sourceUrl, sourceDate] = o;
  return `  official(${JSON.stringify(name)}, ${JSON.stringify(aliases)}, ${energyKj}, ${JSON.stringify(serving)}, `
    + `${servingGrams}, ${JSON.stringify(sourceUrl)}, ${JSON.stringify(sourceDate)});`;
}).join('\n');
// ---- Chinese food composition table (6th ed.) rows: generated by tools/import-cn-food-composition.mjs ----
const cnCataloguePath = path.join(here, 'cn-food-catalogue.json');
const cnRows = existsSync(cnCataloguePath) ? JSON.parse(readFileSync(cnCataloguePath, 'utf8')) : [];
const cnLines = cnRows.map(r => {
  const [code, name, category, kcal, protein, fat, carbs] = r;
  return `  cnFood(${JSON.stringify(code)}, ${JSON.stringify(name)}, ${JSON.stringify(category)}, `
    + `[${kcal}, ${protein}, ${fat}, ${carbs}]);`;
}).join('\n');
// ---- Assemble app/src/main/assets/food-models.js from the template ----
const ingredientLines = ingredients.map(r => {
  const note = r.note + ' 数据：USDA FoodData Central SR Legacy，fdcId ' + r.fdcId + '（' + r.description + '）。';
  return `  add(${JSON.stringify(r.name)}, ${JSON.stringify(r.aliases)}, ${JSON.stringify(r.category)}, `
    + `${JSON.stringify(r.basis)}, ${JSON.stringify(r.per100)}, ${r.portion}, ${JSON.stringify(note)}, ${JSON.stringify(r.fdcId)});`;
}).join('\n');
const template = readFileSync(path.join(here, 'food-models.template.js'), 'utf8');
for (const marker of ['/*@@INGREDIENTS@@*/', '/*@@DISHES@@*/', '/*@@OFFICIAL@@*/', '/*@@CNFOOD@@*/']) {
  if (template.split(marker).length !== 2) throw new Error('template marker missing or repeated: ' + marker);
}
const output = template.replace('/*@@INGREDIENTS@@*/', () => ingredientLines)
  .replace('/*@@DISHES@@*/', () => dishLines)
  .replace('/*@@OFFICIAL@@*/', () => officialLines)
  .replace('/*@@CNFOOD@@*/', () => cnLines);
const target = path.join(root, 'app', 'src', 'main', 'assets', 'food-models.js');
writeFileSync(target, output, 'utf8');
console.log('wrote ' + path.relative(root, target) + ': ' + ingredients.length + ' USDA ingredients + '
  + dishes.length + ' illustrative dishes + ' + officialRows.length + ' official published rows + '
  + cnRows.length + ' CN food composition rows = '
  + (ingredients.length + dishes.length + officialRows.length + cnRows.length) + ' entries, ' + output.length + ' chars');
