export const AQI_CATEGORY_ORDER = ["Good", "Moderate", "Orange", "Red", "Purple", "Maroon"];

export const AQI_COLORS = {
  Good: "#00E400",
  Moderate: "#FFFF00",
  Orange: "#FF7E00",
  Red: "#FF0000",
  Purple: "#8F3F97",
  Maroon: "#7E0023",
};

export const AQI_CATEGORY_LABELS = {
  Good: "Good",
  Moderate: "Moderate",
  Orange: "Unhealthy for Sensitive Groups (Orange)",
  Red: "Unhealthy (Red)",
  Purple: "Very Unhealthy (Purple)",
  Maroon: "Hazardous (Maroon)",
};

export const NO_DATA_COLOR = "#D9D9D9";

/** @param {number|null|undefined} ppb */
export function ozoneAqiCategory(ppb) {
  if (ppb === null || ppb === undefined || Number.isNaN(ppb)) return null;
  if (ppb <= 54) return "Good";
  if (ppb <= 70) return "Moderate";
  if (ppb <= 85) return "Orange";
  if (ppb <= 105) return "Red";
  if (ppb <= 200) return "Purple";
  return "Maroon";
}
