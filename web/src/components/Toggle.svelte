<script lang="ts">
  // A square checkbox drawn to the house style, for on/off settings and the lock toggle.
  interface Props {
    id?: string;
    isChecked: boolean;
    disabled?: boolean;
    label?: string;
    onchange: (isOn: boolean) => void;
  }

  const { id, isChecked, disabled = false, label, onchange }: Props = $props();
</script>

<label class="checkbox" class:checkbox--disabled={disabled}>
  <input {id} type="checkbox" checked={isChecked} {disabled} aria-label={label} onchange={(event) => { onchange(event.currentTarget.checked); }} />
  <span class="checkbox__box"></span>
</label>

<style>
  .checkbox {
    position: relative;
    display: inline-flex;
    flex: 0 0 auto;
    cursor: pointer;
  }

  .checkbox--disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .checkbox input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }

  .checkbox__box {
    width: 18px;
    height: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg);
    border: 1px solid var(--border);
    transition: background var(--dur), border-color var(--dur), box-shadow var(--dur);
  }

  .checkbox__box::after {
    content: '';
    width: 5px;
    height: 9px;
    margin-top: -2px;
    border: solid var(--on-accent);
    border-width: 0 2px 2px 0;
    transform: rotate(45deg) scale(0);
    transition: transform var(--dur) ease-out;
  }

  .checkbox:hover:not(.checkbox--disabled) .checkbox__box { border-color: var(--accent); }

  .checkbox input:checked + .checkbox__box {
    background: var(--accent);
    border-color: var(--accent);
  }

  .checkbox input:checked + .checkbox__box::after { transform: rotate(45deg) scale(1); }

  .checkbox input:focus-visible + .checkbox__box {
    box-shadow: var(--focus);
    border-color: var(--accent);
  }
</style>
