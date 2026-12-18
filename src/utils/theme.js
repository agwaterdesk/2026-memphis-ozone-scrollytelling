import { readable } from "svelte/store";

export const isDarkMode = readable(false, (set) => {
  if (typeof window === "undefined" || !window.matchMedia) return;
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  set(query.matches);
  const handler = (e) => set(e.matches);
  query.addEventListener("change", handler);
  return () => query.removeEventListener("change", handler);
});
