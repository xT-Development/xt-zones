<script lang="ts">
  // Four small labelled tiles, each a sketch of a Banner preset, to pick the style.
  import { t } from '../lib/i18n.svelte';
  import { PRESETS, type Preset } from '../lib/types';

  interface Props {
    id: string;
    value: Preset;
    disabled?: boolean;
    onchange: (value: Preset) => void;
  }

  const { id, value, disabled = false, onchange }: Props = $props();
</script>

<div {id} class="presets" role="radiogroup" aria-label={t('settings.preset')}>
  {#each PRESETS as preset (preset)}
    <button
      type="button"
      class="tile"
      class:tile--active={preset === value}
      role="radio"
      aria-checked={preset === value}
      {disabled}
      onclick={() => { onchange(preset); }}
    >
      <span class="sketch sketch--{preset}" aria-hidden="true">
        <span class="sketch__a"></span>
        <span class="sketch__b"></span>
      </span>
      <span class="tile__label">{t(`preset.${preset}`)}</span>
    </button>
  {/each}
</div>

<style>
  .presets {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }

  .tile {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    padding: 8px 6px 7px;
    background: var(--surface-raised);
    border: 1px solid var(--border);
    transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease), transform var(--dur) var(--ease);
  }

  .tile:hover:enabled { border-color: var(--accent); background: var(--surface-hover); }
  .tile:active:enabled { transform: translateY(1px); }
  .tile:disabled { opacity: 0.5; cursor: not-allowed; }

  .tile--active,
  .tile--active:hover:enabled {
    background: var(--accent-tint);
    border-color: var(--accent);
  }

  .tile__label {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-primary);
    text-align: center;
  }

  .sketch {
    position: relative;
    height: 30px;
    background: var(--bg);
    border: 1px solid var(--border);
  }

  .sketch__a,
  .sketch__b {
    position: absolute;
    display: block;
  }

  .sketch--minimal .sketch__a { top: 7px; right: 6px; width: 34px; height: 6px; background: var(--accent); }
  .sketch--minimal .sketch__b { top: 16px; right: 6px; width: 24px; height: 3px; background: var(--text-secondary); }

  .sketch--banner .sketch__a { top: 5px; right: 6px; width: 40px; height: 5px; background: var(--accent); }
  .sketch--banner .sketch__b { top: 10px; right: 6px; width: 40px; height: 14px; background: var(--surface-hover); border: 1px solid var(--text-secondary); border-top: 0; }

  .sketch--sign .sketch__a { top: 6px; right: 34px; width: 10px; height: 16px; background: var(--accent); }
  .sketch--sign .sketch__b { top: 6px; right: 6px; width: 28px; height: 16px; border: 2px solid var(--text-primary); border-left: 0; }

  .sketch--ticker .sketch__a { top: 6px; left: 50%; width: 3px; height: 9px; margin-left: -25px; background: var(--accent); }
  .sketch--ticker .sketch__b { top: 6px; left: 50%; width: 47px; height: 9px; margin-left: -22px; background: var(--surface-hover); border: 1px solid var(--text-secondary); border-left: 0; }
</style>
