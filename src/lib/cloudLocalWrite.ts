// Small adapter used by the existing synchronous browser stores.
let onWrite: ((key: string) => void) | undefined;
export function registerCloudWrites(listener: (key: string) => void) { onWrite = listener; }
function removeTransientMediaUrls(value: unknown): void {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) { value.forEach(removeTransientMediaUrls); return; }
  const record = value as Record<string, unknown>;
  if ((typeof record.storagePath === 'string' || typeof record.localBlobId === 'string') &&
      typeof record.dataUrl === 'string' && record.dataUrl.startsWith('blob:')) record.dataUrl = '';
  Object.values(record).forEach(removeTransientMediaUrls);
}
export function setCloudLocalItem(key: string, value: string) {
  let durableValue = value;
  try {
    const parsed: unknown = JSON.parse(value);
    removeTransientMediaUrls(parsed);
    durableValue = JSON.stringify(parsed);
  } catch { /* Keep non-JSON local preferences untouched. */ }
  localStorage.setItem(key, durableValue);
  onWrite?.(key);
}
