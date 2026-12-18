<script>
  // Multi-line chart: one line per EPA monitor + current-standard reference line.
  // Props: data, highlightSeries, monochromeExcept, revealed, annotate, showAllExceedanceMarkers
  import * as d3 from "d3";
  import "d3-transition";
  import { reducedMotion } from "../../utils/reducedMotion.js";
  import { isMobile } from "../../utils/viewport.js";
  import { isDarkMode } from "../../utils/theme.js";
  import { SITE_COLORS, SITE_COLORS_DARK, SITE_DISPLAY_NAMES, EPA_CURRENT_PPB } from "../../utils/epaMonitors.js";

  const MONOCHROME_GRAY = "#aab2b4";

  const ABOVE_STANDARD_COLOR = "#c0392b";

  const INTRO_LIGHTEN_OPACITY = 0.22;
  const INTRO_LIGHTEN_DURATION = 450;
  const INTRO_HIGHLIGHT_DURATION = 1400;

  let {
    data,
    width = 760,
    height = 380,
    highlightSeries = null,
    monochromeExcept = null,
    revealed = false,
    annotate = null,
    showAllExceedanceMarkers = false,
  } = $props();

  const margin = { top: 20, right: 20, bottom: 30, left: 42 };

  const siteFillColor = (site) => ($isDarkMode ? SITE_COLORS_DARK : SITE_COLORS)[site] ?? "#888";

  const strokeColor = (site) =>
    monochromeExcept && site !== monochromeExcept ? MONOCHROME_GRAY : siteFillColor(site);

  const strokeWidthFor = (site) => {
    if (highlightSeries) return site === highlightSeries ? 2 : 0.8;
    if (monochromeExcept) return site === monochromeExcept ? 1.8 : 0.8;
    return 0.8;
  };

  let gx, gy, gStandards, gLines, gAnnotate, gExceedanceMarkers, gIntroHighlight, gOfficialMarkers, exceedanceClipRect, aboveStandardClipRect;

  // Intro-animation state
  let introLightened = $state(false);
  let introHighlightShown = $state(false);

  const MARKER_WINDOW_START = new Date("2026-08-01T00:00:00");
  const MARKER_WINDOW_END = new Date("2026-10-31T00:00:00");

  // Exceedance-window site/dates
  const EXCEEDANCE_WINDOW_SITE = "Memphis NCORE site";
  const exceedanceStart = new Date("2026-08-15T00:00:00");
  const exceedanceEnd = new Date("2026-10-10T00:00:00");

  const innerW = $derived(Math.max(0, width - margin.left - margin.right));
  const innerH = $derived(Math.max(0, height - margin.top - margin.bottom));

  // Per-site series
  const series = $derived(
    data.sites.map((site) => ({
      site,
      values: data.days.map((d) => ({
        date: new Date(d.date + "T00:00:00"),
        value: d.values[site],
      })),
    }))
  );

  // Per-site exceedance markers
  const allExceedanceMarkers = $derived(
    data.days.flatMap((d) => {
      const date = new Date(d.date + "T00:00:00");
      if (date < MARKER_WINDOW_START || date > MARKER_WINDOW_END) return [];
      return Object.entries(d.values)
        .filter(([, v]) => v !== null && v !== undefined && v > EPA_CURRENT_PPB)
        .map(([site, v]) => ({ site, date, value: v }));
    })
  );

  // Area-wide exceedance days
  const officialExceedanceDays = $derived(
    data.days.flatMap((d) => {
      const entries = Object.entries(d.values).filter(
        ([, v]) => v !== null && v !== undefined
      );
      if (!entries.length) return [];
      const [site, value] = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
      if (value <= EPA_CURRENT_PPB) return [];
      return [{ site, date: new Date(d.date + "T00:00:00"), value }];
    })
  );

  const allDates = $derived(data.days.map((d) => new Date(d.date + "T00:00:00")));
  const allValues = $derived(
    data.days
      .flatMap((d) => Object.values(d.values))
      .filter((v) => v !== null && v !== undefined)
      .concat([EPA_CURRENT_PPB])
  );

  const x = $derived(d3.scaleTime().domain(d3.extent(allDates)).range([0, innerW]));
  const y = $derived(
    d3
      .scaleLinear()
      .domain([d3.min(allValues) - 3, d3.max(allValues) + 3])
      .range([innerH, 0])
  );

  const lineGen = $derived(
    d3
      .line()
      .defined((d) => d.value !== null && d.value !== undefined)
      .x((d) => x(d.date))
      .y((d) => y(d.value))
      .curve(d3.curveMonotoneX)
  );

  $effect(() => {
    if (!gx || !gy) return;
    const yTickCount = $isMobile ? 3 : 5;
    d3.select(gx)
      .call(
        d3
          .axisBottom(x)
          .ticks(d3.timeMonth.every($isMobile ? 3 : 1))
          .tickFormat(d3.timeFormat("%b"))
          .tickSizeOuter(0)
      )
      .call((g) => g.select(".domain").attr("stroke", "#c9d2d5"));
    d3.select(gy)
      .call(d3.axisLeft(y).ticks(yTickCount))
      .call((g) => g.select(".domain").remove());

    // Y-axis unit label
    const ticks = y.ticks(yTickCount);
    const topTick = ticks[ticks.length - 1];
    d3.select(gy)
      .selectAll("text.axis-unit")
      .data(topTick !== undefined ? [topTick] : [])
      .join("text")
      .attr("class", "axis-unit")
      .attr("x", -9)
      .attr("y", (d) => y(d) - 10)
      .attr("text-anchor", "end")
      .text("ppb");
  });

  // Standard reference line
  $effect(() => {
    if (!gStandards) return;
    const refs = [
      { ppb: EPA_CURRENT_PPB, label: `EPA standard (${EPA_CURRENT_PPB} ppb)`, color: "#898781" },
    ];
    const g = d3.select(gStandards);
    const duration = $reducedMotion ? 0 : INTRO_LIGHTEN_DURATION;
    g.selectAll("g.ref-line")
      .data(refs, (d) => d.ppb)
      .join(
        (enter) => {
          const ge = enter.append("g").attr("class", "ref-line").attr("opacity", 0);
          ge.append("line");
          ge.append("text");
          return ge;
        }
      )
      .each(function (d) {
        const ge = d3.select(this);
        ge.select("line")
          .attr("x1", 0)
          .attr("x2", innerW)
          .attr("y1", y(d.ppb))
          .attr("y2", y(d.ppb))
          .attr("stroke", d.color)
          .attr("stroke-width", 1.1)
          .attr("stroke-dasharray", "3,3");
        ge.select("text")
          .attr("x", 2)
          .attr("y", y(d.ppb) - 4)
          .attr("text-anchor", "start")
          .attr("class", "monitors-ref-label")
          .text(d.label);
      })
      .transition("highlight")
      .duration(duration)
      .attr("opacity", introHighlightShown ? 1 : 0);
  });

  // Above-standard clip
  $effect(() => {
    if (!aboveStandardClipRect) return;
    d3.select(aboveStandardClipRect)
      .attr("x", 0)
      .attr("y", 0)
      .attr("width", innerW)
      .attr("height", Math.max(0, y(EPA_CURRENT_PPB)));
  });

  // Line draw-in
  $effect(() => {
    if (!gLines) return;

    const sel = d3.select(gLines).selectAll("path.series-line").data(series, (d) => d.site);

    const entered = sel
      .enter()
      .append("path")
      .attr("class", "series-line")
      .attr("fill", "none")
      .attr("stroke-linecap", "round")
      .attr("stroke-width", 0.8)
      .attr("stroke", (d) => strokeColor(d.site));

    sel.exit().remove();

    entered
      .merge(sel)
      .attr("d", (d) => lineGen(d.values))
      .attr("stroke", (d) => strokeColor(d.site))
      .each(function (d) {
        const node = this;
        if (node.dataset.drawn) return;

        const length = node.getTotalLength();
        d3.select(node).attr("stroke-dasharray", length).attr("stroke-dashoffset", length);

        if (!revealed) return;

        if ($reducedMotion) {
          d3.select(node).attr("stroke-dashoffset", 0);
        } else {
          d3.select(node)
            .transition("draw")
            .duration(1100)
            .ease(d3.easeCubicOut)
            .attr("stroke-dashoffset", 0);
        }
        node.dataset.drawn = "true";
      });
  });

  // Intro animation 2 trigger
  $effect(() => {
    if (!monochromeExcept || !revealed || introHighlightShown) return;

    if ($reducedMotion) {
      introLightened = true;
      introHighlightShown = true;
      return;
    }

    const timer = setTimeout(() => {
      introLightened = true;
      introHighlightShown = true;
    }, 1100);
    return () => clearTimeout(timer);
  });

  // Exceedance-window clip
  $effect(() => {
    if (!exceedanceClipRect) return;
    const clipX = x(exceedanceStart);
    const clipWidth = Math.max(0, x(exceedanceEnd) - clipX);
    d3.select(exceedanceClipRect).attr("x", clipX).attr("width", clipWidth).attr("height", innerH);
  });

  $effect(() => {
    if (!gLines) return;
    const duration = $reducedMotion ? 0 : INTRO_LIGHTEN_DURATION;
    const highlightingNcore = highlightSeries === EXCEEDANCE_WINDOW_SITE;

    d3.select(gLines)
      .selectAll("path.series-line")
      .transition("highlight")
      .duration(duration)
      .attr("opacity", (d) => {
        if (!highlightSeries) {
          if (showAllExceedanceMarkers) return 0.55;
          if (monochromeExcept) {
            if (d.site === monochromeExcept) {
              return introLightened ? INTRO_LIGHTEN_OPACITY : 1;
            }
            return introLightened ? 0.18 : 1;
          }
          return 1;
        }
        if (d.site !== highlightSeries) return 0.18;
        return d.site === EXCEEDANCE_WINDOW_SITE ? 0.22 : 1;
      })
      .attr("stroke-width", (d) => strokeWidthFor(d.site));

    // Exceedance-window overlay
    const ncoreSeries = highlightingNcore ? series.filter((d) => d.site === EXCEEDANCE_WINDOW_SITE) : [];
    const overlaySel = d3.select(gLines).selectAll("path.series-line-overlay").data(ncoreSeries, (d) => d.site);

    overlaySel
      .enter()
      .append("path")
      .attr("class", "series-line-overlay")
      .attr("fill", "none")
      .attr("stroke-linecap", "round")
      .attr("clip-path", "url(#exceedance-window-clip)")
      .merge(overlaySel)
      .attr("d", (d) => lineGen(d.values))
      .attr("stroke", (d) => strokeColor(d.site))
      .attr("stroke-width", 2.8)
      .attr("opacity", 1);

    overlaySel.exit().remove();
  });

  // Per-site exceedance dots
  $effect(() => {
    if (!gExceedanceMarkers) return;
    const duration = $reducedMotion ? 0 : 300;
    const markers = showAllExceedanceMarkers ? allExceedanceMarkers : [];

    const sel = d3
      .select(gExceedanceMarkers)
      .selectAll("circle.exceedance-marker")
      .data(markers, (d) => `${d.site}|${d.date.toISOString()}`);

    sel
      .enter()
      .append("circle")
      .attr("class", "exceedance-marker")
      .attr("r", 4)
      .attr("stroke", $isDarkMode ? "#1a1a1a" : "#fff")
      .attr("stroke-width", 1.2)
      .attr("opacity", 0)
      .attr("cx", (d) => x(d.date))
      .attr("cy", (d) => y(d.value))
      .attr("fill", (d) => siteFillColor(d.site))
      .merge(sel)
      .attr("cx", (d) => x(d.date))
      .attr("cy", (d) => y(d.value))
      .attr("fill", (d) => siteFillColor(d.site))
      .transition("highlight")
      .duration(duration)
      .attr("opacity", 1);

    sel.exit().transition("highlight").duration(duration).attr("opacity", 0).remove();
  });

  // Above-standard red overlay (all lines)
  $effect(() => {
    if (!gIntroHighlight) return;
    const activeSeries = introHighlightShown ? series : [];
    const targetOpacity = (d) => (!highlightSeries || d.site === highlightSeries ? 1 : 0.18);

    const sel = d3
      .select(gIntroHighlight)
      .selectAll("path.above-standard-highlight")
      .data(activeSeries, (d) => d.site);

    const entered = sel
      .enter()
      .append("path")
      .attr("class", "above-standard-highlight")
      .attr("fill", "none")
      .attr("stroke", ABOVE_STANDARD_COLOR)
      .attr("stroke-linecap", "round")
      .attr("stroke-width", 1)
      .attr("clip-path", "url(#above-standard-clip)")
      .attr("opacity", 0)
      .attr("d", (d) => lineGen(d.values));

    entered
      .merge(sel)
      .attr("d", (d) => lineGen(d.values))
      .each(function (d) {
        const node = this;
        const duration = $reducedMotion ? 0 : node.dataset.shown ? INTRO_LIGHTEN_DURATION : INTRO_HIGHLIGHT_DURATION;
        d3.select(node).transition("highlight").duration(duration).attr("opacity", targetOpacity(d));
        node.dataset.shown = "true";
      });

    sel.exit().remove();
  });

  // Area-wide exceedance dots
  $effect(() => {
    if (!gOfficialMarkers) return;
    const markers = introHighlightShown ? officialExceedanceDays : [];
    const targetOpacity = (d) => (!highlightSeries || d.site === highlightSeries ? 1 : 0.18);

    const sel = d3
      .select(gOfficialMarkers)
      .selectAll("circle.official-exceedance-marker")
      .data(markers, (d) => d.date.toISOString());

    const entered = sel
      .enter()
      .append("circle")
      .attr("class", "official-exceedance-marker")
      .attr("r", 4)
      .attr("stroke", $isDarkMode ? "#1a1a1a" : "#fff")
      .attr("stroke-width", 1.2)
      .attr("opacity", 0)
      .attr("cx", (d) => x(d.date))
      .attr("cy", (d) => y(d.value))
      .attr("fill", ABOVE_STANDARD_COLOR);

    entered
      .merge(sel)
      .attr("cx", (d) => x(d.date))
      .attr("cy", (d) => y(d.value))
      .each(function (d) {
        const node = this;
        const duration = $reducedMotion ? 0 : node.dataset.shown ? INTRO_LIGHTEN_DURATION : INTRO_HIGHLIGHT_DURATION;
        d3.select(node).transition("highlight").duration(duration).attr("opacity", targetOpacity(d));
        node.dataset.shown = "true";
      });

    sel.exit().remove();
  });

  $effect(() => {
    if (!gAnnotate) return;
    const sel = d3.select(gAnnotate);
    sel.selectAll("*").remove();
    if (!annotate) return;

    const s = series.find((d) => d.site === annotate.site);
    const point = s?.values.find((v) => v.date.toISOString().slice(0, 10) === annotate.date);
    if (!point || point.value === null || point.value === undefined) return;

    const g = sel
      .append("g")
      .attr("transform", `translate(${x(point.date)},${y(point.value)})`)
      .attr("opacity", $reducedMotion ? 1 : 0);

    g.append("circle")
      .attr("r", 4.5)
      .attr("fill", siteFillColor(annotate.site))
      .attr("stroke", $isDarkMode ? "#1a1a1a" : "#fff")
      .attr("stroke-width", 1.5);

    g.append("text").attr("class", "annotation-label").attr("x", 9).attr("y", -8).text(annotate.label);

    if (!$reducedMotion) {
      g.transition().duration(350).attr("opacity", 1);
    }
  });
</script>

<div class="chart-wrap">
  <p class="chart-title">
    {$isMobile ? "2026 daily maximum ozone levels" : "2026 daily maximum ozone levels detected by Memphis-area air monitors"}
  </p>

  <svg viewBox="0 0 {width} {height}" role="img" aria-label="Daily max 8-hour ozone by EPA monitor, 2026">
    <defs>
      <clipPath id="exceedance-window-clip">
        <rect bind:this={exceedanceClipRect} y="0"></rect>
      </clipPath>
      <clipPath id="above-standard-clip">
        <rect bind:this={aboveStandardClipRect} x="0" y="0"></rect>
      </clipPath>
    </defs>
    <g transform="translate({margin.left},{margin.top})">
      <g bind:this={gStandards}></g>
      <g bind:this={gx} transform="translate(0,{innerH})" class="axis axis-x"></g>
      <g bind:this={gy} class="axis axis-y"></g>
      <g bind:this={gLines}></g>
      <g bind:this={gIntroHighlight}></g>
      <g bind:this={gOfficialMarkers}></g>
      <g bind:this={gExceedanceMarkers}></g>
      <g bind:this={gAnnotate}></g>
    </g>
  </svg>

  <ul class="legend">
    {#if $isMobile}
      <li class:dim={highlightSeries && highlightSeries !== EXCEEDANCE_WINDOW_SITE}>
        <span class="swatch" style:background={strokeColor(EXCEEDANCE_WINDOW_SITE)}></span>
        {SITE_DISPLAY_NAMES[EXCEEDANCE_WINDOW_SITE]}
      </li>
      <li>
        <span class="swatch" style:background={MONOCHROME_GRAY}></span>
        Other Memphis-area monitors
      </li>
    {:else}
      {#each series as d (d.site)}
        <li class:dim={highlightSeries && d.site !== highlightSeries}>
          <span class="swatch" style:background={strokeColor(d.site)}></span>
          {SITE_DISPLAY_NAMES[d.site] ?? d.site}
        </li>
      {/each}
    {/if}
  </ul>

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

  .chart-source {
    margin: 0.5rem 0 0;
    font-size: 11px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #9a9a9a;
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

  /* Distinct from .ref-label (OzoneDesignValueLineChart.svelte) */
  :global(.monitors-ref-label) {
    fill: #737373;
    font-size: 12px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    paint-order: stroke;
    stroke: #fff;
    stroke-width: 3px;
    stroke-linejoin: round;
  }

  @media (max-width: 760px) {
    :global(.monitors-ref-label) {
      font-size: 20px;
    }
  }

  :global(.annotation-label) {
    fill: #262626;
    font-size: 12px;
    font-weight: 600;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    paint-order: stroke;
    stroke: #fff;
    stroke-width: 3px;
    stroke-linejoin: round;
  }

  .legend {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem 1.1rem;
    margin: 0.85rem 0 0;
    padding: 0;
    font-size: 12.5px;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #262626;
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

  :global(.dark-mode-enabled) .chart-title {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled) .legend {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled .annotation-label) {
    fill: #e8e6e3;
    stroke: #1a1a1a;
  }

  :global(.dark-mode-enabled .monitors-ref-label) {
    stroke: #1a1a1a;
  }
</style>
