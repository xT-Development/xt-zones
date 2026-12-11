// Shapes that cross the NUI seam: display settings, layers, banner data and every Lua message.
export const PRESETS = ['minimal', 'banner', 'sign', 'ticker'] as const;
export const POSITIONS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'] as const;
export const ANIMATIONS = ['fade', 'slide', 'none'] as const;
export const CLOCKS = ['12h', '24h'] as const;

export type Preset = (typeof PRESETS)[number];
export type Position = (typeof POSITIONS)[number];
export type Animation = (typeof ANIMATIONS)[number];
export type Clock = (typeof CLOCKS)[number];
export type Heading = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export interface Settings {
  preset: Preset;
  position: Position;
  offsetX: number;
  offsetY: number;
  scale: number;
  accentColor: string;
  textColor: string;
  backgroundOpacity: number;
  duration: number;
  animation: Animation;
  clock: Clock;
  uppercase: boolean;
  sound: boolean;
  showStreet: boolean;
  showTime: boolean;
  showHeading: boolean;
}

export type SettingKey = keyof Settings;
export type Locks = Partial<Record<SettingKey, true>>;

export interface SettingsState {
  base: Settings;
  server: Partial<Settings>;
  locks: Locks;
  player: Partial<Settings>;
  resolved: Settings;
}

export interface BannerData {
  zone: string;
  color?: string;
  street: string;
  heading: Heading;
  hours: number;
  minutes: number;
}

export interface OpenData {
  isAdmin: boolean;
  state: SettingsState;
  sample: BannerData;
}

export type NuiMessage =
  | { action: 'settings'; data: { settings: Settings; state: SettingsState } }
  | { action: 'show'; data: BannerData }
  | { action: 'open'; data: OpenData }
  | { action: 'close'; data: Record<string, never> };

export type Reply<T extends object = object> = ({ success: true } & T) | { success: false; error?: string };

export interface ReadyReply {
  locales: Record<string, string>;
  settings: Settings;
}

export interface StateReply {
  state: unknown;
}
