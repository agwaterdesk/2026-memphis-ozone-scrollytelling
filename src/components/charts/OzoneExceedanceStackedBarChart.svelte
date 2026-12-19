<script>
  // Stacked bar: bottom = current-standard days, top = extra CASAC days.
  // Props: data, revealed, highlightSegment ("current"|"casac"|null -- dims its OWN segment, don't swap), highlightYears, minYear
  import * as d3 from "d3";
  import "d3-transition";
  import { reducedMotion } from "../../utils/reducedMotion.js";
  import { isMobile } from "../../utils/viewport.js";

  let { data, width = 760, height = 380, revealed = false, highlightSegment = null, highlightYears = null, minYear = null } = $props();

  // Right margin for rightAnnotation
  const margin = { top: 20, right: 128, bottom: 34, left: 42 };

  let gx, gy, gBars, gCallout;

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

  const currentColor = $derived(data.standards.current.color);
  const casacColor = $derived(data.standards.casac.color);
  const currentLabel = $derived(data.standards.current.label);
  const casacLabel = $derived(data.standards.casac.label);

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
  const maxVal = $derived(d3.max(visibleYears, (d) => d.casac));
  const y = $derived(d3.scaleLinear().domain([0, maxVal * 1.1]).range([innerH, 0]).nice());

  $effect(() => {
    if (!gx || !gy) return;
    const duration = $reducedMotion ? 0 : 600;
    // Sparser year labels
    const xTickEvery = $isMobile ? 3 : 2;
    const xTickValues = x0.domain().filter((d, i) => i % xTickEvery === 0);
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

  const visibleBars = $derived(
    visibleYears.map((d) => {
      const bottomVal = d.current;
      const topVal = Math.max(0, d.casac - d.current);
      return {
        year: String(d.year),
        yearNum: d.year,
        bottomVal,
        topVal,
        total: bottomVal + topVal,
        partial: d.partial_year,
      };
    })
  );

  // Segment gap
  const SEGMENT_GAP_PX = 3.5;

  // Right-side segment labels
  const rightAnnotation = $derived.by(() => {
    const d = visibleBars[visibleBars.length - 1];
    if (!d) return null;
    const barRight = x0(d.year) + x0.bandwidth();
    const topMid = (y(d.total) + y(d.bottomVal)) / 2;
    const bottomMid = (y(d.bottomVal) + y(0)) / 2;
    return { barRight, topMid, bottomMid };
  });

  function drawSegment(selection, { className, y0Val, y1Val, color, grownKey, gapTop = 0, gapBottom = 0 }) {
    const layoutDuration = $reducedMotion ? 0 : 600;

    function targetY(d) {
      return y(y1Val(d)) + gapTop;
    }
    function targetH(d) {
      return Math.max(0, y(y0Val(d)) - gapBottom - targetY(d));
    }

    const sel = selection.selectAll(`rect.${className}`).data(visibleBars, (d) => d.year);

    const entered = sel
      .enter()
      .append("rect")
      .attr("class", className)
      .attr("x", (d) => x0(d.year))
      .attr("width", x0.bandwidth())
      .attr("y", innerH)
      .attr("height", 0)
      .attr("fill", color);

    sel.exit().remove();

    const merged = entered.merge(sel).attr("fill", color);

    // Grown-state snapshot
    merged.each(function () {
      this.dataset.wasGrown = this.dataset[grownKey] ? "true" : "";
    });

    merged
      .transition("layout")
      .duration(layoutDuration)
      .ease(d3.easeCubicOut)
      .attr("x", (d) => x0(d.year))
      .attr("width", x0.bandwidth());

    merged
      .filter(function () {
        return this.dataset.wasGrown === "true";
      })
      .transition("layout-height")
      .duration(layoutDuration)
      .ease(d3.easeCubicOut)
      .attr("y", (d) => targetY(d))
      .attr("height", (d) => targetH(d));

    merged.each(function (d) {
      const node = this;
      const ty = targetY(d);
      const th = targetH(d);

      if (!revealed) return;
      if (node.dataset.wasGrown === "true") return;

      if ($reducedMotion) {
        d3.select(node).attr("y", ty).attr("height", th);
      } else {
        d3.select(node)
          .transition("grow")
          .duration(700)
          .ease(d3.easeCubicOut)
          .attr("y", ty)
          .attr("height", th);
      }
      node.dataset[grownKey] = "true";
    });

    return merged;
  }

  $effect(() => {
    if (!gBars) return;
    const sel = d3.select(gBars);

    drawSegment(sel, {
      className: "seg-bottom",
      y0Val: () => 0,
      y1Val: (d) => d.bottomVal,
      color: currentColor,
      grownKey: "grownBottom",
      gapTop: SEGMENT_GAP_PX / 2,
    });

    drawSegment(sel, {
      className: "seg-top",
      y0Val: (d) => d.bottomVal,
      y1Val: (d) => d.total,
      color: casacColor,
      grownKey: "grownTop",
      gapBottom: SEGMENT_GAP_PX / 2,
    });
  });

  function yearSelected(d) {
    return highlightYears == null || (d.yearNum >= highlightYears[0] && d.yearNum <= highlightYears[1]);
  }

  // Single-bar total callout
  const calloutBar = $derived.by(() => {
    if (!highlightYears || highlightYears[0] !== highlightYears[1]) return null;
    return visibleBars.find((d) => d.yearNum === highlightYears[0]) ?? null;
  });

  $effect(() => {
    if (!gBars) return;
    const duration = $reducedMotion ? 0 : 350;
    d3.select(gBars)
      .selectAll("rect.seg-bottom")
      .transition("highlight")
      .duration(duration)
      .attr("opacity", (d) => (!yearSelected(d) ? 0.15 : highlightSegment === "current" ? 0.35 : 1));
    d3.select(gBars)
      .selectAll("rect.seg-top")
      .transition("highlight")
      .duration(duration)
      .attr("opacity", (d) => (!yearSelected(d) ? 0.15 : highlightSegment === "casac" ? 0.35 : 1));
  });

  $effect(() => {
    if (!gCallout) return;
    const duration = $reducedMotion ? 0 : 350;
    const d = calloutBar;
    const sel = d3.select(gCallout).selectAll("g.callout-label").data(d ? [d] : [], () => "callout");

    const entered = sel
      .enter()
      .append("g")
      .attr("class", "callout-label")
      .attr("opacity", 0);

    entered.append("text").attr("class", "callout-line callout-line-1").attr("text-anchor", "middle");

    const merged = entered.merge(sel);

    merged.each(function (dd) {
      const cx = x0(dd.year) + x0.bandwidth() / 2;
      const topY = y(dd.total) + SEGMENT_GAP_PX / 2;
      d3.select(this)
        .select(".callout-line-1")
        .attr("x", cx)
        .attr("y", topY - 14)
        .text(`${dd.total}`);
    });

    merged.transition("callout").duration(duration).attr("opacity", 1);

    sel.exit().transition("callout").duration(duration).attr("opacity", 0).remove();
  });
</script>

<div class="chart-wrap">
  <p class="chart-title">Days with high levels of ozone, 2006-2026</p>

  <svg viewBox="0 0 {width} {height}" role="img" aria-label="Memphis-area days over the recommended 55 ppb level, split into days also over the current 70 ppb standard, per year">
    <g transform="translate({margin.left},{margin.top})">
      <g bind:this={gx} transform="translate(0,{innerH})" class="axis axis-x"></g>
      <g bind:this={gy} class="axis axis-y"></g>
      <text class="axis-unit" x="-9" y="-8" text-anchor="end">ppb</text>
      <g bind:this={gBars}></g>
      <g bind:this={gCallout}></g>
      {#if rightAnnotation}
        <g class="segment-annotation">
          <line
            x1={rightAnnotation.barRight}
            x2={rightAnnotation.barRight + 10}
            y1={rightAnnotation.topMid}
            y2={rightAnnotation.topMid}
            stroke={casacColor}
          />
          <text x={rightAnnotation.barRight + 14} y={rightAnnotation.topMid} dy="0.32em" style:fill={casacColor}>
            55-69 ppb
          </text>

          <line
            x1={rightAnnotation.barRight}
            x2={rightAnnotation.barRight + 10}
            y1={rightAnnotation.bottomMid}
            y2={rightAnnotation.bottomMid}
            stroke={currentColor}
          />
          <text x={rightAnnotation.barRight + 14} y={rightAnnotation.bottomMid} dy="0.32em" style:fill={currentColor}>
            70+ ppb
          </text>
        </g>
      {/if}
    </g>
  </svg>

  <ul class="legend">
    <li>
      <span class="swatch" style:background={currentColor}></span>
      {currentLabel}
    </li>
    <li>
      <span class="swatch" style:background={casacColor}></span>
      {casacLabel.replace("CASAC-recommended", "Recommended")}
    </li>
  </ul>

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

  .axis-unit {
    fill: #737373;
    font-size: 11px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
  }

  .legend {
    list-style: none !important;
    display: flex !important;
    flex-direction: row !important;
    flex-wrap: nowrap !important;
    align-items: center !important;
    gap: 0.6rem 1.1rem;
    margin: 0.75rem 0 0 !important;
    padding: 0 !important;
    font-size: 12.5px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #262626;
  }

  @media (max-width: 760px) {
    .legend {
      flex-direction: column !important;
      align-items: flex-start !important;
      gap: 0.3rem 0.6rem;
      font-size: 10.5px;
    }

    .swatch {
      width: 10px;
      height: 10px;
    }
  }

  .legend li {
    display: flex !important;
    align-items: center !important;
    gap: 0.4rem;
    margin: 0 !important;
    padding: 0 !important;
    white-space: nowrap;
  }

  .swatch {
    width: 12px;
    height: 12px;
    border-radius: 2px;
    display: inline-block;
    flex-shrink: 0;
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

  :global(.callout-line) {
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    fill: #262626;
  }

  :global(.callout-line-1) {
    font-size: 26px;
    font-weight: 700;
  }

  .segment-annotation text {
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    font-size: 15px;
    font-weight: 700;
  }

  @media (max-width: 760px) {
    .segment-annotation text {
      font-size: 19px;
    }
  }

  .segment-annotation line {
    stroke-width: 1.5px;
  }

  :global(.dark-mode-enabled) .chart-title {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled) .legend {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled .callout-line) {
    fill: #e8e6e3;
  }
</style>
