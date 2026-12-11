<script lang="ts">
  // The Settings drawer: My display and Server defaults tabs, every display setting with its lock, and save or reset.
  import { Check, LoaderCircle, X } from '@lucide/svelte';
  import { errorText, t } from '../lib/i18n.svelte';
  import { RANGES } from '../lib/settings';
  import { isDirty, lockSetting, resetDrawer, saveDrawer, selectTab, setDraft, unlockSetting, type Drawer, type Tab } from '../lib/store.svelte';
  import { ANIMATIONS, CLOCKS, type Animation, type Clock, type Position, type Preset, type SettingKey, type Settings } from '../lib/types';
  import AnchorPicker from './AnchorPicker.svelte';
  import Choice from './Choice.svelte';
  import ColorField from './ColorField.svelte';
  import PresetPicker from './PresetPicker.svelte';
  import SettingRow from './SettingRow.svelte';
  import Slider from './Slider.svelte';
  import Toggle from './Toggle.svelte';

  interface Props {
    drawer: Drawer;
    side: 'left' | 'right';
    onclose: () => void;
  }

  const { drawer, side, onclose }: Props = $props();

  const TABS: Tab[] = ['mine', 'server'];
  const CONTENT_KEYS = ['showStreet', 'showTime', 'showHeading', 'uppercase'] as const;

  const CONFIRM_MS = 4000;

  let isConfirmingReset = $state(false);
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;

  const isBusy = $derived(drawer.pending !== null);
  const isServerTab = $derived(drawer.tab === 'server');
  const draft = $derived(isServerTab ? drawer.server : drawer.mine);
  const isDraftDirty = $derived(isDirty(drawer, drawer.tab));
  const resetLabel = $derived.by(() => {
    if (isConfirmingReset) return t('settings.reset_server_confirm');

    return t(isServerTab ? 'settings.reset_server' : 'settings.reset_mine');
  });
  const hasStatus = $derived(drawer.error !== '' || isDraftDirty || drawer.notice !== '');
  const animationOptions = $derived(ANIMATIONS.map((value) => ({ value, label: t(`animation.${value}`) })));
  const clockOptions = $derived(CLOCKS.map((value) => ({ value, label: t(`clock.${value}`) })));

  function set<K extends SettingKey>(key: K, value: Settings[K]): void {
    setDraft(drawer, key, value);
  }

  function isLockedForMe(key: SettingKey): boolean {
    return !isServerTab && drawer.state.locks[key] === true;
  }

  function row(key: SettingKey) {
    return {
      id: `setting-${key}`,
      label: t(`settings.${key}`),
      isLocked: isLockedForMe(key),
      isLockable: isServerTab,
      isLockOn: drawer.locks[key] === true,
      disabled: isBusy,
      onlock: () => {
        lockSetting(drawer, key);
      },
      onunlock: () => {
        unlockSetting(drawer, key);
      },
    };
  }

  function isOff(key: SettingKey): boolean {
    return isBusy || isLockedForMe(key);
  }

  function signed(value: number): string {
    return value > 0 ? `+${String(value)}` : String(value);
  }

  function save(): void {
    void saveDrawer(drawer);
  }

  function cancelConfirm(): void {
    clearTimeout(confirmTimer);
    isConfirmingReset = false;
  }

  function reset(): void {
    if (isServerTab && !isConfirmingReset) {
      isConfirmingReset = true;
      clearTimeout(confirmTimer);
      confirmTimer = setTimeout(cancelConfirm, CONFIRM_MS);
      return;
    }

    cancelConfirm();
    void resetDrawer(drawer);
  }

  function pickTab(tab: Tab): void {
    cancelConfirm();
    selectTab(drawer, tab);
  }

  $effect(() => cancelConfirm);
</script>

<aside class="drawer drawer--{side}" aria-labelledby="drawer-title">
  <header class="bar">
    <h1 id="drawer-title" class="display bar__title">{t('settings.title')}</h1>
    <button type="button" class="btn btn--ghost bar__close" aria-label={t('settings.close')} title={t('settings.close')} onclick={onclose}>
      <X size={18} aria-hidden="true" />
    </button>
  </header>

  {#if drawer.isAdmin}
    <div class="tabs" role="tablist">
      {#each TABS as tab (tab)}
        <button
          type="button"
          class="tab"
          class:tab--active={drawer.tab === tab}
          role="tab"
          aria-selected={drawer.tab === tab}
          disabled={isBusy}
          onclick={() => { pickTab(tab); }}
        >
          {t(tab === 'mine' ? 'settings.tab_mine' : 'settings.tab_server')}
        </button>
      {/each}
    </div>
  {/if}

  <p class="hint">{t(isServerTab ? 'settings.server_hint' : 'settings.preview_hint')}</p>

  <div class="drawer__body">
    <section class="section">
      <h2 class="display section__title">{t('settings.section_style')}</h2>
      <SettingRow {...row('preset')} label="">
        <PresetPicker id="setting-preset" value={draft.preset} disabled={isOff('preset')} onchange={(value: Preset) => { set('preset', value); }} />
      </SettingRow>
    </section>

    <section class="section">
      <h2 class="display section__title">{t('settings.section_position')}</h2>
      <SettingRow {...row('position')}>
        {#snippet aside()}<span>{t(`position.${draft.position}`)}</span>{/snippet}
        <AnchorPicker id="setting-position" value={draft.position} disabled={isOff('position')} onchange={(value: Position) => { set('position', value); }} />
      </SettingRow>
      <SettingRow {...row('offsetX')}>
        {#snippet aside()}<span class="mono value">{signed(draft.offsetX)} px</span>{/snippet}
        <Slider id="setting-offsetX" value={draft.offsetX} range={RANGES.offsetX} disabled={isOff('offsetX')} onchange={(value: number) => { set('offsetX', value); }} />
      </SettingRow>
      <SettingRow {...row('offsetY')}>
        {#snippet aside()}<span class="mono value">{signed(draft.offsetY)} px</span>{/snippet}
        <Slider id="setting-offsetY" value={draft.offsetY} range={RANGES.offsetY} disabled={isOff('offsetY')} onchange={(value: number) => { set('offsetY', value); }} />
      </SettingRow>
      <SettingRow {...row('scale')}>
        {#snippet aside()}<span class="mono value">{draft.scale.toFixed(2)}×</span>{/snippet}
        <Slider id="setting-scale" value={draft.scale} range={RANGES.scale} disabled={isOff('scale')} onchange={(value: number) => { set('scale', value); }} />
      </SettingRow>
    </section>

    <section class="section">
      <h2 class="display section__title">{t('settings.section_colors')}</h2>
      <SettingRow {...row('accentColor')}>
        <ColorField id="setting-accentColor" label={t('settings.accentColor')} value={draft.accentColor} disabled={isOff('accentColor')} onchange={(value: string) => { set('accentColor', value); }} />
      </SettingRow>
      <SettingRow {...row('textColor')}>
        <ColorField id="setting-textColor" label={t('settings.textColor')} value={draft.textColor} disabled={isOff('textColor')} onchange={(value: string) => { set('textColor', value); }} />
      </SettingRow>
      <SettingRow {...row('backgroundOpacity')}>
        {#snippet aside()}<span class="mono value">{draft.backgroundOpacity}%</span>{/snippet}
        <Slider id="setting-backgroundOpacity" value={draft.backgroundOpacity} range={RANGES.backgroundOpacity} disabled={isOff('backgroundOpacity')} onchange={(value: number) => { set('backgroundOpacity', value); }} />
      </SettingRow>
    </section>

    <section class="section">
      <h2 class="display section__title">{t('settings.section_content')}</h2>
      {#each CONTENT_KEYS as key (key)}
        <SettingRow {...row(key)}>
          {#snippet aside()}
            <Toggle id="setting-{key}" isChecked={draft[key]} disabled={isOff(key)} onchange={(isOn: boolean) => { set(key, isOn); }} />
          {/snippet}
        </SettingRow>
      {/each}
    </section>

    <section class="section">
      <h2 class="display section__title">{t('settings.section_behaviour')}</h2>
      <SettingRow {...row('duration')}>
        {#snippet aside()}<span class="mono value">{draft.duration} s</span>{/snippet}
        <Slider id="setting-duration" value={draft.duration} range={RANGES.duration} disabled={isOff('duration')} onchange={(value: number) => { set('duration', value); }} />
      </SettingRow>
      <SettingRow {...row('animation')}>
        <Choice id="setting-animation" options={animationOptions} value={draft.animation} disabled={isOff('animation')} onchange={(value: Animation) => { set('animation', value); }} />
      </SettingRow>
      <SettingRow {...row('clock')}>
        <Choice id="setting-clock" options={clockOptions} value={draft.clock} disabled={isOff('clock')} onchange={(value: Clock) => { set('clock', value); }} />
      </SettingRow>
      <SettingRow {...row('sound')}>
        {#snippet aside()}
          <Toggle id="setting-sound" isChecked={draft.sound} disabled={isOff('sound')} onchange={(isOn: boolean) => { set('sound', isOn); }} />
        {/snippet}
      </SettingRow>
    </section>
  </div>

  <footer class="footer" aria-live="polite">
    {#if hasStatus}
      <div class="footer__status">
        {#if drawer.error !== ''}
          <div class="denied">{errorText(drawer.error)}</div>
        {:else if isDraftDirty}
          <span class="tag tag--warn">{t('settings.unsaved')}</span>
        {:else}
          <span class="footer__notice"><Check size={14} aria-hidden="true" />{t(drawer.notice)}</span>
        {/if}
      </div>
    {/if}
    <div class="footer__actions">
      <button type="button" class="btn footer__reset" class:btn--danger={isServerTab} disabled={isBusy} onclick={reset}>
        {#if drawer.pending === 'reset'}<LoaderCircle class="spin" size={15} aria-hidden="true" />{/if}
        {resetLabel}
      </button>
      <button type="button" class="btn btn--accent footer__save" disabled={isBusy || !isDraftDirty} onclick={save}>
        {#if drawer.pending === 'save'}<LoaderCircle class="spin" size={15} aria-hidden="true" />{/if}
        {t('settings.save')}
      </button>
    </div>
  </footer>
</aside>

<style>
  .drawer {
    position: fixed;
    top: 0;
    bottom: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    width: var(--drawer-width);
    max-width: 90vw;
    background: var(--surface);
    box-shadow: var(--shadow-menu);
  }

  .drawer--right {
    right: 0;
    border-left: 1px solid var(--border);
    animation: slide-in-right 0.18s var(--ease);
  }

  .drawer--left {
    left: 0;
    border-right: 1px solid var(--border);
    animation: slide-in-left 0.18s var(--ease);
  }

  .bar {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 10px 8px 16px;
    background: var(--accent);
    color: var(--on-accent);
  }

  .bar__title {
    font-size: 28px;
    text-transform: uppercase;
  }

  .bar__close { padding: 0.4rem; }

  .tabs {
    flex: 0 0 auto;
    display: flex;
    gap: 4px;
    padding: 0 12px;
    border-bottom: 1px solid var(--border);
  }

  .tab {
    padding: 11px 12px;
    font-size: 14px;
    font-weight: 600;
    color: var(--text-secondary);
    border-bottom: 3px solid transparent;
    margin-bottom: -1px;
    transition: color var(--dur) var(--ease), border-color var(--dur) var(--ease);
  }

  .tab:hover:enabled { color: var(--text-primary); }
  .tab:active:enabled { transform: translateY(1px); }
  .tab:disabled { cursor: not-allowed; }

  .tab--active {
    color: var(--text-primary);
    border-bottom-color: var(--accent);
  }

  .hint {
    flex: 0 0 auto;
    padding: 12px 16px;
    font-size: 13px;
    line-height: 1.45;
    color: var(--text-secondary);
    border-bottom: 1px solid var(--border);
  }

  .drawer__body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 4px 16px 8px;
  }

  .section { padding-top: 14px; }

  .section__title {
    font-size: 22px;
    text-transform: uppercase;
    color: var(--text-primary);
  }

  .value { color: var(--text-primary); }

  .footer {
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 16px 12px;
    background: var(--surface-raised);
    border-top: 1px solid var(--border);
  }

  .footer__status {
    display: flex;
    align-items: center;
  }

  .footer__status .denied {
    flex: 1 1 auto;
    padding: 6px 10px;
  }

  .footer__notice {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .footer__notice :global(svg) { color: var(--accent); }

  .footer__actions {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }

  .footer__save {
    flex: 0 0 auto;
    min-width: 112px;
  }

  .footer__reset {
    min-width: 0;
    white-space: normal;
    text-align: left;
  }
</style>
