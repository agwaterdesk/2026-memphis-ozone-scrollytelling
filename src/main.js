import { mount } from 'svelte'
import App from './App.svelte'
import projectConfig from '../project.config.json'
import { setThemeVariant } from './utils/theme.js'

// Embeds (Ghost, etc.) provide a container with the id from
// project.config.json's build.embedContainerId; local dev/standalone builds
// use the #app div in index.html. Support both so the same bundle works in
// either context.
const target =
  document.getElementById(projectConfig.build.embedContainerId) ||
  document.getElementById('app')

if (!target) {
  throw new Error(
    `Could not find a mount point: looked for #${projectConfig.build.embedContainerId} and #app`
  )
}

// Clear any placeholder content (e.g. the "Loading..." text in the embed
// snippet) before mounting -- Svelte's mount() appends into the target, it
// doesn't replace its existing children.
target.innerHTML = ''

const variant = target.dataset.variant || null
setThemeVariant(variant)

const app = mount(App, { target, props: { variant } })

export default app
