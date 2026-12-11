<script lang="ts">
  // A range input for one numeric setting, with a flat track and a round thumb.
  import type { Range } from '../lib/settings';

  interface Props {
    id: string;
    value: number;
    range: Range;
    disabled?: boolean;
    onchange: (value: number) => void;
  }

  const { id, value, range, disabled = false, onchange }: Props = $props();
</script>

<input
  {id}
  class="slider"
  type="range"
  min={range.min}
  max={range.max}
  step={range.step}
  {value}
  {disabled}
  oninput={(event) => { onchange(Number(event.currentTarget.value)); }}
/>

<style>
  .slider {
    width: 100%;
    height: 18px;
    background: transparent;
    appearance: none;
    cursor: pointer;
  }

  .slider:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .slider::-webkit-slider-runnable-track {
    height: 4px;
    background: var(--surface-hover);
    border: 1px solid var(--border);
  }

  .slider::-webkit-slider-thumb {
    width: 14px;
    height: 14px;
    margin-top: -6px;
    appearance: none;
    background: var(--accent);
    border: 2px solid var(--bg);
    border-radius: 50%;
    transition: transform var(--dur) var(--ease);
  }

  .slider:hover:enabled::-webkit-slider-thumb { transform: scale(1.15); }
  .slider:focus-visible { outline: none; box-shadow: none; }
  .slider:focus-visible::-webkit-slider-thumb { box-shadow: var(--focus); }
</style>
