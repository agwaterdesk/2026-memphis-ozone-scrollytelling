<script>
  // Sticky-swap groups: overlaySections, sideSectionsA, sideSectionsB
  import Scrolly from "./components/scrolly/Scrolly.svelte";
  import OzoneMonitorsLineChart from "./components/charts/OzoneMonitorsLineChart.svelte";
  import OzoneAlertDaysBarChart from "./components/charts/OzoneAlertDaysBarChart.svelte";
  import OzoneExceedanceSimpleBarChart from "./components/charts/OzoneExceedanceSimpleBarChart.svelte";
  import OzoneExceedanceStackedBarChart from "./components/charts/OzoneExceedanceStackedBarChart.svelte";
  import OzoneDesignValueLineChart from "./components/charts/OzoneDesignValueLineChart.svelte";
  import OzoneAlaStackedBarChart from "./components/charts/OzoneAlaStackedBarChart.svelte";
  import OzoneNationalStatusMap from "./components/charts/OzoneNationalStatusMap.svelte";
  import dataCentersImg from "./assets/images/data_centers.jpg";
  import memphisSkylineImg from "./assets/images/memphis_skyline.jpg";
  import ozoneBarcode2026 from "./data/ozoneBarcode2026.json";
  import nwsAlertDaysByYear from "./data/nwsAlertDaysByYear.json";
  import exceedanceByYear from "./data/exceedanceByYear.json";
  import designValuesByYear from "./data/designValuesByYear.json";
  import alaGradesByYear from "./data/alaGradesByYear.json";
  import { isMobile } from "./utils/viewport.js";
  import { isDarkMode } from "./utils/theme.js";

  let { variant = null } = $props();
  import {
    monitorLineSteps,
    alertDaysSteps,
    exceedanceSimpleSteps,
    exceedanceSimpleSideSteps,
    exceedanceStandardSteps,
    exceedanceStackedSteps,
    designValueSteps,
    alaSteps,
  } from "./data/steps.js";

  const CHART_WIDTH = 760;
  const CHART_HEIGHT = 380;
  const CHART_HEIGHT_MOBILE = 560;
  const SIDE_CHART_HEIGHT = 520;
  const SIDE_CHART_HEIGHT_MOBILE = 640;

  const overlaySections = [
    { key: "monitors", component: OzoneMonitorsLineChart, steps: monitorLineSteps },
    { key: "exceedance-simple", component: OzoneExceedanceSimpleBarChart, steps: exceedanceSimpleSteps },
    { key: "alerts", component: OzoneAlertDaysBarChart, steps: alertDaysSteps },
  ];

  // Split in two so a plain (no-chart) body-copy section can sit between them
  const sideSectionsA = [
    {
      key: "exceedance",
      component: OzoneExceedanceSimpleBarChart,
      steps: exceedanceSimpleSideSteps,
      title: "Days exceeding the EPA ozone standard, 2013-2026",
    },
  ];

  const sideSectionsB = [
    {
      key: "exceedance",
      component: OzoneExceedanceSimpleBarChart,
      steps: exceedanceStandardSteps,
      title: "Days exceeding the EPA ozone standard, 2006-2026",
    },
    { key: "exceedance-stacked", component: OzoneExceedanceStackedBarChart, steps: exceedanceStackedSteps },
    { key: "ala", component: OzoneAlaStackedBarChart, steps: alaSteps },
    { key: "designvalue", component: OzoneDesignValueLineChart, steps: designValueSteps },
  ];

  function flatten(sections) {
    return sections.flatMap((section, sectionIndex) =>
      section.steps.map((step, localIndex) => ({ ...step, sectionIndex, localIndex }))
    );
  }

  const flatStepsOverlay = flatten(overlaySections);
  const flatStepsSideA = flatten(sideSectionsA);
  const flatStepsSideB = flatten(sideSectionsB);

  function chartPropsFor(section, step, hasEngaged, height = CHART_HEIGHT) {
    const base = { width: CHART_WIDTH, height, revealed: hasEngaged };
    switch (section.key) {
      case "monitors":
        return {
          ...base,
          data: ozoneBarcode2026,
          highlightSeries: step.highlight ?? null,
          monochromeExcept: step.monochromeExcept ?? null,
          annotate: step.annotate ?? null,
          showAllExceedanceMarkers: step.showAllExceedanceMarkers ?? false,
        };
      case "alerts":
        return {
          ...base,
          data: nwsAlertDaysByYear,
          highlightGroup: step.highlight ?? null,
          highlightYears: step.highlightYears ?? null,
        };
      case "exceedance-simple":
        return {
          ...base,
          data: exceedanceByYear,
          minYear: step.minYear ?? null,
          highlightYears: step.highlightYears ?? null,
        };
      case "exceedance":
        return {
          ...base,
          data: exceedanceByYear,
          highlightYears: step.highlightYears ?? null,
          minYear: step.minYear ?? null,
          title: step.title ?? section.title ?? "Days exceeding the EPA ozone standard, 2013-2026",
          entrance: step.entrance ?? "animate",
        };
      case "exceedance-stacked":
        return {
          ...base,
          data: exceedanceByYear,
          highlightSegment: step.highlightSegment ?? null,
          highlightYears: step.highlightYears ?? null,
          minYear: step.minYear ?? null,
        };
      case "designvalue":
        return {
          ...base,
          data: designValuesByYear,
          highlightSeries: step.highlight ?? null,
          showExceedance: step.showExceedance ?? false,
        };
      case "ala":
        return {
          ...base,
          data: alaGradesByYear,
          highlightCounty: step.highlight ?? null,
        };
      default:
        return base;
    }
  }

  // Sticky active-index state
  let activeIndexOverlay = $state(undefined);
  let lastActiveIndexOverlay = $state(0);
  let hasEngagedOverlay = $state(false);

  // Chart-centered detection
  let overlayStickyEl;
  let chartCenteredOverlay = $state(false);
  const overlayStepTop = typeof window !== "undefined" ? window.innerHeight * (variant === "mfp" ? 0.1 : 0.4) : 0;

  $effect(() => {
    if (!overlayStickyEl || chartCenteredOverlay) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.75) {
          chartCenteredOverlay = true;
        }
      },
      { threshold: [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 0.95, 0.99, 1] }
    );
    io.observe(overlayStickyEl);
    return () => io.disconnect();
  });

  $effect(() => {
    if (activeIndexOverlay !== undefined) {
      lastActiveIndexOverlay = activeIndexOverlay;
      if (chartCenteredOverlay) hasEngagedOverlay = true;
    }
  });

  const displayStepOverlay = $derived(flatStepsOverlay[lastActiveIndexOverlay]);
  const displaySectionOverlay = $derived(overlaySections[displayStepOverlay.sectionIndex]);
  const ActiveChartOverlay = $derived(displaySectionOverlay.component);
  const chartPropsOverlay = $derived.by(() =>
    chartPropsFor(
      displaySectionOverlay,
      displayStepOverlay,
      hasEngagedOverlay,
      $isMobile ? CHART_HEIGHT_MOBILE : CHART_HEIGHT
    )
  );

  let activeIndexSideA = $state(undefined);
  let lastActiveIndexSideA = $state(0);
  let hasEngagedSideA = $state(false);

  $effect(() => {
    if (activeIndexSideA !== undefined) {
      lastActiveIndexSideA = activeIndexSideA;
      hasEngagedSideA = true;
    }
  });

  const displayStepSideA = $derived(flatStepsSideA[lastActiveIndexSideA]);
  const displaySectionSideA = $derived(sideSectionsA[displayStepSideA.sectionIndex]);
  const ActiveChartSideA = $derived(displaySectionSideA.component);
  const chartPropsSideA = $derived.by(() =>
    chartPropsFor(
      displaySectionSideA,
      displayStepSideA,
      hasEngagedSideA,
      $isMobile ? SIDE_CHART_HEIGHT_MOBILE : SIDE_CHART_HEIGHT
    )
  );

  let activeIndexSideB = $state(undefined);
  let lastActiveIndexSideB = $state(0);
  let hasEngagedSideB = $state(false);

  $effect(() => {
    if (activeIndexSideB !== undefined) {
      lastActiveIndexSideB = activeIndexSideB;
      hasEngagedSideB = true;
    }
  });

  const displayStepSideB = $derived(flatStepsSideB[lastActiveIndexSideB]);
  const displaySectionSideB = $derived(sideSectionsB[displayStepSideB.sectionIndex]);
  const ActiveChartSideB = $derived(displaySectionSideB.component);
  const chartPropsSideB = $derived.by(() =>
    chartPropsFor(
      displaySectionSideB,
      displayStepSideB,
      hasEngagedSideB,
      $isMobile ? SIDE_CHART_HEIGHT_MOBILE : SIDE_CHART_HEIGHT
    )
  );
</script>

<!--
  No header/footer: embedded inside an Ag & Water Desk article, which
  supplies its own. Styling matches agwaterdesk.org so it doesn't look
  foreign.
-->
<main class:dark-mode-enabled={$isDarkMode}>
  <section class="lede">
    <p>Smog is back in Memphis.</p>
    <p>
      Since July 1 of this year, levels of ozone, a gas that can cause dangerous respiratory problems, have
      exceeded the legal limit on at least 19 days in the Memphis area. That’s according to data from the
      Environmental Protection Agency’s Air Quality System.
    </p>
  </section>

  <section class="overlay-scrolly">
    <div class="overlay-sticky">
      <div class="overlay-chart-frame" bind:this={overlayStickyEl}>
        <ActiveChartOverlay {...chartPropsOverlay} />
      </div>
    </div>

    <Scrolly bind:value={activeIndexOverlay} top={overlayStepTop}>
      {#each flatStepsOverlay as step, i (step.id)}
        <div class="overlay-step" class:active={activeIndexOverlay === i}>
          {#if step.text}
            <p class="overlay-card">{step.text}</p>
          {/if}
        </div>
      {/each}
    </Scrolly>
  </section>

  <section class="body-copy">
    <p>The worsening trend has health experts worried.</p>

    <blockquote class="pull-quote">
      <p>
        “Ozone is a powerful respiratory irritant that some people have likened to giving a sunburn to the lungs,”
        said Kevin Stewart, director of environmental health at the American Lung Association. “Those air
        pollutants… are recognized as serious health problems for people in higher risk groups.”
      </p>
    </blockquote>

    <p>
      Ozone is a gas naturally found in the Earth’s upper atmosphere. Located miles above the ground, this ozone
      layer helps protect the Earth from being seared by the sun’s ultraviolet rays. But when ozone forms close to
      the ground — from gases emitted from sources like car tailpipes, power plants and data centers — it can harm
      human health.
    </p>

    <p>
      This ground-level ozone, better known as smog, attacks lung tissue, contributing to respiratory diseases
      like asthma, chronic obstructive pulmonary disease and chronic bronchitis. It can also cause long-term
      health problems like reproductive and cardiovascular issues.
    </p>

    <p>
      Most high-ozone days typically occur in the summer months, when heat and sunlight cause “precursor” gases
      like nitrogen oxides and volatile organic compounds to react to produce ozone.
    </p>

    <p>
      A warming climate is making these days more likely. In Memphis, over 80 days since July — including five
      days in October — had maximum temperatures higher than 90 degrees Fahrenheit. This year’s unseasonably
      warm late summer and early autumn coincided with the area’s ozone spikes, the EPA air quality data shows.
    </p>
  </section>

  <section class="scrolly-section">
    <div class="sticky-chart">
      <ActiveChartSideA {...chartPropsSideA} />
    </div>

    <Scrolly bind:value={activeIndexSideA}>
      {#each flatStepsSideA as step, i (step.id)}
        <div class="step" class:active={activeIndexSideA === i}>
          <p>{step.text}</p>
        </div>
      {/each}
    </Scrolly>
  </section>

  <section class="body-copy after-scrolly">
    <p>
      It’s difficult to link a specific source to ozone spikes, since the gas is a result of a mix of pollutants
      drifting and reacting in the air. So it’s hard to say definitively whether
      these facilities are the cause of Memphis’ rising ozone levels.
    </p>

    <p>
      But <a href="https://www.pnas.org/doi/10.1073/pnas.2629795123" target="_blank" rel="noopener noreferrer"
        >research</a
      > published just this December, which used satellite imagery to detect nitrogen oxide emissions, found that
      emissions spiked after a SpaceX power plant started operations last year. The power plant is located in
      Southaven, Mississippi, just across the Tennessee border.
    </p>

    <figure class="story-image">
      <img src={dataCentersImg} alt="SpaceX data centers and gas turbines near Memphis" />
      <figcaption>SpaceX’s Colossus I data center in Southwest Memphis is part of a growing cluster of artificial intelligence infrastructure in the city’s metro area. The development comes as the region faces a resurgence of ozone pollution, the primary ingredient in smog. (Illan Ireland/Mississippi Free Press)</figcaption>
    </figure>

    <p>
      And the data centers are coming online at a time when Memphis’ ozone problem is worsening, no matter
      how you measure it.
    </p>
  </section>

  <section class="scrolly-section">
    <div class="sticky-chart">
      <ActiveChartSideB {...chartPropsSideB} />
    </div>

    <Scrolly bind:value={activeIndexSideB}>
      {#each flatStepsSideB as step, i (step.id)}
        <div class="step" class:active={activeIndexSideB === i}>
          <p>{step.text}</p>
        </div>
      {/each}
    </Scrolly>
  </section>

  <section class="body-copy after-scrolly">
    <p>
      Michael Koerber, a former EPA official, said Memphis is clearly “not
      meeting the ozone standard.”
    </p>

    <blockquote class="pull-quote">
      <p>
        “That’s what the data says, and nobody can argue that,” said Koerber, who served as deputy director of
        the EPA’s air quality division.
      </p>
    </blockquote>

    <p>
      When a city like Memphis starts violating air quality standards, the EPA can either designate it as being in
      “nonattainment” — which comes with strict control measures for industrial facilities and vehicles — or work
      with state environmental agencies to take official steps to reduce emissions.
    </p>

    <p>Memphis has so far done neither.</p>

    <blockquote class="pull-quote">
      <p>
        “The fact that the area is violating suggests that EPA needs to take some action. If [Memphis is] not going
        to do it on their own, [the EPA] needs to prod the state to submit a redesignation request,” Koerber said.
      </p>
    </blockquote>

    <p>
      While the Memphis metro region is a member of Ozone Advance, a voluntary program to help areas currently meeting standards
      to maintain them, the program has no binding requirements, Koerber said.
    </p>

    <blockquote class="pull-quote">
      <p>
        “It seems like they're going this voluntary pathway under Ozone Advance that they might do some stuff.
        They're going to talk about some stuff. Are they actually going to take any action that's going to reduce
        emissions? I don't know,” he said. “But clearly there's no teeth, there's no enforceability in that type of
        voluntary effort.”
      </p>
    </blockquote>

    <p>
      In June last year, the Southern Environmental Law Center filed a petition to the Environmental Protection
      Agency to designate the Memphis area in “nonattainment” of the ozone standard. There has been no
      response from authorities yet.
    </p>

    <figure class="story-image">
      <img src={memphisSkylineImg} alt="South Memphis" />
      <figcaption>The Memphis skyline is seen along the Mississippi River. (Lance Murphey, Daily Memphian)</figcaption>
    </figure>

    <p>
      A spokesperson for EPA’s Region 4, which covers Memphis, acknowledged in a statement that at least one monitor in
      the city’s metropolitan area had exceeded the regulatory standard between the 2021-2023 and the 2023-2025
      periods.
    </p>

    <p>
      The agency wrote that the EPA currently meets with state and local air planning officials on a monthly basis
      to “discuss current ozone values and projects that are being carried out to help reduce ozone in the
      region.” These include voluntary initiatives such as a Shelby County Health Department campaign to
      encourage residents not to overfill their gas tanks.
    </p>

    <p>
      “The EPA has not made any determination related to redesignating the Memphis area to nonattainment at this
      time and therefore has not submitted any proposed redesignation to the state and local agencies in the
      area,” according to the statement.
    </p>

    <p>
      In Shelby County, a spokesperson for the health department said the department focuses its efforts on
      addressing transportation-related emissions. The department attributed recent ozone spikes to high summer
      temperatures and emissions from vehicles, noting that the EPA’s most recent emissions inventory showed a
      decline from 2020 in total nitrogen oxides, a key ozone precursor.
    </p>

    <p>
      However, nitrogen oxides emitted specifically from point sources like industrial and commercial facilities
      — which comprise about 30 percent of the county’s total nitrogen oxide emissions — increased during the same
      time period. That predated the arrival of SpaceX and its turbines.
    </p>
  </section>

  <section class="body-copy">
    <h2 class="section-heading">A basinwide problem</h2>

    <p>Rising ozone levels aren’t only a problem in Memphis.</p>

    <p>
      Memphis is one of 17 places across the South and Midwest that have violated legal ozone limits for at
      least the last three years. Most are located in the Mississippi River Basin.
    </p>

    <p>Like Memphis, the EPA has not classified any of these areas in nonattainment.</p>

    <div class="map-breakout">
      <div class="map-frame">
        <p class="map-title">Places nationwide whose air violates the ozone standard</p>
        <OzoneNationalStatusMap />
      </div>
    </div>

    <p>
      This pattern differs from the trend under the previous ozone standard set in 2008. Under that standard,
      places that were violating but not designated in nonattainment tended to come back into compliance much
      faster than places that have violated the standard since 2017.
    </p>

    <p>
      Stewart, of the American Lung Association, said the EPA’s standards are “too weak” to adequately protect
      public health. But, at the very least, they should be maintained.
    </p>

    <blockquote class="pull-quote">
      <p>
        “When you have standards in place, you need to use them and you need to follow the law with respect to
        them, and make sure that the intent of the law, the spirit of the law, which is to protect public health,
        is being upheld and not ignored for convenience sake or other means,” he said.
      </p>
    </blockquote>
  </section>

  <section class="methodology">
    <h2 class="methodology-heading">Methodology</h2>

    <p>
      The ozone data in this article comes from the Environmental Protection Agency’s
      <a href="https://www.epa.gov/outdoor-air-quality-data/download-daily-data" target="_blank" rel="noopener noreferrer"
        >Air Quality System</a
      > (AQS), which stores ambient air quality data from monitors across the U.S. For “recent days” where AQS data
      is not available, the EPA reports preliminary data from AirNow, an EPA data partnership. In the Memphis
      metropolitan area (Shelby County, TN; Crittenden County, AR; and DeSoto County, MS), we accessed data from
      five monitors consistently reporting between 2006 and 2026, as well as an additional monitor in South Memphis
      that started reporting in July 2026. For each site and for the area as a whole, we calculated the number of
      days per year where the daily eight-hour maximum exceeded the EPA’s current ozone standard (70 ppb) as well as
      the 2023 recommended standard (55 ppb).
    </p>

    <p>
      We also analyzed EPA ozone data using the American Lung Association’s grading methodology, as
      reported in “<a
        href="https://www.lung.org/getmedia/32f0646d-c5de-4501-b0ac-07cd63c974d4/State-of-the-Air-2026-Report.pdf"
        target="_blank"
        rel="noopener noreferrer">State of the Air 2026</a
      >.” We took the highest daily eight-hour ozone reading of all monitors in
      each of the three Memphis-area counties and calculated a weighted average for each rolling three-year period
      based on the number of days that fall within each unhealthy Air Quality Index category (Code Orange or
      worse). The final number was assigned a grade (A-F) based on the ALA’s grading thresholds.
    </p>

    <p>
      The article also uses the EPA’s officially reported
      <a href="https://www.epa.gov/air-trends/air-quality-design-values" target="_blank" rel="noopener noreferrer"
        >design values</a
      >, which describe a location’s ozone levels relative to the level of the National Ambient Air Quality
      Standards (NAAQS). Ozone design values represent
      the three-year average of the fourth-highest daily maximum ozone levels over an eight-hour period, after the
      EPA eliminates days affected by “exceptional” events. We analyzed the number of places (core-based
      statistical areas) designated in nonattainment with the current standard and those that are listed as
      violating but not yet designated in nonattainment, as well as runs across years.
    </p>

    <p>
      The analysis also uses the National Weather Service air quality (AQAMEG) alerts for unhealthy ozone levels
      issued by the Shelby County Health Department’s Pollution Control Section for the Memphis metropolitan area.
      Due to limited availability of historical alerts on the NWS website, alerts were accessed from the Iowa
      Environmental Mesonet (IEM), which maintains an NWS archive.
    </p>

    <p>
      Full methodology and code on
      <a href="https://github.com/agwaterdesk/2026-memphis-ozone" target="_blank" rel="noopener noreferrer">Github</a>.
    </p>
  </section>
</main>

<style>
  /* Scoped to main, not :global(html/body) -- this app gets embedded in other sites' pages */
  main {
    box-sizing: border-box;
    margin: 0 auto;
    max-width: 1100px;
    padding: 1rem 1.25rem 4rem;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif,
      "Apple Color Emoji", "Segoe UI Emoji";
    color: #262626;
    background: #fff;
    line-height: 1.6;
  }

  main :global(*),
  main :global(*::before),
  main :global(*::after) {
    box-sizing: inherit;
  }

  .lede {
    max-width: 640px;
    margin: 0 auto;
    font-size: 1.1rem;
    line-height: 1.7;
  }

  .lede p {
    margin: 0 0 1rem;
  }

.body-copy {
    max-width: 640px;
    margin: 2.5rem auto;
    font-size: 1.1rem;
    line-height: 1.7;
  }

  .after-scrolly {
    margin-top: 4.5rem;
    margin-bottom: 4.5rem;
  }

  .body-copy p {
    margin: 0 0 1.25rem;
  }

  .story-image {
    margin: 3.375rem 0 2.5rem;
  }

  .story-image img {
    display: block;
    width: 100%;
    height: auto;
  }

  .story-image figcaption {
    margin-top: 0.6rem;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    font-size: 13.6px;
    font-style: italic;
    font-weight: 500;
    color: #808080;
    line-height: 1.6;
  }

  @media (max-width: 760px) {
    .story-image {
      width: 100vw;
      position: relative;
      left: 50%;
      right: 50%;
      margin-left: -50vw;
      margin-right: -50vw;
    }

    .story-image figcaption {
      padding: 0 1.25rem;
    }
  }

  .section-heading {
    margin: 0 0 1.25rem;
    font-family: "Oswald", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    font-weight: 700;
    font-size: 36px;
    line-height: 1.15;
  }

  .tk-note {
    margin: 0 0 1.25rem;
    font-style: italic;
    color: #898781;
  }

  /* Map breakout sizing */
  .map-breakout {
    width: 100vw;
    margin: 3rem calc(50% - 50vw) 3.25rem;
  }

  .map-frame {
    width: 65%;
    max-width: 1100px;
    margin: 0 auto;
  }

  .map-title {
    max-width: 1100px;
    margin: 0 auto 1rem;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 0.01em;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #262626;
  }

  @media (max-width: 760px) {
    .map-frame {
      width: 96%;
    }
  }

  .pull-quote {
    margin: 0 0 1.25rem;
    padding: 0;
    border: none;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif,
      "Apple Color Emoji", "Segoe UI Emoji";
  }

  .pull-quote p {
    margin: 0;
    font-size: 1.1rem;
    font-style: normal;
    line-height: 1.7;
    color: #262626;
  }

  /* Sticky-over-scroll layout */
  .overlay-scrolly {
    position: relative;
    margin: 1rem 0 2rem;
  }

  .overlay-sticky {
    position: sticky;
    top: 0;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 0;
  }

  .overlay-chart-frame {
    width: 100%;
    max-width: 920px;
    padding: 1.25rem;
  }

  .overlay-scrolly :global(.scrolly-steps) {
    position: relative;
    z-index: 1;
    margin-top: -100vh;
  }

  .overlay-step {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 1rem;
  }

  .overlay-card {
    max-width: 480px;
    font-size: 1.1rem;
    line-height: 1.7;
    background: rgba(255, 255, 255, 0.95);
    padding: 1.25rem 1.5rem;
    border-radius: 8px;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.16);
    transition: opacity 0.3s ease;
    opacity: 0.5;
  }

  .overlay-step.active .overlay-card {
    opacity: 1;
  }

  @media (max-width: 760px) {
    .overlay-sticky {
      position: sticky;
      top: 3rem;
      height: auto;
      display: block;
    }

    .overlay-chart-frame {
      padding: 1rem;
    }

    .overlay-scrolly :global(.scrolly-steps) {
      margin-top: 0;
    }

    .overlay-step {
      min-height: 70vh;
      padding: 0 0.5rem;
    }

    .overlay-card {
      max-width: none;
      padding: 1rem 1.25rem;
      opacity: 0.45;
    }

    .overlay-step.active .overlay-card {
      opacity: 1;
    }
  }

  .scrolly-section {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 2rem;
    margin-top: 1rem;
  }

  .sticky-chart {
    position: sticky;
    top: 10rem;
    align-self: start;
    height: fit-content;
    padding: 1rem;
    min-width: 0;
  }

  @media (min-width: 761px) {
    .sticky-chart :global(.axis text) {
      font-size: 13px;
    }
  }

  .step {
    min-height: 70vh;
    display: flex;
    align-items: center;
    padding: 0 0.5rem;
  }

  .step p {
    max-width: 420px;
    font-size: 1.1rem;
    line-height: 1.7;
    background: #fff;
    padding: 1.25rem 1.5rem;
    border-radius: 8px;
    box-shadow: 0 1px 10px rgba(0, 0, 0, 0.08);
    transition: opacity 0.3s ease;
    opacity: 0.25;
  }

  .step.active p {
    opacity: 0.93;
  }

  .body-copy a {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .body-copy a:hover {
    text-decoration-thickness: 2px;
  }

  .methodology {
    max-width: 640px;
    margin: 4.5rem auto 3rem;
    padding: 2rem;
    background: #f5f5f3;
    border-top: 3px solid #262626;
    font-size: 0.9rem;
    line-height: 1.6;
    color: #4d4d4d;
  }

  .methodology-heading {
    margin: 0 0 1rem;
    font-family: "Oswald", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    font-weight: 700;
    font-size: 20px;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: #262626;
  }

  .methodology p {
    margin: 0 0 1rem;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif,
      "Apple Color Emoji", "Segoe UI Emoji";
    font-size: 0.9rem;
    line-height: 1.6;
    color: #4d4d4d;
  }

  .methodology p:last-child {
    margin-bottom: 0;
  }

  .methodology a {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  @media (max-width: 760px) {
    .scrolly-section {
      grid-template-columns: 1fr;
    }

    .sticky-chart {
      position: sticky;
      top: 3rem;
      height: auto;
    }

    .scrolly-section :global(.scrolly-steps) {
      margin-top: 0;
    }

    .lede,
    .body-copy,
    .pull-quote p,
    .overlay-card,
    .step p {
      font-size: 1rem;
    }
  }

  main.dark-mode-enabled {
    color: #e8e6e3;
    background: transparent;
  }

  main.dark-mode-enabled .map-title {
    color: #e8e6e3;
  }

  main.dark-mode-enabled .pull-quote p {
    color: #e8e6e3;
  }

  main.dark-mode-enabled .overlay-card {
    background: rgba(36, 36, 34, 0.93);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.06);
  }

  main.dark-mode-enabled .step p {
    background: #242422;
    box-shadow: 0 1px 10px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.06);
  }

  main.dark-mode-enabled .methodology {
    background: #242422;
    border-top: 3px solid rgba(255, 255, 255, 0.15);
    color: #b0ada3;
  }

  main.dark-mode-enabled .methodology-heading {
    color: #e8e6e3;
  }

  main.dark-mode-enabled .methodology p {
    color: #b0ada3;
  }
</style>
