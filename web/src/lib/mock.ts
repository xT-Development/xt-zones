// Browser-only stand-in for the Lua client: answers every callback and sends the messages Lua would send.
import en from '../../../locales/en.json';
import { resolveSettings } from './settings';
import type { BannerData, Locks, NuiMessage, Settings, SettingsState } from './types';

const MOCK_DELAY_MS = 300;

const BASE: Settings = {
  preset: 'banner',
  position: 'top-right',
  offsetX: 0,
  offsetY: 0,
  scale: 1,
  accentColor: '#4BD9B7',
  textColor: '#EFE7DA',
  backgroundOpacity: 90,
  duration: 6,
  animation: 'fade',
  clock: '12h',
  uppercase: true,
  sound: true,
  showStreet: true,
  showTime: true,
  showHeading: true,
};

export const SAMPLES: BannerData[] = [
  { zone: 'Vespucci Canals', street: 'Magellan Ave / Bay City Ave', heading: 'NE', hours: 21, minutes: 42 },
  { zone: 'Chiliad Mountain State Wilderness', street: 'Great Ocean Highway / Paleto Boulevard', heading: 'NW', hours: 6, minutes: 5 },
  { zone: 'Pillbox Hill Medical', color: '#E8B23A', street: 'Elgin Avenue', heading: 'S', hours: 12, minutes: 0 },
  { zone: 'Del Perro Pier', street: '', heading: 'W', hours: 0, minutes: 30 },
];

export const mock = {
  isAdmin: true,
  fail: '',
  server: {} as Partial<Settings>,
  locks: {} as Locks,
  player: {} as Partial<Settings>,
  lastServerSave: null as object | null,
};

function luaTable<T extends object>(value: T): T {
  return (Object.keys(value).length === 0 ? [] : { ...value }) as T;
}

function snapshot(): SettingsState {
  return {
    base: { ...BASE },
    server: luaTable(mock.server),
    locks: luaTable(mock.locks),
    player: luaTable(mock.player),
    resolved: resolveSettings(BASE, mock.server, mock.player, mock.locks),
  };
}

export function emit(message: NuiMessage): void {
  dispatchEvent(new MessageEvent('message', { data: message }));
}

export function emitSettings(): void {
  const state = snapshot();

  emit({ action: 'settings', data: { settings: state.resolved, state } });
}

export function openMock(sample: BannerData = SAMPLES[0]): void {
  emit({ action: 'open', data: { isAdmin: mock.isAdmin, state: snapshot(), sample } });
}

function read(data: object, key: string): unknown {
  return (data as Record<string, unknown>)[key];
}

function delay(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, MOCK_DELAY_MS);
  });
}

function stateReply(): object {
  emitSettings();

  return { success: true, state: snapshot() };
}

function serverDenied(): object | null {
  if (!mock.isAdmin) return { success: false, error: 'error.no_permission' };
  if (mock.fail !== '') return { success: false, error: mock.fail };

  return null;
}

function unlocked(input: Partial<Settings>): Partial<Settings> {
  const kept: Partial<Settings> = { ...input };

  for (const key of Object.keys(mock.locks) as (keyof Settings)[]) {
    if (mock.locks[key] === true) Reflect.deleteProperty(kept, key);
  }

  return kept;
}

export async function mockNui(name: string, data: object): Promise<unknown> {
  if (name === 'ready') return { success: true, locales: en, settings: snapshot().resolved };
  if (name === 'close') return { success: true };

  await delay();

  switch (name) {
    case 'savePlayer': {
      if (mock.fail !== '') return { success: false, error: mock.fail };

      mock.player = unlocked(read(data, 'settings') as Partial<Settings>);

      return stateReply();
    }
    case 'resetPlayer': {
      mock.player = {};

      return stateReply();
    }
    case 'saveServer': {
      const denied = serverDenied();

      if (denied) return denied;

      mock.lastServerSave = data;
      mock.server = { ...(read(data, 'settings') as Partial<Settings>) };
      mock.locks = { ...(read(data, 'locks') as Locks) };

      return stateReply();
    }
    case 'resetServer': {
      const denied = serverDenied();

      if (denied) return denied;

      mock.lastServerSave = data;
      mock.server = {};
      mock.locks = {};

      return stateReply();
    }
    default: {
      return { success: false, error: 'error.invalid_request' };
    }
  }
}
