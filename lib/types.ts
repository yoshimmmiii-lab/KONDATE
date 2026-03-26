export interface Ingredient {
  name: string;
  amount: string;
}

export interface Meal {
  day: string;
  dishName: string;
  sideDishes: string[];      // 副菜・汁物（1〜2品）
  carbohydrate: string;      // 炭水化物（白ごはん・パン等）
  genre: "和食" | "洋食" | "中華" | "その他";
  isTimeSaving: boolean;     // 冷凍食品・レトルト等の時短アイテム活用
  mainIngredientType: "fish" | "meat" | "other";
  cookingTime: number;
  ingredients: Ingredient[];
  steps: string[];
  notes?: string;
}

export type BentoBoxType = "一段仕切りなし" | "一段仕切りあり" | "ランチジャー";

export interface BentoMeal {
  day: string;
  boxType: BentoBoxType;   // 月・木=仕切りなし / 火・金=仕切りあり / 水=ランチジャー
  mainDish: string;
  sideDishes: string[];
  colorNote?: string;      // 彩りメモ（赤・黄・緑の食材）
  notes?: string;
}

export interface ShoppingList {
  seafood: string[];
  meat: string[];
  vegetables: string[];
  dairy: string[];
  seasonings: string[];
  others: string[];
}

export interface WeeklyPlan {
  meals: Meal[];
  bentoMeals?: BentoMeal[];
  shoppingList: ShoppingList;
}

export type VacationType = "spring" | "summer" | "winter" | null;
