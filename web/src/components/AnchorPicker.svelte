<script lang="ts">
  // A small screen with six anchor points: top and bottom, each left, centre and right.
  import { t } from '../lib/i18n.svelte';
  import { POSITIONS, type Position } from '../lib/types';

  interface Props {
    id: string;
    value: Position;
    disabled?: boolean;
    onchange: (value: Position) => void;
  }

  const { id, value, disabled = false, onchange }: Props = $props();
</script>

<div {id} class="screen" class:screen--disabled={disabled} role="radiogroup" aria-labelledby="{id}-label">
  {#each POSITIONS as position (position)}
    <button
      type="button"
      class="spot spot--{position}"
      class:spot--active={position === value}
      role="radio"
      aria-checked={position === value}
      aria-label={t(`position.${position}`)}
      title={t(`position.${position}`)}
      {disabled}
      onclick={() => { onchange(position); }}
    >
      <span class="spot__mark"></span>
    </button>
  {/each}
</div>

<style>
  .screen {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-template-rows: repeat(2, 1fr);
    gap: 4px;
    aspect-ratio: 16 / 9;
    width: 100%;
    padding: 6px;
    background: var(--bg);
    border: 1px solid var(--border);
  }

  .spot {
    display: flex;
    padding: 10px;
    border: 1px solid transparent;
    transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease), transform var(--dur) var(--ease);
  }

  .spot--top-left, .spot--top-center, .spot--top-right { align-items: flex-start; }
  .spot--bottom-left, .spot--bottom-center, .spot--bottom-right { align-items: flex-end; }
  .spot--top-left, .spot--bottom-left { justify-content: flex-start; }
  .spot--top-center, .spot--bottom-center { justify-content: center; }
  .spot--top-right, .spot--bottom-right { justify-content: flex-end; }

  .spot__mark {
    width: 44px;
    height: 16px;
    background: var(--surface-hover);
    border: 1px solid var(--text-secondary);
    transition: background var(--dur) var(--ease), border-color var(--dur) var(--ease);
  }

  .spot:hover:enabled { border-color: var(--accent-border); background: var(--surface); }
  .spot:active:enabled { transform: translateY(1px); }
  .spot:disabled { cursor: not-allowed; }

  .spot--active { background: var(--accent-dim); border-color: var(--accent); }
  .spot--active .spot__mark { background: var(--accent); border-color: var(--accent); }
  .screen--disabled { opacity: 0.5; }
</style>
