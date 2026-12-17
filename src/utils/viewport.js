import { readable } from "svelte/store";

export const isMobile = readable(false, (set) => {
  if (typeof window === "undefined" || !window.matchMedia) return;
  const query = window.matchMedia("(max-width: 760px)");
  set(query.matches);
  const handler = (e) => set(e.matches);
  query.addEventListener("change", handler);
  return () => query.removeEventListener("change", handler);
});
