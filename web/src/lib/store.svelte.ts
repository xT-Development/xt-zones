// Shared UI state: the resolved settings, the Banner on screen, and the Settings drawer with its drafts.
import { setLocales } from './i18n.svelte';
import { fetchNui } from './nui';
import { parseState } from './parse';
import { SETTING_KEYS, areLocksEqual, areSettingsEqual, changedFrom, resolveSettings } from './settings';
import type { BannerData, Locks, OpenData, ReadyReply, Reply, SettingKey, Settings, SettingsState, StateReply } from './types';

export type Tab = 'mine' | 'server';
export type Pending = 'save' | 'reset' | null;

export interface Drawer {
  isAdmin: boolean;
  state: SettingsState;
  sample: BannerData;
  tab: Tab;
  mine: Settings;
  server: Settings;
  locks: Locks;
  pending: Pending;
  error: string;
  notice: string;
}

export const app = $state({
  settings: null as Settings | null,
  banner: { data: null as BannerData | null, visible: false, held: null as Settings | null },
  drawer: null as Drawer | null,
});

const READY_RETRY_MS = 1000;

let hideTimer: ReturnType<typeof setTimeout> | undefined;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function hasConnected(): Promise<boolean> {
  try {
    const reply = await fetchNui<Reply<ReadyReply>>('ready');

    if (!reply.success) return false;

    setLocales(reply.locales);
    app.settings = reply.settings;

    return true;
  } catch {
    return false;
  }
}

export async function connect(): Promise<void> {
  while (!(await hasConnected())) await wait(READY_RETRY_MS);
}

function stopTimer(): void {
  clearTimeout(hideTimer);
  hideTimer = undefined;
}

export function showBanner(data: BannerData): void {
  if (app.drawer !== null || app.settings === null) return;

  stopTimer();
  app.banner.data = data;
  app.banner.held = null;
  app.banner.visible = true;

  hideTimer = setTimeout(() => {
    app.banner.visible = false;
  }, app.settings.duration * 1000);
}

function serverBaseline(state: SettingsState): Settings {
  return resolveSettings(state.base, state.server, {}, {});
}

export function isDirty(drawer: Drawer, tab: Tab): boolean {
  return tab === 'mine'
    ? !areSettingsEqual(drawer.mine, drawer.state.resolved)
    : !areSettingsEqual(drawer.server, serverBaseline(drawer.state)) || !areLocksEqual(drawer.locks, drawer.state.locks);
}

function resetDraft(drawer: Drawer, tab: Tab): void {
  if (tab === 'mine') {
    drawer.mine = { ...drawer.state.resolved };
    return;
  }

  drawer.server = serverBaseline(drawer.state);
  drawer.locks = { ...drawer.state.locks };
}

function draftOf(drawer: Drawer): Settings {
  return drawer.tab === 'server' ? drawer.server : drawer.mine;
}

export function refreshState(state: SettingsState): void {
  const drawer = app.drawer;

  if (drawer === null) return;

  const previous = drawer.state;
  const oldBaseline = serverBaseline(previous);
  const newBaseline = serverBaseline(state);
  const shouldKeepLocks = !areLocksEqual(drawer.locks, previous.locks);
  const mine = { ...drawer.mine };
  const server = { ...drawer.server };

  for (const key of SETTING_KEYS) {
    if (state.locks[key] === true || mine[key] === previous.resolved[key]) copyKey(mine, state.resolved, key);
    if (server[key] === oldBaseline[key]) copyKey(server, newBaseline, key);
  }

  drawer.state = state;
  drawer.mine = mine;
  drawer.server = server;

  if (!shouldKeepLocks) drawer.locks = { ...state.locks };
}

function copyKey<K extends keyof Settings>(target: Pick<Settings, K>, source: Settings, key: K): void {
  target[key] = source[key];
}

function applyState(drawer: Drawer, state: SettingsState): void {
  const other: Tab = drawer.tab === 'mine' ? 'server' : 'mine';
  const shouldKeepOther = isDirty(drawer, other);

  drawer.state = state;
  resetDraft(drawer, drawer.tab);

  if (!shouldKeepOther) resetDraft(drawer, other);
}

export function openDrawer(data: OpenData): void {
  if (app.drawer !== null) return;

  stopTimer();

  const { zone, street, heading, hours, minutes } = data.sample;

  app.banner.data = { zone, street, heading, hours, minutes };
  app.banner.held = null;
  app.banner.visible = true;

  const drawer: Drawer = {
    isAdmin: data.isAdmin,
    state: data.state,
    sample: data.sample,
    tab: 'mine',
    mine: { ...data.state.resolved },
    server: serverBaseline(data.state),
    locks: { ...data.state.locks },
    pending: null,
    error: '',
    notice: '',
  };

  app.drawer = drawer;
}

export function hideDrawer(): void {
  if (app.drawer !== null) app.banner.held = $state.snapshot(draftOf(app.drawer));

  app.drawer = null;
  app.banner.visible = false;
}

export async function closeDrawer(): Promise<void> {
  if (app.drawer === null) return;

  hideDrawer();

  try {
    await fetchNui<Reply>('close');
  } catch (error) {
    console.warn('xt-zones: close callback failed', error);
  }
}

export function setDraft<K extends SettingKey>(drawer: Drawer, key: K, value: Settings[K]): void {
  draftOf(drawer)[key] = value;
}

export function lockSetting(drawer: Drawer, key: SettingKey): void {
  drawer.locks[key] = true;
}

export function unlockSetting(drawer: Drawer, key: SettingKey): void {
  Reflect.deleteProperty(drawer.locks, key);
}

export function selectTab(drawer: Drawer, tab: Tab): void {
  if (tab === 'server' && !drawer.isAdmin) return;

  drawer.tab = tab;
  drawer.error = '';
  drawer.notice = '';
}

async function run(drawer: Drawer, pending: Exclude<Pending, null>, request: () => Promise<Reply<StateReply>>, notice: string): Promise<void> {
  if (drawer.pending !== null) return;

  drawer.pending = pending;
  drawer.error = '';
  drawer.notice = '';

  try {
    const reply = await request();

    const state = reply.success ? parseState(reply.state) : null;

    if (state === null) {
      drawer.error = reply.success ? 'error.unknown' : (reply.error ?? 'error.unknown');
      return;
    }

    applyState(drawer, state);
    drawer.notice = notice;
  } catch {
    drawer.error = 'error.unknown';
  } finally {
    drawer.pending = null;
  }
}

export function saveDrawer(drawer: Drawer): Promise<void> {
  if (drawer.tab === 'server') {
    const settings = changedFrom(drawer.server, drawer.state.base);
    const locks = $state.snapshot(drawer.locks);

    return run(drawer, 'save', () => fetchNui('saveServer', { settings, locks }), 'settings.server_saved');
  }

  const settings = changedFrom(drawer.mine, serverBaseline(drawer.state), drawer.state.locks);

  return run(drawer, 'save', () => fetchNui('savePlayer', { settings }), 'settings.saved');
}

export function resetDrawer(drawer: Drawer): Promise<void> {
  return drawer.tab === 'server'
    ? run(drawer, 'reset', () => fetchNui('resetServer'), 'settings.server_saved')
    : run(drawer, 'reset', () => fetchNui('resetPlayer'), 'settings.saved');
}
