import type { VacationType } from "./types";

/**
 * Detect if the given date falls within a school vacation period.
 * Based on Fukuoka City public school schedule.
 *   Spring break: March 25 – April 6
 *   Summer break: July 21 – August 31
 *   Winter break: December 25 – January 7
 */
export function detectVacation(date: Date): VacationType {
  const month = date.getMonth() + 1; // 1–12
  const day = date.getDate();

  if ((month === 3 && day >= 25) || (month === 4 && day <= 6)) return "spring";
  if ((month === 7 && day >= 21) || month === 8) return "summer";
  if ((month === 12 && day >= 25) || (month === 1 && day <= 7)) return "winter";
  return null;
}

export function getCurrentSeason(date: Date): string {
  const month = date.getMonth() + 1;
  if (month >= 3 && month <= 5) return "春";
  if (month >= 6 && month <= 8) return "夏";
  if (month >= 9 && month <= 11) return "秋";
  return "冬";
}

export function getVacationLabel(type: VacationType): string {
  if (type === "spring") return "春休み";
  if (type === "summer") return "夏休み";
  if (type === "winter") return "冬休み";
  return "";
}
