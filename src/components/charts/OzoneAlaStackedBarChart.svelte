<script>
  // ALA "State of the Air" grade table, by county and year.
  // Props: data, highlightCounty (string|string[]|null), revealed (boolean)
  import { isMobile } from "../../utils/viewport.js";
  import { isDarkMode } from "../../utils/theme.js";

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

  function mobileCountyLabel(label) {
    return label.replace(/\s*Co\.,\s*\w+$/, "");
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
    {#if $isMobile}
      <table class="grade-table grade-table-mobile" aria-label="ALA State of the Air-style grade by county and year, 2017-2026">
        <colgroup>
          <col class="corner-col-year" />
          {#each counties as c (c.key)}
            <col class="county-col" />
          {/each}
        </colgroup>
        <thead>
          <tr>
            <th scope="col" class="corner"></th>
            {#each counties as c (c.key)}
              <th
                scope="col"
                class="county-head-vertical"
                class:dim={highlightedCounties && !highlightedCounties.includes(c.key)}
              >
                {mobileCountyLabel(c.label)}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each data.years as yearRow (yearRow.year)}
            <tr>
              <th scope="row" class="year-head-vertical">{yearRow.year}{isPartialYear(yearRow) ? "*" : ""}</th>
              {#each counties as c (c.key)}
                {@const cell = cellFor(yearRow, c.key)}
                <td
                  class="grade-cell grade-cell-vertical"
                  class:revealed
                  class:dim={highlightedCounties && !highlightedCounties.includes(c.key)}
                  style:background={revealed && cell?.grade ? data.grades[cell.grade].color : $isDarkMode ? "#2a2a28" : "#f2f2f2"}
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
    {:else}
      <table class="grade-table grade-table-fixed-width" aria-label="ALA State of the Air-style grade by county and year, 2017-2026">
        <colgroup>
          <col class="corner-col" />
          {#each years as yr (yr)}
            <col class="year-col" />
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
                  style:background={revealed && cell?.grade ? data.grades[cell.grade].color : $isDarkMode ? "#2a2a28" : "#f2f2f2"}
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
    {/if}
  </div>

  <p class="partial-note">*2026 data is through Dec. 16</p>
  <p class="chart-source">Source: EPA Air Quality System/AirNow daily ozone data, graded using the American Lung Association's "State of the Air" severity-weighted methodology</p>
</div>

<style>
  .chart-wrap {
    position: relative;
    width: 100%;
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
    display: table !important;
    width: 100% !important;
    max-width: 100% !important;
    table-layout: fixed !important;
    border-collapse: separate !important;
    border-spacing: 3px 8px;
    border: none !important;
    margin: 0 !important;
    box-sizing: border-box !important;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
  }

  .grade-table.grade-table-fixed-width {
    width: 100% !important;
    max-width: 100% !important;
  }

  .year-col {
    width: calc((100% - 112px) / 10) !important;
  }

  .corner-col {
    width: 112px !important;
  }

  .corner-col-year {
    width: 44px !important;
  }

  .county-col {
    width: calc((100% - 44px) / 3) !important;
  }

  .corner,
  .year-head,
  .county-head,
  .county-head-vertical,
  .year-head-vertical,
  .grade-cell {
    white-space: normal !important;
    border: none !important;
    box-sizing: border-box !important;
  }

  .corner {
    width: 112px !important;
  }

  .year-head {
    width: calc((100% - 112px) / 10) !important;
    font-size: 11.5px;
    font-weight: 600;
    color: #737373;
    text-align: center;
    padding: 2px 2px 0;
  }

  .county-head {
    font-size: 12.5px;
    font-weight: 600;
    color: #262626;
    text-align: left;
    line-height: 1.2;
    white-space: nowrap !important;
    overflow-wrap: break-word;
    padding-right: 6px;
    transition: opacity 0.3s ease;
  }

  tr.dim .county-head {
    opacity: 0.35;
  }

  .county-head-vertical {
    width: calc((100% - 44px) / 3) !important;
    font-size: 12px;
    font-weight: 600;
    color: #262626;
    text-align: center;
    padding: 2px 2px 0;
    transition: opacity 0.3s ease;
  }

  .county-head-vertical.dim {
    opacity: 0.35;
  }

  .year-head-vertical {
    font-size: 12.5px;
    font-weight: 600;
    color: #262626;
    text-align: left;
    line-height: 1.2;
    padding-right: 2px;
  }

  .grade-cell {
    position: relative;
    height: 36px;
    border-radius: 4px;
    text-align: center !important;
    vertical-align: middle !important;
    line-height: 1 !important;
    padding: 0 !important;
    transition: background-color 0.4s ease, color 0.4s ease, opacity 0.3s ease;
  }

  tr.dim .grade-cell,
  .grade-cell.dim {
    opacity: 0.25;
  }

  .grade-cell.grade-cell-vertical {
    height: 17px;
  }

  .grade-cell-vertical .grade-letter {
    font-size: 12px;
  }

  .grade-table.grade-table-mobile {
    border-spacing: 3px 3px !important;
  }

  .grade-letter {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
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

  @container (max-width: 480px) {
    .corner-col,
    .corner {
      width: 92px !important;
    }

    .county-head {
      font-size: 11px;
    }

    .year-head {
      font-size: 9.5px;
      padding: 0 1px 3px;
      visibility: hidden;
    }

    .year-head:nth-child(3n + 2) {
      visibility: visible;
    }

    .grade-cell {
      height: 28px;
    }

    .grade-letter {
      font-size: 12px;
    }
  }

  :global(.dark-mode-enabled) .chart-title {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled) .county-head {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled) .county-head-vertical {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled) .year-head-vertical {
    color: #e8e6e3;
  }
</style>
