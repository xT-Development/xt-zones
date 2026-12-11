// Display settings helpers: slider ranges, layer resolving, diffs, readable ink on the accent and clock text.
import type { Clock, Locks, Position, SettingKey, Settings } from './types';

export const SETTING_KEYS: readonly SettingKey[] = [
  'preset',
  'position',
  'offsetX',
  'offsetY',
  'scale',
  'accentColor',
  'textColor',
  'backgroundOpacity',
  'duration',
  'animation',
  'clock',
  'uppercase',
  'sound',
  'showStreet',
  'showTime',
  'showHeading',
];

export interface Range {
  min: number;
  max: number;
  step: number;
}

export const RANGES = {
  offsetX: { min: -600, max: 600, step: 1 },
  offsetY: { min: -400, max: 400, step: 1 },
  scale: { min: 0.5, max: 2, step: 0.05 },
  backgroundOpacity: { min: 0, max: 100, step: 1 },
  duration: { min: 2, max: 30, step: 1 },
} as const satisfies Record<string, Range>;

const HEX_COLOR = /^#[\da-f]{6}$/i;

export function isHexColor(value: string): boolean {
  return HEX_COLOR.test(value);
}

function assign<K extends SettingKey>(target: Partial<Settings>, key: K, source: Partial<Pick<Settings, K>>): void {
  const value = source[key];

  if (value !== undefined) target[key] = value;
}

export function resolveSettings(base: Settings, server: Partial<Settings>, player: Partial<Settings>, locks: Locks): Settings {
  const resolved: Settings = { ...base };

  for (const key of SETTING_KEYS) {
    assign(resolved, key, server);

    if (locks[key] !== true) assign(resolved, key, player);
  }

  return resolved;
}

export function changedFrom(draft: Settings, reference: Settings, skip: Locks = {}): Partial<Settings> {
  const changes: Partial<Settings> = {};

  for (const key of SETTING_KEYS) {
    if (skip[key] !== true && draft[key] !== reference[key]) assign(changes, key, draft);
  }

  return changes;
}

export function areSettingsEqual(a: Settings, b: Settings): boolean {
  return SETTING_KEYS.every((key) => a[key] === b[key]);
}

export function areLocksEqual(a: Locks, b: Locks): boolean {
  return SETTING_KEYS.every((key) => (a[key] === true) === (b[key] === true));
}

function channel(hex: string, offset: number): number {
  const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;

  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function inkOn(hex: string): 'ink' | 'paper' {
  const ink = token('--on-accent');
  const paper = token('--text-primary');

  if (!isHexColor(hex) || !isHexColor(ink) || !isHexColor(paper)) return 'ink';

  const ground = luminance(hex);
  const inkContrast = (ground + 0.05) / (luminance(ink) + 0.05);
  const paperContrast = (luminance(paper) + 0.05) / (ground + 0.05);

  return inkContrast >= paperContrast ? 'ink' : 'paper';
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatClock(hours: number, minutes: number, clock: Clock, meridiem: readonly [string, string]): string {
  const h = ((Math.trunc(hours) % 24) + 24) % 24;
  const m = ((Math.trunc(minutes) % 60) + 60) % 60;

  if (clock === '24h') return `${pad(h)}:${pad(m)}`;

  const suffix = meridiem[h < 12 ? 0 : 1];

  return `${pad(h % 12 === 0 ? 12 : h % 12)}:${pad(m)} ${suffix}`;
}

export interface Anchor {
  vertical: 'top' | 'bottom';
  horizontal: 'left' | 'center' | 'right';
}

const ANCHORS: Record<Position, Anchor> = {
  'top-left': { vertical: 'top', horizontal: 'left' },
  'top-center': { vertical: 'top', horizontal: 'center' },
  'top-right': { vertical: 'top', horizontal: 'right' },
  'bottom-left': { vertical: 'bottom', horizontal: 'left' },
  'bottom-center': { vertical: 'bottom', horizontal: 'center' },
  'bottom-right': { vertical: 'bottom', horizontal: 'right' },
};

export function anchorOf(position: Position): Anchor {
  return ANCHORS[position];
}
