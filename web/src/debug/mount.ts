// Dev-only: mounts the dev bar on its own node outside #app.
import { mount } from 'svelte';
import DevBar from './DevBar.svelte';

export function mountDevBar(): void {
  const host = document.createElement('div');

  host.id = 'devbar-host';
  document.body.append(host);
  mount(DevBar, { target: host });
}
