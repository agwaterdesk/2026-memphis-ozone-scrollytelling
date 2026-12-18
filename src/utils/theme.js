import { readable } from "svelte/store";

let suppressDark = false;

export function setThemeVariant(variant) {
  suppressDark = variant === "mfp";
}

export const isDarkMode = readable(false, (set) => {
  if (typeof window === "undefined" || !window.matchMedia) return;
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  set(suppressDark ? false : query.matches);
  const handler = (e) => set(suppressDark ? false : e.matches);
  query.addEventListener("change", handler);
  return () => query.removeEventListener("change", handler);
});
