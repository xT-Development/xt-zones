<script lang="ts">
  // Root: hears Lua, keeps the Banner on screen, and runs the Settings drawer with the Banner as its live preview.
  import Banner from './components/Banner.svelte';
  import SettingsDrawer from './components/SettingsDrawer.svelte';
  import { parseMessage } from './lib/parse';
  import { anchorOf } from './lib/settings';
  import { app, closeDrawer, connect, hideDrawer, openDrawer, refreshState, showBanner } from './lib/store.svelte';
  import type { NuiMessage } from './lib/types';

  const preview = $derived.by(() => {
    const drawer = app.drawer;

    if (drawer === null) return null;

    return drawer.tab === 'server' ? drawer.server : drawer.mine;
  });

  const bannerSettings = $derived(preview ?? app.banner.held ?? app.settings);
  const drawerSide = $derived(preview !== null && anchorOf(preview.position).horizontal === 'right' ? 'left' : 'right');

  function handle(message: NuiMessage): void {
    switch (message.action) {
      case 'settings': {
        app.settings = message.data.settings;
        refreshState(message.data.state);
        break;
      }
      case 'show': {
        showBanner(message.data);
        break;
      }
      case 'open': {
        openDrawer(message.data);
        break;
      }
      case 'close': {
        hideDrawer();
        break;
      }
      default: {
        const unhandled: never = message;

        return unhandled;
      }
    }
  }

  function onMessage(event: MessageEvent<unknown>): void {
    const message = parseMessage(event.data);

    if (message !== null) handle(message);
  }

  function close(): void {
    void closeDrawer();
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && app.drawer !== null) close();
  }

  $effect(() => {
    void connect();
  });
</script>

<svelte:window onmessage={onMessage} onkeydown={onKeydown} />

{#if bannerSettings !== null}
  <Banner data={app.banner.data} settings={bannerSettings} visible={app.banner.visible} />
{/if}

{#if app.drawer !== null}
  <SettingsDrawer drawer={app.drawer} side={drawerSide} onclose={close} />
{/if}
