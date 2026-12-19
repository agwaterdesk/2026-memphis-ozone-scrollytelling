import { readFileSync, writeFileSync } from "node:fs";

const config = JSON.parse(readFileSync("project.config.json", "utf-8"));
const { cdnBaseUrl, embedContainerId } = config.build;
const { mode, horizontalPadding, maxWidthPx } = config.layout ?? {};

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

const html = `<!-- Mississippi Free Press embed bundle (see project.config.json -> build) -->
<!--
1. npm run build:embed-mfp
2. Publish docs/ to GitHub (git add -A && git commit && git push) so jsDelivr can serve assets
3. Paste this block into their WordPress HTML/code block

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

body.post-template-single-wide .site-content,
body.page-template-single-wide .site-content,
body.post-template-single-feature .site-content,
body.page-template-single-feature .site-content {
	overflow: visible !important;
}

body.h-stk #${embedContainerId} .overlay-sticky {
	top: 180px !important;
	height: calc(100vh - 180px) !important;
}
body.h-stk #${embedContainerId} .sticky-chart {
	top: 320px !important;
}
@media (max-width: 760px) {
	body.h-stk #${embedContainerId} .overlay-sticky {
		top: 115px !important;
		height: auto !important;
	}
	body.h-stk #${embedContainerId} .sticky-chart {
		top: 115px !important;
	}
}

#${embedContainerId} .overlay-card {
	opacity: 0.5 !important;
}
#${embedContainerId} .overlay-step.active .overlay-card {
	opacity: 1 !important;
}
@media (max-width: 760px) {
	#${embedContainerId} .overlay-card {
		opacity: 0.45 !important;
	}
	#${embedContainerId} .overlay-step.active .overlay-card {
		opacity: 1 !important;
	}
}

#${embedContainerId} main {
	color: #111 !important;
}
#${embedContainerId} .lede,
#${embedContainerId} .body-copy,
#${embedContainerId} .pull-quote p,
#${embedContainerId} .overlay-card,
#${embedContainerId} .step p {
	color: #111 !important;
	font-size: 20px !important;
	font-family: "Source+Sans+3", Helvetica, sans-serif !important;
	line-height: 1.6 !important;
}
#${embedContainerId} .section-heading {
	color: #111 !important;
	font-family: Lora, Georgia, serif !important;
	font-size: 28px !important;
	font-weight: 900 !important;
	line-height: 33.6px !important;
}
#${embedContainerId} .methodology p {
	font-family: "Source+Sans+3", Helvetica, sans-serif !important;
}
@media (max-width: 760px) {
	#${embedContainerId} .lede,
	#${embedContainerId} .body-copy,
	#${embedContainerId} .pull-quote p,
	#${embedContainerId} .overlay-card,
	#${embedContainerId} .step p {
		font-size: 18px !important;
	}
	#${embedContainerId} main {
		padding-left: 0 !important;
		padding-right: 0 !important;
	}
	#${embedContainerId} .section-heading {
		color: #111 !important;
		font-family: Lora, Georgia, serif !important;
		font-size: 23.4px !important;
		font-weight: 900 !important;
		line-height: 28.08px !important;
	}
}
</style>

<link rel="stylesheet" crossorigin href="${cssUrl}">

<div class="full-bleed">
<div id="${embedContainerId}" data-variant="mfp" style="${containerStyle}">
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

writeFileSync("mfp-embed.html", html);
console.log("Wrote mfp-embed.html");
console.log("  CSS:", cssUrl);
console.log("  JS: ", jsUrl);
