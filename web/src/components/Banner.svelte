<script lang="ts">
  // The passive zone Banner: places the preset at its anchor, sets its colours and scale, and plays its enter and exit.
  import { bannerIn, bannerOut } from '../lib/motion';
  import { anchorOf, inkOn, isHexColor } from '../lib/settings';
  import type { BannerData, Settings } from '../lib/types';
  import BannerPresets from './BannerPresets.svelte';

  interface Props {
    data: BannerData | null;
    settings: Settings;
    visible: boolean;
  }

  const { data, settings, visible }: Props = $props();

  const DESIGN_HEIGHT = 1080;
  const MIN_FIT = 0.93;
  const MAX_FIT = 2;

  let innerHeight = $state(DESIGN_HEIGHT);

  const fit = $derived(Math.min(Math.max(innerHeight / DESIGN_HEIGHT, MIN_FIT), MAX_FIT));
  const anchor = $derived(anchorOf(settings.position));
  const origin = $derived(`${anchor.horizontal} ${anchor.vertical}`);
  const zoneColor = $derived(data?.color ?? '');
  const accent = $derived(isHexColor(zoneColor) ? zoneColor : settings.accentColor);
  const ink = $derived(inkOn(accent) === 'ink' ? 'var(--on-accent)' : 'var(--text-primary)');
  const motion = $derived({ animation: settings.animation, position: settings.position });
</script>

<svelte:window bind:innerHeight />

<div
  class="anchor anchor--{anchor.vertical} anchor--{anchor.horizontal}"
  style:--offset-x="{settings.offsetX}px"
  style:--offset-y="{settings.offsetY}px"
  style:--scale={settings.scale * fit}
  style:--origin={origin}
  style:--zone-accent={accent}
  style:--zone-ink={ink}
  style:--zone-text={settings.textColor}
  style:--zone-plate={settings.backgroundOpacity / 100}
>
  {#if visible && data !== null}
    <div class="motion" in:bannerIn={motion} out:bannerOut={motion}>
      <BannerPresets {data} {settings} {anchor} />
    </div>
  {/if}
</div>

<style>
  .anchor {
    --shift-x: 0px;
    position: fixed;
    z-index: 1;
    pointer-events: none;
    transform: translate(calc(var(--shift-x) + var(--offset-x)), var(--offset-y)) scale(var(--scale));
    transform-origin: var(--origin);
  }

  .anchor--top { top: var(--hud-inset-y); }
  .anchor--bottom { bottom: var(--hud-inset-y); }
  .anchor--left { left: var(--hud-inset-x); }
  .anchor--right { right: var(--hud-inset-x); }
  .anchor--center { --shift-x: -50%; left: 50%; }
</style>
