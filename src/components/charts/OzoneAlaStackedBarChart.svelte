<script>
  // ALA "State of the Air" grade table, by county and year.
  // Props: data, highlightCounty (string|string[]|null), revealed (boolean)
  import { isMobile } from "../../utils/viewport.js";

  let { data, width = 760, highlightCounty = null, revealed = false } = $props();

  // Sort order: Shelby first
  const counties = $derived(
    [...data.counties].sort((a, b) => (a.key === "Shelby" ? -1 : b.key === "Shelby" ? 1 : 0))
  );
  const years = $derived(data.years.map((d) => d.year));

  const highlightedCounties = $derived(
    highlightCounty == null ? null : Array.isArray(highlightCounty) ? highlightCounty : [highlightCounty]
  );

  function cellFor(yearRow, countyKey) {
    return yearRow.counties[countyKey] ?? null;
  }

  // Shorten "Co." labels
  function shortLabel(label) {
    return label.replace(/\s*Co\.,/, ",");
  }

  // Partial-year marker
  function isPartialYear(yearRow) {
    return Object.values(yearRow.counties).some((cell) => cell?.partial);
  }

  // Grade text color
  function textColor(grade) {
    return grade === "D" || grade === "F" ? "#ffffff" : "#262626";
  }
</script>

<div class="chart-wrap" style:max-width="{width}px">
  <p class="chart-title">
    {$isMobile
      ? "American Lung Association three-year ozone grades"
      : "American Lung Association three-year ozone grades, Memphis-area counties"}
  </p>

  <div class="table-scroll">
    <table class="grade-table" aria-label="ALA State of the Air-style grade by county and year, 2017-2026">
      <colgroup>
        <col class="corner-col" />
        {#each years as yr (yr)}
          <col />
        {/each}
      </colgroup>
      <thead>
        <tr>
          <th scope="col" class="corner"></th>
          {#each data.years as yearRow (yearRow.year)}
            <th scope="col" class="year-head">{yearRow.year}{isPartialYear(yearRow) ? "*" : ""}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each counties as c (c.key)}
          <tr class:dim={highlightedCounties && !highlightedCounties.includes(c.key)}>
            <th scope="row" class="county-head">{shortLabel(c.label)}</th>
            {#each data.years as yearRow (yearRow.year)}
              {@const cell = cellFor(yearRow, c.key)}
              <td
                class="grade-cell"
                class:revealed
                style:background={revealed && cell?.grade ? data.grades[cell.grade].color : "#f2f2f2"}
                style:color={revealed && cell?.grade ? textColor(cell.grade) : "transparent"}
              >
                {#if cell?.grade}
                  <span class="grade-letter">{cell.grade}</span>
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <p class="partial-note">*2026 data is through Dec. 10</p>
  <p class="chart-source">Source: EPA Air Quality System/AirNow daily ozone data, graded using the American Lung Association's "State of the Air" severity-weighted methodology</p>
</div>

<style>
  .chart-wrap {
    position: relative;
    width: 100%;
    /* Lets the @container rule below respond to this chart's own rendered
       width -- which depends on which column it lands in (desktop
       side-by-side vs. mobile single-column) -- rather than guessing at
       viewport-width breakpoints that don't track the actual space
       available to it. */
    container-type: inline-size;
  }

  .chart-title {
    margin: 0 0 0.25rem;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 0.01em;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #262626;
  }

  .table-scroll {
    width: 100%;
    overflow-x: auto;
  }

  .grade-table {
    width: 100%;
    table-layout: fixed;
    border-collapse: separate;
    border-spacing: 3px 12px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
  }

  .corner-col {
    width: 92px;
  }

  .corner {
    width: 92px;
  }

  .year-head {
    font-size: 11.5px;
    font-weight: 600;
    color: #737373;
    text-align: center;
    /* No bottom padding: border-spacing alone sets the gap down to the
       first county row, matching the gap between county rows exactly
       (those cells carry no vertical padding of their own either). */
    padding: 2px 2px 0;
  }

  .county-head {
    font-size: 12.5px;
    font-weight: 600;
    color: #262626;
    text-align: left;
    line-height: 1.2;
    overflow-wrap: break-word;
    padding-right: 6px;
    transition: opacity 0.3s ease;
  }

  tr.dim .county-head {
    opacity: 0.35;
  }

  .grade-cell {
    height: 48px;
    border-radius: 4px;
    text-align: center;
    vertical-align: middle;
    transition: background-color 0.4s ease, color 0.4s ease, opacity 0.3s ease;
  }

  tr.dim .grade-cell {
    opacity: 0.25;
  }

  .grade-letter {
    display: block;
    font-size: 15px;
    font-weight: 700;
  }

  .partial-note {
    margin: 0.6rem 0 0;
    font-size: 12px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #737373;
  }

  .chart-source {
    margin: 0.5rem 0 0;
    font-size: 11px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #9a9a9a;
  }

  /* Once this chart's own rendered width gets tight -- whether that's a
     narrow phone screen or just a cramped desktop column -- thin the year
     labels down to every third one (keeping the first and last) so the
     remaining ones aren't squished unreadable. The color cells themselves
     stay for every year; only the header text above them is thinned. */
  @container (max-width: 480px) {
    .year-head {
      visibility: hidden;
    }

    .year-head:nth-child(3n + 2) {
      visibility: visible;
    }
  }

  /* Narrow sticky-chart columns (phones, and some tablet widths in the
     side-by-side scrolly layout) get tighter cells rather than a
     horizontal scrollbar, so all 10 years stay visible at once. */
  @media (max-width: 480px) {
    .corner-col,
    .corner {
      width: 64px;
    }

    .county-head {
      font-size: 11px;
    }

    .year-head {
      font-size: 9.5px;
      padding: 0 1px 3px;
    }

    .grade-cell {
      height: 38px;
    }

    .grade-letter {
      font-size: 12px;
    }
  }
</style>
