/**
 * Política de Datos Limpios en Runtime — SportPro Universe
 *
 * Todos los módulos y tiendas operativas inician vacíos (`[]` o valores en 0)
 * cuando no existen registros reales en Firestore, el servidor o `localStorage`.
 * Se prohíbe cualquier auto-sembrado de datos ficticios o de demostración.
 */

export const RUNTIME_EMPTY_DATA_POLICY = true;

export function createEmptyArray<T>(): T[] {
  return [];
}

export function clearEmptySnapshot<T>(docs: T[], onUpdate: (items: T[]) => void): void {
  onUpdate(docs);
}
