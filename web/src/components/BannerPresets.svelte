<script lang="ts">
  // The four Banner presets drawn from one zone's data: minimal, banner, sign and ticker.
  import { t } from '../lib/i18n.svelte';
  import { formatClock, type Anchor } from '../lib/settings';
  import type { BannerData, Settings } from '../lib/types';

  interface Props {
    data: BannerData;
    settings: Settings;
    anchor: Anchor;
  }

  const { data, settings, anchor }: Props = $props();

  const street = $derived(settings.showStreet ? data.street : '');
  const heading = $derived(settings.showHeading ? data.heading : '');
  const time = $derived(settings.showTime ? formatClock(data.hours, data.minutes, settings.clock, [t('clock.am'), t('clock.pm')]) : '');
  const meta = $derived([heading, time].filter((part) => part !== '').join(' · '));
</script>

{#if settings.preset === 'minimal'}
  <div class="minimal minimal--{anchor.horizontal}" class:plate={settings.backgroundOpacity > 0}>
    <div class="display zone minimal__zone" class:caps={settings.uppercase}>{data.zone}</div>
    {#if street !== '' || meta !== ''}
      <div class="minimal__sub">
        {#if street !== ''}<span>{street}</span>{/if}
        {#if meta !== ''}<span class="mono">{meta}</span>{/if}
      </div>
    {/if}
  </div>
{:else if settings.preset === 'banner'}
  <div class="card plate">
    <div class="card__bar">
      <span>{t('banner.entering')}</span>
      {#if meta !== ''}<span class="mono">{meta}</span>{/if}
    </div>
    <div class="card__body">
      <div class="display zone card__zone" class:caps={settings.uppercase}>{data.zone}</div>
      {#if street !== ''}<div class="dim card__street">{street}</div>{/if}
    </div>
  </div>
{:else if settings.preset === 'sign'}
  <div class="sign">
    {#if heading === ''}
      <div class="sign__stripe"></div>
    {:else}
      <div class="sign__dir mono">{heading}</div>
    {/if}
    <div class="sign__plate plate">
      <div class="display zone sign__zone" class:caps={settings.uppercase}>{data.zone}</div>
      {#if street !== '' || time !== ''}
        <div class="sign__row">
          {#if street !== ''}<span class="dim">{street}</span>{/if}
          {#if time !== ''}<span class="mono">{time}</span>{/if}
        </div>
      {/if}
    </div>
  </div>
{:else}
  <div class="ticker plate">
    <div class="ticker__tick"></div>
    <span class="ticker__cell display zone ticker__zone" class:caps={settings.uppercase}>{data.zone}</span>
    {#if street !== ''}<span class="ticker__cell">{street}</span>{/if}
    {#if heading !== ''}<span class="ticker__cell mono">{heading}</span>{/if}
    {#if time !== ''}<span class="ticker__cell mono">{time}</span>{/if}
  </div>
{/if}

<style>
  .zone {
    color: var(--zone-text);
    letter-spacing: 0.01em;
    overflow-wrap: anywhere;
  }

  .caps { text-transform: uppercase; }
  .dim { opacity: 0.74; }

  .plate {
    position: relative;
    isolation: isolate;
  }

  .plate::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--bg);
    border: 1px solid var(--border);
    box-shadow: var(--hud-shadow);
    opacity: var(--zone-plate);
  }

  .minimal {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-width: 640px;
    text-shadow: var(--hud-text-outline);
  }

  .minimal.plate { padding: 10px 14px 12px; }
  .minimal--left { align-items: flex-start; text-align: left; }
  .minimal--center { align-items: center; text-align: center; }
  .minimal--right { align-items: flex-end; text-align: right; }

  .minimal__zone {
    font-size: 44px;
    line-height: 1;
    color: var(--zone-accent);
  }

  .minimal__sub {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 12px;
    font-size: 16px;
    font-weight: 600;
    color: var(--zone-text);
  }

  .minimal__sub .mono {
    font-size: 15px;
    font-weight: 500;
  }

  .card {
    min-width: 340px;
    max-width: 520px;
    width: max-content;
  }

  .card__bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    padding: 5px 12px;
    background: var(--zone-accent);
    color: var(--zone-ink);
    font-size: 13px;
    font-weight: 700;
  }

  .card__bar .mono {
    font-size: 13px;
    font-weight: 600;
  }

  .card__body {
    padding: 10px 12px 12px;
    text-shadow: var(--hud-text-shadow);
  }

  .card__zone {
    font-size: 40px;
    line-height: 1;
  }

  .card__street {
    margin-top: 6px;
    font-size: 15px;
    font-weight: 500;
    color: var(--zone-text);
  }

  .sign {
    display: flex;
    max-width: 560px;
    width: max-content;
  }

  .sign__dir {
    flex: 0 0 64px;
    display: grid;
    place-items: center;
    background: var(--zone-accent);
    color: var(--zone-ink);
    font-size: 22px;
    font-weight: 600;
    box-shadow: var(--hud-shadow);
  }

  .sign__stripe {
    flex: 0 0 8px;
    background: var(--zone-accent);
  }

  .sign__plate {
    flex: 1 1 auto;
    min-width: 300px;
    padding: 8px 16px 10px;
    border: 3px solid var(--zone-text);
    border-left: 0;
    text-shadow: var(--hud-text-shadow);
  }

  .sign__plate::before { border: 0; }

  .sign__zone {
    font-size: 38px;
    line-height: 1;
  }

  .sign__row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    margin-top: 4px;
    font-size: 14px;
    font-weight: 600;
    color: var(--zone-text);
  }

  .sign__row .mono {
    font-size: 14px;
    font-weight: 500;
    white-space: nowrap;
  }

  .ticker {
    display: flex;
    align-items: stretch;
    width: max-content;
    text-shadow: var(--hud-text-shadow);
  }

  .ticker__tick {
    flex: 0 0 4px;
    background: var(--zone-accent);
  }

  .ticker__cell {
    display: flex;
    align-items: center;
    padding: 8px 14px;
    font-size: 15px;
    font-weight: 600;
    color: var(--zone-text);
    white-space: nowrap;
    border-right: 1px solid var(--border);
  }

  .ticker__cell:last-child { border-right: 0; }

  .ticker__cell.mono {
    font-size: 14px;
    font-weight: 500;
  }

  .ticker__zone {
    font-size: 24px;
    line-height: 1;
    color: var(--zone-accent);
  }
</style>
