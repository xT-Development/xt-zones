<script lang="ts">
  // Dev-only bar: fires show, open and close as Lua would, swaps the backdrop, and replays a URL scene for captures.
  import { SAMPLES, emit, emitSettings, mock, openMock } from '../lib/mock';
  import { app, saveDrawer, selectTab, setDraft } from '../lib/store.svelte';
  import { POSITIONS, PRESETS, type Locks, type Settings } from '../lib/types';

  type Backdrop = 'day' | 'night' | 'none';

  const BACKDROPS: Backdrop[] = ['day', 'night', 'none'];

  const params = new URLSearchParams(location.search);

  let isHidden = $state(params.get('bar') === '0');
  let backdrop = $state<Backdrop>('day');
  let isAdmin = $state(params.get('admin') !== '0');
  let isFailing = $state(params.has('fail'));
  let hasPlayed = false;

  function setBackdrop(next: Backdrop): void {
    backdrop = next;
    document.body.dataset.backdrop = next;
  }

  function pick<T extends string>(values: readonly T[], raw: string | null): T | undefined {
    return values.find((value) => value === raw);
  }

  function number(raw: string | null): number | undefined {
    if (raw === null) return undefined;

    const value = Number(raw);

    return Number.isFinite(value) ? value : undefined;
  }

  function sceneLayer(): Partial<Settings> {
    const layer: Partial<Settings> = {};
    const preset = pick(PRESETS, params.get('preset'));
    const position = pick(POSITIONS, params.get('position'));
    const opacity = number(params.get('bg'));
    const scale = number(params.get('scale'));

    if (preset !== undefined) layer.preset = preset;
    if (position !== undefined) layer.position = position;
    if (opacity !== undefined) layer.backgroundOpacity = opacity;
    if (scale !== undefined) layer.scale = scale;
    if (params.get('view') === 'banner') layer.duration = 30;

    return layer;
  }

  function sceneLocks(): Locks {
    const locks: Locks = {};

    const keys = (params.get('lock') ?? '').split(',');

    for (const key of keys) {
      if (key !== '') locks[key as keyof Settings] = true;
    }

    return locks;
  }

  function sample(): (typeof SAMPLES)[number] {
    const index = number(params.get('zone')) ?? 0;

    return SAMPLES[index] ?? SAMPLES[0];
  }

  function playScene(): void {
    mock.isAdmin = isAdmin;
    mock.fail = isFailing ? 'error.too_fast' : '';
    mock.player = sceneLayer();
    mock.locks = sceneLocks();
    emitSettings();

    const view = params.get('view');

    if (view === 'banner') {
      emit({ action: 'show', data: sample() });
      return;
    }

    if (view !== 'drawer') return;

    openMock(sample());

    const drawer = app.drawer;

    if (drawer === null) return;
    if (params.get('tab') === 'server') selectTab(drawer, 'server');
    if (params.get('dirty') !== '1') return;

    setDraft(drawer, 'preset', 'sign');

    if (isFailing) void saveDrawer(drawer);
  }

  function toggleAdmin(): void {
    isAdmin = !isAdmin;
    mock.isAdmin = isAdmin;
  }

  function toggleFail(): void {
    isFailing = !isFailing;
    mock.fail = isFailing ? 'error.too_fast' : '';
  }

  function onKeydown(event: KeyboardEvent): void {
    if (!event.ctrlKey || !event.shiftKey || event.key.toLowerCase() !== 'd') return;

    event.preventDefault();
    isHidden = !isHidden;
  }

  $effect(() => {
    setBackdrop(BACKDROPS.find((value) => value === params.get('backdrop')) ?? 'day');
  });

  $effect(() => {
    if (hasPlayed || app.settings === null) return;

    hasPlayed = true;
    playScene();
  });
</script>

<svelte:window onkeydown={onKeydown} />

{#if !isHidden}
  <div class="devbar">
    <span class="devbar__tag">Dev</span>
    {#each SAMPLES as zone, index (zone.zone)}
      <button type="button" class="devbar__btn" onclick={() => { emit({ action: 'show', data: SAMPLES[index] }); }}>Show {index}</button>
    {/each}
    <button type="button" class="devbar__btn" onclick={() => { openMock(); }}>Open</button>
    <button type="button" class="devbar__btn" onclick={() => { emit({ action: 'close', data: {} }); }}>Lua close</button>
    <button type="button" class="devbar__btn" class:devbar__btn--on={isAdmin} onclick={toggleAdmin}>Admin</button>
    <button type="button" class="devbar__btn" class:devbar__btn--on={isFailing} onclick={toggleFail}>Fail saves</button>
    {#each BACKDROPS as value (value)}
      <button type="button" class="devbar__btn" class:devbar__btn--on={backdrop === value} onclick={() => { setBackdrop(value); }}>{value}</button>
    {/each}
  </div>
{/if}

<style>
  .devbar {
    position: fixed;
    left: 50%;
    bottom: 12px;
    z-index: 9999;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 8px;
    background: var(--bg);
    border: 1px solid var(--border);
    box-shadow: var(--shadow-menu);
    transform: translateX(-50%);
  }

  .devbar__tag {
    padding: 0 6px;
    font-size: 11px;
    font-weight: 700;
    color: var(--warning);
  }

  .devbar__btn {
    padding: 4px 8px;
    background: var(--surface-raised);
    border: 1px solid var(--border);
    font-size: 11px;
    font-weight: 600;
    color: var(--text-secondary);
  }

  .devbar__btn:hover { color: var(--text-primary); }

  .devbar__btn--on {
    color: var(--text-primary);
    border-color: var(--accent);
  }
</style>
