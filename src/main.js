import { mount } from 'svelte'
import App from './App.svelte'
import projectConfig from '../project.config.json'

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

const app = mount(App, { target })

export default app
