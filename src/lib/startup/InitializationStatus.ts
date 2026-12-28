import { InitStatus, InitTaskRecord } from '../../types/startup';

export function computeRealProgress(
  tasks: InitTaskRecord[],
  status: InitStatus
): number {
  const weightedTasks = tasks.filter((t) => t.tier !== 'background' && t.weight > 0);
  const totalWeight = weightedTasks.reduce((sum, t) => sum + t.weight, 0);
  if (totalWeight <= 0) return 0;

  let earned = 0;
  let allSettledCleanly = true;

  for (const task of weightedTasks) {
    if (task.status === 'completed' || task.status === 'skipped') {
      earned += task.weight;
    } else if (task.status === 'running') {
      earned += task.weight * 0.35;
      allSettledCleanly = false;
    } else if (task.status === 'failed' && task.recoverable && status === 'PARTIALLY_READY') {
      earned += task.weight * 0.85;
    } else {
      allSettledCleanly = false;
    }
  }

  const rawPct = Math.round((earned / totalWeight) * 100);

  if (status === 'ERROR') {
    return Math.min(rawPct, 95);
  }
  if (!allSettledCleanly || (status !== 'READY' && status !== 'PARTIALLY_READY')) {
    return Math.min(rawPct, 97);
  }
  return 100;
}

export function resolveCurrentStatusMessage(
  tasks: InitTaskRecord[],
  status: InitStatus
): string {
  if (status === 'READY' || status === 'PARTIALLY_READY') {
    return 'Sistema listo.';
  }
  if (status === 'ERROR') {
    const failedCritical = tasks.find((t) => t.status === 'failed' && !t.recoverable)
      ?? tasks.find((t) => t.status === 'failed');
    if (failedCritical) {
      return `Error en ${failedCritical.label.toLowerCase()}.`;
    }
    return 'No se pudo completar la inicialización.';
  }

  const runningTask = tasks.find((t) => t.status === 'running');
  if (runningTask) return runningTask.statusMessage;

  const nextPending = tasks.find((t) => t.status === 'pending' && t.tier !== 'background');
  if (nextPending) return nextPending.statusMessage;

  return 'Verificando servicios...';
}
