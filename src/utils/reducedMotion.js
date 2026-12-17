import { readable } from "svelte/store";

export const reducedMotion = readable(false, (set) => {
  if (typeof window === "undefined" || !window.matchMedia) return;
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  set(query.matches);
  const handler = (e) => set(e.matches);
  query.addEventListener("change", handler);
  return () => query.removeEventListener("change", handler);
});
