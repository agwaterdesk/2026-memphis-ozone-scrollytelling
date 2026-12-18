<script>
  // NWS/Health Department ozone alert days per year, stacked advisory/forecast.
  // Props: data, highlightGroup ("advisory"|"forecast"|null), highlightYears ([min,max]|null), revealed (boolean)
  import * as d3 from "d3";
  import "d3-transition";
  import { reducedMotion } from "../../utils/reducedMotion.js";
  import { isMobile } from "../../utils/viewport.js";

  let { data, width = 760, height = 380, highlightGroup = null, highlightYears = null, revealed = false } = $props();

  const margin = { top: 20, right: 20, bottom: 34, left: 42 };

  // Legend labels
  const LEGEND_LABELS = {
    advisory: "Same-day health advisory",
    forecast: "Forecast only",
  };

  let gx, gy, gBars;

  const innerW = $derived(Math.max(0, width - margin.left - margin.right));
  const innerH = $derived(Math.max(0, height - margin.top - margin.bottom));

  const stackKeys = ["advisory", "forecast"];

  // Segment gap
  const SEGMENT_GAP = 2;

  const years = $derived(data.years.map((d) => String(d.year)));
  const x0 = $derived(d3.scaleBand().domain(years).range([0, innerW]).paddingInner(0.3).paddingOuter(0.12));

  const maxTotal = $derived(d3.max(data.years, (d) => d.total));

  const highlightSingleYear = $derived(
    highlightYears != null && highlightYears[0] === highlightYears[1] ? highlightYears[0] : null
  );
  const y = $derived(d3.scaleLinear().domain([0, Math.max(maxTotal, 1) * 1.15]).range([innerH, 0]).nice());

  $effect(() => {
    if (!gx || !gy) return;
    const allYears = x0.domain();
    const xTickEvery = $isMobile ? 3 : 1;
    const xTickValues = xTickEvery > 1 ? allYears.filter((d, i) => i % xTickEvery === 0) : allYears;
    const yTickCount = $isMobile ? 3 : 5;
    d3.select(gx)
      .call(d3.axisBottom(x0).tickValues(xTickValues).tickSizeOuter(0))
      .call((g) => g.select(".domain").attr("stroke", "#c9d2d5"));
    d3.select(gy)
      .call(d3.axisLeft(y).ticks(yTickCount))
      .call((g) => g.select(".domain").remove());
  });

  // Flattened per-segment bar data
  const bars = $derived(
    d3
      .stack()
      .keys(stackKeys)(data.years)
      .flatMap((series, si) =>
        series.map((point) => ({
          year: String(point.data.year),
          yearNum: point.data.year,
          key: stackKeys[si],
          y0: point[0],
          y1: point[1],
          color: data.categories[stackKeys[si]].color,
          partial: point.data.partial_year,
        }))
      )
  );

  $effect(() => {
    if (!gBars) return;

    const sel = d3.select(gBars).selectAll("rect.bar").data(bars, (d) => `${d.year}-${d.key}`);

    const entered = sel
      .enter()
      .append("rect")
      .attr("class", "bar")
      .attr("x", (d) => x0(d.year))
      .attr("width", x0.bandwidth())
      .attr("y", innerH)
      .attr("height", 0)
      .attr("fill", (d) => d.color);

    sel.exit().remove();

    // Value labels
    const labelSel = d3
      .select(gBars)
      .selectAll("text.bar-label")
      .data(revealed && highlightSingleYear != null ? data.years.filter((d) => d.year === highlightSingleYear) : [], (d) => d.year);
    labelSel.exit().remove();
    const labelEntered = labelSel
      .enter()
      .append("text")
      .attr("class", "bar-label")
      .attr("x", (d) => x0(String(d.year)) + x0.bandwidth() / 2)
      .attr("y", (d) => y(d.total) - ($isMobile ? 44 : 5))
      .attr("opacity", 0);

    const labelMerged = labelEntered
      .merge(labelSel)
      .attr("x", (d) => x0(String(d.year)) + x0.bandwidth() / 2)
      .attr("y", (d) => y(d.total) - ($isMobile ? 44 : 5))
      .attr("text-anchor", "middle")
      .text((d) => (d.total ? d.total : ""));

    const labelByYear = new Map();
    labelMerged.each(function (d) {
      labelByYear.set(String(d.year), this);
    });

    entered
      .merge(sel)
      .attr("x", (d) => x0(d.year))
      .attr("width", x0.bandwidth())
      .attr("fill", (d) => d.color)
      .each(function (d) {
        const node = this;
        let targetY = y(d.y1);
        let targetH = y(d.y0) - y(d.y1);

        // Segment inset
        if (targetH > SEGMENT_GAP) {
          if (d.key === "advisory") {
            targetY += SEGMENT_GAP / 2;
            targetH -= SEGMENT_GAP / 2;
          } else if (d.key === "forecast") {
            targetH -= SEGMENT_GAP / 2;
          }
        }

        // Top-segment label
        const labelNode = d.key === "forecast" ? labelByYear.get(d.year) : null;

        if (!revealed) return;
        if (node.dataset.grown) {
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

        if ($reducedMotion) {
          d3.select(node).attr("y", targetY).attr("height", targetH);
          if (labelNode) {
            d3.select(labelNode).attr("opacity", 1);
            labelNode.dataset.labelShown = "true";
          }
        } else {
          const delay = (bars.indexOf(d) % stackKeys.length) * 60;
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
              .delay(delay + 700)
              .duration(150)
              .attr("opacity", 1)
              .on("end", () => {
                labelNode.dataset.labelShown = "true";
              });
          }
        }
        node.dataset.grown = "true";
      });
  });

  // Highlight/dim
  $effect(() => {
    if (!gBars) return;
    const duration = $reducedMotion ? 0 : 350;
    d3.select(gBars)
      .selectAll("rect.bar")
      .transition("highlight")
      .duration(duration)
      .attr("opacity", (d) => {
        const yearOk = highlightYears == null || (d.yearNum >= highlightYears[0] && d.yearNum <= highlightYears[1]);
        if (!yearOk) return 0.18;
        if (!highlightGroup) return d.key === "forecast" ? 0.35 : 1;
        return d.key === highlightGroup ? 1 : 0.18;
      });
  });
</script>

<div class="chart-wrap">
  <p class="chart-title">
    {$isMobile
      ? "Days with ozone air quality alerts, 2008-2026"
      : "Days when the Shelby County Health Department issued ozone air quality alerts, 2008-2026"}
  </p>

  <svg viewBox="0 0 {width} {height}" role="img" aria-label="Days with a Code Orange or worse ozone alert, Memphis area, 2008-2026">
    <g transform="translate({margin.left},{margin.top})">
      <g bind:this={gx} transform="translate(0,{innerH})" class="axis axis-x"></g>
      <g bind:this={gy} class="axis axis-y"></g>
      <g bind:this={gBars}></g>
    </g>
  </svg>

  <ul class="legend">
    {#each stackKeys as key (key)}
      <li class:dim={highlightGroup && key !== highlightGroup}>
        <span class="swatch" style:background={data.categories[key].color}></span>
        {LEGEND_LABELS[key] ?? data.categories[key].label}
      </li>
    {/each}
  </ul>

  <p class="partial-note">
    2026 data is through {new Date(data.data_through + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
  </p>
  <p class="chart-source">Source: National Weather Service / Shelby County Health Department ozone air-quality alerts</p>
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

  :global(text.bar-label) {
    fill: #262626;
    font-size: 13px;
    font-weight: 700;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
  }

  @media (max-width: 760px) {
    :global(text.bar-label) {
      font-size: 26px;
    }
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
      gap: 0.4rem 0.6rem;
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
    opacity: 1;
    white-space: nowrap;
    transition: opacity 0.3s ease;
  }

  .legend li.dim {
    opacity: 0.35;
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

  :global(.dark-mode-enabled) .chart-title {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled) .legend {
    color: #e8e6e3;
  }

  :global(.dark-mode-enabled text.bar-label) {
    fill: #e8e6e3;
  }
</style>
