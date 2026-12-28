import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { SYSTEM_MODULES } from '../../data/catalog';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  InstalacionesStoreState,
  buildSeedInstalacionesStore,
  exportInstalacionesCSV,
} from '../../lib/instalacionesUtils';
import { InstalacionesHeaderBar } from './instalaciones/InstalacionesHeaderBar';
import { InstalacionesProWorkspace } from './instalaciones/InstalacionesProWorkspace';
import { GimnasioMembersTab } from './instalaciones/GimnasioMembersTab';
import { SmartGymMachinesTab } from './instalaciones/SmartGymMachinesTab';
import { LockersAccesosTab } from './instalaciones/LockersAccesosTab';
import { InventarioStockTab } from './instalaciones/InventarioStockTab';
import { EquipacionesKitTab } from './instalaciones/EquipacionesKitTab';
import { ObjetosPerdidosTab } from './instalaciones/ObjetosPerdidosTab';
import { Stage4CapabilityWorkbench } from './shared/Stage4CapabilityWorkbench';
import { Stage5CapabilityWorkbench } from './shared/Stage5CapabilityWorkbench';
import { Stage6CapabilityWorkbench } from './shared/Stage6CapabilityWorkbench';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage8CapabilityWorkbench } from './shared/Stage8CapabilityWorkbench';
import { Stage9CapabilityWorkbench } from './shared/Stage9CapabilityWorkbench';
import { Stage10CapabilityWorkbench } from './shared/Stage10CapabilityWorkbench';
import { Stage11CapabilityWorkbench } from './shared/Stage11CapabilityWorkbench';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';

export const FacilitiesAndGymModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const {
    moduleItems,
    createModuleItem,
    updateModuleItemStatus,
    softDeleteModuleItem,
    activeInstitution,
    theme,
    addNotification,
    logAudit,
  } = useSportPro();

  const isDark = theme === 'dark';
  const modInfo = SYSTEM_MODULES.find((m) => m.id === moduleId);
  const storageKey = `sportpro_instalaciones_v2_${activeInstitution.id}`;

  const hydrateStore = (raw: string | null): InstalacionesStoreState => {
    const seed = buildSeedInstalacionesStore(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<InstalacionesStoreState>;
      if (parsed && Array.isArray(parsed.spaces) && parsed.spaces.length > 0) {
        return {
          spaces: parsed.spaces,
          maintenanceTickets: Array.isArray(parsed.maintenanceTickets)
            ? parsed.maintenanceTickets
            : seed.maintenanceTickets,
          gymMembers: Array.isArray(parsed.gymMembers) ? parsed.gymMembers : seed.gymMembers,
          smartMachines: Array.isArray(parsed.smartMachines)
            ? parsed.smartMachines
            : seed.smartMachines,
          lockers: Array.isArray(parsed.lockers) ? parsed.lockers : seed.lockers,
          accessLogs: Array.isArray(parsed.accessLogs) ? parsed.accessLogs : seed.accessLogs,
          inventoryItems: Array.isArray(parsed.inventoryItems)
            ? parsed.inventoryItems
            : seed.inventoryItems,
          inventoryLoans: Array.isArray(parsed.inventoryLoans)
            ? parsed.inventoryLoans
            : seed.inventoryLoans,
          kitDeliveries: Array.isArray(parsed.kitDeliveries)
            ? parsed.kitDeliveries
            : seed.kitDeliveries,
          kitStock: Array.isArray(parsed.kitStock) ? parsed.kitStock : seed.kitStock,
          lostItems: Array.isArray(parsed.lostItems) ? parsed.lostItems : seed.lostItems,
        };
      }
    } catch {
      // Ignore storage error and fallback to seed
    }
    return seed;
  };

  const [store, setStore] = useState<InstalacionesStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedInstalacionesStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedInstalacionesStore(activeInstitution.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const updateStore = (updater: (prev: InstalacionesStoreState) => InstalacionesStoreState) => {
    setStore((prev) => {
      const next = updater(prev);
      try {
        setCloudLocalItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 3200);
  };

  // Manual synced record ledger at bottom
  const [newEntryTitle, setNewEntryTitle] = useState('');
  const [newEntryMetric, setNewEntryMetric] = useState('');
  const [recordMedia, setRecordMedia] = useState<MediaAttachment[]>([]);
  const [showNormativaDrawers, setShowNormativaDrawers] = useState(false);

  const records = useMemo(
    () => moduleItems.filter((i) => !i.deleted && i.moduleId === moduleId),
    [moduleItems, moduleId]
  );

  const syncItem = (
    title: string,
    subtitle: string,
    status: string,
    metricValue?: string,
    mediaAttachments?: MediaAttachment[]
  ) => {
    void createModuleItem({
      moduleId,
      areaId: 'area_instalaciones',
      title,
      subtitle,
      status,
      metricValue,
      mediaAttachments,
    });
    addNotification({
      title: modInfo?.shortTitle ?? 'Instalaciones',
      body: `${title} · ${subtitle}`,
      level: 'info',
      moduleId,
    });
  };

  const handleAudit = (action: string, details: string) => {
    logAudit(action, moduleId, details);
  };

  const handleExportCurrentModuleCSV = () => {
    if (moduleId === 'instalaciones') {
      exportInstalacionesCSV(
        'instalaciones_espacios',
        ['Codigo', 'Espacio', 'Sede', 'Tipo', 'Ocupado', 'Capacidad', 'Estado', 'Responsable'],
        store.spaces.map((s) => [
          s.code,
          s.name,
          s.venue,
          s.type,
          s.occupied,
          s.capacity,
          s.status,
          s.manager,
        ])
      );
      return;
    }
    if (moduleId === 'gimnasio') {
      exportInstalacionesCSV(
        'gimnasio_socios',
        ['Codigo', 'Socio', 'DNI', 'Plan', 'Estado', 'Vencimiento', 'VisitasMes', 'Profesor'],
        store.gymMembers.map((m) => [
          m.code,
          m.name,
          m.dni,
          m.plan,
          m.status,
          m.validUntilISO,
          m.monthlyVisits,
          m.coach,
        ])
      );
      return;
    }
    if (moduleId === 'smart_gym') {
      exportInstalacionesCSV(
        'smart_gym_maquinas',
        ['Codigo', 'Maquina', 'Zona', 'Sensor', 'Estado', 'Objetivo', 'SeriesHoy'],
        store.smartMachines.map((m) => [
          m.code,
          m.name,
          m.zone,
          m.sensorType,
          m.status,
          m.targetLoad,
          m.cyclesToday,
        ])
      );
      return;
    }
    if (moduleId === 'lockers_accesos') {
      exportInstalacionesCSV(
        'lockers_y_accesos',
        ['Casillero', 'Sector', 'Tag', 'Estado', 'Titular', 'Vencimiento'],
        store.lockers.map((l) => [l.id, l.sector, l.keyTag, l.status, l.holder, l.assignedUntil])
      );
      return;
    }
    if (moduleId === 'inventario') {
      exportInstalacionesCSV(
        'inventario_stock',
        ['SKU', 'Material', 'Categoria', 'Cantidad', 'StockMin', 'Deposito', 'Tenencia', 'Estado'],
        store.inventoryItems.map((i) => [
          i.sku,
          i.name,
          i.category,
          i.qty,
          i.minStock,
          i.warehouse,
          i.holder,
          i.status,
        ])
      );
      return;
    }
    if (moduleId === 'equipaciones_kit') {
      exportInstalacionesCSV(
        'ropero_equipaciones',
        ['Remito', 'Jugador', 'Categoria', 'Dorsal', 'Talle', 'Kit', 'Fecha', 'Estado'],
        store.kitDeliveries.map((k) => [
          k.receiptCode,
          k.playerName,
          k.category,
          k.dorsal,
          k.size,
          k.kitName,
          k.deliveredDateISO,
          k.status,
        ])
      );
      return;
    }
    if (moduleId === 'objetos_perdidos') {
      exportInstalacionesCSV(
        'objetos_perdidos',
        ['Codigo', 'Descripcion', 'Categoria', 'Sector', 'Hallazgo', 'Estado', 'RetiradoPor', 'DNI'],
        store.lostItems.map((i) => [
          i.code,
          i.description,
          i.category,
          i.sector,
          i.foundDateISO,
          i.status,
          i.claimedBy || '',
          i.claimedDni || '',
        ])
      );
      return;
    }
    exportInstalacionesCSV(
      moduleId,
      ['Fecha', 'Titulo', 'Detalle', 'Estado', 'Metrica'],
      records.map((r) => [r.dateStr || '', r.title, r.subtitle || '', r.status, r.metricValue || ''])
    );
  };

  const handleAddManualRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntryTitle.trim()) return;
    await createModuleItem({
      moduleId,
      areaId: 'area_instalaciones',
      title: newEntryTitle.trim(),
      subtitle: `${activeInstitution.name} · ${modInfo?.title ?? moduleId}`,
      status: 'Validado',
      metricValue: newEntryMetric.trim() || 'Operativo',
      mediaAttachments: recordMedia,
    });
    logAudit('Registro Instalaciones', moduleId, newEntryTitle.trim());
    setNewEntryTitle('');
    setNewEntryMetric('');
    setRecordMedia([]);
    showToast('Registro institucional guardado.');
  };

  const surface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white border border-emerald-500/40 shadow-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="ml-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <InstalacionesHeaderBar
        moduleId={moduleId}
        onExportCsv={handleExportCurrentModuleCSV}
        isDark={isDark}
      />

      {moduleId === 'instalaciones' && (
        <InstalacionesProWorkspace
          onSyncLegacySpaces={(spaces) => updateStore((s) => ({ ...s, spaces }))}
          onSyncLegacyTickets={(maintenanceTickets) =>
            updateStore((s) => ({ ...s, maintenanceTickets }))
          }
          onSyncModuleItem={syncItem}
          onAudit={handleAudit}
          onToast={showToast}
        />
      )}

      {moduleId === 'gimnasio' && (
        <GimnasioMembersTab
          members={store.gymMembers}
          onChangeMembers={(gymMembers) => updateStore((s) => ({ ...s, gymMembers }))}
          onSyncItem={syncItem}
          onAudit={handleAudit}
          onToast={showToast}
          isDark={isDark}
        />
      )}

      {moduleId === 'smart_gym' && (
        <SmartGymMachinesTab
          machines={store.smartMachines}
          onChangeMachines={(smartMachines) => updateStore((s) => ({ ...s, smartMachines }))}
          onSyncItem={syncItem}
          onAudit={handleAudit}
          onToast={showToast}
          isDark={isDark}
        />
      )}

      {(moduleId === 'gimnasio' || moduleId === 'smart_gym') && (
        <Stage4CapabilityWorkbench
          defaultCategoryIds={['4.8', '4.10']}
          showAuditMatrix={false}
          compactMode={true}
          title="Entrenamiento en Gimnasio, Sala y Adulto Mayor"
          subtitle="Estaciones, máquinas vs pesos libres, checklist técnico, series efectivas, principiantes, adulto mayor seguro y calibración de equipamiento."
        />
      )}

      {moduleId === 'gimnasio' && (
        <>
          <Stage8CapabilityWorkbench
            showAuditMatrix={true}
            compactMode={false}
            title="Suite Integral de Negocio, Operación, Aforo, Calidad, Comercial, Planes y Retención de Gimnasio"
            subtitle="Gestión integral determinística conectada en tiempo real con espacios, Smart Gym QR, membresías, turnos y finanzas en ARS$."
          />
          <Stage9CapabilityWorkbench
            showAuditMatrix={true}
            compactMode={false}
            title="Entrenamiento Personal, Rutinas Individuales, Coaching Remoto y Desarrollo PT"
            subtitle="Suite determinística integrada con socios de sala, biblioteca de ejercicios, turnos, evaluación física, derivación a Salud y desarrollo profesional."
          />
          <Stage10CapabilityWorkbench
            showAuditMatrix={true}
            compactMode={false}
            title="Pilates, Yoga, Ciclismo Indoor, Funcional en Grupo, Ritmos y Gestión de Estudios"
            subtitle="Gestión integral determinística conectada con salas, props, bicicletas Smart Gym, instructores, talleres y rentabilidad por formato ARS$."
          />
        </>
      )}

      {moduleId === 'smart_gym' && (
        <>
          <Stage8CapabilityWorkbench
            lockedCapabilityCodes={['AX-08-023', 'AX-08-024', 'AX-08-027']}
            showAuditMatrix={false}
            compactMode={true}
            title="Ocupación por Máquina, Congestión Histórica y Equipamiento Ocioso"
            subtitle="Cruce en tiempo real de máquinas Smart Gym activas, predicción de congestión por franja horaria y detección de equipos subutilizados."
          />
          <Stage9CapabilityWorkbench
            lockedCapabilityCodes={['AX-09-031', 'AX-09-037', 'AX-09-084']}
            showAuditMatrix={false}
            compactMode={true}
            title="Fichas de Máquinas, Sustitución por Máquina Ocupada y Uso Seguro de Sala"
            subtitle="Guía práctica por estación, alternativas inmediatas por patrón de movimiento cuando una máquina está ocupada y normas de seguridad."
          />
          <Stage10CapabilityWorkbench
            lockedCapabilityCodes={['AX-10-025', 'AX-10-026', 'AX-10-027', 'AX-10-071', 'AX-10-074']}
            showAuditMatrix={false}
            compactMode={true}
            title="Asignación de Bicis de Ciclo, Ajuste de Puesto, Frenos y Mapa de Mats"
            subtitle="Selección de puesto en sala, configuración silla/manillar, estado técnico de frenos/transmisión y disponibilidad por sector."
          />
        </>
      )}

      {(moduleId === 'instalaciones' || moduleId === 'inventario' || moduleId === 'mantenimiento') && (
        <>
          <Stage5CapabilityWorkbench
            lockedCapabilityCodes={['AX-05-091', 'AX-05-092', 'AX-05-093']}
            showAuditMatrix={false}
            compactMode={true}
            title="Gestión de Boxes, Camillas y Equipos de Kinesiología"
            subtitle="Ocupación de boxes de rehabilitación, inventario de camillas/equipos terapéuticos y mantenimiento preventivo."
          />
          <Stage6CapabilityWorkbench
            lockedCapabilityCodes={['AX-06-047', 'AX-06-016']}
            showAuditMatrix={false}
            compactMode={true}
            title="Auditoría de Puntos de Hidratación Segura e Instrumental Antropométrico"
            subtitle="Verificación de bebederos, dispensadores de agua potable en canchas/sedes y calibración de balanzas y plicómetros."
          />
          {moduleId === 'instalaciones' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-4 py-3 rounded-2xl border border-white/[0.08] bg-[#0B0E14] text-slate-200 text-xs">
                <div>
                  <span className="font-bold text-white">
                    Operación Normativa, Aforos & Checklists Disciplinarios de Sede
                  </span>
                  <span className="text-slate-400 ml-2">
                    (Natatorio, Dojo, Cabinas, Vestuarios, Campamento y Accesibilidad)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNormativaDrawers((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-white font-semibold cursor-pointer"
                >
                  {showNormativaDrawers ? 'Ocultar Normativa' : 'Desplegar Normativa'}
                </button>
              </div>
              {showNormativaDrawers && (
                <>
                  <Stage8CapabilityWorkbench
                    defaultCategoryIds={['8.2', '8.3', '8.4', '8.7']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Operación Diaria, Aforo por Zona, Calidad de Vestuarios y Gestión de Sucursales"
                    subtitle="Apertura y cierre de sede, rondas de limpieza e inspección de vestuarios, aforo máximo por sector, contingencias y checklist multi-sucursal."
                  />
                  <Stage10CapabilityWorkbench
                    defaultCategoryIds={['10.4', '10.8']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Salas de Estudio, Capacidad de Mats/Bicis, Ventilación, Acústica e Higiene"
                    subtitle="Planos de estaciones seguras, limpieza entre turnos, revisión de frenos/resortes/espejos y control ambiental por sala."
                  />
                  <Stage11CapabilityWorkbench
                    lockedCapabilityCodes={['AX-11-059', 'AX-11-089']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Accesibilidad Física y Sensorial de Sedes y Guardias de Recreo/Patios"
                    subtitle="Relevamiento de rampas, ascensores, acústica en aulas/salas y turnos de supervisión de espacios comunes escolares."
                  />
                  <Stage14CapabilityWorkbench
                    defaultCategoryIds={['14.5', '14.10']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Calidad de Agua (pH/Cloro), Agenda Multipileta, Calderas, Señalética y Disponibilidad"
                    subtitle="Control diario físico-químico, alertas automáticas de cierre preventivo, clima de nave, mantas térmicas y tablero por vaso."
                  />
                  <Stage15CapabilityWorkbench
                    lockedCapabilityCodes={['AX-15-025', 'AX-15-061', 'AX-15-063', 'AX-15-064', 'AX-15-065']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Mapa de Tatamis, Apertura de Dojo, Limpieza Sanitaria y Mantenimiento de Sacos/Paos"
                    subtitle="Checklist de superficie de combate, apertura diaria, higiene de colchonetas y mantenimiento de escudos, sacos y equipamiento."
                  />
                  <Stage17CapabilityWorkbench
                    lockedCapabilityCodes={[
                      'AX-17-031', 'AX-17-032', 'AX-17-033', 'AX-17-034', 'AX-17-035',
                      'AX-17-044', 'AX-17-096', 'AX-17-097', 'AX-17-098', 'AX-17-099',
                    ]}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Cabinas Wellness: Higiene, Camilla, Clima, Privacidad, Apertura/Cierre y Ruido"
                    subtitle="Checklist sanitario entre turnos, sanitización de camillas, banda 19–25 °C, aforo de zonas húmedas, auditoría de privacidad y control acústico."
                  />
                  <Stage20CapabilityWorkbench
                    lockedCapabilityCodes={['AX-20-064', 'AX-20-065', 'AX-20-070', 'AX-20-076', 'AX-20-077']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Alojamiento de Campamento, Llaves, Cierre de Espacios, Reciclaje y Residuos"
                    subtitle="Check-in de cabañas/carpas, custodia de llaves, acta de entrega de predio y registro de separación y volumen de residuos."
                  />
                </>
              )}
            </div>
          )}
          {moduleId === 'mantenimiento' && (
            <>
              <Stage14CapabilityWorkbench
                defaultCategoryIds={['14.5']}
                lockedCapabilityCodes={['AX-14-041', 'AX-14-042', 'AX-14-043', 'AX-14-044', 'AX-14-045', 'AX-14-046', 'AX-14-048', 'AX-14-049', 'AX-14-096']}
                showAuditMatrix={false}
                compactMode={true}
                title="Control de pH, Cloro, Filtración, Retrolavado, Químicos y Calderas de Natatorio"
                subtitle="Series horarias de agua, turbidez NTU, dosificación química, pediluvios y bloqueos automáticos fuera de banda."
              />
              <Stage15CapabilityWorkbench
                lockedCapabilityCodes={['AX-15-025', 'AX-15-064', 'AX-15-065']}
                showAuditMatrix={false}
                compactMode={true}
                title="Checklist de Tatami, Desinfección y Mantenimiento de Sacos/Paos"
                subtitle="Inspección de colchonetas/ring, limpieza sanitaria y control periódico de anclajes, bolsas y escudos."
              />
              <Stage17CapabilityWorkbench
                lockedCapabilityCodes={['AX-17-031', 'AX-17-032', 'AX-17-033', 'AX-17-034', 'AX-17-035']}
                showAuditMatrix={false}
                compactMode={true}
                title="Mantenimiento Preventivo de Aparatología de Spa, Sanitización y Temperatura"
                subtitle="Calibración de presoterapia/termostatos, checklist pre-uso, desinfección de camillas y temperatura ambiental."
              />
              <Stage20CapabilityWorkbench
                lockedCapabilityCodes={['AX-20-053', 'AX-20-059']}
                showAuditMatrix={false}
                compactMode={true}
                title="Revisión de Equipamiento de Aventura e Inspección Post-Salida"
                subtitle="Checklist previo de arneses/cascos/cuerdas y control de integridad y limpieza al regresar de cada excursión."
              />
            </>
          )}
        </>
      )}

      {moduleId === 'lockers_accesos' && (
        <>
          <LockersAccesosTab
            lockers={store.lockers}
            accessLogs={store.accessLogs}
            onChangeLockers={(lockers) => updateStore((s) => ({ ...s, lockers }))}
            onChangeAccessLogs={(accessLogs) => updateStore((s) => ({ ...s, accessLogs }))}
            onSyncItem={syncItem}
            onAudit={handleAudit}
            onToast={showToast}
            isDark={isDark}
          />
          <Stage8CapabilityWorkbench
            lockedCapabilityCodes={['AX-08-022', 'AX-08-025', 'AX-08-057']}
            showAuditMatrix={false}
            compactMode={true}
            title="Control de Usuarios Simultáneos, Permanencia por Sector y Pases Diarios"
            subtitle="Tope de aforo simultáneo en molinetes, cálculo de estadía promedio y control operativo de pases por día."
          />
          <Stage14CapabilityWorkbench
            lockedCapabilityCodes={['AX-14-081', 'AX-14-094']}
            showAuditMatrix={false}
            compactMode={true}
            title="Aforo de Vestuarios Húmedos, Duchas y Autorización de Vestuarios de Menores"
            subtitle="Flujo entre turnos sucesivos y autorización verificada de ingreso a vestuarios para menores."
          />
          <Stage15CapabilityWorkbench
            lockedCapabilityCodes={['AX-15-078']}
            showAuditMatrix={false}
            compactMode={true}
            title="Control de Acceso a Vestuarios Infantiles en Dojo y Academia"
            subtitle="Registro verificado de acceso adulto autorizado e ingreso seguro para practicantes menores."
          />
        </>
      )}

      {moduleId === 'inventario' && (
        <InventarioStockTab
          items={store.inventoryItems}
          loans={store.inventoryLoans}
          onChangeItems={(inventoryItems) => updateStore((s) => ({ ...s, inventoryItems }))}
          onChangeLoans={(inventoryLoans) => updateStore((s) => ({ ...s, inventoryLoans }))}
          onSyncItem={syncItem}
          onAudit={handleAudit}
          onToast={showToast}
          isDark={isDark}
        />
      )}

      {moduleId === 'inventario' && (
        <>
          <Stage7CapabilityWorkbench
            defaultCategoryIds={['7.5', '7.6']}
            showAuditMatrix={false}
            compactMode={true}
            title="Stock Mínimo Alimentario, Lotes, Vencimientos e Higiene de Utensilios de Cocina"
            subtitle="Control de existencias de cocina, trazabilidad de lotes y vencimientos, alertas de faltantes e higiene por estación."
          />
          <Stage10CapabilityWorkbench
            lockedCapabilityCodes={['AX-10-072', 'AX-10-073', 'AX-10-075', 'AX-10-076']}
            showAuditMatrix={false}
            compactMode={true}
            title="Inventario de Props de Pilates, Bloques/Correas de Yoga, Higiene y Desgaste"
            subtitle="Conteo operativo de aros mágicos, pelotas, bloques, correas, lotes de higienización compartida y reporte de desgaste."
          />
          <Stage14CapabilityWorkbench
            lockedCapabilityCodes={['AX-14-034', 'AX-14-095']}
            showAuditMatrix={false}
            compactMode={true}
            title="Material Didáctico Acuático y Elementos de Rescate en Borde de Pileta"
            subtitle="Préstamos y reposición de tablas, pull-buoys, flotadores, aletas y checklist de torpedo/tabla espinal/DEA."
          />
          <Stage15CapabilityWorkbench
            lockedCapabilityCodes={['AX-15-066', 'AX-15-068']}
            showAuditMatrix={false}
            compactMode={true}
            title="Protecciones Compartidas y Préstamo de Uniformes / Gi / Dobok"
            subtitle="Inventario de cabezales, guantes, tibiales, pecheras y control de préstamo/devolución de indumentaria marcial."
          />
          <Stage17CapabilityWorkbench
            defaultCategoryIds={['17.6']}
            showAuditMatrix={false}
            compactMode={true}
            title="Aceites, Lotes, Vencimientos, Alergias Cosméticas, Textiles y Descartables de Cabina"
            subtitle="Trazabilidad por lote abierto, semáforo de caducidad, cruce obligatorio con alergias declaradas y stock limpio de textiles."
          />
          <Stage20CapabilityWorkbench
            defaultCategoryIds={['20.6']}
            lockedCapabilityCodes={['AX-20-054', 'AX-20-055', 'AX-20-056', 'AX-20-057', 'AX-20-058', 'AX-20-060', 'AX-20-096']}
            showAuditMatrix={false}
            compactMode={true}
            title="Materiales de Campamento, Radios, Botiquín Grupal, Carpas, Préstamos y Faltantes"
            subtitle="Handies VHF por grupo, mochila de botiquín, consumibles, inventario de carpas, devolución estacional y partes a depósito."
          />
        </>
      )}

      {moduleId === 'equipaciones_kit' && (
        <>
          <EquipacionesKitTab
            deliveries={store.kitDeliveries}
            stock={store.kitStock}
            onChangeDeliveries={(kitDeliveries) => updateStore((s) => ({ ...s, kitDeliveries }))}
            onChangeStock={(kitStock) => updateStore((s) => ({ ...s, kitStock }))}
            onSyncItem={syncItem}
            onAudit={handleAudit}
            onToast={showToast}
            isDark={isDark}
          />
          <Stage14CapabilityWorkbench
            lockedCapabilityCodes={['AX-14-087']}
            showAuditMatrix={false}
            compactMode={true}
            title="Entrega y Seguimiento de Kit Acuático: Gorra, Antiparras y Pulsera de Nivel"
            subtitle="Control de color identificador por nivel en escuela de natación."
          />
          <Stage15CapabilityWorkbench
            lockedCapabilityCodes={['AX-15-068']}
            showAuditMatrix={false}
            compactMode={true}
            title="Préstamo y Devolución de Uniformes Gi / Dobok"
            subtitle="Control de talles, entrega y devolución higienizada de uniformes del dojo."
          />
          <Stage20CapabilityWorkbench
            lockedCapabilityCodes={['AX-20-051', 'AX-20-052']}
            showAuditMatrix={false}
            compactMode={true}
            title="Equipo Personal de Colonia, Chalecos Salvavidas y Cascos por Talle"
            subtitle="Verificación de equipo obligatorio por participante y asignación de chalecos/cascos según talle y peso."
          />
        </>
      )}

      {moduleId === 'objetos_perdidos' && (
        <>
          <ObjetosPerdidosTab
            items={store.lostItems}
            onChangeItems={(lostItems) => updateStore((s) => ({ ...s, lostItems }))}
            onSyncItem={syncItem}
            onAudit={handleAudit}
            onToast={showToast}
            isDark={isDark}
          />
          <Stage14CapabilityWorkbench
            lockedCapabilityCodes={['AX-14-086']}
            showAuditMatrix={false}
            compactMode={true}
            title="Hallazgos y Objetos Perdidos en Vestuarios Húmedos y Borde de Pileta"
            subtitle="Registro con sector húmedo y entrega verificada en recepción de natatorio."
          />
          <Stage20CapabilityWorkbench
            lockedCapabilityCodes={['AX-20-086']}
            showAuditMatrix={false}
            compactMode={true}
            title="Objetos Perdidos al Regreso de Colonia, Fogón y Campamentos"
            subtitle="Publicación y entrega validada de prendas/mochilas recuperadas al volver de salidas y campamentos."
          />
        </>
      )}

      {/* Bitácora Operativa & Adjuntos Sincronizados con Firestore */}
      <div className={`p-5 ${surface} space-y-4`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Bitácora Operativa & Documentación de Sede</h3>
            <p className="text-xs text-slate-500">
              Registros e inspecciones sincronizados para {modInfo?.title ?? moduleId}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">{records.length} registro(s)</span>
        </div>

        <form onSubmit={handleAddManualRecord} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={newEntryTitle}
              onChange={(e) => setNewEntryTitle(e.target.value)}
              placeholder="Registrar parte operativo, inspección o nota..."
              className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <input
              type="text"
              value={newEntryMetric}
              onChange={(e) => setNewEntryMetric(e.target.value)}
              placeholder="Valor / Sector / Referencia"
              className={`px-3 py-2 rounded-lg border ${inputCls}`}
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adjuntar Parte</span>
            </button>
          </div>

          <MediaAttachmentUploader
            attachments={recordMedia}
            onChange={setRecordMedia}
            label="Adjuntar fotografía, plano o remito PDF"
            compact
            maxItems={4}
            isDark={isDark}
          />
        </form>

        {records.length > 0 && (
          <div className="space-y-2">
            {records.slice(0, 12).map((r) => (
              <div
                key={r.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{r.title}</span>
                    {r.metricValue && (
                      <span className="font-mono tabular-nums text-rose-500 font-semibold">{r.metricValue}</span>
                    )}
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">{r.dateStr}</span>
                  </div>
                  {r.subtitle && <p className="text-slate-500 truncate">{r.subtitle}</p>}
                  <MediaAttachmentGallery entityId={r.id} compact />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void updateModuleItemStatus(
                        r.id,
                        r.status === 'Validado' ? 'Completado' : 'Validado'
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold cursor-pointer ${
                      r.status === 'Completado'
                        ? 'bg-sky-500/15 text-sky-400'
                        : 'bg-emerald-500/15 text-emerald-500'
                    }`}
                  >
                    {r.status}
                  </button>
                  <button
                    type="button"
                    onClick={() => void softDeleteModuleItem(r.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                    title="Enviar a Papelera"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
