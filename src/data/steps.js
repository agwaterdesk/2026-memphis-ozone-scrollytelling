// Narrative steps. Fields: highlight, reveal (initial draw-on), annotate ({ series, year, label }).

// Steps: OzoneMonitorsLineChart.svelte
export const monitorLineSteps = [
  {
    id: "lines-intro",
    reveal: true,
    highlight: null,
    monochromeExcept: "Memphis NCORE site",
    text: "",
  },
  {
    id: "lines-count",
    highlight: null,
    monochromeExcept: "Memphis NCORE site",
    text: "That means air was unsafe to breathe approximately one day per week from July through October.",
  },
];

// Steps: OzoneAlertDaysBarChart.svelte
export const alertDaysSteps = [
  {
    id: "alerts-trend",
    reveal: true,
    highlight: null,
    text: "Health alerts show a similar trend.",
  },
  {
    id: "alerts-intro",
    highlight: null,
    text: "The Shelby County Health Department issues air quality alerts for unhealthy levels of ozone. Those alerts include forecasts and same-day advisories. The releases generally recommend limiting prolonged outdoor exertion, particularly for sensitive groups.",
  },
  {
    id: "alerts-record",
    highlight: null,
    highlightYears: [2026, 2026],
    text: "This year, the department issued health alerts for ozone on the most days since at least 2008.",
  },
];

// Steps: OzoneExceedanceSimpleBarChart.svelte (overlay)
export const exceedanceSimpleSteps = [
  {
    id: "exceedance-simple-intro",
    reveal: true,
    minYear: 2013,
    highlightYears: [2026, 2026],
    text: "It’s the highest number of daily violations in a single year since 2012.",
  },
];

// Steps: OzoneExceedanceSimpleBarChart.svelte (side-by-side recap)
export const exceedanceSimpleSideSteps = [
  {
    id: "exceedance-simple-side-recap",
    reveal: true,
    entrance: "instant",
    minYear: 2013,
    text: "The recent uptick threatens to reverse Memphis’ progress in combating ozone.",
  },
  {
    id: "exceedance-simple-side-early-2010s",
    minYear: 2006,
    title: "Days exceeding the EPA ozone standard, 2006-2026",
    text: "Memphis hasn’t seen so many high-ozone days since the early 2010s.",
  },
  {
    id: "exceedance-simple-side-history",
    minYear: 2006,
    title: "Days exceeding the EPA ozone standard, 2006-2026",
    text: "Tighter federal regulations on vehicle emissions and power plants helped these levels come down dramatically — in Memphis, to an average of just five high-ozone days a year between 2013 and 2020.",
  },
  {
    id: "exceedance-simple-side-rising-again",
    minYear: 2006,
    title: "Days exceeding the EPA ozone standard, 2006-2026",
    highlightYears: [2021, 2026],
    text: "But since 2021, ozone has been rising again.",
  },
  {
    id: "exceedance-simple-side-data-centers",
    minYear: 2006,
    title: "Days exceeding the EPA ozone standard, 2006-2026",
    highlightYears: [2024, 2026],
    text: "During that time, Memphis has welcomed several new industrial facilities, including two massive data centers built by SpaceX Super Intelligence, Elon Musk’s artificial intelligence company formerly known as xAI.",
  },
  {
    id: "exceedance-simple-side-turbines",
    minYear: 2006,
    title: "Days exceeding the EPA ozone standard, 2006-2026",
    highlightYears: [2024, 2026],
    text: "These data centers are primarily powered by methane gas turbines, which emit large amounts of ozone-forming pollutants.",
  },
];

// Steps: OzoneExceedanceSimpleBarChart.svelte (side-by-side, standard recap)
export const exceedanceStandardSteps = [
  {
    id: "exceedance-standard-recap",
    reveal: true,
    entrance: "instant",
    minYear: 2006,
    text: "We’ve already referenced days exceeding the EPA’s current ozone limit, which was set in 2015 at 70 parts per billion. That means that out of every billion air molecules, ozone makes up 70.",
  },
];

// Steps: OzoneExceedanceStackedBarChart.svelte
export const exceedanceStackedSteps = [
  {
    id: "exceedance-stacked-casac",
    reveal: true,
    minYear: 2006,
    highlightSegment: "casac",
    text: "An EPA scientific advisory committee concluded in 2023 this limit was not low enough to protect public health and recommended bringing it down to 55-60 parts per billion.",
  },
  {
    id: "exceedance-stacked-2026",
    minYear: 2006,
    highlightSegment: "casac",
    highlightYears: [2026, 2026],
    text: "If we consider that stricter threshold, Memphis had unsafe air 82 days this year. That’s more than one every five days.",
  },
];

// Steps: OzoneDesignValueLineChart.svelte
export const designValueSteps = [
  {
    id: "designvalue-intro-standard",
    reveal: true,
    highlight: null,
    text: "Even under the EPA’s more conservative calculation, Memphis has violated national air quality standards for at least three years.",
  },
  {
    id: "designvalue-intro-method",
    highlight: null,
    text: "The EPA is careful about how it measures compliance with federal pollution limits. The agency calculates a “design value” that represents a three-year average of daily maximum ozone levels over an eight-hour period.",
  },
  {
    id: "designvalue-intro-exclusions",
    highlight: null,
    text: "And the EPA automatically eliminates the top three ozone days per year, as well as days affected by “exceptional” events like wildfires, to guard against outliers that skew the numbers. The lower the score, the better.",
  },
  {
    id: "designvalue-exceed-2023",
    highlight: "area",
    showExceedance: true,
    text: "But even with these exclusions, Memphis has exceeded the legal limits since at least 2023.",
  },
];

// Steps: OzoneAlaStackedBarChart.svelte
export const alaSteps = [
  {
    id: "ala-intro",
    reveal: true,
    highlight: null,
    text: "The American Lung Association provides yet another way to measure Memphis’ ozone pollution. To assess ozone’s public health risk, this national nonprofit calculates a three-year air quality “grade” based on daily ozone levels.",
  },
  {
    id: "ala-methodology",
    highlight: null,
    text: "We replicated the ALA’s methodology through 2026 using EPA monitoring data. Our calculations show that Memphis has consistently failed the ALA’s air quality evaluation over the last decade.",
  },
  {
    id: "ala-shelby",
    highlight: "Shelby",
    text: "Under this methodology, Shelby County, Tennessee, scores an ‘F’ in nine out of the last 10 years.",
  },
  {
    id: "ala-other-counties",
    highlight: ["DeSoto", "Crittenden"],
    text: "If scored today, DeSoto County, Mississippi, and Crittenden County, Arkansas — the other two counties that share the Memphis metropolitan region — would also both earn a ‘D’ for 2024-2026.",
  },
];
