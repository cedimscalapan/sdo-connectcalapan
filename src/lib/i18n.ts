import { FIL } from "./i18n-fil";
import type { Lang } from "./types";

export type Params = Record<string, string | number>;
export type T = (text: string, params?: Params) => string;

/**
 * English text is the key. Filipino comes from FIL; a missing entry falls back
 * to English so a new string never breaks a screen.
 */
export function translate(lang: Lang, text: string, params?: Params): string {
  let out = lang === "fil" ? (FIL[text] ?? text) : text;
  if (params) {
    for (const [key, value] of Object.entries(params))
      out = out.split(`{${key}}`).join(String(value));
  }
  return out;
}
