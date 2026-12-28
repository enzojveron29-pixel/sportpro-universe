import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FacilityAssetRecord,
  FacilityLayoutConfig,
  FacilityMaintenanceProStatus,
  FacilityMaintenanceRecord,
  FacilityProDiscipline,
  FacilityProStatus,
  FacilityProStoreState,
  FacilityRecord,
  FacilityReservationRecord,
} from '../../../types/facilitiesPro';
import {
  canEditFacilitiesPro,
  canManageFacilityMaintenance,
  deriveFacilityStatusFromMaintenance,
  loadFacilityProStoreLocal,
  saveFacilityProStoreLocal,
  syncReservationToTurnosStorage,
  toLegacyFacilitySpaces,
  toLegacyMaintenanceTickets,
} from '../../../lib/facilitiesProStore';
import {
  canSyncFacilitiesToFirestore,
  subscribeFacilitiesProCollections,
  upsertFacilityAssetDoc,
  upsertFacilityDoc,
  upsertFacilityLayoutDoc,
  upsertFacilityMaintenanceDoc,
  upsertFacilityReservationDoc,
} from '../../../lib/facilitiesProFirestore';
import { useSportPro } from '../../../context/SportProContext';
import { FacilityMaintenanceTicket, FacilitySpaceRecord } from '../../../lib/instalacionesUtils';
import { toLocalDateISO } from '../../../lib/calendarUtils';
import { FacilitiesProHeader, FacilitiesProMode } from './FacilitiesProHeader';
import { Facilities2DMap } from './Facilities2DMap';
import { Facilities3DExplorer } from './Facilities3DExplorer';
import { FacilitiesCalendarAndMaintenance } from './FacilitiesCalendarAndMaintenance';

interface InstalacionesProWorkspaceProps {
  onSyncLegacySpaces?: (spaces: FacilitySpaceRecord[]) => void;
  onSyncLegacyTickets?: (tickets: FacilityMaintenanceTicket[]) => void;
  onSyncModuleItem: (
    title: string,
    subtitle: string,
    status: string,
    metricValue?: string
  ) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
}

export const InstalacionesProWorkspace: React.FC<InstalacionesProWorkspaceProps> = ({
  onSyncLegacySpaces,
  onSyncLegacyTickets,
  onSyncModuleItem,
  onAudit,
  onToast,
}) => {
  const { activeInstitution, user } = useSportPro();
  const institutionId = activeInstitution.id;
  const userRole = user?.role;
  const canEdit = canEditFacilitiesPro(userRole);
  const canManageMaint = canManageFacilityMaintenance(userRole);

  const [store, setStore] = useState<FacilityProStoreState>(() =>
    loadFacilityProStoreLocal(institutionId, activeInstitution.name, user?.displayName)
  );
  const [mode, setMode] = useState<FacilitiesProMode>('2d');
  const [modeTransitioning, setModeTransitioning] = useState(false);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(
    () => store.facilities[0]?.id || null
  );
  const [focus3DFacilityId, setFocus3DFacilityId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState<'Todas' | FacilityProDiscipline>('Todas');
  const [statusFilter, setStatusFilter] = useState<'Todos' | FacilityProStatus>('Todos');

  const [editorOpen, setEditorOpen] = useState(false);
  const [settings3DOpen, setSettings3DOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'calendar' | 'maintenance' | 'rules' | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Re-load isolated institution store whenever activeInstitution changes
  useEffect(() => {
    const loaded = loadFacilityProStoreLocal(
      institutionId,
      activeInstitution.name,
      user?.displayName
    );
    setStore(loaded);
    setSelectedFacilityId(loaded.facilities[0]?.id || null);
    setFocus3DFacilityId(null);

    if (canSyncFacilitiesToFirestore()) {
      const unsub = subscribeFacilitiesProCollections(institutionId, {
        onFacilities: (facilities) =>
          setStore((prev) => {
            const next = { ...prev, facilities };
            saveFacilityProStoreLocal(institutionId, next);
            return next;
          }),
        onAssets: (assets) =>
          setStore((prev) => {
            const next = { ...prev, assets };
            saveFacilityProStoreLocal(institutionId, next);
            return next;
          }),
        onReservations: (reservations) =>
          setStore((prev) => {
            const next = { ...prev, reservations };
            saveFacilityProStoreLocal(institutionId, next);
            return next;
          }),
        onMaintenance: (maintenance) =>
          setStore((prev) => {
            const next = { ...prev, maintenance };
            saveFacilityProStoreLocal(institutionId, next);
            return next;
          }),
        onLayout: (layout) => {
          if (!layout) return;
          setStore((prev) => {
            const next = { ...prev, layout };
            saveFacilityProStoreLocal(institutionId, next);
            return next;
          });
        },
      });
      return unsub;
    }
    return undefined;
  }, [institutionId, activeInstitution.name, user?.displayName]);

  // Keep legacy CSV export bridge synchronized
  useEffect(() => {
    onSyncLegacySpaces?.(toLegacyFacilitySpaces(store.facilities, store.reservations));
    onSyncLegacyTickets?.(toLegacyMaintenanceTickets(store.maintenance));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.facilities, store.reservations, store.maintenance]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const persistStore = (updater: (prev: FacilityProStoreState) => FacilityProStoreState) => {
    setStore((prev) => {
      const next = updater(prev);
      saveFacilityProStoreLocal(institutionId, next);
      return next;
    });
  };

  const todayISO = toLocalDateISO(new Date());

  const stats = useMemo(() => {
    const total = store.facilities.length;
    const available = store.facilities.filter((f) => f.status === 'Disponible').length;
    const occupied = store.facilities.filter(
      (f) => f.status === 'Ocupado' || f.status === 'Reservado'
    ).length;
    const todayReservations = store.reservations.filter(
      (r) => r.date === todayISO && r.status !== 'Cancelada'
    ).length;
    const pendingMaintenance = store.maintenance.filter(
      (m) => m.status !== 'En condiciones'
    ).length;
    const upcomingActivities = store.reservations.filter(
      (r) => r.date >= todayISO && (r.status === 'Confirmada' || r.status === 'En curso')
    ).length;
    return {
      total,
      available,
      occupied,
      todayReservations,
      pendingMaintenance,
      upcomingActivities,
    };
  }, [store.facilities, store.reservations, store.maintenance, todayISO]);

  const filteredFacilities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.facilities.filter((f) => {
      if (disciplineFilter !== 'Todas' && f.discipline !== disciplineFilter) return false;
      if (statusFilter !== 'Todos' && f.status !== statusFilter) return false;
      if (
        q &&
        !f.name.toLowerCase().includes(q) &&
        !f.code.toLowerCase().includes(q) &&
        !f.location2D.sector.toLowerCase().includes(q) &&
        !f.discipline.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [store.facilities, searchQuery, disciplineFilter, statusFilter]);

  const switchModeAnimated = (nextMode: FacilitiesProMode, focusId?: string | null) => {
    if (focusId) setSelectedFacilityId(focusId);
    if (nextMode === '3d') {
      setFocus3DFacilityId(focusId ?? selectedFacilityId);
    }
    if (nextMode === mode) return;
    setModeTransitioning(true);
    window.setTimeout(() => {
      setMode(nextMode);
      window.setTimeout(() => setModeTransitioning(false), 180);
    }, 140);
  };

  const handleToggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleUpdateFacilities = (nextFacilities: FacilityRecord[]) => {
    persistStore((prev) => ({ ...prev, facilities: nextFacilities }));
  };

  const handleUpdateAssets = (nextAssets: FacilityAssetRecord[]) => {
    persistStore((prev) => ({ ...prev, assets: nextAssets }));
  };

  const handleUpdateLayout = (nextLayout: FacilityLayoutConfig) => {
    persistStore((prev) => ({ ...prev, layout: nextLayout }));
  };

  const handleSaveSnapshot = () => {
    saveFacilityProStoreLocal(institutionId, store);
    if (canSyncFacilitiesToFirestore()) {
      void upsertFacilityLayoutDoc(institutionId, store.layout);
      store.facilities.forEach((f) => void upsertFacilityDoc(institutionId, f));
      store.assets.forEach((a) => void upsertFacilityAssetDoc(institutionId, a));
    }
    onAudit('Edición Complejo 2D/3D', `${store.facilities.length} instalaciones guardadas`);
    onToast('Distribución arquitectónica 2D/3D guardada.');
  };

  const handleCreateReservation = (res: FacilityReservationRecord) => {
    const fac = store.facilities.find((f) => f.id === res.facilityId);
    persistStore((prev) => ({
      ...prev,
      reservations: [res, ...prev.reservations],
      facilities: prev.facilities.map((f) =>
        f.id === res.facilityId && f.status === 'Disponible' && res.date === todayISO
          ? { ...f, status: 'Reservado' }
          : f
      ),
    }));
    syncReservationToTurnosStorage(institutionId, res, fac);
    if (canSyncFacilitiesToFirestore()) {
      void upsertFacilityReservationDoc(institutionId, res);
    }
    onSyncModuleItem(
      `Reserva: ${res.facilityName}`,
      `${res.date} ${res.startTime}-${res.endTime} · ${res.activityTitle}`,
      'Confirmada',
      res.userName
    );
    onAudit('Reserva Instalación PRO', `${res.facilityName} · ${res.date} ${res.startTime}`);
    onToast(`Reserva confirmada en ${res.facilityName} y sincronizada con Turnos.`);
  };

  const handleUpdateReservationStatus = (
    id: string,
    status: FacilityReservationRecord['status']
  ) => {
    let targetRes: FacilityReservationRecord | undefined;
    persistStore((prev) => {
      const nextRes = prev.reservations.map((r) => {
        if (r.id === id) {
          targetRes = { ...r, status };
          return targetRes;
        }
        return r;
      });
      return { ...prev, reservations: nextRes };
    });
    if (targetRes && canSyncFacilitiesToFirestore()) {
      void upsertFacilityReservationDoc(institutionId, targetRes);
    }
    onToast(`Reserva actualizada a ${status}.`);
  };

  const handleCreateMaintenance = (mnt: FacilityMaintenanceRecord) => {
    persistStore((prev) => {
      const nextMaint = [mnt, ...prev.maintenance];
      const nextFacilities = prev.facilities.map((f) => {
        if (f.id !== mnt.facilityId) return f;
        const others = prev.maintenance.filter((m) => m.facilityId === f.id);
        const nextStatus = deriveFacilityStatusFromMaintenance(f.status, mnt.status, others);
        return { ...f, status: nextStatus };
      });
      return { ...prev, maintenance: nextMaint, facilities: nextFacilities };
    });
    if (canSyncFacilitiesToFirestore()) {
      void upsertFacilityMaintenanceDoc(institutionId, mnt);
      const updatedFac = store.facilities.find((f) => f.id === mnt.facilityId);
      if (updatedFac) void upsertFacilityDoc(institutionId, updatedFac);
    }
    onSyncModuleItem(
      `Mantenimiento: ${mnt.facilityName}`,
      `${mnt.issueType} · ${mnt.description}`,
      mnt.status,
      mnt.scheduledDate
    );
    onAudit('Mantenimiento Instalación', `${mnt.facilityName} -> ${mnt.status}`);
    onToast(`Orden técnica registrada (${mnt.status}).`);
  };

  const handleUpdateMaintenanceStatus = (
    id: string,
    status: FacilityMaintenanceProStatus
  ) => {
    let updatedMnt: FacilityMaintenanceRecord | undefined;
    let updatedFac: FacilityRecord | undefined;

    persistStore((prev) => {
      const nextMaint = prev.maintenance.map((m) => {
        if (m.id === id) {
          updatedMnt = { ...m, status };
          return updatedMnt;
        }
        return m;
      });
      const targetMnt = nextMaint.find((m) => m.id === id);
      const nextFacilities = prev.facilities.map((f) => {
        if (!targetMnt || f.id !== targetMnt.facilityId) return f;
        const others = nextMaint.filter((m) => m.facilityId === f.id && m.id !== id);
        const derived = deriveFacilityStatusFromMaintenance(f.status, status, others);
        updatedFac = { ...f, status: derived };
        return updatedFac;
      });
      return { ...prev, maintenance: nextMaint, facilities: nextFacilities };
    });

    if (canSyncFacilitiesToFirestore()) {
      if (updatedMnt) void upsertFacilityMaintenanceDoc(institutionId, updatedMnt);
      if (updatedFac) void upsertFacilityDoc(institutionId, updatedFac);
    }
    onToast(`Estado técnico actualizado a "${status}".`);
  };

  const handleUpdateFacilityRules = (
    facilityId: string,
    patch: Partial<FacilityRecord['configuration']>
  ) => {
    persistStore((prev) => ({
      ...prev,
      facilities: prev.facilities.map((f) =>
        f.id === facilityId
          ? {
              ...f,
              hourlyRate: patch.feeAmount !== undefined ? patch.feeAmount : f.hourlyRate,
              configuration: { ...f.configuration, ...patch },
            }
          : f
      ),
    }));
  };

  return (
    <div
      ref={containerRef}
      className={`space-y-4 ${isFullscreen ? 'bg-[#05070B] p-4 overflow-y-auto h-screen' : ''}`}
    >
      <FacilitiesProHeader
        institutionName={activeInstitution.name}
        institutionCode={activeInstitution.code}
        mode={mode}
        onChangeMode={(m) => switchModeAnimated(m)}
        stats={stats}
        searchQuery={searchQuery}
        onChangeSearch={setSearchQuery}
        disciplineFilter={disciplineFilter}
        onChangeDiscipline={setDisciplineFilter}
        statusFilter={statusFilter}
        onChangeStatus={setStatusFilter}
        canEdit={canEdit}
        editorOpen={editorOpen}
        onToggleEditor={() => setEditorOpen((o) => !o)}
        onOpenCalendar={() => setModalTab('calendar')}
        onOpenMaintenance={() => setModalTab('maintenance')}
        onOpenSettings={() => {
          if (mode === '2d') switchModeAnimated('3d');
          setSettings3DOpen((o) => !o);
        }}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
      />

      {/* Main Interactive Mode Viewport with Smooth Animated Transition */}
      <div
        className={`transition-all duration-200 ${
          modeTransitioning ? 'opacity-0 scale-[0.985]' : 'opacity-100 scale-100'
        }`}
      >
        {mode === '2d' ? (
          <Facilities2DMap
            facilities={filteredFacilities}
            assets={store.assets}
            reservations={store.reservations}
            maintenance={store.maintenance}
            layout={store.layout}
            selectedFacilityId={selectedFacilityId}
            onSelectFacility={setSelectedFacilityId}
            onGoTo3D={(facId) => switchModeAnimated('3d', facId)}
            onOpenCalendarFor={(facId) => {
              setSelectedFacilityId(facId);
              setModalTab('calendar');
            }}
            onOpenMaintenanceFor={(facId) => {
              setSelectedFacilityId(facId);
              setModalTab('maintenance');
            }}
            canEdit={canEdit}
            editorOpen={editorOpen}
            onUpdateFacilities={(nextFiltered) => {
              // Merge edits seamlessly even when a filter is active
              const map = new Map(nextFiltered.map((f) => [f.id, f]));
              const merged = store.facilities.map((orig) => map.get(orig.id) || orig);
              const extras = nextFiltered.filter(
                (nf) => !store.facilities.some((orig) => orig.id === nf.id)
              );
              handleUpdateFacilities([...merged, ...extras]);
            }}
            onUpdateAssets={handleUpdateAssets}
            onUpdateLayout={handleUpdateLayout}
            onSaveSnapshot={handleSaveSnapshot}
          />
        ) : (
          <Facilities3DExplorer
            institutionName={activeInstitution.name}
            facilities={store.facilities}
            assets={store.assets}
            reservations={store.reservations}
            layout={store.layout}
            initialFocusFacilityId={focus3DFacilityId}
            canEdit={canEdit}
            editorOpen={editorOpen}
            settingsOpen={settings3DOpen}
            onToggleSettings={setSettings3DOpen}
            onSelectFacility={setSelectedFacilityId}
            onBackTo2D={(facId) => switchModeAnimated('2d', facId)}
            onOpenCalendarFor={(facId) => {
              setSelectedFacilityId(facId);
              setModalTab('calendar');
            }}
            onOpenMaintenanceFor={(facId) => {
              setSelectedFacilityId(facId);
              setModalTab('maintenance');
            }}
            onUpdateFacilities={handleUpdateFacilities}
            onUpdateAssets={handleUpdateAssets}
            onUpdateLayout={handleUpdateLayout}
            onSaveSnapshot={handleSaveSnapshot}
          />
        )}
      </div>

      {/* Unified Agenda / Reservations / Maintenance / Rules Modal */}
      {modalTab && (
        <FacilitiesCalendarAndMaintenance
          initialTab={modalTab}
          facilities={store.facilities}
          reservations={store.reservations}
          maintenance={store.maintenance}
          selectedFacilityId={selectedFacilityId}
          currentUserId={user?.uid || 'usr_local'}
          currentUserName={user?.displayName || 'Usuario SportPro'}
          canEditRules={canEdit}
          canManageMaint={canManageMaint}
          onClose={() => setModalTab(null)}
          onCreateReservation={handleCreateReservation}
          onUpdateReservationStatus={handleUpdateReservationStatus}
          onCreateMaintenance={handleCreateMaintenance}
          onUpdateMaintenanceStatus={handleUpdateMaintenanceStatus}
          onUpdateFacilityRules={handleUpdateFacilityRules}
        />
      )}
    </div>
  );
};
