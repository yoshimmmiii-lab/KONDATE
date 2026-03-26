"use client";

import { useState, useRef, useCallback } from "react";
import type { WeeklyPlan, Meal, BentoMeal, VacationType } from "@/lib/types";
import { getVacationLabel } from "@/lib/vacation";

// ----------------------------------------------------------------
// Types & constants
// ----------------------------------------------------------------

type InputMode = "text" | "voice" | "photo";

const SHOPPING_CATEGORIES = [
  { key: "seafood" as const, label: "魚介類", emoji: "🐟" },
  { key: "meat" as const, label: "肉類", emoji: "🥩" },
  { key: "vegetables" as const, label: "野菜類", emoji: "🥦" },
  { key: "dairy" as const, label: "乳製品", emoji: "🥛" },
  { key: "seasonings" as const, label: "調味料", emoji: "🧂" },
  { key: "others" as const, label: "その他", emoji: "📦" },
] as const;

// ----------------------------------------------------------------
// Sub-components
// ----------------------------------------------------------------

const GENRE_STYLE: Record<string, { bg: string; text: string }> = {
  和食: { bg: "bg-red-100", text: "text-red-700" },
  洋食: { bg: "bg-blue-100", text: "text-blue-700" },
  中華: { bg: "bg-yellow-100", text: "text-yellow-700" },
  その他: { bg: "bg-gray-100", text: "text-gray-600" },
};

function MealCard({
  meal,
  isExpanded,
  onToggle,
}: {
  meal: Meal;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const isFish = meal.mainIngredientType === "fish";
  const dayShort = meal.day.replace("曜", "");
  const genreStyle = GENRE_STYLE[meal.genre] ?? GENRE_STYLE["その他"];

  return (
    <div
      className={`rounded-2xl border-2 overflow-hidden ${
        isFish ? "border-sky-200" : "border-orange-100"
      }`}
    >
      <button
        onClick={onToggle}
        className={`w-full text-left p-4 ${
          isFish ? "bg-sky-50 hover:bg-sky-100" : "bg-orange-50 hover:bg-orange-100"
        } transition-colors`}
      >
        {/* Row 1: day + badges + time */}
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                isFish ? "bg-sky-200 text-sky-800" : "bg-orange-200 text-orange-800"
              }`}
            >
              {dayShort}
            </span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${genreStyle.bg} ${genreStyle.text}`}>
              {meal.genre}
            </span>
            {isFish && <span className="text-xs text-sky-600">🐟</span>}
            {meal.isTimeSaving && (
              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                ⚡ 時短
              </span>
            )}
          </div>
          <span className="text-xs text-gray-400">⏱ {meal.cookingTime}分</span>
        </div>

        {/* Row 2: main dish */}
        <p className="font-bold text-gray-800 text-base mt-1">{meal.dishName}</p>

        {/* Row 3: carb + side dishes */}
        <div className="mt-1.5 flex flex-wrap gap-1">
          {meal.carbohydrate && (
            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
              🍚 {meal.carbohydrate}
            </span>
          )}
          {meal.sideDishes?.map((side, i) => (
            <span key={i} className="text-xs bg-white text-gray-600 px-2 py-0.5 rounded-full border border-gray-200">
              {side}
            </span>
          ))}
        </div>

        {meal.notes && (
          <p className="mt-1.5 text-xs text-gray-400">{meal.notes}</p>
        )}
        <p className="mt-1.5 text-xs text-gray-400">
          {isExpanded ? "▲ 閉じる" : "▼ レシピを見る"}
        </p>
      </button>

      {isExpanded && (
        <div className="p-4 bg-white border-t border-gray-100 space-y-4">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
              材料（4人分）
            </p>
            <div className="flex flex-wrap gap-1.5">
              {meal.ingredients.map((ing, i) => (
                <span
                  key={i}
                  className="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-lg"
                >
                  {ing.name}{" "}
                  <span className="text-gray-400">{ing.amount}</span>
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
              作り方
            </p>
            <ol className="space-y-2">
              {meal.steps.map((step, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-gray-700">
                  <span className="shrink-0 font-bold text-orange-400">{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

const BOX_TYPE_ICON: Record<string, string> = {
  "一段仕切りなし": "🍱",
  "一段仕切りあり": "🧺",
  "ランチジャー": "🫙",
};

function BentoCard({ bento }: { bento: BentoMeal }) {
  const dayShort = bento.day.replace("曜", "");
  const boxIcon = BOX_TYPE_ICON[bento.boxType] ?? "🍱";

  return (
    <div className="rounded-2xl border-2 border-yellow-200 bg-yellow-50 p-4">
      {/* Header row */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold bg-yellow-200 text-yellow-800 px-2 py-0.5 rounded-full">
          {dayShort}
        </span>
        <span className="text-xs text-yellow-700">
          {boxIcon} {bento.boxType}
        </span>
      </div>

      {/* Main dish */}
      <p className="mt-2 font-bold text-gray-800">{bento.mainDish}</p>

      {/* Side dishes */}
      <div className="mt-1.5 flex flex-wrap gap-1">
        {bento.sideDishes.map((side, i) => (
          <span
            key={i}
            className="text-xs bg-white text-gray-600 px-2.5 py-0.5 rounded-full border border-yellow-200"
          >
            {side}
          </span>
        ))}
      </div>

      {/* Color note */}
      {bento.colorNote && (
        <p className="mt-1.5 text-xs text-yellow-700">🎨 {bento.colorNote}</p>
      )}

      {bento.notes && (
        <p className="mt-1 text-xs text-gray-500">{bento.notes}</p>
      )}
    </div>
  );
}

function LoadingGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border-2 border-gray-100 bg-gray-50 p-4 animate-pulse h-28"
        />
      ))}
    </div>
  );
}

// ----------------------------------------------------------------
// Main page
// ----------------------------------------------------------------

export default function Home() {
  const [ingredients, setIngredients] = useState("");
  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzingPhoto, setIsAnalyzingPhoto] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [mealPlan, setMealPlan] = useState<WeeklyPlan | null>(null);
  const [vacationType, setVacationType] = useState<VacationType>(null);
  const [expandedMeal, setExpandedMeal] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());

  const fileInputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  // ---- Generate meal plan ----

  const handleGenerate = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setExpandedMeal(null);

    try {
      const res = await fetch("/api/meal-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error ?? "API error");

      setMealPlan(data.plan);
      setVacationType(data.vacationType);
      setCheckedItems(new Set());
    } catch {
      setError("献立の生成に失敗しました。しばらく経ってから再試行してください。");
    } finally {
      setIsLoading(false);
    }
  }, [ingredients]);

  // ---- Voice input ----

  const handleVoiceToggle = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    const SpeechRecognitionClass = w.SpeechRecognition ?? w.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      setError("このブラウザは音声入力に対応していません。Chrome をお試しください。");
      return;
    }

    const recognition = new SpeechRecognitionClass();
    recognition.lang = "ja-JP";
    recognition.continuous = false;
    recognition.interimResults = false;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript: string = event.results[0][0].transcript;
      setIngredients((prev) => (prev ? `${prev}、${transcript}` : transcript));
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [isListening]);

  // ---- Photo input ----

  const handlePhotoChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setIsAnalyzingPhoto(true);
      setError(null);

      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        try {
          const res = await fetch("/api/image-analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: base64 }),
          });
          const data = await res.json();
          if (!res.ok || data.error) throw new Error(data.error ?? "API error");

          setIngredients((prev) =>
            prev ? `${prev}\n${data.ingredients}` : data.ingredients
          );
          setInputMode("text");
        } catch {
          setError("画像の解析に失敗しました。");
        } finally {
          setIsAnalyzingPhoto(false);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      };
      reader.readAsDataURL(file);
    },
    []
  );

  // ---- Shopping list checkbox ----

  const toggleItem = useCallback((id: string) => {
    setCheckedItems((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  // ---- Copy shopping list (未チェックのみ) ----

  const copyShoppingList = useCallback(() => {
    if (!mealPlan) return;
    const lines = ["【買い出しリスト】"];
    SHOPPING_CATEGORIES.forEach(({ key, label, emoji }) => {
      const items = mealPlan.shoppingList[key];
      const unchecked = items.filter((item) => !checkedItems.has(`${key}-${item}`));
      if (unchecked.length > 0) {
        lines.push(`\n${emoji} ${label}`);
        unchecked.forEach((item) => lines.push(`・${item}`));
      }
    });
    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [mealPlan, checkedItems]);

  // ----------------------------------------------------------------
  // Render
  // ----------------------------------------------------------------

  return (
    <div className="min-h-screen bg-orange-50">
      {/* ---- Header ---- */}
      <header className="bg-orange-500 text-white px-4 py-4 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">🍱 家族の週間献立</h1>
            <p className="text-orange-100 text-xs mt-0.5">
              福岡市・4人家族 ／ 月〜金の夕飯
            </p>
          </div>
          {vacationType && (
            <span className="bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1.5 rounded-full shadow-sm">
              {getVacationLabel(vacationType)}中
            </span>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        {/* ---- Ingredient input ---- */}
        <section className="bg-white rounded-2xl shadow-sm p-5">
          <h2 className="font-bold text-gray-700 mb-3 text-sm uppercase tracking-wide">
            今ある食材を入力
          </h2>

          {/* Mode selector */}
          <div className="flex gap-2 mb-4">
            {(
              [
                { id: "text", label: "✏️ テキスト" },
                { id: "voice", label: "🎤 音声" },
                { id: "photo", label: "📷 写真" },
              ] as { id: InputMode; label: string }[]
            ).map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setInputMode(id)}
                className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors ${
                  inputMode === id
                    ? "bg-orange-500 text-white shadow-sm"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Text mode */}
          {inputMode === "text" && (
            <textarea
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              placeholder="例：鶏もも肉、豆腐、ほうれん草、玉ねぎ、卵..."
              className="w-full h-24 p-3 border border-gray-200 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-orange-300 placeholder-gray-300"
            />
          )}

          {/* Voice mode */}
          {inputMode === "voice" && (
            <div className="text-center py-4 space-y-3">
              <button
                onClick={handleVoiceToggle}
                className={`w-20 h-20 rounded-full text-3xl shadow-lg transition-all ${
                  isListening
                    ? "bg-red-500 text-white scale-110 animate-pulse"
                    : "bg-orange-500 text-white hover:bg-orange-600 active:scale-95"
                }`}
              >
                🎤
              </button>
              <p className="text-sm text-gray-500">
                {isListening ? "聞いています…" : "タップして話す"}
              </p>
              {ingredients && (
                <div className="mt-2 p-3 bg-gray-50 rounded-xl text-sm text-gray-700 text-left whitespace-pre-wrap">
                  {ingredients}
                </div>
              )}
            </div>
          )}

          {/* Photo mode */}
          {inputMode === "photo" && (
            <div className="text-center py-4 space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoChange}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isAnalyzingPhoto}
                className="w-20 h-20 rounded-full bg-orange-500 text-white text-3xl shadow-lg hover:bg-orange-600 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isAnalyzingPhoto ? "⌛" : "📷"}
              </button>
              <p className="text-sm text-gray-500">
                {isAnalyzingPhoto
                  ? "食材を解析中…"
                  : "タップして冷蔵庫・食材を撮影"}
              </p>
            </div>
          )}
        </section>

        {/* ---- Family info chip ---- */}
        <div className="flex flex-wrap gap-2 px-1">
          <span className="text-xs bg-white border border-gray-200 text-gray-500 px-3 py-1 rounded-full">
            パパ：ナチュラルチーズ・お餅NG
          </span>
          <span className="text-xs bg-white border border-gray-200 text-gray-500 px-3 py-1 rounded-full">
            長女：酸味苦手（週1回少量OK）
          </span>
          <span className="text-xs bg-white border border-gray-200 text-gray-500 px-3 py-1 rounded-full">
            月・火は魚メイン
          </span>
          <span className="text-xs bg-white border border-gray-200 text-gray-500 px-3 py-1 rounded-full">
            全品30分以内
          </span>
        </div>

        {/* ---- Generate button ---- */}
        <button
          onClick={handleGenerate}
          disabled={isLoading}
          className="w-full py-4 bg-orange-500 text-white font-bold rounded-2xl text-base shadow-md hover:bg-orange-600 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
        >
          {isLoading ? "✨ 献立を考えています…" : "🍽️ 今週の献立を提案する"}
        </button>

        {/* ---- Error ---- */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            ⚠️ {error}
          </div>
        )}

        {/* ---- Loading skeleton ---- */}
        {isLoading && (
          <section>
            <div className="h-6 w-32 bg-gray-200 rounded animate-pulse mb-3" />
            <LoadingGrid />
          </section>
        )}

        {/* ---- Meal plan results ---- */}
        {!isLoading && mealPlan && (
          <>
            {/* Dinner */}
            <section>
              <h2 className="font-bold text-gray-800 text-lg mb-3">
                🍽️ 今週の夕飯
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mealPlan.meals.map((meal) => (
                  <MealCard
                    key={meal.day}
                    meal={meal}
                    isExpanded={expandedMeal === meal.day}
                    onToggle={() =>
                      setExpandedMeal(
                        expandedMeal === meal.day ? null : meal.day
                      )
                    }
                  />
                ))}
              </div>
            </section>

            {/* Bento (vacation only) */}
            {mealPlan.bentoMeals && mealPlan.bentoMeals.length > 0 && (
              <section>
                <h2 className="font-bold text-gray-800 text-lg mb-3">
                  🎒{" "}
                  {vacationType ? getVacationLabel(vacationType) : "お休み"}
                  のお弁当
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mealPlan.bentoMeals.map((bento) => (
                    <BentoCard key={bento.day} bento={bento} />
                  ))}
                </div>
              </section>
            )}

            {/* Shopping list */}
            <section className="bg-white rounded-2xl shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-800 text-lg">
                  🛒 買い出しリスト
                </h2>
                <button
                  onClick={copyShoppingList}
                  className="text-sm text-orange-500 hover:text-orange-700 font-medium transition-colors"
                >
                  {copied ? "✅ コピーしました" : "📋 コピー（未チェック）"}
                </button>
              </div>
              <div className="space-y-4">
                {SHOPPING_CATEGORIES.map(({ key, label, emoji }) => {
                  const items = mealPlan.shoppingList[key];
                  if (!items || items.length === 0) return null;
                  return (
                    <div key={key}>
                      <p className="text-xs font-semibold text-gray-500 mb-1.5">
                        {emoji} {label}
                      </p>
                      <ul className="space-y-1">
                        {items.map((item) => {
                          const id = `${key}-${item}`;
                          const checked = checkedItems.has(id);
                          return (
                            <li key={id}>
                              <label className="flex items-center gap-3 cursor-pointer group">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleItem(id)}
                                  className="w-5 h-5 rounded accent-orange-500 cursor-pointer shrink-0"
                                />
                                <span
                                  className={`text-sm transition-colors ${
                                    checked
                                      ? "line-through text-gray-300"
                                      : "text-gray-700 group-hover:text-orange-600"
                                  }`}
                                >
                                  {item}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
