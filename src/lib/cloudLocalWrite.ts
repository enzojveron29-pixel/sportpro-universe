// Small adapter used by the existing synchronous browser stores.
let onWrite: ((key: string) => void) | undefined;
export function registerCloudWrites(listener: (key: string) => void) { onWrite = listener; }
export function setCloudLocalItem(key: string, value: string) {
  localStorage.setItem(key, value);
  onWrite?.(key);
}
