import { InitTaskId } from '../../types/startup';

export interface RecoveryDescriptor {
  title: string;
  userMessage: string;
  canRetry: boolean;
  isCritical: boolean;
}

export function classifyStartupError(
  taskId: InitTaskId,
  rawError?: unknown
): RecoveryDescriptor {
  const msg = rawError instanceof Error ? rawError.message : String(rawError || '');
  const lower = msg.toLowerCase();

  if (taskId === 'network' || lower.includes('offline') || lower.includes('sin conexión')) {
    return {
      title: 'Sin conexión a internet',
      userMessage:
        'No detectamos conexión de red activa. Verificá tu acceso a internet e intentá nuevamente.',
      canRetry: true,
      isCritical: true,
    };
  }

  if (taskId === 'backend') {
    return {
      title: 'Servidor temporalmente no disponible',
      userMessage:
        msg || 'No fue posible establecer conexión con el servidor de la plataforma. Intentá reintentar en unos segundos.',
      canRetry: true,
      isCritical: true,
    };
  }

  if (taskId === 'database') {
    return {
      title: 'Base de datos inaccesible',
      userMessage:
        'No logramos sincronizar con la base de datos en tiempo real. Verificá tu red y reintentá la conexión.',
      canRetry: true,
      isCritical: true,
    };
  }

  if (taskId === 'auth') {
    return {
      title: 'Verificación de sesión interrumpida',
      userMessage:
        'No se pudo validar tu sesión actual de forma segura. Podés reintentar o continuar hacia el acceso.',
      canRetry: true,
      isCritical: false,
    };
  }

  if (taskId === 'permissions' || taskId === 'institution_sync') {
    return {
      title: 'Sincronización de entorno parcial',
      userMessage:
        'Algunos ajustes institucionales se sincronizarán en segundo plano al ingresar.',
      canRetry: true,
      isCritical: false,
    };
  }

  return {
    title: 'Módulo secundario diferido',
    userMessage:
      'Un servicio auxiliar demoró más de lo esperado y continuará cargándose en segundo plano.',
    canRetry: true,
    isCritical: false,
  };
}
