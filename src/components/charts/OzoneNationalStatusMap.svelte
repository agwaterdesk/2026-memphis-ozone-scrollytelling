<script>
  // Interactive national status map (designated / table2-recent / table2-stuck).
  // Token: import.meta.env.VITE_MAPBOX_TOKEN (see .env.example)
  // Note: ResizeObserver required (Mapbox canvas-size fix)
  import { onMount, onDestroy } from "svelte";
  import mapboxgl from "mapbox-gl";
  import "mapbox-gl/dist/mapbox-gl.css";
  import statusData from "../../data/ozoneNationalStatus.geo.json";
  import basinOutline from "../../data/mississippiRiverBasin.geo.json";
  import { isMobile } from "../../utils/viewport.js";
  import { isDarkMode } from "../../utils/theme.js";

  let { height = 680 } = $props();

  const BASIN_OUTLINE_COLOR = "#8a9bab";
  const MAP_STYLE_LIGHT = "mapbox://styles/mapbox/light-v11";
  const MAP_STYLE_DARK = "mapbox://styles/mapbox/dark-v11";

  // Continental US bounding box -- used to fit the same geographic extent
  // regardless of container size/aspect ratio (so mobile's narrower, shorter
  // frame doesn't crop more of the country than desktop shows).
  const CONUS_BOUNDS = [
    [-125, 24.5],
    [-66.5, 49.5],
  ];

  const STATUS_COLORS = {
    designated: "#9aa3a5",
    "table2-recent": "#d98880",
    "table2-stuck": "#c0392b",
  };

  const STATUS_LABELS = {
    designated: "Designated Nonattainment",
    "table2-recent": "Violating less than 3 years, no designation",
    "table2-stuck": "Violating for at least 3 years, no designation",
  };

  const counts = Object.fromEntries(
    Object.keys(STATUS_LABELS).map((status) => [
      status,
      statusData.features.filter((f) => f.properties.status === status).length,
    ])
  );

  let mapContainer;
  let map;
  let popup;
  let resizeObserver;
  let mapIsDark;
  let interactivityBound = false;

  onMount(() => {
    const token = import.meta.env.VITE_MAPBOX_TOKEN;
    if (!token) {
      console.warn("VITE_MAPBOX_TOKEN is not set -- see .env.example. The national status map will not render.");
      return;
    }
    mapboxgl.accessToken = token;

    mapIsDark = $isDarkMode;

    map = new mapboxgl.Map({
      container: mapContainer,
      style: mapIsDark ? MAP_STYLE_DARK : MAP_STYLE_LIGHT,
      center: [-97.5, 38.5],
      zoom: 3.8,
      minZoom: 2.5,
      maxZoom: 8,
      attributionControl: true,
    });

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

    function fitConus() {
      map.fitBounds(CONUS_BOUNDS, { padding: $isMobile ? 20 : 0, duration: 0 });
      if (!$isMobile) map.setZoom(map.getZoom() + 0.3);
    }

    resizeObserver = new ResizeObserver(() => {
      if (!map) return;
      map.resize();
      fitConus();
    });
    resizeObserver.observe(mapContainer);

    map.on("load", () => {
      map.resize();
      fitConus();
    });

    map.on("style.load", () => {
      // Basin outline (backdrop)
      map.addSource("mississippi-basin", { type: "geojson", data: basinOutline });
      map.addLayer({
        id: "mississippi-basin-fill",
        type: "fill",
        source: "mississippi-basin",
        paint: {
          "fill-color": BASIN_OUTLINE_COLOR,
          "fill-opacity": 0.1,
        },
      });
      map.addLayer({
        id: "mississippi-basin-outline",
        type: "line",
        source: "mississippi-basin",
        paint: {
          "line-color": BASIN_OUTLINE_COLOR,
          "line-width": 1.5,
          "line-dasharray": [2, 1.5],
        },
      });

      map.addSource("ozone-status", { type: "geojson", data: statusData });

      // Status circles
      map.addLayer({
        id: "ozone-status-circles",
        type: "circle",
        source: "ozone-status",
        paint: {
          "circle-radius": ["match", ["get", "status"], "table2-stuck", 7, 5.5],
          "circle-color": [
            "match",
            ["get", "status"],
            "designated",
            STATUS_COLORS.designated,
            "table2-recent",
            STATUS_COLORS["table2-recent"],
            "table2-stuck",
            STATUS_COLORS["table2-stuck"],
            "#888",
          ],
          "circle-stroke-width": 1,
          "circle-stroke-color": "#fff",
          "circle-opacity": 0.9,
        },
      });

      // Stuck points (top layer)
      map.addLayer({
        id: "ozone-status-stuck-top",
        type: "circle",
        source: "ozone-status",
        filter: ["==", ["get", "status"], "table2-stuck"],
        paint: {
          "circle-radius": 7,
          "circle-color": STATUS_COLORS["table2-stuck"],
          "circle-stroke-width": 1,
          "circle-stroke-color": "#fff",
          "circle-opacity": 0.9,
        },
      });

      const interactiveLayers = ["ozone-status-circles", "ozone-status-stuck-top"];

      if (!interactivityBound) {
        interactivityBound = true;
        interactiveLayers.forEach((layerId) => {
          map.on("mouseenter", layerId, (e) => {
            map.getCanvas().style.cursor = "pointer";
            const feature = e.features[0];
            if (popup) popup.remove();
            popup = new mapboxgl.Popup({ offset: 10, closeButton: false, closeOnClick: false })
              .setLngLat(feature.geometry.coordinates)
              .setHTML(`<strong>${feature.properties.name}</strong>`)
              .addTo(map);
          });
          map.on("mouseleave", layerId, () => {
            map.getCanvas().style.cursor = "";
            if (popup) {
              popup.remove();
              popup = null;
            }
          });
        });
      }
    });

    $effect(() => {
      const dark = $isDarkMode;
      if (!map || dark === mapIsDark) return;
      mapIsDark = dark;
      map.setStyle(dark ? MAP_STYLE_DARK : MAP_STYLE_LIGHT);
    });
  });

  onDestroy(() => {
    if (resizeObserver) resizeObserver.disconnect();
    if (popup) popup.remove();
    if (map) map.remove();
  });
</script>

<div class="status-map-wrap">
  <div class="status-map" bind:this={mapContainer} style:height="{height}px"></div>

  <ul class="legend">
    {#each Object.entries(STATUS_LABELS) as [status, label] (status)}
      <li>
        <span class="swatch" style:background={STATUS_COLORS[status]}></span>
        {label}
      </li>
    {/each}
    <li>
      <span class="swatch swatch-dashed" style:border-color={BASIN_OUTLINE_COLOR}></span>
      Mississippi River Basin
    </li>
  </ul>

  <p class="chart-source">Source: EPA Air Quality Design Values</p>
</div>

<style>
  .status-map-wrap {
    width: 100%;
  }

  .status-map {
    width: 100%;
    box-shadow: 0 1px 14px rgba(0, 0, 0, 0.1);
  }

  .status-map :global(.mapboxgl-ctrl-attrib),
  .status-map :global(.mapboxgl-popup) {
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    font-size: 12px;
  }

  .legend {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.6rem 1.4rem;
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
  }

  .swatch {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    display: inline-block;
    flex-shrink: 0;
  }

  .swatch-dashed {
    width: 16px;
    height: 0;
    border-radius: 0;
    background: none;
    border-top: 1.5px dashed;
    margin-top: 6px;
  }

  @media (max-width: 760px) {
    .status-map {
      height: 420px !important;
    }
  }

  .chart-source {
    margin: 0.5rem 0 0;
    font-size: 11px;
    text-align: center;
    font-family: "Lato", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    color: #9a9a9a;
  }

  @media (prefers-color-scheme: dark) {
    .legend {
      color: #e8e6e3;
    }
  }
</style>
