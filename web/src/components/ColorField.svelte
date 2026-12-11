<script lang="ts">
  // A colour setting: the native colour picker beside a hex field that accepts a value once it is valid.
  import { isHexColor } from '../lib/settings';

  interface Props {
    id: string;
    value: string;
    disabled?: boolean;
    label: string;
    onchange: (value: string) => void;
  }

  const { id, value, disabled = false, label, onchange }: Props = $props();

  let text = $derived(value);

  function normalise(raw: string): string {
    const trimmed = raw.trim().toUpperCase();

    return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  }

  function onText(raw: string): void {
    text = raw;

    const next = normalise(raw);

    if (isHexColor(next)) onchange(next);
  }
</script>

<div class="color">
  <input
    class="color__swatch"
    type="color"
    value={value.toLowerCase()}
    {disabled}
    aria-label={label}
    oninput={(event) => { onchange(event.currentTarget.value.toUpperCase()); }}
  />
  <input
    {id}
    class="color__hex mono"
    class:color__hex--invalid={!isHexColor(normalise(text))}
    type="text"
    maxlength="7"
    spellcheck="false"
    autocomplete="off"
    value={text}
    {disabled}
    oninput={(event) => { onText(event.currentTarget.value); }}
    onblur={() => { text = value; }}
  />
</div>

<style>
  .color {
    display: flex;
    gap: 8px;
  }

  .color__swatch {
    flex: 0 0 36px;
    height: 34px;
    padding: 3px;
    background: var(--bg);
    border: 1px solid var(--border);
    appearance: none;
    cursor: pointer;
    transition: border-color var(--dur) var(--ease);
  }

  .color__swatch::-webkit-color-swatch-wrapper { padding: 0; }
  .color__swatch::-webkit-color-swatch { border: 0; }
  .color__swatch:hover:enabled { border-color: var(--accent); }

  .color__hex {
    flex: 1 1 auto;
    min-width: 0;
    height: 34px;
    padding: 0 10px;
    background: var(--bg);
    border: 1px solid var(--border);
    color: var(--text-primary);
    font-size: 13px;
    text-transform: uppercase;
    transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
  }

  .color__hex:focus {
    outline: none;
    border-color: var(--accent);
  }

  .color__hex--invalid,
  .color__hex--invalid:focus { border-color: var(--destructive); }

  .color__swatch:disabled,
  .color__hex:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
