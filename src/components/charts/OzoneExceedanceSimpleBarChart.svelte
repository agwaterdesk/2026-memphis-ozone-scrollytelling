<script>
  // Single-series exceedance-days chart (current 70 ppb standard only).
  // Props: data, revealed, minYear, highlightYears, title, entrance ("animate"|"instant")
  import * as d3 from "d3";
  import "d3-transition";
  import { reducedMotion } from "../../utils/reducedMotion.js";
  import { isMobile } from "../../utils/viewport.js";

  let {
    data,
    width = 760,
    height = 380,
    revealed = false,
    minYear = null,
    highlightYears = null,
    title = "Days exceeding the EPA ozone standard, 2013-2026",
    entrance = "animate",
  } = $props();

  const margin = { top: 20, right: 20, bottom: 34, left: 42 };

  // Current-year red
  const CURRENT_YEAR_RED = "#c0392b";

  let gx, gy, gBars, gLabels;

  // minYear ratchet
  let shownMinYear = $state(null);
  $effect(() => {
    if (!revealed) return;
    if (minYear == null) {
      shownMinYear = null;
    } else if (shownMinYear == null || minYear < shownMinYear) {
      shownMinYear = minYear;
    }
  });

  const innerW = $derived(Math.max(0, width - margin.left - margin.right));
  const innerH = $derived(Math.max(0, height - margin.top - margin.bottom));

  const color = $derived(data.standards.current.color);

  const visibleYears = $derived(data.years.filter((d) => shownMinYear == null || d.year >= shownMinYear));

  const x0 = $derived(
    d3
      .scaleBand()
      .domain(visibleYears.map((d) => String(d.year)))
      .range([0, innerW])
      .paddingInner(0.3)
      .paddingOuter(0.12)
  );

  // Axis sized to visible years
  const maxVal = $derived(d3.max(visibleYears, (d) => d.current));
  const y = $derived(d3.scaleLinear().domain([0, maxVal * 1.15]).range([innerH, 0]).nice());

  $effect(() => {
    if (!gx || !gy) return;
    const duration = $reducedMotion ? 0 : 600;
    // Sparser year labels when wide
    const xDomain = x0.domain();
    const xTickEvery = $isMobile ? 3 : xDomain.length > 15 ? 2 : 1;
    const xTickValues = xTickEvery > 1 ? xDomain.filter((d, i) => i % xTickEvery === 0) : xDomain;
    const yTickCount = $isMobile ? 3 : 5;
    d3.select(gx)
      .transition("layout")
      .duration(duration)
      .ease(d3.easeCubicOut)
      .call(d3.axisBottom(x0).tickValues(xTickValues).tickSizeOuter(0))
      .call((g) => g.select(".domain").attr("stroke", "#c9d2d5"));
    d3.select(gy)
      .transition("layout")
      .duration(duration)
      .ease(d3.easeCubicOut)
      .call(d3.axisLeft(y).ticks(yTickCount))
      // Immediate remove
      .selection()
      .select(".domain")
      .remove();
  });

  // Visible year range
  const sourceYearRange = $derived(
    visibleYears.length ? `${visibleYears[0].year}-${visibleYears[visibleYears.length - 1].year}` : ""
  );

  const visibleBars = $derived(
    visibleYears.map((d) => ({
      year: String(d.year),
      yearNum: d.year,
      value: d.current,
      partial: d.partial_year,
    }))
  );

  const highlightSingleYear = $derived(
    highlightYears != null && highlightYears[0] === highlightYears[1] ? highlightYears[0] : null
  );

  $effect(() => {
    if (!gBars) return;
    const layoutDuration = $reducedMotion ? 0 : 600;

    const sel = d3.select(gBars).selectAll("rect.bar").data(visibleBars, (d) => d.year);

    const barFill = (d) => (d.partial && (highlightYears == null || !selected(d)) ? CURRENT_YEAR_RED : color);

    const entered = sel
      .enter()
      .append("rect")
      .attr("class", "bar")
      .attr("x", (d) => x0(d.year))
      .attr("width", x0.bandwidth())
      .attr("y", innerH)
      .attr("height", 0)
      .attr("fill", barFill);

    sel.exit().remove();

    const merged = entered.merge(sel).attr("fill", barFill);

    // Grown-state snapshot
    merged.each(function () {
      this.dataset.wasGrown = this.dataset.grown ? "true" : "";
    });

    // Layout transition (x/width)
    merged
      .transition("layout")
      .duration(layoutDuration)
      .ease(d3.easeCubicOut)
      .attr("x", (d) => x0(d.year))
      .attr("width", x0.bandwidth());

    // Layout-height transition (grown bars only; separate name from "layout")
    merged
      .filter(function () {
        return this.dataset.wasGrown === "true";
      })
      .transition("layout-height")
      .duration(layoutDuration)
      .ease(d3.easeCubicOut)
      .attr("y", (d) => y(d.value))
      .attr("height", (d) => innerH - y(d.value));

    const labelSel = d3
      .select(gLabels)
      .selectAll("text.bar-value")
      .data(highlightSingleYear == null ? [] : visibleBars.filter((d) => d.yearNum === highlightSingleYear), (d) => d.year);
    labelSel.exit().remove();
    const labelEntered = labelSel
      .enter()
      .append("text")
      .attr("class", "bar-value")
      .attr("text-anchor", "middle")
      .attr("opacity", 0);
    const labelMerged = labelEntered
      .merge(labelSel)
      .attr("x", (d) => x0(d.year) + x0.bandwidth() / 2)
      .attr("y", (d) => y(d.value) - ($isMobile ? 22 : 8))
      .text((d) => d.value);
    const labelByYear = new Map();
    labelMerged.each(function (d) {
      labelByYear.set(d.year, this);
    });

    merged.each(function (d) {
      const node = this;
      const targetY = y(d.value);
      const targetH = innerH - targetY;
      const labelNode = labelByYear.get(d.year);

      if (!revealed) return;
      if (node.dataset.wasGrown) {
        if (labelNode) {
          if (labelNode.dataset.labelShown === "true") {
            d3.select(labelNode).attr("opacity", 1);
          } else if ($reducedMotion) {
            d3.select(labelNode).attr("opacity", 1);
            labelNode.dataset.labelShown = "true";
          } else {
            d3.select(labelNode)
              .transition("label-reveal")
              .duration(150)
              .attr("opacity", 1)
              .on("end", () => {
                labelNode.dataset.labelShown = "true";
              });
          }
        }
        return;
      }

      if ($reducedMotion || entrance === "instant") {
        d3.select(node).attr("y", targetY).attr("height", targetH);
        if (labelNode) {
          d3.select(labelNode).attr("opacity", 1);
          labelNode.dataset.labelShown = "true";
        }
      } else {
        const delay = visibleBars.indexOf(d) * 45;
        d3.select(node)
          .transition("grow")
          .duration(700)
          .delay(delay)
          .ease(d3.easeCubicOut)
          .attr("y", targetY)
          .attr("height", targetH);
        if (labelNode) {
          d3.select(labelNode)
            .transition("label-reveal")
            .delay(delay)
            .duration(700)
            .attr("opacity", 1)
            .on("end", () => {
              labelNode.dataset.labelShown = "true";
            });
        }
      }
      node.dataset.grown = "true";
    });
  });

  // Highlight/fade
  function selected(d) {
    return highlightYears == null || (d.yearNum >= highlightYears[0] && d.yearNum <= highlightYears[1]);
  }

  $effect(() => {
    if (!gBars) return;
    const duration = $reducedMotion ? 0 : 350;
    d3.select(gBars)
      .selectAll("rect.bar")
      .transition("highlight")
      .duration(duration)
      .attr("opacity", (d) => (selected(d) ? 1 : 0.18));
  });

</script>

<div class="chart-wrap">
  <p class="chart-title">{title}</p>

  <svg viewBox="0 0 {width} {height}" role="img" aria-label="Memphis-area days over the current 70 ppb ozone standard, per year">
    <g transform="translate({margin.left},{margin.top})">
      <g bind:this={gx} transform="translate(0,{innerH})" class="axis axis-x"></g>
      <g bind:this={gy} class="axis axis-y"></g>
      <g bind:this={gBars}></g>
      <g bind:this={gLabels}></g>
    </g>
  </svg>

  <p class="partial-note">
    2026 data is through {new Date(data.data_through + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
  </p>
  <p class="chart-source">Source: EPA Air Quality System/AirNow daily ozone readings</p>
</div>

<style>
  .chart-wrap {
    position: relative;
    width: 100%;
  }

  .chart-title {
    margin: 0 0 0.6rem;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 0.01em;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #262626;
  }

  svg {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;
  }

  :global(.axis text) {
    fill: #737373;
    font-size: 11px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
  }

  @media (max-width: 760px) {
    :global(.axis text) {
      font-size: 22px;
    }
  }

  :global(.axis line),
  :global(.axis path) {
    stroke: #c9d2d5;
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

  :global(text.bar-value) {
    fill: #262626;
    font-size: 13px;
    font-weight: 700;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
  }

  @media (max-width: 760px) {
    :global(text.bar-value) {
      font-size: 26px;
    }
  }

  @media (prefers-color-scheme: dark) {
    .chart-title {
      color: #e8e6e3;
    }

    :global(text.bar-value) {
      fill: #e8e6e3;
    }
  }
</style>
