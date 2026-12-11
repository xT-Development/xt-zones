<script lang="ts">
  // One setting in the drawer: its label and value, the control, and its lock (Server defaults) or locked note (My display).
  import { Lock } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { t } from '../lib/i18n.svelte';
  import Toggle from './Toggle.svelte';

  interface Props {
    id: string;
    label: string;
    isLocked: boolean;
    isLockable: boolean;
    isLockOn: boolean;
    disabled: boolean;
    onlock: () => void;
    onunlock: () => void;
    aside?: Snippet;
    children?: Snippet;
  }

  const { id, label, isLocked, isLockable, isLockOn, disabled, onlock, onunlock, aside, children }: Props = $props();
</script>

<div class="row" class:row--locked={isLocked}>
  {#if label !== '' || aside}
    <div class="row__head">
      {#if label !== ''}<label class="row__label" id="{id}-label" for={id}>{label}</label>{/if}
      {#if aside}<div class="row__aside">{@render aside()}</div>{/if}
    </div>
  {/if}
  {#if children}<div class="row__control">{@render children()}</div>{/if}
  {#if isLocked}
    <div class="row__foot row__foot--locked">
      <Lock size={13} aria-hidden="true" />
      <span>{t('settings.locked')}</span>
    </div>
  {:else if isLockable}
    <div class="row__foot">
      <Toggle id="{id}-lock" isChecked={isLockOn} {disabled} onchange={isLockOn ? onunlock : onlock} />
      <label class="row__lock" class:row__lock--disabled={disabled} for="{id}-lock">
        <Lock size={13} aria-hidden="true" />
        {t('settings.lock')}
      </label>
    </div>
  {/if}
</div>

<style>
  .row {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 0;
    border-bottom: 1px solid var(--border);
  }

  .row:last-child { border-bottom: 0; }

  .row__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 20px;
  }

  .row__label {
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .row--locked .row__label { color: var(--text-secondary); }

  .row__aside {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--text-secondary);
  }

  .row__foot {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .row__foot :global(.checkbox__box) {
    width: 14px;
    height: 14px;
  }

  .row__foot :global(.checkbox__box::after) {
    width: 4px;
    height: 7px;
  }

  .row__lock,
  .row__foot--locked {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-secondary);
    cursor: pointer;
  }

  .row__foot--locked { cursor: default; }
  .row__lock--disabled { cursor: not-allowed; }
</style>
