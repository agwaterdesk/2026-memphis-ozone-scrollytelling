// Builds ghost-embed.html from dist/index.html + project.config.json,
// mirroring the pattern used in agwaterdesk/2025-wetlands.
import { readFileSync, writeFileSync } from "node:fs";

const config = JSON.parse(readFileSync("project.config.json", "utf-8"));
const { cdnBaseUrl, embedContainerId } = config.build;
const { mode, horizontalPadding, maxWidthPx } = config.layout ?? {};

// Optional --ref=<tag-or-sha> to pin the embed to something other than the
// branch named in project.config.json (useful for testing before a merge).
const refArg = process.argv.find((a) => a.startsWith("--ref="));
const base = refArg
  ? cdnBaseUrl.replace(/@[^/]+\//, `@${refArg.slice("--ref=".length)}/`)
  : cdnBaseUrl;

const distHtml = readFileSync("dist/index.html", "utf-8");

const cssMatch = distHtml.match(/href="\.?\/?(assets\/[^"]+\.css)"/);
const jsMatch = distHtml.match(/src="\.?\/?(assets\/[^"]+\.js)"/);

if (!cssMatch || !jsMatch) {
  throw new Error(
    "Could not find built CSS/JS asset paths in dist/index.html -- did `vite build` run first?"
  );
}

const cssUrl = base + cssMatch[1];
const jsUrl = base + jsMatch[1];

const containerStyle =
  mode === "column"
    ? `max-width:${maxWidthPx ?? 700}px;margin:0 auto;box-sizing:border-box;padding-inline:${horizontalPadding ?? "0"}`
    : `width:100%;box-sizing:border-box;padding-inline:${horizontalPadding ?? "0"}`;

const html = `<!-- Ghost embed bundle (see project.config.json -> build) -->
<!--
1. npm run build:embed
2. Publish docs/ to GitHub (git add -A && git commit && git push) so jsDelivr can serve assets
3. Paste this block into a Ghost/Mississippi Free Press HTML card

CDN base: ${base}
-->

<style>
.full-bleed {
	width: 100vw;
	margin-left: calc(50% - 50vw);
	margin-right: calc(50% - 50vw);
}

#${embedContainerId} {
	isolation: isolate;
}

@media (min-width: 761px) {
	#${embedContainerId} .lede,
	#${embedContainerId} .body-copy,
	#${embedContainerId} .pull-quote p {
		max-width: 700px !important;
	}
}
</style>

<link rel="stylesheet" crossorigin href="${cssUrl}">

<div class="full-bleed">
<div id="${embedContainerId}" style="${containerStyle}">
	<p>Loading...</p>
</div>
</div>

<script>
(function () {
	const script = document.createElement("script");
	script.type = "module";
	script.crossOrigin = "anonymous";
	script.src = "${jsUrl}";
	script.addEventListener("error", () => {
		console.error("Svelte app failed to load from CDN");
		const container = document.getElementById("${embedContainerId}");
		if (container) {
			container.innerHTML = "<p>Error loading story. If assets load in the browser but not here, your site may block external scripts (CSP). Allow ${new URL(base).origin} in script-src.</p>";
		}
	});
	document.head.appendChild(script);
})();
</script>
`;

writeFileSync("ghost-embed.html", html);
console.log("Wrote ghost-embed.html");
console.log("  CSS:", cssUrl);
console.log("  JS: ", jsUrl);
