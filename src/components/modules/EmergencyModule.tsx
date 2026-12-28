import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileWarning,
  MapPin,
  PhoneCall,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { EMERGENCY_PROTOCOLS } from '../../data/catalog';
import { useSportPro } from '../../context/SportProContext';
import { useUltraEditor } from '../../context/UltraEditorContext';
import { toLocalDateISO } from '../../lib/calendarUtils';
import { MediaAttachment, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  BrigadeMember,
  EMERGENCY_QUICK_LOCATIONS,
  EmergencyStoreState,
  EmergencyType,
  IncidentLogEntry,
  InstitutionEmergencyContact,
  OFFICIAL_EMERGENCY_NUMBERS,
  PATIENT_CONDITION_OPTIONS,
  PatientConditionState,
  SafetyEquipmentItem,
  SafetyPoint,
  buildSeedEmergencyState,
  exportEmergencyPIRCSV,
  formatDrillDuration,
  getDefaultConditionForEmergencyType,
  getEmergencyImmediateAction,
} from '../../lib/emergencyUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';

const EMERGENCY_TYPES = Object.keys(EMERGENCY_PROTOCOLS) as EmergencyType[];
type EmergencyViewTab = 'centro_sos' | 'brigada' | 'incidentes' | 'inspecciones' | 'simulacros';

export const EmergencyModule: React.FC = () => {
  const {
    user,
    theme,
    activeInstitution,
    moduleItems,
    activeEmergencyAlert,
    emergencyHistory,
    triggerEmergencyAlert,
    respondToEmergency,
    cprMetronomeActive,
    toggleCprMetronome,
    sirenMuted,
    toggleSirenMute,
    addNotification,
    logAudit,
    navigateTo,
  } = useSportPro();
  const { liveBundle } = useUltraEditor();

  const ultraContactsForInst = useMemo(
    () =>
      liveBundle.contacts.filter(
        (c) =>
          c.visible &&
          (c.institutionIds.includes('*') || c.institutionIds.includes(activeInstitution.id))
      ),
    [liveBundle.contacts, activeInstitution.id]
  );

  const isDark = theme === 'dark';
  const storageKey = `sportpro_emergency_v2_${activeInstitution.id}`;
  const todayISO = toLocalDateISO(new Date());

  const hydrateStore = (raw: string | null): EmergencyStoreState => {
    const seed = buildSeedEmergencyState(activeInstitution.id, user?.displayName || 'Staff');
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<EmergencyStoreState>;
      if (parsed && Array.isArray(parsed.brigade) && Array.isArray(parsed.equipment)) {
        return {
          brigade: parsed.brigade,
          safetyPoints: Array.isArray(parsed.safetyPoints) ? parsed.safetyPoints : seed.safetyPoints,
          equipment: parsed.equipment,
          incidents: Array.isArray(parsed.incidents) ? parsed.incidents : seed.incidents,
          customContacts:
            Array.isArray(parsed.customContacts) && parsed.customContacts.length > 0
              ? parsed.customContacts
              : seed.customContacts,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<EmergencyStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedEmergencyState(activeInstitution.id, user?.displayName || 'Staff');
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedEmergencyState(activeInstitution.id, user?.displayName || 'Staff'));
    }
  }, [storageKey, activeInstitution.id, user?.displayName]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore
    }
  }, [storageKey, store]);

  // Active tab & toast
  const [activeTab, setActiveTab] = useState<EmergencyViewTab>('centro_sos');
  const [toastMsg, setToastMsg] = useState<string>('');

  // SOS Wizard Modal ("Apretar Emergencia -> salta pantalla con toda la info")
  const [showSosWizardModal, setShowSosWizardModal] = useState<boolean>(false);
  const [selectedType, setSelectedType] = useState<EmergencyType>('Paro cardíaco / RCP');
  const [location, setLocation] = useState<string>(EMERGENCY_QUICK_LOCATIONS[0]);
  const [accessGate, setAccessGate] = useState<string>('Portón Norte (Acceso Ambulancia)');
  const [patientName, setPatientName] = useState<string>('');
  const [patientCondition, setPatientCondition] = useState<PatientConditionState>(
    'Inconsciente — NO respira (RCP urgente)'
  );
  const [deaAvailable, setDeaAvailable] = useState<'En el lugar' | 'En camino' | 'No disponible'>('En camino');
  const [situationNarrative, setSituationNarrative] = useState<string>('');

  // Live Step-by-Step Guide state for the responder holding the screen next to the patient
  const [patientGuideActive, setPatientGuideActive] = useState<boolean>(false);
  const [guideStepIdx, setGuideStepIdx] = useState<number>(0);
  const [checkedProtocolSteps, setCheckedProtocolSteps] = useState<number[]>([]);
  const [lastTransmittedSummary, setLastTransmittedSummary] = useState<{
    type: EmergencyType;
    condition: PatientConditionState;
    patient: string;
    location: string;
    narrative: string;
  } | null>(null);

  useEffect(() => {
    setCheckedProtocolSteps([]);
    setGuideStepIdx(0);
  }, [selectedType]);

  // Custom institution phone contact form
  const [showAddContact, setShowAddContact] = useState<boolean>(false);
  const [contactLabel, setContactLabel] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [contactNotes, setContactNotes] = useState<string>('');

  // Brigade / Safety Point forms
  const [brgName, setBrgName] = useState<string>('');
  const [brgRole, setBrgRole] = useState<string>('Brigadista Primeros Auxilios');
  const [brgExt, setBrgExt] = useState<string>('Int. 110');
  const [brgSector, setBrgSector] = useState<string>('Sector Campo');

  const [spName, setSpName] = useState<string>('');
  const [spKind, setSpKind] = useState<SafetyPoint['kind']>('Punto de Encuentro');
  const [spLoc, setSpLoc] = useState<string>('');
  const [spDetails, setSpDetails] = useState<string>('');

  // Incidents filter & form
  const [incSearch, setIncSearch] = useState<string>('');
  const [showIncidentModal, setShowIncidentModal] = useState<boolean>(false);
  const [incKind, setIncKind] = useState<IncidentLogEntry['kind']>('Incidente Médico Menor');
  const [incSeverity, setIncSeverity] = useState<IncidentLogEntry['severity']>('Baja');
  const [incLocation, setIncLocation] = useState<string>('Cancha Principal');
  const [incAffected, setIncAffected] = useState<string>('');
  const [incSummary, setIncSummary] = useState<string>('');
  const [incAction, setIncAction] = useState<string>('');
  const [sosMedia, setSosMedia] = useState<MediaAttachment[]>([]);
  const [incMedia, setIncMedia] = useState<MediaAttachment[]>([]);
  const [eqMedia, setEqMedia] = useState<MediaAttachment[]>([]);

  // Equipment form
  const [showEquipForm, setShowEquipForm] = useState<boolean>(false);
  const [eqCode, setEqCode] = useState<string>('SEG-BOT-05');
  const [eqName, setEqName] = useState<string>('');
  const [eqLoc, setEqLoc] = useState<string>('');
  const [eqExpiry, setEqExpiry] = useState<string>('2027-12-31');
  const [eqNotes, setEqNotes] = useState<string>('');

  // Evacuation Drill Timer
  const [drillRunning, setDrillRunning] = useState<boolean>(false);
  const [drillSeconds, setDrillSeconds] = useState<number>(0);
  const [drillType, setDrillType] = useState<EmergencyType>('Incendio / Humo');
  const [drillSector, setDrillSector] = useState<string>('Predio Completo');
  const [drillEvacuatedCount, setDrillEvacuatedCount] = useState<number>(45);
  const [drillNotes, setDrillNotes] = useState<string>('');

  useEffect(() => {
    if (!drillRunning) return;
    const timer = window.setInterval(() => {
      setDrillSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [drillRunning]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3500);
  };

  // Directory people for fast patient selection inside SOS screen
  const knownPeople = useMemo(() => {
    return moduleItems
      .filter((i) => !i.deleted && (i.moduleId === 'personas' || i.moduleId === 'gimnasio'))
      .map((i) => ({
        id: i.id,
        name: i.title.split('—')[0].trim(),
        category: i.category || 'Plantel',
      }));
  }, [moduleItems]);

  const kpiStats = useMemo(() => {
    const onDutyCount = store.brigade.filter((b) => b.onDuty).length;
    const equipOk = store.equipment.filter((e) => e.status === 'Vigente').length;
    const equipWarn = store.equipment.length - equipOk;
    const closedIncidents =
      store.incidents.filter((i) => i.status === 'Cerrado').length +
      emergencyHistory.filter((e) => e.status === 'resolved').length;
    const totalIncidents = store.incidents.length + emergencyHistory.length;

    return {
      onDutyCount,
      totalBrigade: store.brigade.length,
      equipOk,
      equipWarn,
      totalEquip: store.equipment.length,
      closedIncidents,
      totalIncidents,
    };
  }, [store.brigade, store.equipment, store.incidents, emergencyHistory]);

  const filteredIncidents = useMemo(() => {
    const q = incSearch.trim().toLowerCase();
    if (!q) return store.incidents;
    return store.incidents.filter(
      (i) =>
        i.summary.toLowerCase().includes(q) ||
        i.location.toLowerCase().includes(q) ||
        i.affectedPerson.toLowerCase().includes(q) ||
        i.kind.toLowerCase().includes(q)
    );
  }, [store.incidents, incSearch]);

  // Transmit Emergency from full-info SOS Wizard Modal
  const handleTransmitFullEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPatient = patientName.trim() || 'Paciente sin identificar en el lugar';
    const cleanLocation = location.trim() || 'Predio Principal';
    const cleanNarrative =
      situationNarrative.trim() || `Activación urgente de protocolo ${selectedType}.`;

    const compositeMessage = [
      `Paciente: ${cleanPatient}`,
      `Estado: ${patientCondition}`,
      `DEA: ${deaAvailable}`,
      `Ingreso Ambulancia: ${accessGate}`,
      `Situación: ${cleanNarrative}`,
    ].join(' · ');

    // Also store structured incident log immediately
    const nowTime = new Date().toTimeString().slice(0, 5);
    const incRecord: IncidentLogEntry = {
      id: `inc_sos_${Date.now()}`,
      createdAt: `${todayISO} ${nowTime}`,
      kind: 'Incidente Médico Menor',
      severity: EMERGENCY_PROTOCOLS[selectedType].severity === 'Crítica' ? 'Crítica' : 'Alta',
      location: cleanLocation,
      affectedPerson: `${cleanPatient} (${patientCondition})`,
      summary: `${selectedType}: ${cleanNarrative}`,
      actionTaken: `Alerta Global SOS transmitida · Ingreso ${accessGate} · DEA ${deaAvailable}`,
      reportedBy: user?.displayName || 'Usuario en Escena',
      status: 'Abierto',
    };

    if (sosMedia.length > 0) {
      saveEntityMedia(incRecord.id, sosMedia);
    }
    setStore((prev) => ({ ...prev, incidents: [incRecord, ...prev.incidents] }));

    setLastTransmittedSummary({
      type: selectedType,
      condition: patientCondition,
      patient: cleanPatient,
      location: cleanLocation,
      narrative: cleanNarrative,
    });
    setPatientGuideActive(true);
    setGuideStepIdx(0);
    setCheckedProtocolSteps([]);
    setShowSosWizardModal(false);

    if (
      (selectedType === 'Paro cardíaco / RCP' ||
        patientCondition === 'Inconsciente — NO respira (RCP urgente)') &&
      !cprMetronomeActive
    ) {
      toggleCprMetronome();
    }

    await triggerEmergencyAlert(
      selectedType,
      compositeMessage,
      `${cleanLocation} (${accessGate})`,
      sosMedia
    );
    setSosMedia([]);
    showToast(`Alerta transmitida. Guía paso a paso activada para asistir a ${cleanPatient}.`);
  };

  const toggleProtocolStep = (idx: number) => {
    setCheckedProtocolSteps((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
    );
  };

  const handleCompleteGuideStep = (totalSteps: number) => {
    setCheckedProtocolSteps((prev) => (prev.includes(guideStepIdx) ? prev : [...prev, guideStepIdx]));
    if (guideStepIdx < totalSteps - 1) {
      setGuideStepIdx(guideStepIdx + 1);
    }
  };

  const handleAddCustomContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactLabel.trim() || !contactPhone.trim()) return;
    const contact: InstitutionEmergencyContact = {
      id: `ec_${Date.now()}`,
      label: contactLabel.trim(),
      phone: contactPhone.trim(),
      notes: contactNotes.trim() || 'Teléfono interno institucional',
    };
    setStore((prev) => ({ ...prev, customContacts: [...prev.customContacts, contact] }));
    setContactLabel('');
    setContactPhone('');
    setContactNotes('');
    setShowAddContact(false);
    showToast('Número interno agregado al directorio de emergencia.');
  };

  const handleRemoveCustomContact = (id: string) => {
    setStore((prev) => ({
      ...prev,
      customContacts: prev.customContacts.filter((c) => c.id !== id),
    }));
  };

  const handleToggleBrigadeDuty = (id: string) => {
    setStore((prev) => ({
      ...prev,
      brigade: prev.brigade.map((b) => (b.id === id ? { ...b, onDuty: !b.onDuty } : b)),
    }));
  };

  const handleAddBrigadeMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brgName.trim()) return;
    const member: BrigadeMember = {
      id: `brg_${Date.now()}`,
      name: brgName.trim(),
      role: brgRole.trim() || 'Brigadista',
      specialty: 'Primeros Auxilios & Evacuación',
      internalExt: brgExt.trim() || 'Int. 110',
      sector: brgSector.trim() || 'Predio General',
      onDuty: true,
    };
    setStore((prev) => ({ ...prev, brigade: [...prev.brigade, member] }));
    setBrgName('');
    showToast(`${member.name} incorporado a la brigada de guardia.`);
  };

  const handleAddSafetyPoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!spName.trim() || !spLoc.trim()) return;
    const point: SafetyPoint = {
      id: `sp_${Date.now()}`,
      name: spName.trim(),
      kind: spKind,
      location: spLoc.trim(),
      details: spDetails.trim() || 'Señalización reglamentaria activa.',
      status: 'Operativo',
    };
    setStore((prev) => ({ ...prev, safetyPoints: [...prev.safetyPoints, point] }));
    setSpName('');
    setSpLoc('');
    setSpDetails('');
    showToast('Punto crítico agregado al mapa de seguridad.');
  };

  const handleToggleSafetyPointStatus = (id: string) => {
    setStore((prev) => ({
      ...prev,
      safetyPoints: prev.safetyPoints.map((p) =>
        p.id === id ? { ...p, status: p.status === 'Operativo' ? 'Revisar' : 'Operativo' } : p
      ),
    }));
  };

  const handleCreateIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incSummary.trim()) return;
    const nowTime = new Date().toTimeString().slice(0, 5);
    const entry: IncidentLogEntry = {
      id: `inc_${Date.now()}`,
      createdAt: `${todayISO} ${nowTime}`,
      kind: incKind,
      severity: incSeverity,
      location: incLocation.trim() || 'Sede Central',
      affectedPerson: incAffected.trim() || 'Sin lesionados / Preventivo',
      summary: incSummary.trim(),
      actionTaken: incAction.trim() || 'Registro inicial y verificación en zona.',
      reportedBy: user?.displayName || 'Staff Seguridad',
      status: 'Abierto',
    };
    if (incMedia.length > 0) {
      saveEntityMedia(entry.id, incMedia);
    }
    setStore((prev) => ({ ...prev, incidents: [entry, ...prev.incidents] }));
    logAudit('Incidente de seguridad registrado', 'emergencias', `${entry.kind} en ${entry.location}`);
    setIncAffected('');
    setIncSummary('');
    setIncAction('');
    setIncMedia([]);
    setShowIncidentModal(false);
    showToast('Incidente asentado en la Bitácora PIR.');
  };

  const handleUpdateIncidentStatus = (id: string, status: IncidentLogEntry['status']) => {
    setStore((prev) => ({
      ...prev,
      incidents: prev.incidents.map((i) => (i.id === id ? { ...i, status } : i)),
    }));
    showToast(`Incidente marcado como "${status}".`);
  };

  const handleInspectEquipmentToday = (item: SafetyEquipmentItem) => {
    setStore((prev) => ({
      ...prev,
      equipment: prev.equipment.map((e) =>
        e.id === item.id
          ? {
              ...e,
              lastCheckedISO: todayISO,
              checkedBy: user?.displayName || 'Inspector',
              status: 'Vigente',
            }
          : e
      ),
    }));
    showToast(`Inspección verificada para ${item.assetCode}.`);
  };

  const handleUpdateEquipmentStatus = (
    item: SafetyEquipmentItem,
    status: SafetyEquipmentItem['status']
  ) => {
    setStore((prev) => ({
      ...prev,
      equipment: prev.equipment.map((e) => (e.id === item.id ? { ...e, status } : e)),
    }));
    if (status !== 'Vigente') {
      addNotification({
        title: `Revisión de seguridad requerida: ${item.name}`,
        body: `Código ${item.assetCode} en ${item.location} marcado como "${status}".`,
        level: status === 'Fuera de Servicio' ? 'critical' : 'warning',
        moduleId: 'emergencias',
      });
      showToast(`Alerta enviada al Centro de Alertas por ${item.assetCode}.`);
    }
  };

  const handleAddEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eqName.trim()) return;
    const item: SafetyEquipmentItem = {
      id: `eq_${Date.now()}`,
      assetCode: eqCode.trim() || `SEG-${Date.now().toString().slice(-3)}`,
      name: eqName.trim(),
      location: eqLoc.trim() || 'Recepción Central',
      expiryDateISO: eqExpiry,
      lastCheckedISO: todayISO,
      checkedBy: user?.displayName || 'Staff',
      status: 'Vigente',
      notes: eqNotes.trim() || 'Alta inicial en inventario de seguridad.',
    };
    if (eqMedia.length > 0) {
      saveEntityMedia(item.id, eqMedia);
    }
    setStore((prev) => ({ ...prev, equipment: [item, ...prev.equipment] }));
    setEqName('');
    setEqLoc('');
    setEqNotes('');
    setEqMedia([]);
    setShowEquipForm(false);
    showToast(`Equipo ${item.assetCode} incorporado al control.`);
  };

  const handleSaveDrillReport = () => {
    setDrillRunning(false);
    const nowTime = new Date().toTimeString().slice(0, 5);
    const duration = Math.max(1, drillSeconds);
    const drillEntry: IncidentLogEntry = {
      id: `inc_drill_${Date.now()}`,
      createdAt: `${todayISO} ${nowTime}`,
      kind: 'Simulacro',
      severity: 'Baja',
      location: drillSector.trim() || 'Predio Completo',
      affectedPerson: `${drillEvacuatedCount} personas evacuadas`,
      summary: `Simulacro cronometrado de "${drillType}" finalizado en ${formatDrillDuration(duration)}.`,
      actionTaken:
        drillNotes.trim() ||
        `Evacuación completada hacia punto seguro con conteo de ${drillEvacuatedCount} personas.`,
      reportedBy: user?.displayName || 'Coordinador Brigada',
      status: 'Cerrado',
      evacuationSeconds: duration,
    };

    setStore((prev) => ({ ...prev, incidents: [drillEntry, ...prev.incidents] }));
    logAudit(
      'Acta de Simulacro Guardada',
      'emergencias',
      `${drillType} · ${formatDrillDuration(duration)} · ${drillEvacuatedCount} evacuados`
    );
    addNotification({
      title: `Simulacro completado (${formatDrillDuration(duration)})`,
      body: `Protocolo "${drillType}" en ${drillEntry.location} · ${drillEvacuatedCount} personas verificadas.`,
      level: 'info',
      moduleId: 'emergencias',
    });
    setDrillSeconds(0);
    setDrillNotes('');
    showToast('Acta de simulacro archivada en Bitácora PIR.');
    setActiveTab('incidentes');
  };

  const guideType = lastTransmittedSummary?.type || selectedType;
  const guideProtocol = EMERGENCY_PROTOCOLS[guideType];
  const guideTotal = guideProtocol.steps.length;
  const currentStepSafeIdx = Math.min(guideStepIdx, Math.max(0, guideTotal - 1));

  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';

  const modalCard = isDark
    ? 'bg-[#121722] border border-white/[0.10] text-slate-100 shadow-2xl'
    : 'bg-white border border-slate-200 text-slate-900 shadow-2xl';

  const subtleSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-200'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-800';

  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <CrimsonSectionBanner
        title="Emergencias, Seguridad & Incidentes"
        subtitle={`${activeInstitution.name} · Centro Crítico PAS & Respuesta Médica · ${
          activeEmergencyAlert ? `ALERTA ACTIVA: ${activeEmergencyAlert.type}` : 'Vigilancia Nominal'
        }`}
        icon={<AlertOctagon className="w-5 h-5 text-rose-200" />}
        helpId="emergencias"
        rightSlot={
          <>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowSosWizardModal(true)}
                className="px-4 py-2 rounded-xl bg-white text-red-700 hover:bg-red-50 text-xs sm:text-sm font-extrabold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-sm transition-colors"
              >
                <AlertOctagon className="w-4 h-4 shrink-0" />
                <span>APRETAR EMERGENCIA (SOS)</span>
              </button>
              <HelpInfoButton helpId="emergencias.btn_sos" label="Botón SOS" isMandatoryWarning size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportEmergencyPIRCSV(emergencyHistory, store.incidents, activeInstitution.name)}
                className="px-3 py-2 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar PIR</span>
              </button>
              <HelpInfoButton helpId="emergencias.btn_exportar_pir" label="Exportar PIR" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
              <HelpInfoButton helpId="emergencias.btn_imprimir" label="Imprimir protocolo" size="xs" />
            </div>
          </>
        }
      />

      {/* Navigation Tabs + Quick Audio Controls */}
      <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-4 ${cardSurface}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border ${subtleSurface}`}>
            {(
              [
                { id: 'centro_sos', label: 'Centro SOS & Teléfonos', icon: ShieldAlert, helpId: 'emergencias.tab_centro_sos' },
                { id: 'brigada', label: 'Brigada & Puntos Críticos', icon: Users, helpId: 'emergencias.tab_brigada' },
                { id: 'incidentes', label: 'Bitácora e Informes PIR', icon: FileWarning, helpId: 'emergencias.tab_incidentes' },
                { id: 'inspecciones', label: 'DEA, Matafuegos & Botiquines', icon: ClipboardCheck, helpId: 'emergencias.tab_inspecciones' },
                { id: 'simulacros', label: 'Simulacros & Cronómetro', icon: Clock, helpId: 'emergencias.tab_simulacros' },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? isDark
                          ? 'bg-[#182032] text-white border border-white/[0.08]'
                          : 'bg-white text-slate-900 border border-slate-200/90 shadow-xs'
                        : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                  <HelpInfoButton helpId={tab.helpId} label={tab.label} isMandatoryWarning={tab.id === 'centro_sos'} size="xs" />
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={toggleCprMetronome}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  cprMetronomeActive ? 'bg-red-600 border-red-600 text-white' : subtleSurface
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Metrónomo RCP 110 LPM {cprMetronomeActive ? '(Activo)' : ''}</span>
              </button>
              <HelpInfoButton helpId="emergencias.btn_rcp" label="Metrónomo RCP" isMandatoryWarning size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={toggleSirenMute}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${subtleSurface}`}
              >
                {sirenMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{sirenMuted ? 'Sirena Silenciada' : 'Sirena Lista'}</span>
              </button>
              <HelpInfoButton helpId="emergencias.btn_sirena" label="Control de Sirena" size="xs" />
            </div>
          </div>
        </div>
      </div>

      {/* Live Active Emergency Banner if triggered */}
      {activeEmergencyAlert && (
        <div className="p-4 rounded-xl border border-red-500/60 bg-red-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertOctagon className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-red-600 dark:text-red-400">
                Emergencia Global en Curso: {activeEmergencyAlert.type} — {activeEmergencyAlert.location}
              </p>
              <p className={mutedText}>{activeEmergencyAlert.title}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void respondToEmergency('en_route', 2, 'Brigada acudiendo al sector')}
              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold cursor-pointer whitespace-nowrap"
            >
              En Camino (2 min)
            </button>
            <button
              type="button"
              onClick={() => void respondToEmergency('resolved', undefined, 'Incidente controlado y cerrado')}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer whitespace-nowrap"
            >
              Cerrar Emergencia
            </button>
          </div>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-3 ${
            isDark
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column Neon KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <NeonKpiCard
          label="Estado de Alerta Global"
          value={activeEmergencyAlert ? 'SOS Activo' : 'Operativo'}
          secondaryValue="10 líneas + internos"
          subtitle="Monitoreo médico y protocolo de respuesta"
          subtitleAccent={Boolean(activeEmergencyAlert)}
          accentColor={activeEmergencyAlert ? '#C83246' : '#2E8B6D'}
          visualKey="alerta medico"
          indexSeed={0}
          icon={<AlertOctagon className="w-4 h-4" />}
          helpId="emergencias.kpi_alerta"
        />

        <NeonKpiCard
          label="Brigadistas de Guardia"
          value={`${kpiStats.onDutyCount}/${kpiStats.totalBrigade}`}
          secondaryValue="Cobertura activa"
          subtitle="Personal capacitado en sede"
          accentColor="#2E8B6D"
          visualKey="brigada"
          indexSeed={1}
          icon={<UserCheck className="w-4 h-4" />}
          helpId="emergencias.kpi_brigada"
        />

        <NeonKpiCard
          label="Equipos DEA & Botiquines"
          value={`${kpiStats.equipOk}/${kpiStats.totalEquip}`}
          secondaryValue={kpiStats.equipWarn > 0 ? `${kpiStats.equipWarn} por revisar` : '100% vigentes'}
          subtitle="Control de desfibriladores e insumos"
          subtitleAccent={kpiStats.equipWarn > 0}
          accentColor="#3B7DDD"
          visualKey="medico salud"
          indexSeed={2}
          icon={<Activity className="w-4 h-4" />}
          helpId="emergencias.kpi_dea"
        />

        <NeonKpiCard
          label="Incidentes & Simulacros PIR"
          value={kpiStats.totalIncidents}
          secondaryValue={`${kpiStats.closedIncidents} cerrados`}
          subtitle="Historial operativo e inspecciones"
          accentColor="#C68A32"
          visualKey="simulacro"
          indexSeed={3}
          icon={<ClipboardCheck className="w-4 h-4" />}
          helpId="emergencias.kpi_incidentes"
        />
      </div>

      {/* TAB 1: CENTRO SOS, TODOS LOS NÚMEROS DE EMERGENCIA Y GUÍA AL PACIENTE */}
      {activeTab === 'centro_sos' && (
        <div className="space-y-5">
          {/* Guided Step-by-Step Screen for the Person Assisting the Patient (shown right after Transmitir or when toggled) */}
          {(patientGuideActive || lastTransmittedSummary) && (
            <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`p-5 space-y-4 ${cardSurface}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-amber-600 dark:text-amber-400 font-semibold">
                    <span>GUÍA EN VIVO PARA QUIEN ESTÁ CON EL PACIENTE</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Paso {currentStepSafeIdx + 1} de {guideTotal}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold mt-1">
                    {guideType} — {lastTransmittedSummary?.location || location}
                  </h3>
                  {lastTransmittedSummary && (
                    <p className={`text-xs mt-0.5 ${mutedText}`}>
                      Paciente: <strong>{lastTransmittedSummary.patient}</strong> · Estado:{' '}
                      <strong>{lastTransmittedSummary.condition}</strong> · {lastTransmittedSummary.narrative}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleCprMetronome}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      cprMetronomeActive ? 'bg-red-600 border-red-600 text-white' : subtleSurface
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>RCP 110 LPM</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPatientGuideActive(false)}
                    className={`p-1.5 rounded-lg border cursor-pointer ${subtleSurface}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {lastTransmittedSummary && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs font-medium text-red-700 dark:text-red-200">
                  {getEmergencyImmediateAction(lastTransmittedSummary.type, lastTransmittedSummary.condition)}
                </div>
              )}

              {/* Current Highlighted Step Card */}
              <div className={`p-4 rounded-xl border border-emerald-500/40 space-y-3 ${subtleSurface}`}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    HACER AHORA (PASO {currentStepSafeIdx + 1})
                  </span>
                  <span className={`font-mono tabular-nums ${mutedText}`}>
                    {checkedProtocolSteps.length}/{guideTotal} completados
                  </span>
                </div>
                <p className="text-base sm:text-lg font-bold leading-snug">
                  {guideProtocol.steps[currentStepSafeIdx]}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={currentStepSafeIdx === 0}
                    onClick={() => setGuideStepIdx((i) => Math.max(0, i - 1))}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium disabled:opacity-40 cursor-pointer ${subtleSurface}`}
                  >
                    Paso anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCompleteGuideStep(guideTotal)}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    {currentStepSafeIdx < guideTotal - 1
                      ? 'Completar y ver siguiente paso'
                      : 'Marcar último paso completado'}
                  </button>
                </div>
              </div>

              {/* All steps overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {guideProtocol.steps.map((s, idx) => {
                  const done = checkedProtocolSteps.includes(idx);
                  const active = idx === currentStepSafeIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        toggleProtocolStep(idx);
                        setGuideStepIdx(idx);
                      }}
                      className={`p-2.5 rounded-lg border text-left text-xs flex items-start gap-2 cursor-pointer ${
                        done
                          ? 'bg-emerald-500/10 border-emerald-500/30 opacity-75 line-through'
                          : active
                          ? 'border-amber-500/60 bg-amber-500/10'
                          : subtleSurface
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          done ? 'text-emerald-500' : active ? 'text-amber-500' : mutedText
                        }`}
                      />
                      <span>
                        <strong className="font-mono mr-1">{idx + 1}.</strong>
                        {s}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ALL EMERGENCY PHONE NUMBERS + SOS HERO PANEL */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 7 Cols: Complete Emergency Phone Directory */}
            <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-7 p-5 space-y-4 ${cardSurface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold">
                    Todos los Números de Emergencia y Auxilio Directo
                  </h3>
                  <p className={`text-xs ${mutedText}`}>
                    Tocá cualquier línea para iniciar llamada directa desde el dispositivo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddContact((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 cursor-pointer ${subtleSurface}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Interno</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {OFFICIAL_EMERGENCY_NUMBERS.map((item) => (
                  <a
                    key={item.number}
                    href={`tel:${item.number.replace(/[^0-9+]/g, '')}`}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                      item.priority === 'critical'
                        ? isDark
                          ? 'bg-red-500/10 border-red-500/35 hover:bg-red-500/20'
                          : 'bg-red-50 border-red-200 hover:bg-red-100'
                        : item.priority === 'rescue'
                        ? isDark
                          ? 'bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20'
                          : 'bg-amber-50 border-amber-200 hover:bg-amber-100'
                        : subtleSurface
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{item.label}</p>
                      <p className={`text-[11px] truncate ${mutedText}`}>{item.scope}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono tabular-nums font-bold text-sm">
                        {item.number}
                      </span>
                      <PhoneCall className="w-3.5 h-3.5 opacity-75" />
                    </div>
                  </a>
                ))}
              </div>

              {/* Institution Internal Emergency Numbers */}
              <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2.5">
                <p className="text-xs font-semibold">
                  Teléfonos Internos y Cobertura de {activeInstitution.name}
                </p>

                {showAddContact && (
                  <form
                    onSubmit={handleAddCustomContact}
                    className={`p-3 rounded-lg border grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs ${subtleSurface}`}
                  >
                    <input
                      type="text"
                      required
                      value={contactLabel}
                      onChange={(e) => setContactLabel(e.target.value)}
                      placeholder="Servicio / Guardia"
                      className={`sm:col-span-4 px-2.5 py-1.5 rounded-lg border ${subtleSurface}`}
                    />
                    <input
                      type="text"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Número teléfono"
                      className={`sm:col-span-3 px-2.5 py-1.5 rounded-lg border font-mono ${subtleSurface}`}
                    />
                    <input
                      type="text"
                      value={contactNotes}
                      onChange={(e) => setContactNotes(e.target.value)}
                      placeholder="Nota / interno"
                      className={`sm:col-span-3 px-2.5 py-1.5 rounded-lg border ${subtleSurface}`}
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                    >
                      Guardar
                    </button>
                  </form>
                )}

                <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-lg text-xs">
                  {ultraContactsForInst.map((uc) => (
                    <div key={uc.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2 bg-rose-500/5">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">
                          {uc.label}{' '}
                          <span className="font-mono text-[10px] text-rose-500">· {uc.category.toUpperCase()}</span>
                        </p>
                        <p className={`text-[11px] truncate ${mutedText}`}>
                          {[uc.roleOrDept, uc.address, uc.description].filter(Boolean).join(' · ') || 'Contacto administrado por Ultra 3.0'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {uc.phone && (
                          <a
                            href={`tel:${uc.phone.replace(/[^0-9+]/g, '')}`}
                            className={`px-2.5 py-1 rounded-lg border font-mono tabular-nums font-semibold flex items-center gap-1 ${subtleSurface}`}
                          >
                            <PhoneCall className="w-3 h-3 text-emerald-500" />
                            <span>{uc.phone}</span>
                          </a>
                        )}
                        {uc.whatsapp && (
                          <a
                            href={`https://wa.me/${uc.whatsapp.replace(/[^0-9]/g, '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-semibold"
                          >
                            WhatsApp
                          </a>
                        )}
                        {(uc.mapsUrl || uc.address) && (
                          <a
                            href={uc.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent(uc.address ?? '')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2 py-1 rounded-lg bg-sky-600 text-white text-[10px] font-semibold"
                          >
                            Mapa
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                  {store.customContacts.map((c) => (
                    <div key={c.id} className="p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{c.label}</p>
                        <p className={`text-[11px] truncate ${mutedText}`}>{c.notes}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={`tel:${c.phone.replace(/[^0-9+]/g, '')}`}
                          className={`px-2.5 py-1 rounded-lg border font-mono tabular-nums font-semibold flex items-center gap-1 ${subtleSurface}`}
                        >
                          <PhoneCall className="w-3 h-3 text-emerald-500" />
                          <span>{c.phone}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomContact(c.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 Cols: SOS Launch Card + Protocol Preview + Brigade Today */}
            <div className="lg:col-span-5 space-y-4">
              <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-5 space-y-3 ${cardSurface}`}>
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-bold">Activación Rápida SOS + Guía al Paciente</h3>
                    <p className={`text-xs mt-0.5 ${mutedText}`}>
                      Apretá el botón para cargar paciente, ubicación y qué está ocurriendo. Al transmitir se abre automáticamente la guía paso a paso.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSosWizardModal(true)}
                  className="w-full py-3.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <AlertOctagon className="w-5 h-5 shrink-0" />
                  <span>APRETAR EMERGENCIA Y REPORTAR</span>
                </button>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setPatientGuideActive(true);
                      setGuideStepIdx(0);
                    }}
                    className={`py-2 px-3 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                  >
                    Ver Guía Paso a Paso
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIncKind('Incidente Médico Menor');
                      setShowIncidentModal(true);
                    }}
                    className={`py-2 px-3 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                  >
                    Parte sin Alarma
                  </button>
                </div>
              </div>

              <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-4 space-y-3 text-xs ${cardSurface}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-emerald-500" />
                    <span>Brigada de Guardia Hoy</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('brigada')}
                    className="text-rose-500 font-medium hover:underline cursor-pointer"
                  >
                    Gestionar
                  </button>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-white/10">
                  {store.brigade
                    .filter((b) => b.onDuty)
                    .map((b) => (
                      <div key={b.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold">{b.name}</p>
                          <p className={mutedText}>
                            {b.role} · {b.sector}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums font-medium shrink-0">
                          {b.internalExt.split('·')[0].trim()}
                        </span>
                      </div>
                    ))}
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                  <span className={mutedText}>
                    {store.safetyPoints
                      .filter((s) => s.kind === 'Punto de Encuentro')
                      .map((s) => `${s.name}: ${s.location}`)
                      .join(' · ')}
                  </span>
                </div>
              </div>

              <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-4 space-y-2.5 text-xs ${cardSurface}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">Accesos Clínicos</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('incidentes')}
                    className="text-rose-500 font-medium hover:underline cursor-pointer"
                  >
                    Bitácora PIR
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('ficha_medica')}
                    className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                  >
                    Fichas Médicas & Alergias
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('asistencia')}
                    className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                  >
                    Conteo Presentes
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BRIGADA & PUNTOS CRÍTICOS */}
      {activeTab === 'brigada' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`lg:col-span-6 p-5 space-y-4 ${cardSurface}`}>
            <div>
              <h3 className="text-base font-bold">Brigada de Emergencias & Guardias</h3>
              <p className={`text-xs ${mutedText}`}>
                Activá o desactivá quién se encuentra físicamente en el predio hoy.
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-lg text-xs">
              {store.brigade.map((b) => (
                <div key={b.id} className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{b.name}</p>
                    <p className={mutedText}>
                      {b.role} · {b.sector}
                    </p>
                    <p className={`text-[11px] font-mono tabular-nums ${mutedText}`}>
                      {b.internalExt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleBrigadeDuty(b.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                      b.onDuty
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : subtleSurface
                    }`}
                  >
                    {b.onDuty ? 'En Guardia' : 'Franco'}
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddBrigadeMember} className={`p-3.5 rounded-lg border space-y-2 text-xs ${subtleSurface}`}>
              <p className="font-semibold">Incorporar Brigadista</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={brgName}
                  onChange={(e) => setBrgName(e.target.value)}
                  placeholder="Nombre y Apellido"
                  className={`px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                />
                <input
                  type="text"
                  value={brgRole}
                  onChange={(e) => setBrgRole(e.target.value)}
                  placeholder="Rol (ej. Líder RCP)"
                  className={`px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                />
                <input
                  type="text"
                  value={brgExt}
                  onChange={(e) => setBrgExt(e.target.value)}
                  placeholder="Interno / Teléfono"
                  className={`px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                />
                <input
                  type="text"
                  value={brgSector}
                  onChange={(e) => setBrgSector(e.target.value)}
                  placeholder="Sector asignado"
                  className={`px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                + Agregar a la Brigada
              </button>
            </form>
          </div>

          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-6 p-5 space-y-4 ${cardSurface}`}>
            <div>
              <h3 className="text-base font-bold">Puntos de Encuentro, DEA y Cortacircuitos</h3>
              <p className={`text-xs ${mutedText}`}>
                Mapa operativo de ubicaciones críticas para evacuación y corte de suministros.
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/10 border border-slate-200 dark:border-white/10 rounded-lg text-xs">
              {store.safetyPoints.map((pt) => (
                <div key={pt.id} className="p-3 flex items-start justify-between gap-3">
                  <div>
                    <div className={`text-[11px] ${mutedText}`}>
                      <span>{pt.kind}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{pt.location}</span>
                    </div>
                    <p className="font-semibold mt-0.5">{pt.name}</p>
                    <p className={`mt-0.5 ${mutedText}`}>{pt.details}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleSafetyPointStatus(pt.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 cursor-pointer ${
                      pt.status === 'Operativo'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {pt.status}
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddSafetyPoint} className={`p-3.5 rounded-lg border space-y-2 text-xs ${subtleSurface}`}>
              <p className="font-semibold">Agregar Punto Crítico / Salida / DEA</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={spName}
                  onChange={(e) => setSpName(e.target.value)}
                  placeholder="Nombre del punto"
                  className={`px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                />
                <select
                  value={spKind}
                  onChange={(e) => setSpKind(e.target.value as SafetyPoint['kind'])}
                  className={`px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                >
                  <option value="Punto de Encuentro">Punto de Encuentro</option>
                  <option value="DEA / Desfibrilador">DEA / Desfibrilador</option>
                  <option value="Corte Energía / Gas">Corte Energía / Gas</option>
                  <option value="Enfermería">Enfermería</option>
                </select>
                <input
                  type="text"
                  required
                  value={spLoc}
                  onChange={(e) => setSpLoc(e.target.value)}
                  placeholder="Ubicación física"
                  className={`px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                />
                <input
                  type="text"
                  value={spDetails}
                  onChange={(e) => setSpDetails(e.target.value)}
                  placeholder="Instrucción operativa"
                  className={`px-3 py-1.5 rounded-lg border ${subtleSurface}`}
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                + Agregar Punto
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: BITÁCORA DE INCIDENTES & PIR */}
      {activeTab === 'incidentes' && (
        <div className="space-y-4">
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cardSurface}`}>
            <div className="relative flex-1 max-w-md">
              <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={incSearch}
                onChange={(e) => setIncSearch(e.target.value)}
                placeholder="Buscar por tipo, lugar, afectado o resumen..."
                className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs ${subtleSurface}`}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowIncidentModal(true)}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Registrar Incidente / Casi-Accidente</span>
            </button>
          </div>

          {emergencyHistory.length > 0 && (
            <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-4 space-y-2.5 ${cardSurface}`}>
              <h3 className="text-sm font-bold">Historial de Alertas Globales SOS Sincronizadas</h3>
              <div className="divide-y divide-slate-200 dark:divide-white/10 text-xs">
                {emergencyHistory.map((ev) => (
                  <div key={ev.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">
                        {ev.type} — {ev.location}
                      </p>
                      <p className={mutedText}>
                        Emitió: {ev.emitterName} · {ev.title}
                      </p>
                      <MediaAttachmentGallery entityId={ev.id} compact />
                    </div>
                    <span className="font-mono tabular-nums font-medium">{ev.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`overflow-hidden ${cardSurface}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className={`border-b border-slate-200 dark:border-white/10 ${subtleSurface}`}>
                    <th className="py-3 px-4 font-semibold">Fecha/Hora</th>
                    <th className="py-3 px-4 font-semibold">Categoría & Severidad</th>
                    <th className="py-3 px-4 font-semibold">Ubicación & Afectado</th>
                    <th className="py-3 px-4 font-semibold">Resumen y Acción Tomada</th>
                    <th className="py-3 px-4 font-semibold">Estado</th>
                    <th className="py-3 px-4 font-semibold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                  {filteredIncidents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={`py-8 text-center ${mutedText}`}>
                        No hay incidentes registrados con el filtro actual.
                      </td>
                    </tr>
                  ) : (
                    filteredIncidents.map((inc) => (
                      <tr key={inc.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                          {inc.createdAt}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold">{inc.kind}</p>
                          <p
                            className={`text-[11px] font-medium ${
                              inc.severity === 'Crítica' || inc.severity === 'Alta'
                                ? 'text-red-500'
                                : inc.severity === 'Moderada'
                                ? 'text-amber-500'
                                : mutedText
                            }`}
                          >
                            Severidad {inc.severity}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium">{inc.location}</p>
                          <p className={`text-[11px] ${mutedText}`}>{inc.affectedPerson}</p>
                        </td>
                        <td className="py-3 px-4 max-w-md space-y-1">
                          <p>{inc.summary}</p>
                          <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                            Acción: {inc.actionTaken}
                          </p>
                          <MediaAttachmentGallery entityId={inc.id} compact />
                        </td>
                        <td className="py-3 px-4 font-medium whitespace-nowrap">
                          <span
                            className={
                              inc.status === 'Cerrado'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : inc.status === 'En Seguimiento'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-red-500'
                            }
                          >
                            {inc.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {inc.status !== 'Cerrado' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateIncidentStatus(inc.id, 'Cerrado')}
                                className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-medium cursor-pointer"
                              >
                                Cerrar PIR
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setStore((prev) => ({
                                  ...prev,
                                  incidents: prev.incidents.filter((x) => x.id !== inc.id),
                                }))
                              }
                              className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: INSPECCIÓN DEA, MATAFUEGOS & BOTIQUINES */}
      {activeTab === 'inspecciones' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold">
                Auditoría de DEA, Matafuegos, Botiquines y Camillas
              </h3>
              <p className={`text-xs ${mutedText}`}>
                Verificá vencimientos, registrá inspecciones del día y emití alertas de reposición.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowEquipForm((v) => !v)}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Equipo de Seguridad</span>
            </button>
          </div>

          {showEquipForm && (
            <form
              onSubmit={handleAddEquipment}
              style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
              className={`p-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs ${cardSurface}`}
            >
              <input
                type="text"
                value={eqCode}
                onChange={(e) => setEqCode(e.target.value)}
                placeholder="Código (SEG-...)"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border font-mono ${subtleSurface}`}
              />
              <input
                type="text"
                required
                value={eqName}
                onChange={(e) => setEqName(e.target.value)}
                placeholder="Equipo o insumo crítico"
                className={`sm:col-span-4 px-3 py-2 rounded-lg border ${subtleSurface}`}
              />
              <input
                type="text"
                value={eqLoc}
                onChange={(e) => setEqLoc(e.target.value)}
                placeholder="Ubicación"
                className={`sm:col-span-2 px-3 py-2 rounded-lg border ${subtleSurface}`}
              />
              <input
                type="date"
                value={eqExpiry}
                onChange={(e) => setEqExpiry(e.target.value)}
                className={`sm:col-span-2 px-2.5 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
              />
              <button
                type="submit"
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Guardar
              </button>
              <div className="sm:col-span-12">
                <MediaAttachmentUploader
                  compact
                  isDark={isDark}
                  label="Foto, Video o GIF del equipo o precinto"
                  attachments={eqMedia}
                  onChange={setEqMedia}
                />
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {store.equipment.map((eq) => (
              <div
                key={eq.id}
                style={{
                  '--neon-accent':
                    eq.status === 'Vigente'
                      ? '#2E8B6D'
                      : eq.status === 'Fuera de Servicio'
                      ? '#C83246'
                      : '#C68A32',
                } as React.CSSProperties}
                className={`p-4 space-y-3 text-xs ${cardSurface}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className={`flex items-center gap-2 ${mutedText}`}>
                      <span className="font-mono tabular-nums font-semibold">{eq.assetCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{eq.location}</span>
                    </div>
                    <h4 className="text-sm font-bold mt-1">{eq.name}</h4>
                  </div>
                  <select
                    value={eq.status}
                    onChange={(e) =>
                      handleUpdateEquipmentStatus(eq, e.target.value as SafetyEquipmentItem['status'])
                    }
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${subtleSurface}`}
                  >
                    <option value="Vigente">Vigente</option>
                    <option value="Reponer / Vence Pronto">Reponer / Vence Pronto</option>
                    <option value="Fuera de Servicio">Fuera de Servicio</option>
                  </select>
                </div>

                <p className={mutedText}>{eq.notes}</p>
                <MediaAttachmentGallery entityId={eq.id} compact />

                <div className="pt-2.5 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className={`font-mono tabular-nums ${mutedText}`}>
                    Vence: {eq.expiryDateISO} · Últ. chequeo: {eq.lastCheckedISO}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInspectEquipmentToday(eq)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verificar Hoy</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SIMULACROS & CRONÓMETRO */}
      {activeTab === 'simulacros' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`lg:col-span-6 p-5 space-y-4 ${cardSurface}`}>
            <div>
              <h3 className="text-base font-bold">Cronómetro Oficial de Simulacro y Evacuación</h3>
              <p className={`text-xs mt-0.5 ${mutedText}`}>
                Medí el tiempo real de respuesta sin disparar la sirena pública ni alarmar al público.
              </p>
            </div>

            <div className={`p-6 rounded-xl border text-center space-y-4 ${subtleSurface}`}>
              <p className="text-5xl font-bold font-mono tabular-nums tracking-tight">
                {formatDrillDuration(drillSeconds)}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {!drillRunning ? (
                  <button
                    type="button"
                    onClick={() => setDrillRunning(true)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{drillSeconds > 0 ? 'Reanudar' : 'Iniciar Simulacro'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDrillRunning(false)}
                    className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Pausar Cronómetro</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDrillRunning(false);
                    setDrillSeconds(0);
                  }}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${subtleSurface}`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reiniciar</span>
                </button>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Escenario Evaluado</label>
                  <select
                    value={drillType}
                    onChange={(e) => setDrillType(e.target.value as EmergencyType)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {EMERGENCY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Personas Evacuadas</label>
                  <input
                    type="number"
                    min={1}
                    value={drillEvacuatedCount}
                    onChange={(e) => setDrillEvacuatedCount(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums ${subtleSurface}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Sector / Áreas Participantes</label>
                <input
                  type="text"
                  value={drillSector}
                  onChange={(e) => setDrillSector(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>
                  Observaciones y oportunidades de mejora
                </label>
                <textarea
                  rows={2}
                  value={drillNotes}
                  onChange={(e) => setDrillNotes(e.target.value)}
                  placeholder="Ej. Puerta lateral despejada en 35s; reforzar señalética en vestuario visitante."
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <button
                type="button"
                onClick={handleSaveDrillReport}
                className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
              >
                Finalizar y Guardar Acta de Simulacro en PIR
              </button>
            </div>
          </div>

          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`lg:col-span-6 p-5 space-y-3 text-xs ${cardSurface}`}>
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-rose-500" />
              <h3 className="text-base font-bold">Guía Rápida PAS y Estándares de Evacuación</h3>
            </div>
            <div className={`p-3.5 rounded-lg border space-y-1.5 ${subtleSurface}`}>
              <p className="font-semibold">Regla de Oro PAS (Proteger · Avisar · Socorrer)</p>
              <p className={mutedText}>1. PROTEGER: Cortar riesgo eléctrico/tránsito y asegurar perímetro.</p>
              <p className={mutedText}>2. AVISAR: Activar SOS interno y llamar al 911 / 107 informando portón de ingreso.</p>
              <p className={mutedText}>3. SOCORRER: Aplicar protocolo oficial y acompañar hasta llegada de la unidad.</p>
            </div>
            <div className={`p-3.5 rounded-lg border space-y-1.5 ${subtleSurface}`}>
              <p className="font-semibold">Tiempos Objetivo Institucionales</p>
              <div className="flex justify-between">
                <span>Arribo DEA al punto del incidente</span>
                <span className="font-mono tabular-nums font-semibold">&le; 02:30 min</span>
              </div>
              <div className="flex justify-between">
                <span>Evacuación total de sala / vestuarios</span>
                <span className="font-mono tabular-nums font-semibold">&le; 03:00 min</span>
              </div>
              <div className="flex justify-between">
                <span>Conteo de presentes contra lista de Asistencia</span>
                <span className="font-mono tabular-nums font-semibold">&le; 04:30 min</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PANTALLA DE REPORTE DE EMERGENCIA ("Apretar Emergencia -> poner toda la info -> Transmitir y recibir pasos") */}
      {showSosWizardModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className={`w-full max-w-2xl rounded-2xl border-red-500/60 p-5 sm:p-6 space-y-4 my-auto ${modalCard}`}>
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-red-600 text-white shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Reportar Emergencia en Curso</h3>
                  <p className={`text-xs mt-0.5 ${mutedText}`}>
                    Cargá qué está pasando y los datos del paciente. Al transmitir, la alerta suena en todo el predio y recibís los pasos exactos a seguir.
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setShowSosWizardModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleTransmitFullEmergency(e)} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>Tipo de Emergencia</label>
                  <select
                    value={selectedType}
                    onChange={(e) => {
                      const nextType = e.target.value as EmergencyType;
                      setSelectedType(nextType);
                      setPatientCondition(getDefaultConditionForEmergencyType(nextType));
                    }}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {EMERGENCY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>Estado del Paciente</label>
                  <select
                    value={patientCondition}
                    onChange={(e) => setPatientCondition(e.target.value as PatientConditionState)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    {PATIENT_CONDITION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>
                    Paciente / Persona Afectada
                  </label>
                  {knownPeople.length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) setPatientName(e.target.value);
                      }}
                      className={`w-full px-3 py-1.5 rounded-lg border mb-1.5 ${subtleSurface}`}
                    >
                      <option value="">Elegir rápido del padrón de socios/plantel...</option>
                      {knownPeople.map((p) => (
                        <option key={p.id} value={`${p.name} (${p.category})`}>
                          {p.name} — {p.category}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Nombre completo o descripción (ej. Jugador #10 Sub-18)"
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                </div>

                <div className="space-y-1.5">
                  <div>
                    <label className={`block mb-1 font-semibold ${mutedText}`}>Ubicación Exacta</label>
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {EMERGENCY_QUICK_LOCATIONS.slice(0, 3).map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => setLocation(loc)}
                        className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${subtleSurface}`}
                      >
                        {loc.split('—')[0].trim()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>
                    Acceso Ambulancia / Portón
                  </label>
                  <input
                    type="text"
                    value={accessGate}
                    onChange={(e) => setAccessGate(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 font-semibold ${mutedText}`}>
                    Disponibilidad de DEA / Botiquín
                  </label>
                  <select
                    value={deaAvailable}
                    onChange={(e) =>
                      setDeaAvailable(
                        e.target.value as 'En el lugar' | 'En camino' | 'No disponible'
                      )
                    }
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    <option value="En camino">Lo traen de recepción</option>
                    <option value="En el lugar">Ya está junto al paciente</option>
                    <option value="No disponible">No requerido / No disponible</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={`block mb-1 font-semibold ${mutedText}`}>
                  ¿Qué está pasando? (Relato completo, síntomas, lesiones visibles, antecedentes)
                </label>
                <textarea
                  rows={3}
                  required
                  value={situationNarrative}
                  onChange={(e) => setSituationNarrative(e.target.value)}
                  placeholder="Ej. Cayó desplomado tras sprint, sin respuesta al llamado, posible golpe en cabeza o paro súbito..."
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Evidencia Multimedia de Escena (Foto, Video o GIF)"
                attachments={sosMedia}
                onChange={setSosMedia}
              />

              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 font-medium">
                {getEmergencyImmediateAction(selectedType, patientCondition)}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSosWizardModal(false)}
                  className={`px-4 py-2.5 rounded-xl border font-medium cursor-pointer ${subtleSurface}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>TRANSMITIR ALERTA Y VER PASOS A SEGUIR</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NEW NON-SOS INCIDENT */}
      {showIncidentModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-xl p-5 space-y-4 ${modalCard}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Registrar Incidente / Casi-Accidente (PIR)</h3>
              <button type="button" onClick={() => setShowIncidentModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateIncident} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Tipo de Registro</label>
                  <select
                    value={incKind}
                    onChange={(e) => setIncKind(e.target.value as IncidentLogEntry['kind'])}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    <option value="Incidente Médico Menor">Incidente Médico Menor</option>
                    <option value="Seguridad / Acceso">Seguridad / Acceso</option>
                    <option value="Riesgo Edilicio">Riesgo Edilicio</option>
                    <option value="Casi-Accidente">Casi-Accidente</option>
                    <option value="Simulacro">Simulacro</option>
                  </select>
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Severidad</label>
                  <select
                    value={incSeverity}
                    onChange={(e) => setIncSeverity(e.target.value as IncidentLogEntry['severity'])}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  >
                    <option value="Baja">Baja</option>
                    <option value="Moderada">Moderada</option>
                    <option value="Alta">Alta</option>
                    <option value="Crítica">Crítica</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Ubicación</label>
                  <input
                    type="text"
                    required
                    value={incLocation}
                    onChange={(e) => setIncLocation(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                </div>
                <div>
                  <label className={`block mb-1 font-medium ${mutedText}`}>Persona / Área afectada</label>
                  <input
                    type="text"
                    value={incAffected}
                    onChange={(e) => setIncAffected(e.target.value)}
                    placeholder="Nombre o sector"
                    className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Descripción del hecho</label>
                <textarea
                  rows={2}
                  required
                  value={incSummary}
                  onChange={(e) => setIncSummary(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 font-medium ${mutedText}`}>Acción inmediata / Derivación</label>
                <textarea
                  rows={2}
                  value={incAction}
                  onChange={(e) => setIncAction(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${subtleSurface}`}
                />
              </div>

              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Evidencia Multimedia del Incidente (Foto, Video o GIF)"
                attachments={incMedia}
                onChange={setIncMedia}
              />

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowIncidentModal(false)}
                  className={`px-4 py-2 rounded-lg border font-medium cursor-pointer ${subtleSurface}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                >
                  Guardar en Bitácora PIR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Stage14CapabilityWorkbench
        lockedCapabilityCodes={[
          'AX-14-031', 'AX-14-032', 'AX-14-033', 'AX-14-034', 'AX-14-035',
          'AX-14-036', 'AX-14-039', 'AX-14-040', 'AX-14-074', 'AX-14-079', 'AX-14-098',
        ]}
        showAuditMatrix={false}
        compactMode={true}
        title="Seguridad en Piscina, Vigilancia de Guardavidas, Rescate, Zona Profunda y Contingencias"
        subtitle="Rondas de visibilidad de fondo, apertura/cierre de natatorio, torpedo/DEA, incidentes confidenciales, supervisión reforzada y simulacros."
      />
      <Stage15CapabilityWorkbench
        lockedCapabilityCodes={['AX-15-024', 'AX-15-026', 'AX-15-028', 'AX-15-030', 'AX-15-077']}
        showAuditMatrix={false}
        compactMode={true}
        title="Seguridad en Combate, Protecciones, Partes de Incidente y Derivación Confidencial"
        subtitle="Control de protecciones obligatorias, supervisión en combate, cierre de práctica con revisión de seguridad y derivación reservada ante riesgo."
      />
      <Stage17CapabilityWorkbench
        lockedCapabilityCodes={['AX-17-036', 'AX-17-037', 'AX-17-038']}
        showAuditMatrix={false}
        compactMode={true}
        title="Suspensión por Parámetro Fuera de Rango, Incidentes de Cabina y Derivación ante Síntomas"
        subtitle="Bloqueo preventivo de equipos térmicos/crio, registro reservado de incidentes en spa y ruta de derivación profesional sin autodiagnóstico."
      />
      <Stage20CapabilityWorkbench
        defaultCategoryIds={['20.5']}
        lockedCapabilityCodes={[
          'AX-20-007', 'AX-20-041', 'AX-20-042', 'AX-20-043', 'AX-20-044',
          'AX-20-045', 'AX-20-046', 'AX-20-047', 'AX-20-048', 'AX-20-049', 'AX-20-050',
        ]}
        showAuditMatrix={false}
        compactMode={true}
        title="Seguridad de Campamento, Clima, Contactos de Emergencia, Extravío y Contingencias"
        subtitle="Evaluación previa de riesgo, checklist meteorológico, briefing, evacuación, botiquín verificado, protocolo de extravío y simulacros."
      />
    </div>
  );
};
