// The NUI seam: fetchNui() posts to the Lua callbacks, or to the mock when running in a browser under pnpm dev.
function isEnvBrowser(): boolean {
  return !('GetParentResourceName' in globalThis);
}

function resourceName(): string {
  const host = globalThis as { GetParentResourceName?: () => string };

  return host.GetParentResourceName?.() ?? 'xt-zones';
}

export async function fetchNui<T>(name: string, data: object = {}): Promise<T> {
  if (import.meta.env.DEV && isEnvBrowser()) {
    const { mockNui } = await import('./mock');

    return (await mockNui(name, data)) as T;
  }

  const response = await fetch(`https://${resourceName()}/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(data),
  });

  return (await response.json()) as T;
}
