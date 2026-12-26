import type { Lang } from "./types.ts";

const pad = (n: number) => String(n).padStart(2, "0");

export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseYmd(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(date: string, n: number): string {
  const d = parseYmd(date);
  d.setDate(d.getDate() + n);
  return ymd(d);
}

/** Timestamp of a local date ("2026-01-05") and time ("09:30"). */
export function at(date: string, time: string): number {
  const d = parseYmd(date);
  const [h, mi] = time.split(":").map(Number);
  d.setHours(h ?? 0, mi ?? 0, 0, 0);
  return d.getTime();
}

export const toMinutes = (time: string) => {
  const [h, mi] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (mi ?? 0);
};
export const fromMinutes = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

const locale = (lang: Lang) => (lang === "fil" ? "fil-PH" : "en-PH");

export function fmtClock(time: string, lang: Lang = "en"): string {
  return new Date(at("2000-01-01", time)).toLocaleTimeString(locale(lang), {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function fmtTime(ts: number, lang: Lang = "en"): string {
  return new Date(ts).toLocaleTimeString(locale(lang), { hour: "numeric", minute: "2-digit" });
}

export function fmtDate(date: string, lang: Lang = "en"): string {
  return parseYmd(date).toLocaleDateString(locale(lang), {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function fmtDateTime(ts: number, lang: Lang = "en"): string {
  return new Date(ts).toLocaleString(locale(lang), {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
