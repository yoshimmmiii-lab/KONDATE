import Anthropic from "@anthropic-ai/sdk";
import { detectVacation, getVacationLabel, getCurrentSeason } from "@/lib/vacation";
import type { VacationType } from "@/lib/types";

const client = new Anthropic();

/**
 * LLMが文字列値の中に改行をそのまま出力することがある。
 * JSON仕様では文字列内のリテラル改行は不正なので \n にエスケープする。
 */
function repairJSON(jsonStr: string): string {
  let result = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < jsonStr.length; i++) {
    const ch = jsonStr[i];

    if (escaped) {
      result += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      result += ch;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      result += ch;
      continue;
    }
    if (inString && ch === "\n") {
      result += "\\n";
      continue;
    }
    if (inString && ch === "\r") {
      continue; // CR を無視
    }
    result += ch;
  }

  return result;
}

function extractJSON(text: string): string {
  // ```json ... ``` ブロックを優先的に取り出す（貪欲マッチで最長を取得）
  const jsonMatch = text.match(/```json\n?([\s\S]+)\n?```/);
  if (jsonMatch) return repairJSON(jsonMatch[1].trim());
  // フォールバック：最初の { から最後の } まで
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end !== -1) return repairJSON(text.slice(start, end + 1));
  throw new Error("No JSON found in response");
}

function buildPrompt(
  ingredients: string,
  vacationType: VacationType,
  season: string
): string {
  const hasIngredients = ingredients.trim().length > 0;

  const bentoBoxRule = vacationType
    ? `
【お弁当のルール（${getVacationLabel(vacationType)}中のみ）】
- 対象：長女（小1）のお弁当（1人分）
- 20分以内で作れるもの
- 前日の夕飯の残りをアレンジして使える場合は積極的に活用
- 彩り（赤・黄・緑）を意識し、colorNoteに彩り食材を記載
- 小1が食べやすいサイズ・形にする
- お弁当箱は曜日ごとに異なる（boxTypeを必ず指定）：
  - 月曜・木曜 → 一段仕切りなし（そぼろ丼・チャーハン・オムライスなど一面に盛るメニュー向き）
  - 火曜・金曜 → 一段仕切りあり（おかず数品を詰める定番スタイル）
  - 水曜 → ランチジャー（保温スープジャー付き。温かいスープ・カレーうどん・リゾット等）`
    : "";

  const vacationNote = vacationType
    ? `\n現在${getVacationLabel(vacationType)}中です。夕飯献立に加えて、長女のお弁当献立も月〜金の5日分提案してください（bentoMealsに含める）。${bentoBoxRule}`
    : "\nbentoMealsは空配列にしてください。";

  const ingredientNote = hasIngredients
    ? `\n\n【現在手元にある食材】\n${ingredients}\n\nこれらを優先的に使用し、手元にある食材は買い出しリストに含めないでください。`
    : "";

  return `福岡市在住・4人家族（パパ・ママ・長女小1・次女2歳）の月〜金5日分の夕飯献立を提案してください。${vacationNote}${ingredientNote}

【家族の制限・好み】
- 月曜・火曜の主菜は必ず魚料理（mainIngredientTypeを"fish"に）
- 全レシピ30分以内（cookingTimeは全品合計の目安、分単位）
- パパのNG：ナチュラルチーズ（ゴーダ・チェダー・カマンベール・パルメザン等）、お餅。プロセスチーズはOK
- 長女（小1）は酸味が苦手。酢豚・マリネ・南蛮漬け等の強い酸味料理は週1回・少量まで
- 次女（2歳）も食べやすい柔らかさを意識

【ジャンル・バランス】
- 和食・洋食・中華をバランスよく配置し、同じジャンルが3日連続しないこと
- 現在の季節は「${season}」。旬の食材（魚・野菜・果物）を積極的に取り入れること
  （例：春→菜の花・新玉ねぎ・アサリ・カツオ、夏→ゴーヤ・オクラ・アジ・イワシ、
        秋→さつまいも・きのこ・サンマ・サバ、冬→白菜・ほうれん草・カキ・ブリ）
- 旬だけでなく、カレー・ハンバーグ・唐揚げ・肉じゃが・野菜炒め等の定番メニューも週に取り入れる
- 冷凍餃子・レトルトカレー・冷凍食品などの時短アイテムを週1〜2回は活用すること
  （時短アイテム活用の場合はisTimeSavingをtrueにし、買い出しリストに「冷凍餃子1袋」のように記載）
- 福岡の食材・郷土料理（ごぼ天・明太子・博多野菜・鯛・サバ等）を積極活用
- 同じ食材・料理が連続しないよう栄養バランスよく

【品数構成（必須）】
各日の夕飯：主菜1品（dishName）＋副菜または汁物1品（sideDishes）＋炭水化物1品（carbohydrate）

以下のJSON形式のみで回答（説明文不要、必ず\`\`\`jsonで囲む）：

\`\`\`json
{
  "meals": [
    {
      "day": "月曜",
      "dishName": "鮭の照り焼き",
      "sideDishes": ["わかめの味噌汁"],
      "carbohydrate": "白ごはん",
      "genre": "和食",
      "isTimeSaving": false,
      "mainIngredientType": "fish",
      "cookingTime": 25,
      "ingredients": [
        {"name": "鮭", "amount": "4切れ"},
        {"name": "醤油", "amount": "大さじ2"},
        {"name": "みりん", "amount": "大さじ2"}
      ],
      "steps": ["鮭に塩を振り5分置く", "フライパンで両面焼き、調味料を絡める"],
      "notes": "ナチュラルチーズ・お餅不使用"
    }
  ],
  "bentoMeals": [
    {
      "day": "月曜",
      "boxType": "一段仕切りなし",
      "mainDish": "鮭そぼろ丼",
      "sideDishes": ["卵そぼろ", "枝豆"],
      "colorNote": "赤：鮭　黄：卵　緑：枝豆",
      "notes": ""
    }
  ],
  "shoppingList": {
    "seafood": ["鮭 4切れ"],
    "meat": ["鶏もも肉 400g"],
    "vegetables": ["玉ねぎ 2個"],
    "dairy": [],
    "seasonings": ["みりん"],
    "others": []
  }
}
\`\`\`

mealsは月曜〜金曜の5要素。bentoMealsは休暇中のみ5要素、それ以外は空配列。`;
}

export async function POST(request: Request) {
  try {
    const { ingredients } = await request.json();
    const now = new Date();
    const vacationType = detectVacation(now);
    const season = getCurrentSeason(now);
    const prompt = buildPrompt(ingredients ?? "", vacationType, season);

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";

    let json: string;
    try {
      json = extractJSON(text);
    } catch (e) {
      console.error("meal-plan: JSON extraction failed. Raw response:\n", text);
      throw e;
    }

    let plan: unknown;
    try {
      plan = JSON.parse(json);
    } catch (e) {
      console.error("meal-plan: JSON.parse failed. Extracted JSON:\n", json);
      throw e;
    }

    return Response.json({ plan, vacationType });
  } catch (error) {
    console.error("meal-plan error:", error);
    return Response.json(
      { error: "献立の生成に失敗しました。しばらくしてから再試行してください。" },
      { status: 500 }
    );
  }
}
