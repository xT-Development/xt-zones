// Entry point: loads the styles, mounts the Banner and Settings drawer, and adds the dev bar in pnpm dev.
import { mount } from 'svelte';
import App from './App.svelte';
import './styles/app.css';

const target = document.querySelector('#app');

if (target !== null) mount(App, { target });

if (import.meta.env.DEV) {
  const { mountDevBar } = await import('./debug/mount');

  mountDevBar();
}
