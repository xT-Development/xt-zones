<script lang="ts" generics="T extends string">
  // A segmented row of buttons for a setting with a few named values.
  interface Option {
    value: T;
    label: string;
  }

  interface Props {
    id: string;
    options: Option[];
    value: T;
    disabled?: boolean;
    onchange: (value: T) => void;
  }

  const { id, options, value, disabled = false, onchange }: Props = $props();
</script>

<div {id} class="choice" role="radiogroup" aria-labelledby="{id}-label">
  {#each options as option (option.value)}
    <button
      type="button"
      class="btn choice__option"
      class:btn--active={option.value === value}
      role="radio"
      aria-checked={option.value === value}
      {disabled}
      onclick={() => { onchange(option.value); }}
    >
      {option.label}
    </button>
  {/each}
</div>

<style>
  .choice {
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    gap: 6px;
  }

  .choice__option {
    padding: 0.45rem 0.6rem;
    font-size: 13px;
  }
</style>
