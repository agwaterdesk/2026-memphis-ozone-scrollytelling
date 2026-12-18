<script>
  // EPA ozone design values, 2006-2025: monitor lines + bold area line.
  // Props: data, highlightSeries (site name|"area"|null), showExceedance (boolean), revealed (boolean)
  import * as d3 from "d3";
  import "d3-transition";
  import { reducedMotion } from "../../utils/reducedMotion.js";
  import { isMobile } from "../../utils/viewport.js";
  import { isDarkMode } from "../../utils/theme.js";
  const MONITOR_COLOR = "#9aa3a5";

  let {
    data,
    width = 760,
    height = 380,
    highlightSeries = null,
    showExceedance = false,
    revealed = false,
  } = $props();

  const AREA_COLOR_LIGHT = "#262626";
  const AREA_COLOR_DARK = "#e8e6e3";
  const AREA_COLOR = $derived($isDarkMode ? AREA_COLOR_DARK : AREA_COLOR_LIGHT);
  const EXCEED_COLOR = "#d24a3a";
  // Red-overlay start year
  const RECENT_EXCEED_MIN_YEAR = 2022;
  const margin = { top: 20, right: 20, bottom: 30, left: 42 };
  const clipId = `dv-clip-${Math.random().toString(36).slice(2, 9)}`;

  let gx, gy, gStandards, gMonitors, gMarkers, gArea, gAreaRed, clipRectEl, exceedBandRect;

  const innerW = $derived(Math.max(0, width - margin.left - margin.right));
  const innerH = $derived(Math.max(0, height - margin.top - margin.bottom));

  const years = $derived(data.area.map((d) => d.year));
  const startYear = $derived(Math.min(...years));
  const endYear = $derived(Math.max(...years));
  // Last official year
  const lastOfficialYear = $derived(
    Math.max(...data.area.filter((d) => d.official).map((d) => d.year))
  );

  const monitorSeries = $derived(
    Object.entries(data.sites).map(([site, rows]) => ({
      site,
      values: rows.filter((r) => r.year >= startYear),
    }))
  );

  const areaValues = $derived(data.area.filter((d) => d.year >= startYear));

  // Recent exceedance years
  const recentExceedYears = $derived(
    areaValues.filter(
      (d) => d.year >= RECENT_EXCEED_MIN_YEAR && d.value !== null && d.value > data.standards.current.ppb
    )
  );
  const firstExceedYear = $derived(
    recentExceedYears.length ? Math.min(...recentExceedYears.map((d) => d.year)) : null
  );
  const redClipStartYear = $derived(
    firstExceedYear !== null ? Math.max(startYear, firstExceedYear) : null
  );

  const allNumbers = $derived(
    Object.values(data.sites)
      .flatMap((rows) => rows.map((r) => r.value))
      .concat(areaValues.map((d) => d.value))
      .concat([data.standards.current.ppb])
      .filter((v) => v !== null && v !== undefined)
  );

  const x = $derived(d3.scaleLinear().domain([startYear, endYear]).range([0, innerW]));
  const y = $derived(
    d3
      .scaleLinear()
      .domain([d3.min(allNumbers) - 3, d3.max(allNumbers) + 3])
      .range([innerH, 0])
  );

  const monitorLine = $derived(
    d3
      .line()
      .defined((d) => d.value !== null && d.value !== undefined)
      .x((d) => x(d.year))
      .y((d) => y(d.value))
      .curve(d3.curveMonotoneX)
  );

  const areaLineUpTo = (maxYear) =>
    d3
      .line()
      .defined((d) => d.value !== null && d.value !== undefined && d.year <= maxYear)
      .x((d) => x(d.year))
      .y((d) => y(d.value))
      .curve(d3.curveMonotoneX);

  // Red-overlay clip
  $effect(() => {
    if (!clipRectEl) return;
    if (redClipStartYear === null) {
      d3.select(clipRectEl).attr("width", 0);
      return;
    }
    const clipX = x(redClipStartYear);
    d3.select(clipRectEl)
      .attr("x", clipX)
      .attr("y", -20)
      .attr("width", Math.max(0, innerW - clipX + 20))
      .attr("height", innerH + 40);
  });

  // Background exceedance band
  $effect(() => {
    if (!exceedBandRect) return;
    if (redClipStartYear === null) {
      d3.select(exceedBandRect).attr("width", 0);
      return;
    }
    const bandX = x(redClipStartYear);
    d3.select(exceedBandRect)
      .attr("x", bandX)
      .attr("y", 0)
      .attr("width", Math.max(0, innerW - bandX))
      .attr("height", innerH);
  });

  $effect(() => {
    if (!gx || !gy) return;
    const xTickCount = $isMobile ? Math.min(years.length, 4) : Math.min(years.length, 10);
    const yTickCount = $isMobile ? 3 : 5;
    d3.select(gx)
      .call(d3.axisBottom(x).ticks(xTickCount).tickFormat(d3.format("d")).tickSizeOuter(0))
      .call((g) => g.select(".domain").attr("stroke", "#c9d2d5"));
    d3.select(gy)
      .call(d3.axisLeft(y).ticks(yTickCount))
      .call((g) => g.select(".domain").remove());
  });

  // Standard reference line
  $effect(() => {
    if (!gStandards) return;
    const refs = [data.standards.current];
    const g = d3.select(gStandards);
    g.selectAll("g.ref-line")
      .data(refs, (d) => d.ppb)
      .join((enter) => {
        const ge = enter.append("g").attr("class", "ref-line");
        ge.append("line");
        ge.append("text");
        return ge;
      })
      .each(function (d) {
        const ge = d3.select(this);
        ge.select("line")
          .attr("x1", 0)
          .attr("x2", innerW)
          .attr("y1", y(d.ppb))
          .attr("y2", y(d.ppb))
          .attr("stroke", d.color)
          .attr("stroke-width", 2)
          .attr("stroke-dasharray", "4,4");
        ge.select("text")
          .attr("x", 2)
          .attr("y", y(d.ppb) - 6)
          .attr("text-anchor", "start")
          .attr("class", "ref-label")
          .text(d.label);
      });
  });

  // Monitor lines
  $effect(() => {
    if (!gMonitors || !gMarkers) return;

    const sel = d3.select(gMonitors).selectAll("path.monitor-line").data(monitorSeries, (d) => d.site);
    const entered = sel
      .enter()
      .append("path")
      .attr("class", "monitor-line")
      .attr("fill", "none")
      .attr("stroke-linecap", "round")
      .attr("stroke-width", 1.4)
      .attr("stroke", MONITOR_COLOR);
    sel.exit().remove();

    entered
      .merge(sel)
      .attr("stroke", MONITOR_COLOR)
      .each(function (d) {
        const node = this;
        d3.select(node).attr("d", monitorLine(d.values));
        if (node.dataset.drawn) return;

        const length = node.getTotalLength();
        d3.select(node).attr("stroke-dasharray", length).attr("stroke-dashoffset", length);
        if (!revealed) return;

        if ($reducedMotion) {
          d3.select(node).attr("stroke-dashoffset", 0);
        } else {
          d3.select(node).transition("draw").duration(1100).ease(d3.easeCubicOut).attr("stroke-dashoffset", 0);
        }
        node.dataset.drawn = "true";
      });

    d3.select(gMarkers).selectAll("circle.invalid-marker").remove();
  });

  // Area design-value line
  $effect(() => {
    if (!gArea) return;

    const solidPath = areaLineUpTo(lastOfficialYear)(areaValues);
    const fullPath = areaLineUpTo(endYear)(areaValues);

    let solid = d3.select(gArea).select("path.area-solid");
    if (solid.empty()) {
      solid = d3
        .select(gArea)
        .append("path")
        .attr("class", "area-solid")
        .attr("fill", "none")
        .attr("stroke-linecap", "round")
        .attr("stroke-width", 3)
        .attr("stroke", AREA_COLOR);
    }
    let dashed = d3.select(gArea).select("path.area-dashed");
    if (dashed.empty()) {
      dashed = d3
        .select(gArea)
        .append("path")
        .attr("class", "area-dashed")
        .attr("fill", "none")
        .attr("stroke-linecap", "round")
        .attr("stroke-width", 3)
        .attr("stroke-dasharray", "2,4")
        .attr("stroke", AREA_COLOR);
    }

    solid.attr("d", solidPath);
    // Trailing (unofficial) segment
    const trailing = areaValues.filter((d) => d.year >= lastOfficialYear);
    dashed.attr("d", trailing.length > 1 ? areaLineUpTo(endYear)(trailing) : null);

    [solid, dashed].forEach((sel) => {
      const node = sel.node();
      if (!node) return;
      if (node.dataset.drawn) return;

      const length = node.getTotalLength();
      d3.select(node).attr("stroke-dasharray", sel === dashed ? null : length).attr("stroke-dashoffset", length);
      if (sel === dashed) {
        d3.select(node).attr("stroke-dasharray", "2,4").attr("stroke-dashoffset", 0).attr("opacity", revealed ? 1 : 0);
      }
      if (!revealed) return;

      if (sel === solid) {
        if ($reducedMotion) {
          d3.select(node).attr("stroke-dashoffset", 0);
        } else {
          d3.select(node).transition("draw").duration(1300).ease(d3.easeCubicOut).attr("stroke-dashoffset", 0);
        }
      } else {
        d3.select(node)
          .transition("draw-dashed")
          .delay($reducedMotion ? 0 : 1300)
          .duration($reducedMotion ? 0 : 300)
          .attr("opacity", 1);
      }
      node.dataset.drawn = "true";
    });

    // Red overlay
    if (!gAreaRed) return;
    let redSolid = d3.select(gAreaRed).select("path.area-solid-red");
    if (redSolid.empty()) {
      redSolid = d3
        .select(gAreaRed)
        .append("path")
        .attr("class", "area-solid-red")
        .attr("fill", "none")
        .attr("stroke-linecap", "round")
        .attr("stroke-width", 4.5)
        .attr("stroke", EXCEED_COLOR);
    }
    let redDashed = d3.select(gAreaRed).select("path.area-dashed-red");
    if (redDashed.empty()) {
      redDashed = d3
        .select(gAreaRed)
        .append("path")
        .attr("class", "area-dashed-red")
        .attr("fill", "none")
        .attr("stroke-linecap", "round")
        .attr("stroke-width", 4.5)
        .attr("stroke-dasharray", "2,4")
        .attr("stroke", EXCEED_COLOR);
    }
    // Opacity set by highlight effect below
    redSolid.attr("d", solidPath);
    redDashed.attr("d", trailing.length > 1 ? areaLineUpTo(endYear)(trailing) : null);
    if (!redSolid.node().dataset.initialized) {
      redSolid.attr("opacity", 0);
      redDashed.attr("opacity", 0);
      redSolid.node().dataset.initialized = "true";
    }
  });

  // Highlight/dim
  $effect(() => {
    if (!gMonitors || !gArea) return;
    const duration = $reducedMotion ? 0 : 400;
    const dimmed = highlightSeries && highlightSeries !== "area";

    d3.select(gMonitors)
      .selectAll("path.monitor-line")
      .transition("highlight")
      .duration(duration)
      .attr("opacity", (d) => (dimmed ? (d.site === highlightSeries ? 1 : 0.1) : 0.35))
      .attr("stroke-width", (d) => (d.site === highlightSeries ? 2.6 : 1.4));

    const areaOpacity = dimmed ? 0.25 : showExceedance ? 0.35 : 1;
    d3.select(gArea)
      .selectAll("path.area-solid, path.area-dashed")
      .transition("highlight")
      .duration(duration)
      .attr("opacity", areaOpacity);

    if (gAreaRed) {
      d3.select(gAreaRed)
        .selectAll("path.area-solid-red, path.area-dashed-red")
        .transition("highlight")
        .duration(duration)
        .attr("opacity", showExceedance ? (dimmed ? 0.25 : 1) : 0);
    }

    if (exceedBandRect) {
      d3.select(exceedBandRect)
        .transition("highlight")
        .duration(duration)
        .attr("opacity", showExceedance ? (dimmed ? 0.4 : 1) : 0);
    }
  });
</script>

<div class="chart-wrap">
  <p class="chart-title">EPA's official ozone score for the Memphis area</p>

  <svg viewBox="0 0 {width} {height}" role="img" aria-label="Memphis-area official EPA ozone design values, 2006-2025">
    <defs>
      <clipPath id={clipId}>
        <rect bind:this={clipRectEl}></rect>
      </clipPath>
    </defs>
    <g transform="translate({margin.left},{margin.top})">
      <rect bind:this={exceedBandRect} class="exceed-band" fill={EXCEED_COLOR} fill-opacity="0.08" opacity="0"></rect>
      <g bind:this={gStandards}></g>
      <g bind:this={gx} transform="translate(0,{innerH})" class="axis axis-x"></g>
      <g bind:this={gy} class="axis axis-y"></g>
      <g bind:this={gMonitors}></g>
      <g bind:this={gMarkers}></g>
      <g bind:this={gArea}></g>
      <g bind:this={gAreaRed} clip-path="url(#{clipId})"></g>
    </g>
  </svg>

  <ul class="legend">
    <li class:dim={highlightSeries && highlightSeries !== "area"}>
      <span class="swatch area-swatch" style:background={AREA_COLOR}></span>
      Area design value
    </li>
    {#if showExceedance && firstExceedYear !== null}
      <li class:dim={highlightSeries && highlightSeries !== "area"}>
        <span class="swatch area-swatch" style:background={EXCEED_COLOR}></span>
        Recently over the standard
      </li>
    {/if}
    <li>
      <span class="swatch" style:background={MONITOR_COLOR}></span>
      Design values for the five Memphis-area monitors
    </li>
  </ul>

  <p class="chart-source">Source: EPA Air Quality Design Values</p>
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

  .chart-source {
    margin: 0.5rem 0 0;
    font-size: 11px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #9a9a9a;
  }

  :global(.axis line),
  :global(.axis path) {
    stroke: #c9d2d5;
  }

  :global(.exceed-band) {
    pointer-events: none;
  }

  :global(.ref-label) {
    fill: #595753;
    font-size: 16px;
    font-weight: 700;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    paint-order: stroke;
    stroke: #fff;
    stroke-width: 3px;
    stroke-linejoin: round;
  }

  @media (max-width: 760px) {
    :global(.ref-label) {
      font-size: 20px;
    }
  }

  .legend {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem 1.1rem;
    margin: 0.75rem 0 0;
    padding: 0;
    font-size: 12.5px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #262626;
  }

  @media (max-width: 760px) {
    .legend {
      gap: 0.2rem 0.8rem;
    }
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    opacity: 1;
    transition: opacity 0.3s ease;
  }

  .legend li.dim {
    opacity: 0.35;
  }

  .swatch {
    width: 12px;
    height: 3px;
    border-radius: 1.5px;
    display: inline-block;
    flex-shrink: 0;
  }

  .area-swatch {
    height: 4px;
  }

  :global(.dark-mode-enabled) .chart-title {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled) .legend {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled .ref-label) {
    fill: #a39d93;
    stroke: #1a1a1a;
  }
</style>
