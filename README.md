# 2026-memphis-ozone-scrollytelling

A scrollytelling story about ozone pollution in Memphis, built on the Desk's Svelte + Vite template. It uses Svelte 5; see the
[migration guide](https://svelte.dev/docs/svelte/v5-migration-guide).

This project uses Svelte 5 runes (`$state`, `$derived`, `$effect`, `$props`)
throughout -- no config flag needed, Svelte detects runes mode per-component.

## Development

To run the dev server run `npm run dev`.

To build for deployment, run `npm run build`.

## Mapbox token

The national status map uses Mapbox GL. Copy `.env.example` to `.env` and
add a Mapbox access token:

```
VITE_MAPBOX_TOKEN=pk.your_mapbox_token_here
```

## Embedding

This project is not deployed as a standalone page. It's built, published to
`docs/` on GitHub, served from there by jsDelivr, and embedded as a
self-contained `<script>`/`<div>` block on two sites that pull from the same
repo:

- **Ag & Water Desk (Ghost)** -- `ghost-embed.html`
- **Mississippi Free Press (Newspack)** -- `mfp-embed.html`

To rebuild and regenerate both embed snippets:

```
npm run build:embed       # builds + regenerates ghost-embed.html
npm run build:embed-mfp   # builds + regenerates mfp-embed.html
```

Each snippet is generated from `dist/index.html` and `project.config.json`
(see `tasks/generate-embed.js` and `tasks/generate-embed-mfp.js`). **Every
rebuild changes the hashed JS/CSS filenames**, so after deploying, a fresh
snippet needs to be pasted into each site's HTML block -- the old one will
keep pointing at assets that no longer exist in `docs/`.

## Deploying

```
make github
```

This runs `npm run build:embed`, copies `dist/` to `docs/`, commits, and
pushes to GitHub. `docs/` is served by jsDelivr at the `cdnBaseUrl` set in
`project.config.json`, which both embed snippets point to.
