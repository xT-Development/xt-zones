// Checks everything Lua sends before the UI trusts it: settings, layers, banner data and each message shape.
import { ANIMATIONS, CLOCKS, POSITIONS, PRESETS } from './types';
import type { BannerData, Heading, Locks, NuiMessage, SettingKey, Settings, SettingsState } from './types';

type Bag = Record<string, unknown>;

const HEADINGS: readonly Heading[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const HEX_COLOR = /^#[\da-f]{6}$/i;

function bag(value: unknown): Bag | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Bag) : null;
}

function oneOf<T extends string>(values: readonly T[]): (value: unknown) => value is T {
  return (value: unknown): value is T => (values as readonly unknown[]).includes(value);
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isColor(value: unknown): value is string {
  return isString(value) && HEX_COLOR.test(value);
}

const CHECKS: { [K in SettingKey]: (value: unknown) => value is Settings[K] } = {
  preset: oneOf(PRESETS),
  position: oneOf(POSITIONS),
  offsetX: isNumber,
  offsetY: isNumber,
  scale: isNumber,
  accentColor: isColor,
  textColor: isColor,
  backgroundOpacity: isNumber,
  duration: isNumber,
  animation: oneOf(ANIMATIONS),
  clock: oneOf(CLOCKS),
  uppercase: isBoolean,
  sound: isBoolean,
  showStreet: isBoolean,
  showTime: isBoolean,
  showHeading: isBoolean,
};

const KEYS = Object.keys(CHECKS) as SettingKey[];
const isHeading = oneOf(HEADINGS);

function parseSettings(value: unknown): Settings | null {
  const input = bag(value);

  const isValid = input !== null && KEYS.every((key) => CHECKS[key](input[key]));

  return isValid ? (input as unknown as Settings) : null;
}

function copyValid<K extends SettingKey>(target: Partial<Pick<Settings, K>>, input: Bag, key: K): void {
  const value = input[key];

  if (CHECKS[key](value)) target[key] = value;
}

function parsePartial(value: unknown): Partial<Settings> {
  const input = bag(value) ?? {};
  const partial: Partial<Settings> = {};

  for (const key of KEYS) copyValid(partial, input, key);

  return partial;
}

function parseLocks(value: unknown): Locks {
  const input = bag(value) ?? {};
  const locks: Locks = {};

  for (const key of KEYS) {
    if (input[key] === true) locks[key] = true;
  }

  return locks;
}

export function parseState(value: unknown): SettingsState | null {
  const input = bag(value);
  const base = parseSettings(input?.base);
  const resolved = parseSettings(input?.resolved);

  if (input === null || base === null || resolved === null) return null;

  return {
    base,
    server: parsePartial(input.server),
    locks: parseLocks(input.locks),
    player: parsePartial(input.player),
    resolved,
  };
}

function parseBannerData(value: unknown): BannerData | null {
  const input = bag(value);

  if (input === null) return null;

  const { zone, street, heading, hours, minutes, color } = input;

  if (!isString(zone) || !isString(street) || !isHeading(heading) || !isNumber(hours) || !isNumber(minutes)) return null;

  return isColor(color) ? { zone, street, heading, hours, minutes, color } : { zone, street, heading, hours, minutes };
}

function parseSettingsMessage(data: Bag): NuiMessage | null {
  const settings = parseSettings(data.settings);
  const state = parseState(data.state);

  return settings === null || state === null ? null : { action: 'settings', data: { settings, state } };
}

function parseShowMessage(data: Bag): NuiMessage | null {
  const banner = parseBannerData(data);

  return banner === null ? null : { action: 'show', data: banner };
}

function parseOpenMessage(data: Bag): NuiMessage | null {
  const state = parseState(data.state);
  const sample = parseBannerData(data.sample);

  return state !== null && sample !== null && isBoolean(data.isAdmin) ? { action: 'open', data: { isAdmin: data.isAdmin, state, sample } } : null;
}

export function parseMessage(value: unknown): NuiMessage | null {
  const message = bag(value);
  const data = bag(message?.data) ?? {};

  switch (message?.action) {
    case 'settings': {
      return parseSettingsMessage(data);
    }
    case 'show': {
      return parseShowMessage(data);
    }
    case 'open': {
      return parseOpenMessage(data);
    }
    case 'close': {
      return { action: 'close', data: {} };
    }
    default: {
      return null;
    }
  }
}
