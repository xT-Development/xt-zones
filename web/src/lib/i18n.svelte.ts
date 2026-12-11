// The locale dictionary Lua hands over on ready, and t() to read a key from it.
let dictionary = $state<Record<string, string>>({});

export function setLocales(locales: Record<string, string>): void {
  dictionary = locales;
}

export function t(key: string): string {
  return dictionary[key] ?? '';
}

export function errorText(key: string): string {
  return dictionary[key] ?? t('error.unknown');
}
