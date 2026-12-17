import { readable } from "svelte/store";

// Mirrors the page's own single-column mobile breakpoint (see the
// @media (max-width: 760px) rules in App.svelte) so chart-level
// adjustments (tick density, axis text size, taller mobile charts) switch
// over at the same point the layout itself collapses to one column.
export const isMobile = readable(false, (set) => {
  if (typeof window === "undefined" || !window.matchMedia) return;
  const query = window.matchMedia("(max-width: 760px)");
  set(query.matches);
  const handler = (e) => set(e.matches);
  query.addEventListener("change", handler);
  return () => query.removeEventListener("change", handler);
});
