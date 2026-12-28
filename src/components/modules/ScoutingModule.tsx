import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Binoculars,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  GitCompare,
  Kanban,
  Lock,
  MapPin,
  Plus,
  Printer,
  QrCode,
  Search,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSportPro } from '../../context/SportProContext';
import {
  MediaAttachment,
  getEntityMedia,
  saveEntityMedia,
} from '../../lib/mediaUtils';
import {
  MediaAttachmentGallery,
  MediaAttachmentUploader,
} from '../MediaAttachmentUploader';
import {
  ProspectRecord,
  SCOUTING_PRIORITIES,
  SCOUTING_RECOMMENDATIONS,
  SCOUTING_STAGES,
  ScoutingAttributes,
  ScoutingPriority,
  ScoutingRecommendation,
  ScoutingReportEntry,
  ScoutingStage,
  ScoutingStoreState,
  TryoutEventRecord,
  buildSeedScoutingStore,
  computeOverallRating,
  exportScoutingCSV,
} from '../../lib/scoutingUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import {
  deleteSubmoduleRecordFromFirestore,
  findDuplicatePerson,
  isStaffRosterRole,
  pushSubmoduleRecordToFirestore,
  subscribeSubmoduleRecords,
  useCentralPersonasRegistry,
} from '../../lib/personasFirestore';

type ScoutingTab = 'prospectos' | 'pipeline' | 'pruebas' | 'comparador' | 'analitica';

export const ScoutingModule: React.FC = () => {
  const {
    user,
    effectiveRole,
    theme,
    activeInstitution,
    moduleItems,
    createModuleItem,
    addNotification,
    logAudit,
    openSmartQR,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isStaff = isStaffRosterRole(effectiveRole);
  const currentUserName = user?.displayName || 'Staff';
  const storageKey = `sportpro_scouting_v2_${activeInstitution.id}`;
  const registry = useCentralPersonasRegistry(
    activeInstitution.id,
    user,
    effectiveRole,
    moduleItems
  );

  const hydrateStore = (raw: string | null): ScoutingStoreState => {
    const seed = buildSeedScoutingStore(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<ScoutingStoreState>;
      if (parsed && Array.isArray(parsed.prospects)) {
        return {
          prospects: parsed.prospects,
          tryouts: Array.isArray(parsed.tryouts) ? parsed.tryouts : seed.tryouts,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<ScoutingStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedScoutingStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedScoutingStore(activeInstitution.id));
    }
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore storage errors
    }
  }, [storageKey, store]);

  useEffect(() => {
    return subscribeSubmoduleRecords(
      activeInstitution.id,
      'scouting_records',
      effectiveRole,
      (docs) => {
        setStore((prev) => {
          const prospects = [...prev.prospects];
          const tryouts = [...prev.tryouts];

          for (const d of docs) {
            if (d.recordType === 'prospect') {
              const p = d.payload as unknown as ProspectRecord;
              if (!p?.id || !p?.fullName) continue;
              const idx = prospects.findIndex((x) => x.id === p.id);
              if (idx >= 0) prospects[idx] = { ...prospects[idx], ...p };
              else prospects.unshift(p);
            } else if (d.recordType === 'tryout') {
              const tr = d.payload as unknown as TryoutEventRecord;
              if (!tr?.id || !tr?.title) continue;
              const idx = tryouts.findIndex((x) => x.id === tr.id);
              if (idx >= 0) tryouts[idx] = { ...tryouts[idx], ...tr };
              else tryouts.unshift(tr);
            }
          }
          return { prospects, tryouts };
        });
      }
    );
  }, [activeInstitution.id, effectiveRole]);

  const syncProspectToFirestore = (p: ProspectRecord, personId?: string) => {
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'scouting_records', {
      id: p.id,
      personId,
      recordType: 'prospect',
      title: `${p.fullName} · ${p.primaryPosition}`,
      status: p.stage,
      payload: p as unknown as Record<string, unknown>,
    });
  };

  const syncTryoutToFirestore = (tr: TryoutEventRecord) => {
    void pushSubmoduleRecordToFirestore(activeInstitution.id, 'scouting_records', {
      id: tr.id,
      recordType: 'tryout',
      title: tr.title,
      status: tr.status,
      payload: tr as unknown as Record<string, unknown>,
    });
  };

  const [mediaRevision, setMediaRevision] = useState(0);
  useEffect(() => {
    const handler = () => setMediaRevision((r) => r + 1);
    window.addEventListener('sportpro-media-updated', handler);
    return () => window.removeEventListener('sportpro-media-updated', handler);
  }, []);

  const [activeTab, setActiveTab] = useState<ScoutingTab>('prospectos');
  const [toastMsg, setToastMsg] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'Todas' | ScoutingStage>('Todas');
  const [priorityFilter, setPriorityFilter] = useState<'Todas' | ScoutingPriority>('Todas');
  const [selectedProspectId, setSelectedProspectId] = useState<string>(
    () => store.prospects[0]?.id || ''
  );

  useEffect(() => {
    if (
      store.prospects.length > 0 &&
      !store.prospects.some((p) => p.id === selectedProspectId)
    ) {
      setSelectedProspectId(store.prospects[0].id);
    }
  }, [store.prospects, selectedProspectId]);

  const selectedProspect = useMemo(
    () => store.prospects.find((p) => p.id === selectedProspectId) || null,
    [store.prospects, selectedProspectId]
  );

  // Comparador 1v1 selectors
  const [compareAId, setCompareAId] = useState<string>(() => store.prospects[0]?.id || '');
  const [compareBId, setCompareBId] = useState<string>(
    () => store.prospects[1]?.id || store.prospects[0]?.id || ''
  );

  // New Report Composer inside Prospect Dossier
  const [repContext, setRepContext] = useState('');
  const [repMinutes, setRepMinutes] = useState(70);
  const [repRating, setRepRating] = useState(8.2);
  const [repStrengths, setRepStrengths] = useState('');
  const [repImprove, setRepImprove] = useState('');
  const [repRec, setRepRec] = useState<ScoutingRecommendation>('Seguir Monitoreando');
  const [repMedia, setRepMedia] = useState<MediaAttachment[]>([]);

  // Tryout Event Composer
  const [tryTitle, setTryTitle] = useState('');
  const [tryDate, setTryDate] = useState(new Date().toISOString().slice(0, 10));
  const [tryTime, setTryTime] = useState('09:30 - 12:30');
  const [tryVenue, setTryVenue] = useState('Cancha Auxiliar 1 · Sede Central');
  const [tryYears, setTryYears] = useState('2008 – 2010');
  const [tryNotes, setTryNotes] = useState('');
  const [tryMedia, setTryMedia] = useState<MediaAttachment[]>([]);

  // Prospect Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [prName, setPrName] = useState('');
  const [prDni, setPrDni] = useState('');
  const [prYear, setPrYear] = useState(2008);
  const [prCity, setPrCity] = useState('');
  const [prOriginClub, setPrOriginClub] = useState('');
  const [prDiscipline, setPrDiscipline] = useState('Fútbol Masculino');
  const [prPosition, setPrPosition] = useState('');
  const [prProfile, setPrProfile] = useState<ProspectRecord['dominantProfile']>('Derecho');
  const [prHeight, setPrHeight] = useState(175);
  const [prWeight, setPrWeight] = useState(68);
  const [prTargetCat, setPrTargetCat] = useState('Fútbol Juvenil Sub-18');
  const [prStage, setPrStage] = useState<ScoutingStage>('En Seguimiento');
  const [prPriority, setPrPriority] = useState<ScoutingPriority>('Alto Potencial');
  const [prTutor, setPrTutor] = useState('');
  const [prAttrs, setPrAttrs] = useState<ScoutingAttributes>({
    tecnica: 8,
    tactica: 7.5,
    fisico: 7.5,
    velocidad: 8,
    mentalidad: 8,
    potencial: 8.5,
  });
  const [prMedia, setPrMedia] = useState<MediaAttachment[]>([]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3600);
  };

  const filteredProspects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.prospects.filter((p) => {
      if (stageFilter !== 'Todas' && p.stage !== stageFilter) return false;
      if (priorityFilter !== 'Todas' && p.priority !== priorityFilter) return false;
      if (!q) return true;
      const hay = `${p.fullName} ${p.code} ${p.primaryPosition} ${p.currentClub} ${p.cityOrOrigin} ${p.targetCategory} ${p.birthYear}`.toLowerCase();
      return hay.includes(q);
    });
  }, [store.prospects, searchQuery, stageFilter, priorityFilter]);

  const selectedProspectMedia = useMemo(() => {
    void mediaRevision;
    return selectedProspect ? getEntityMedia(selectedProspect.id) : [];
  }, [selectedProspect, mediaRevision]);

  const kpis = useMemo(() => {
    const total = store.prospects.length;
    const readyToSign = store.prospects.filter(
      (p) => p.stage === 'Aprobado / Fichar' || p.priority === 'Prioritario A+'
    ).length;
    const totalReports = store.prospects.reduce((acc, p) => acc + p.reports.length, 0);
    const openTryouts = store.tryouts.filter((t) => t.status !== 'Finalizada').length;
    return { total, readyToSign, totalReports, openTryouts };
  }, [store.prospects, store.tryouts]);

  // Radar Data for selected prospect
  const selectedRadarData = useMemo(() => {
    if (!selectedProspect) return [];
    const a = selectedProspect.attributes;
    return [
      { axis: 'Técnica', valor: a.tecnica },
      { axis: 'Táctica', valor: a.tactica },
      { axis: 'Físico', valor: a.fisico },
      { axis: 'Velocidad', valor: a.velocidad },
      { axis: 'Mentalidad', valor: a.mentalidad },
      { axis: 'Potencial', valor: a.potencial },
    ];
  }, [selectedProspect]);

  // Comparador Radar Data
  const prospectA = useMemo(
    () => store.prospects.find((p) => p.id === compareAId) || store.prospects[0] || null,
    [store.prospects, compareAId]
  );
  const prospectB = useMemo(
    () => store.prospects.find((p) => p.id === compareBId) || store.prospects[1] || store.prospects[0] || null,
    [store.prospects, compareBId]
  );

  const comparadorRadarData = useMemo(() => {
    if (!prospectA || !prospectB) return [];
    const axes: Array<{ key: keyof ScoutingAttributes; label: string }> = [
      { key: 'tecnica', label: 'Técnica' },
      { key: 'tactica', label: 'Táctica' },
      { key: 'fisico', label: 'Físico' },
      { key: 'velocidad', label: 'Velocidad' },
      { key: 'mentalidad', label: 'Mentalidad' },
      { key: 'potencial', label: 'Potencial' },
    ];
    return axes.map((ax) => ({
      axis: ax.label,
      A: prospectA.attributes[ax.key],
      B: prospectB.attributes[ax.key],
    }));
  }, [prospectA, prospectB]);

  // Analytics Charts
  const stageChartData = useMemo(() => {
    return SCOUTING_STAGES.map((st) => ({
      name: st.split(' / ')[0],
      prospectos: store.prospects.filter((p) => p.stage === st).length,
    }));
  }, [store.prospects]);

  const attrAvgChartData = useMemo(() => {
    const count = Math.max(1, store.prospects.length);
    const sum = store.prospects.reduce(
      (acc, p) => ({
        tecnica: acc.tecnica + p.attributes.tecnica,
        tactica: acc.tactica + p.attributes.tactica,
        fisico: acc.fisico + p.attributes.fisico,
        velocidad: acc.velocidad + p.attributes.velocidad,
        mentalidad: acc.mentalidad + p.attributes.mentalidad,
        potencial: acc.potencial + p.attributes.potencial,
      }),
      { tecnica: 0, tactica: 0, fisico: 0, velocidad: 0, mentalidad: 0, potencial: 0 }
    );
    return [
      { axis: 'Técnica', promedio: Number((sum.tecnica / count).toFixed(1)) },
      { axis: 'Táctica', promedio: Number((sum.tactica / count).toFixed(1)) },
      { axis: 'Físico', promedio: Number((sum.fisico / count).toFixed(1)) },
      { axis: 'Velocidad', promedio: Number((sum.velocidad / count).toFixed(1)) },
      { axis: 'Mentalidad', promedio: Number((sum.mentalidad / count).toFixed(1)) },
      { axis: 'Potencial', promedio: Number((sum.potencial / count).toFixed(1)) },
    ];
  }, [store.prospects]);

  // Modal Create / Edit Handlers
  const openCreateModal = () => {
    setEditingId(null);
    setPrName('');
    setPrDni('');
    setPrYear(2008);
    setPrCity('');
    setPrOriginClub('');
    setPrDiscipline('Fútbol Masculino');
    setPrPosition('');
    setPrProfile('Derecho');
    setPrHeight(175);
    setPrWeight(68);
    setPrTargetCat('Fútbol Juvenil Sub-18');
    setPrStage('En Seguimiento');
    setPrPriority('Alto Potencial');
    setPrTutor('');
    setPrAttrs({
      tecnica: 8,
      tactica: 7.5,
      fisico: 7.5,
      velocidad: 8,
      mentalidad: 8,
      potencial: 8.5,
    });
    setPrMedia([]);
    setModalOpen(true);
  };

  const openEditModal = (p: ProspectRecord) => {
    setEditingId(p.id);
    setPrName(p.fullName);
    setPrDni(p.dni);
    setPrYear(p.birthYear);
    setPrCity(p.cityOrOrigin);
    setPrOriginClub(p.currentClub);
    setPrDiscipline(p.discipline);
    setPrPosition(p.primaryPosition);
    setPrProfile(p.dominantProfile);
    setPrHeight(p.heightCm);
    setPrWeight(p.weightKg);
    setPrTargetCat(p.targetCategory);
    setPrStage(p.stage);
    setPrPriority(p.priority);
    setPrTutor(p.tutorContact);
    setPrAttrs(p.attributes);
    setPrMedia(getEntityMedia(p.id));
    setModalOpen(true);
  };

  const handleSaveProspect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prName.trim()) return;

    const existingDup = findDuplicatePerson(registry.persons, registry.dossiers, {
      dni: prDni.trim(),
      fullName: prName.trim(),
      categoryName: prTargetCat.trim(),
    });

    if (editingId) {
      const existing = store.prospects.find((p) => p.id === editingId);
      const updatedProspect: ProspectRecord | null = existing
        ? {
            ...existing,
            fullName: prName.trim(),
            dni: prDni.trim() || 'S/D',
            birthYear: Number(prYear) || 2008,
            cityOrOrigin: prCity.trim(),
            currentClub: prOriginClub.trim(),
            discipline: prDiscipline.trim(),
            primaryPosition: prPosition.trim() || 'Polifuncional',
            dominantProfile: prProfile,
            heightCm: Number(prHeight) || 175,
            weightKg: Number(prWeight) || 68,
            targetCategory: prTargetCat.trim(),
            stage: prStage,
            priority: prPriority,
            tutorContact: prTutor.trim(),
            attributes: prAttrs,
            updatedAtISO: new Date().toISOString(),
          }
        : null;

      setStore((prev) => ({
        ...prev,
        prospects: prev.prospects.map((p) =>
          p.id === editingId && updatedProspect ? updatedProspect : p
        ),
      }));
      if (updatedProspect) {
        syncProspectToFirestore(updatedProspect, existingDup?.person.id);
      }
      if (prMedia.length > 0) {
        saveEntityMedia(editingId, prMedia);
        setMediaRevision((r) => r + 1);
      }
      logAudit('Edición Prospecto Scouting', 'scouting', `Actualizado: ${prName.trim()}`);
      showToast(`Ficha de scouting de ${prName.trim()} actualizada.`);
      setModalOpen(false);
      return;
    }

    const newId = `pros_${Date.now()}`;
    const code = `SCT-${String(store.prospects.length + 1).padStart(3, '0')}`;
    const newProspect: ProspectRecord = {
      id: newId,
      code,
      fullName: prName.trim(),
      dni: prDni.trim() || 'S/D',
      birthYear: Number(prYear) || 2008,
      cityOrOrigin: prCity.trim() || 'Localidad a confirmar',
      currentClub: prOriginClub.trim() || 'Libre / Liga Regional',
      discipline: prDiscipline.trim(),
      primaryPosition: prPosition.trim() || 'Deportista en Evaluación',
      secondaryPosition: '',
      dominantProfile: prProfile,
      heightCm: Number(prHeight) || 175,
      weightKg: Number(prWeight) || 68,
      targetCategory: prTargetCat.trim() || 'Juveniles',
      scoutAssigned: currentUserName,
      stage: prStage,
      priority: prPriority,
      medicalClearance: 'Pendiente',
      tutorContact: prTutor.trim() || 'A confirmar',
      attributes: prAttrs,
      reports: [],
      createdAtISO: new Date().toISOString(),
      updatedAtISO: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      prospects: [newProspect, ...prev.prospects],
    }));
    setSelectedProspectId(newId);
    syncProspectToFirestore(newProspect, existingDup?.person.id);

    if (prMedia.length > 0) {
      saveEntityMedia(newId, prMedia);
      setMediaRevision((r) => r + 1);
    }

    logAudit('Alta Prospecto Scouting', 'scouting', `Prospecto registrado: ${newProspect.fullName}`);
    showToast(
      existingDup
        ? `${newProspect.fullName} guardado en Scouting (vinculable al legajo ${existingDup.person.legajoCode}).`
        : `${newProspect.fullName} incorporado a la base de Scouting.`
    );
    setModalOpen(false);
  };

  // Add Observation Report + Multimedia
  const handleAddReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProspect || !repContext.trim()) return;

    const repId = `rep_${Date.now()}`;
    const newRep: ScoutingReportEntry = {
      id: repId,
      dateISO: new Date().toISOString().slice(0, 10),
      contextMatch: repContext.trim(),
      minutesObserved: Number(repMinutes) || 60,
      rating: Number(repRating) || 8,
      strengths: repStrengths.trim() || 'Buen desempeño general en la observación.',
      areasToImprove: repImprove.trim() || 'Continuar evaluación táctica.',
      recommendation: repRec,
      scoutName: currentUserName,
    };

    const updatedProspect: ProspectRecord = {
      ...selectedProspect,
      reports: [newRep, ...selectedProspect.reports],
      updatedAtISO: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) =>
        p.id === selectedProspect.id ? updatedProspect : p
      ),
    }));
    syncProspectToFirestore(updatedProspect);

    if (repMedia.length > 0) {
      const merged = [...selectedProspectMedia, ...repMedia];
      saveEntityMedia(selectedProspect.id, merged);
      saveEntityMedia(repId, repMedia);
      setMediaRevision((r) => r + 1);
    }

    setRepContext('');
    setRepStrengths('');
    setRepImprove('');
    setRepMedia([]);
    showToast(`Informe de visoría registrado para ${selectedProspect.fullName}.`);
  };

  // Promote Prospect directly into Personas / Plantel (Central Registry deduplicated)
  const handlePromoteToRoster = async (p: ProspectRecord) => {
    const overall = computeOverallRating(p.attributes);
    const dup = findDuplicatePerson(registry.persons, registry.dossiers, {
      dni: p.dni,
      fullName: p.fullName,
      categoryName: p.targetCategory,
    });

    const centralRes = await registry.upsertCentralPerson({
      personId: dup?.person.id,
      fullName: p.fullName,
      profileKind: 'Deportista',
      roleTag: 'Atleta/Deportista',
      primaryDiscipline: p.discipline,
      categoryName: p.targetCategory || 'Juveniles',
      positionOrSpecialty: p.primaryPosition,
      status: 'Habilitado',
      dni: p.dni,
      birthDateISO: `${p.birthYear}-05-15`,
      phone: p.tutorContact,
      email: '',
      medicalNotes: `Promovido desde Scouting (${p.code}) · Club origen: ${p.currentClub} · Rating ${overall}/10`,
      allowUpdateExisting: true,
    });

    if (centralRes.status === 'created') {
      await createModuleItem({
        moduleId: 'personas',
        areaId: 'area_personas',
        title: `${p.fullName} — ${p.primaryPosition}`,
        subtitle: `DNI ${p.dni} · Proveniente de Scouting (${p.code}) · Cat. ${p.birthYear}`,
        category: p.targetCategory || 'Plantel Incorporado',
        status: 'Habilitado',
        metricValue: `Scouting ${overall}/10`,
        mediaAttachments: getEntityMedia(p.id),
      });
    }

    const promotedProspect: ProspectRecord = {
      ...p,
      stage: 'Aprobado / Fichar',
      promotedToRoster: true,
      updatedAtISO: new Date().toISOString(),
    };

    setStore((prev) => ({
      ...prev,
      prospects: prev.prospects.map((x) => (x.id === p.id ? promotedProspect : x)),
    }));
    syncProspectToFirestore(promotedProspect, centralRes.person.id);

    addNotification({
      title: `Fichaje desde Scouting: ${p.fullName}`,
      body: `Incorporado al Padrón Central (${centralRes.person.legajoCode}) en "${p.targetCategory}" (Rating ${overall}/10).`,
      level: 'info',
      category: 'Sistema',
      moduleId: 'personas',
      source: 'Scouting y Captación',
    });

    showToast(
      centralRes.status === 'updated'
        ? `${p.fullName} actualizado y vinculado al legajo ${centralRes.person.legajoCode}.`
        : `${p.fullName} incorporado oficialmente al Padrón Central de Personas.`
    );
  };

  // Stage transition helper
  const handleStageChange = (prospectId: string, nextStage: ScoutingStage) => {
    const existing = store.prospects.find((p) => p.id === prospectId);
    const updated = existing
      ? { ...existing, stage: nextStage, updatedAtISO: new Date().toISOString() }
      : null;
    setStore((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) =>
        p.id === prospectId && updated ? updated : p
      ),
    }));
    if (updated) syncProspectToFirestore(updated);
    showToast(`Etapa actualizada a "${nextStage}".`);
  };

  // Create Tryout Event
  const handleCreateTryout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tryTitle.trim()) return;
    const tryId = `try_${Date.now()}`;
    const newTry: TryoutEventRecord = {
      id: tryId,
      title: tryTitle.trim(),
      dateISO: tryDate,
      timeRange: tryTime.trim(),
      venue: tryVenue.trim(),
      targetYears: tryYears.trim(),
      leadScout: currentUserName,
      status: 'Abierta',
      prospectIds: [],
      notes: tryNotes.trim(),
      createdAtISO: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      tryouts: [newTry, ...prev.tryouts],
    }));
    syncTryoutToFirestore(newTry);
    if (tryMedia.length > 0) {
      saveEntityMedia(tryId, tryMedia);
      setMediaRevision((r) => r + 1);
    }
    addNotification({
      title: `Nueva Jornada de Captación: ${newTry.title}`,
      body: `${newTry.dateISO} ${newTry.timeRange} · ${newTry.venue}`,
      level: 'info',
      category: 'Sistema',
      moduleId: 'scouting',
      source: 'Scouting y Captación',
    });
    setTryTitle('');
    setTryNotes('');
    setTryMedia([]);
    showToast('Jornada de prueba creada y notificada.');
  };

  // Surface tokens
  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const subSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100'
    : 'bg-slate-50/90 border-slate-200/90 text-slate-900';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-rose-500';

  const stageTone = (st: ScoutingStage) => {
    if (st === 'Aprobado / Fichar') return 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10';
    if (st === 'Citado a Prueba') return 'text-sky-500 border-sky-500/30 bg-sky-500/10';
    if (st === 'En Seguimiento') return 'text-amber-500 border-amber-500/30 bg-amber-500/10';
    if (st === 'Descartado') return 'text-rose-500 border-rose-500/30 bg-rose-500/10';
    return 'text-slate-400 border-slate-400/30 bg-slate-500/10';
  };

  if (!isStaff) {
    return (
      <div className="space-y-5">
        <CrimsonSectionBanner
          title="Scouting, Visorías & Captación"
          subtitle={`04. PERSONAS Y PLANTEL · ${activeInstitution.crestInitials} · Acceso protegido`}
          icon={<Binoculars className="w-5 h-5" />}
          helpId="scouting"
        />
        <div
          className={`p-8 rounded-2xl text-center space-y-3 ${cardSurface}`}
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
        >
          <Lock className="w-8 h-8 text-rose-500 mx-auto" />
          <h3 className="text-base font-display font-bold">
            Acceso Restringido · Staff Técnico y Dirección
          </h3>
          <p className={`text-xs max-w-md mx-auto ${mutedText}`}>
            La base de prospectos, informes de visoría y contactos de menores en prueba de{' '}
            {activeInstitution.name} solo es accesible para Cuerpo Técnico y Administración.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <CrimsonSectionBanner
        title="Scouting, Visorías & Captación"
        subtitle={`04. PERSONAS Y PLANTEL · ${activeInstitution.crestInitials} · Radar 6 ejes, pipeline, comparador 1v1 y alta directa`}
        icon={<Binoculars className="w-5 h-5" />}
        helpId="scouting"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportScoutingCSV(store.prospects, activeInstitution.name)}
                className="px-3 py-2 rounded-xl border border-white/20 bg-black/30 text-white hover:bg-black/50 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="scouting.btn_csv" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-xl border border-white/20 bg-black/30 text-white hover:bg-black/50 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir Dossier</span>
              </button>
              <HelpInfoButton helpId="scouting.btn_imprimir" size="xs" />
            </div>

            <BulkImportButton moduleId="scouting" variant="banner" />
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2 rounded-xl bg-black/45 border border-white/25 hover:bg-black/65 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                <span>Nuevo Prospecto</span>
              </button>
              <HelpInfoButton helpId="scouting.btn_nuevo" size="xs" />
            </div>
          </div>
        }
      />

      {toastMsg && (
        <div className="px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 text-xs font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <NeonKpiCard
          label="Prospectos en Base"
          value={kpis.total}
          secondaryValue="Seguimiento activo"
          subtitle="Talentos observados en visorías"
          accentColor="#C83246"
          visualKey="scouting talento"
          indexSeed={0}
          helpId="scouting.kpi_prospectos"
          icon={<Binoculars className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Prioridad A+ / Fichar"
          value={kpis.readyToSign}
          secondaryValue="Alto potencial"
          subtitle="Recomendados para incorporación"
          accentColor="#2E8B6D"
          visualKey="fichaje trofeo"
          indexSeed={1}
          helpId="scouting.kpi_prioridad"
          icon={<Star className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Informes de Visoría"
          value={kpis.totalReports}
          secondaryValue="Partidos & Pruebas"
          subtitle="Reportes técnicos cargados"
          accentColor="#3B7DDD"
          visualKey="analisis"
          indexSeed={2}
          helpId="scouting.kpi_informes"
          icon={<ClipboardCheck className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Jornadas de Pruebas"
          value={kpis.openTryouts}
          secondaryValue="Abiertas / Activas"
          subtitle="Convocatorias y captación"
          accentColor="#C96846"
          visualKey="entrenamiento campo"
          indexSeed={3}
          helpId="scouting.kpi_pruebas"
          icon={<Users className="w-4 h-4" />}
        />
      </div>

      {/* Tabs */}
      <div className={`p-2 flex flex-wrap items-center gap-1.5 ${cardSurface}`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
        {[
          { id: 'prospectos', label: 'Base & Radar 360°', icon: Users },
          { id: 'pipeline', label: 'Pipeline Captación', icon: Kanban },
          { id: 'pruebas', label: 'Jornadas de Pruebas', icon: ClipboardCheck },
          { id: 'comparador', label: 'Comparador 1v1', icon: GitCompare },
          { id: 'analitica', label: 'Analítica Captación', icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <div key={t.id} className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setActiveTab(t.id as ScoutingTab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-rose-600 text-white font-semibold'
                    : `${mutedText} hover:text-slate-900 dark:hover:text-white`
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
              <HelpInfoButton helpId={`scouting.tab_${t.id}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: BASE DE PROSPECTOS & RADAR */}
      {activeTab === 'prospectos' && (
        <div className="space-y-4">
          <div className={`p-3.5 grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs ${cardSurface}`}>
            <div className="md:col-span-6 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar prospecto, posición, club origen, categoría o año..."
                className={`w-full pl-8 pr-3 py-2 rounded-lg border text-xs ${inputSurface}`}
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value as typeof stageFilter)}
                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputSurface}`}
              >
                <option value="Todas">Todas las etapas</option>
                {SCOUTING_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
                className={`w-full px-3 py-2 rounded-lg border text-xs ${inputSurface}`}
              >
                <option value="Todas">Todas las prioridades</option>
                {SCOUTING_PRIORITIES.map((pr) => (
                  <option key={pr} value={pr}>
                    {pr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start text-xs">
            {/* Prospect Cards */}
            <div className="xl:col-span-5 space-y-2.5">
              {filteredProspects.map((p, pIdx) => {
                const overall = computeOverallRating(p.attributes);
                const isSel = selectedProspectId === p.id;
                const pAccents = ['#C83246', '#3B7DDD', '#2E8B6D', '#735EC2', '#C96846'];
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedProspectId(p.id)}
                    style={{ '--neon-accent': pAccents[pIdx % pAccents.length] } as React.CSSProperties}
                    className={`p-4 cursor-pointer space-y-2 ${cardSurface} ${
                      isSel ? 'ring-2 ring-rose-500/75' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className={`text-[11px] ${mutedText}`}>
                          <span className="font-mono text-rose-500 font-semibold">{p.code}</span>
                          <span> · </span>
                          <span>Cat. {p.birthYear}</span>
                          <span> · </span>
                          <span>{p.priority}</span>
                        </p>
                        <h3 className="font-display font-bold text-base mt-0.5 truncate">
                          {p.fullName}
                        </h3>
                        <p className={mutedText}>
                          {p.primaryPosition} · {p.currentClub}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-lg font-mono font-bold text-rose-500 tabular-nums">
                          {overall}
                        </p>
                        <p className={`text-[10px] ${mutedText}`}>Rating / 10</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/5">
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-medium ${stageTone(
                          p.stage
                        )}`}
                      >
                        {p.stage}
                      </span>
                      <span className={`font-mono text-[11px] ${mutedText}`}>
                        {p.reports.length} informe(s) · {p.targetCategory}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Prospect Dossier + Radar + Reports */}
            <div className="xl:col-span-7">
              {selectedProspect ? (
                <div className={`p-5 space-y-4 ${cardSurface}`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-rose-500 font-semibold">
                        {selectedProspect.code} · Cat. {selectedProspect.birthYear} ·{' '}
                        {selectedProspect.dominantProfile}
                      </p>
                      <h2 className="text-xl font-display font-bold truncate">
                        {selectedProspect.fullName}
                      </h2>
                      <p className={mutedText}>
                        {selectedProspect.primaryPosition} · {selectedProspect.heightCm} cm ·{' '}
                        {selectedProspect.weightKg} kg · {selectedProspect.currentClub} (
                        {selectedProspect.cityOrOrigin})
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(selectedProspect)}
                        title="Editar Prospecto"
                        className="p-2 rounded-lg border border-slate-300 dark:border-white/15 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestDoubleConfirm({
                            title: `Eliminar prospecto "${selectedProspect.fullName}"`,
                            description:
                              'Se eliminará la ficha de scouting y sus informes de visoría locales.',
                            confirmLabel: 'Eliminar Prospecto',
                            onConfirm: () => {
                              setStore((prev) => ({
                                ...prev,
                                prospects: prev.prospects.filter(
                                  (x) => x.id !== selectedProspect.id
                                ),
                              }));
                              void deleteSubmoduleRecordFromFirestore(
                                activeInstitution.id,
                                'scouting_records',
                                selectedProspect.id
                              );
                              showToast('Prospecto eliminado.');
                            },
                          })
                        }
                        title="Eliminar Prospecto"
                        className="p-2 rounded-xl border border-slate-300 dark:border-white/15 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Actions Row */}
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={selectedProspect.stage}
                      onChange={(e) =>
                        handleStageChange(selectedProspect.id, e.target.value as ScoutingStage)
                      }
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${inputSurface}`}
                    >
                      {SCOUTING_STAGES.map((st) => (
                        <option key={st} value={st}>
                          Etapa: {st}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        openSmartQR({
                          code: selectedProspect.code,
                          type: 'athlete',
                          institutionId: activeInstitution.id,
                          targetId: selectedProspect.id,
                          title: `Prueba: ${selectedProspect.fullName}`,
                          subtitle: `${activeInstitution.name} · Scouting & Captación`,
                          metadata: {
                            Código: selectedProspect.code,
                            Categoría: `Año ${selectedProspect.birthYear}`,
                            Posición: selectedProspect.primaryPosition,
                            Destino: selectedProspect.targetCategory,
                            Scout: selectedProspect.scoutAssigned,
                          },
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl border font-medium flex items-center gap-1.5 cursor-pointer ${subSurface}`}
                    >
                      <QrCode className="w-3.5 h-3.5 text-rose-500" />
                      <span>QR Citación</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handlePromoteToRoster(selectedProspect)}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>
                        {selectedProspect.promotedToRoster
                          ? 'Ya en Plantel ✓'
                          : 'Incorporar a Personas / Plantel'}
                      </span>
                    </button>
                  </div>

                  {/* Radar + Key Metadata Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <div className={`md:col-span-6 h-56 rounded-xl border p-2 ${subSurface}`}>
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart data={selectedRadarData}>
                          <PolarGrid stroke="#334155" />
                          <PolarAngleAxis dataKey="axis" stroke="#94a3b8" fontSize={11} />
                          <PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
                          <Radar
                            name={selectedProspect.fullName}
                            dataKey="valor"
                            stroke="#C83246"
                            fill="#C83246"
                            fillOpacity={0.32}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="md:col-span-6 grid grid-cols-2 gap-2">
                      {[
                        { label: 'Técnica', val: selectedProspect.attributes.tecnica },
                        { label: 'Táctica', val: selectedProspect.attributes.tactica },
                        { label: 'Físico', val: selectedProspect.attributes.fisico },
                        { label: 'Velocidad', val: selectedProspect.attributes.velocidad },
                        { label: 'Mentalidad', val: selectedProspect.attributes.mentalidad },
                        { label: 'Potencial', val: selectedProspect.attributes.potencial },
                      ].map((m) => (
                        <div key={m.label} className={`p-2.5 rounded-lg border ${subSurface}`}>
                          <p className={`text-[10px] ${mutedText}`}>{m.label}</p>
                          <p className="font-mono font-bold text-sm tabular-nums text-rose-500">
                            {m.val.toFixed(1)} / 10
                          </p>
                        </div>
                      ))}
                      <div className={`col-span-2 p-2.5 rounded-lg border ${subSurface}`}>
                        <p className={`text-[10px] ${mutedText}`}>Contacto Tutor / Destino</p>
                        <p className="truncate font-medium">
                          {selectedProspect.tutorContact} · {selectedProspect.targetCategory}
                        </p>
                      </div>
                    </div>
                  </div>

                  {selectedProspectMedia.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-semibold">Clips, Fotos y GIFs de Visoría</p>
                      <MediaAttachmentGallery attachments={selectedProspectMedia} />
                    </div>
                  )}

                  {/* Add Observation Report Form */}
                  <form
                    onSubmit={handleAddReport}
                    className={`p-4 rounded-xl border space-y-2.5 ${subSurface}`}
                  >
                    <p className="font-semibold flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-rose-500" />
                      <span>Nuevo Informe de Visoría / Prueba</span>
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        value={repContext}
                        onChange={(e) => setRepContext(e.target.value)}
                        placeholder="Partido / Prueba observada"
                        className={`sm:col-span-2 px-3 py-1.5 rounded-lg border ${inputSurface}`}
                      />
                      <select
                        value={repRec}
                        onChange={(e) => setRepRec(e.target.value as ScoutingRecommendation)}
                        className={`px-2.5 py-1.5 rounded-lg border ${inputSurface}`}
                      >
                        {SCOUTING_RECOMMENDATIONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={10}
                        max={120}
                        value={repMinutes}
                        onChange={(e) => setRepMinutes(Number(e.target.value))}
                        placeholder="Minutos"
                        className={`px-3 py-1.5 rounded-lg border font-mono ${inputSurface}`}
                      />
                      <input
                        type="number"
                        step={0.1}
                        min={1}
                        max={10}
                        value={repRating}
                        onChange={(e) => setRepRating(Number(e.target.value))}
                        placeholder="Puntaje 1-10"
                        className={`px-3 py-1.5 rounded-lg border font-mono ${inputSurface}`}
                      />
                      <input
                        type="text"
                        value={repStrengths}
                        onChange={(e) => setRepStrengths(e.target.value)}
                        placeholder="Fortalezas clave"
                        className={`px-3 py-1.5 rounded-lg border ${inputSurface}`}
                      />
                    </div>

                    <input
                      type="text"
                      value={repImprove}
                      onChange={(e) => setRepImprove(e.target.value)}
                      placeholder="Aspectos a desarrollar / notas del scout..."
                      className={`w-full px-3 py-1.5 rounded-lg border ${inputSurface}`}
                    />

                    <MediaAttachmentUploader
                      compact
                      isDark={isDark}
                      label="Importar Foto, Video o GIF del partido / prueba"
                      attachments={repMedia}
                      onChange={setRepMedia}
                    />

                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                    >
                      Guardar Informe de Visoría
                    </button>
                  </form>

                  {/* Reports List */}
                  <div className="space-y-2">
                    <h4 className="font-semibold">
                      Historial de Informes ({selectedProspect.reports.length})
                    </h4>
                    {selectedProspect.reports.map((rep) => (
                      <div key={rep.id} className={`p-3 rounded-lg border space-y-1.5 ${subSurface}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold">{rep.contextMatch}</span>
                          <span className="font-mono text-rose-500 font-bold tabular-nums">
                            {rep.rating.toFixed(1)}/10 · {rep.recommendation}
                          </span>
                        </div>
                        <p className={mutedText}>
                          <strong>Fortalezas:</strong> {rep.strengths} · <strong>A mejorar:</strong>{' '}
                          {rep.areasToImprove}
                        </p>
                        <p className={`text-[10px] font-mono ${mutedText}`}>
                          {rep.dateISO} · {rep.minutesObserved}&apos; · Scout: {rep.scoutName}
                        </p>
                        <MediaAttachmentGallery entityId={rep.id} compact />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className={`p-8 rounded-2xl border text-center ${cardSurface} ${mutedText}`}>
                  Seleccioná un prospecto para ver su radar de evaluación e informes.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PIPELINE KANBAN DE CAPTACIÓN */}
      {activeTab === 'pipeline' && (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3 text-xs">
          {SCOUTING_STAGES.map((stage, stageIdx) => {
            const list = store.prospects.filter((p) => p.stage === stage);
            const colAccents = ['#3B7DDD', '#C68A32', '#735EC2', '#2E8B6D', '#C83246'];
            return (
              <div
                key={stage}
                className={`p-3 space-y-2.5 ${cardSurface}`}
                style={{ '--neon-accent': colAccents[stageIdx % colAccents.length] } as React.CSSProperties}
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2">
                  <span className="font-display font-bold text-xs">{stage}</span>
                  <span className="font-mono text-rose-500 font-bold tabular-nums">
                    {list.length}
                  </span>
                </div>

                {list.length === 0 ? (
                  <p className={`py-6 text-center text-[11px] ${mutedText}`}>Vacío</p>
                ) : (
                  <div className="space-y-2">
                    {list.map((p) => (
                      <div key={p.id} className={`p-3 rounded-lg border space-y-2 ${subSurface}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProspectId(p.id);
                            setActiveTab('prospectos');
                          }}
                          className="w-full text-left cursor-pointer"
                        >
                          <p className="font-mono text-[10px] text-rose-500">
                            {p.code} · {computeOverallRating(p.attributes)}/10
                          </p>
                          <p className="font-semibold truncate">{p.fullName}</p>
                          <p className={`text-[10px] truncate ${mutedText}`}>
                            {p.primaryPosition} · {p.birthYear}
                          </p>
                        </button>

                        <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-white/5">
                          <button
                            type="button"
                            disabled={stageIdx === 0}
                            onClick={() =>
                              handleStageChange(p.id, SCOUTING_STAGES[stageIdx - 1])
                            }
                            className="p-1 rounded border border-slate-300 dark:border-white/15 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={stageIdx === SCOUTING_STAGES.length - 1}
                            onClick={() =>
                              handleStageChange(p.id, SCOUTING_STAGES[stageIdx + 1])
                            }
                            className="p-1 rounded border border-slate-300 dark:border-white/15 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: JORNADAS DE PRUEBAS & VISORÍAS */}
      {activeTab === 'pruebas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 space-y-3">
            {store.tryouts.map((tr) => (
              <div key={tr.id} className={`p-4 space-y-3 ${cardSurface}`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className={`text-[11px] ${mutedText}`}>
                      <span className="font-mono text-rose-500 font-semibold">
                        {tr.dateISO} · {tr.timeRange}
                      </span>
                      <span> · </span>
                      <span>{tr.targetYears}</span>
                    </p>
                    <h3 className="font-display font-bold text-base mt-0.5">{tr.title}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nextStatus: TryoutEventRecord['status'] =
                        tr.status === 'Abierta'
                          ? 'En Curso'
                          : tr.status === 'En Curso'
                          ? 'Finalizada'
                          : 'Abierta';
                      const updated = { ...tr, status: nextStatus };
                      setStore((prev) => ({
                        ...prev,
                        tryouts: prev.tryouts.map((x) => (x.id === tr.id ? updated : x)),
                      }));
                      syncTryoutToFirestore(updated);
                    }}
                    className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                      tr.status === 'Abierta'
                        ? 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10'
                        : tr.status === 'En Curso'
                        ? 'text-sky-500 border-sky-500/30 bg-sky-500/10'
                        : 'text-slate-400 border-slate-400/30 bg-slate-500/10'
                    }`}
                  >
                    {tr.status}
                  </button>
                </div>

                <p className={mutedText}>
                  {tr.venue} · Responsable: {tr.leadScout}
                  {tr.notes ? ` — ${tr.notes}` : ''}
                </p>

                <MediaAttachmentGallery entityId={tr.id} compact />

                <div className={`p-3 rounded-lg border space-y-2 ${subSurface}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      Citados a esta Prueba ({tr.prospectIds.length})
                    </span>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const pid = e.target.value;
                        if (!pid || tr.prospectIds.includes(pid)) return;
                        const updated = { ...tr, prospectIds: [...tr.prospectIds, pid] };
                        setStore((prev) => ({
                          ...prev,
                          tryouts: prev.tryouts.map((x) => (x.id === tr.id ? updated : x)),
                        }));
                        syncTryoutToFirestore(updated);
                        e.target.value = '';
                      }}
                      className={`px-2.5 py-1 rounded border text-[11px] ${inputSurface}`}
                    >
                      <option value="">+ Citar prospecto...</option>
                      {store.prospects
                        .filter((p) => !tr.prospectIds.includes(p.id))
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.fullName} ({p.birthYear})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {tr.prospectIds.map((pid) => {
                      const p = store.prospects.find((x) => x.id === pid);
                      if (!p) return null;
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => {
                            setSelectedProspectId(p.id);
                            setActiveTab('prospectos');
                          }}
                          className={`px-2.5 py-1 rounded border font-medium cursor-pointer ${cardSurface}`}
                        >
                          {p.fullName} ({p.birthYear})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Create Tryout Form */}
          <form
            onSubmit={handleCreateTryout}
            className={`lg:col-span-5 p-5 space-y-3 h-fit ${cardSurface}`}
            style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
          >
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-rose-500" />
              <span>Programar Jornada de Prueba / Visoría</span>
            </h3>

            <input
              type="text"
              required
              value={tryTitle}
              onChange={(e) => setTryTitle(e.target.value)}
              placeholder="Título de la jornada..."
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="date"
                value={tryDate}
                onChange={(e) => setTryDate(e.target.value)}
                className={`px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
              />
              <input
                type="text"
                value={tryTime}
                onChange={(e) => setTryTime(e.target.value)}
                placeholder="Horario"
                className={`px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
              />
              <input
                type="text"
                value={tryVenue}
                onChange={(e) => setTryVenue(e.target.value)}
                placeholder="Sede / Cancha"
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              />
              <input
                type="text"
                value={tryYears}
                onChange={(e) => setTryYears(e.target.value)}
                placeholder="Categorías / Años"
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              />
            </div>

            <textarea
              rows={2}
              value={tryNotes}
              onChange={(e) => setTryNotes(e.target.value)}
              placeholder="Requisitos, elementos a traer e instrucciones..."
              className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
            />

            <MediaAttachmentUploader
              compact
              isDark={isDark}
              label="Importar Foto, Video o GIF de convocatoria / flyer"
              attachments={tryMedia}
              onChange={setTryMedia}
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
            >
              Publicar Jornada de Captación
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: COMPARADOR 1V1 */}
      {activeTab === 'comparador' && prospectA && prospectB && (
        <div className={`p-5 space-y-4 text-xs ${cardSurface}`} style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`block mb-1 font-semibold text-rose-500`}>Prospecto A</label>
              <select
                value={prospectA.id}
                onChange={(e) => setCompareAId(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                {store.prospects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.primaryPosition} · {p.birthYear})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={`block mb-1 font-semibold text-sky-500`}>Prospecto B</label>
              <select
                value={prospectB.id}
                onChange={(e) => setCompareBId(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                {store.prospects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.primaryPosition} · {p.birthYear})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className={`lg:col-span-6 h-72 rounded-xl border p-3 ${subSurface}`}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={comparadorRadarData}>
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis dataKey="axis" stroke="#94a3b8" fontSize={11} />
                  <PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
                  <Radar
                    name={prospectA.fullName}
                    dataKey="A"
                    stroke="#C83246"
                    fill="#C83246"
                    fillOpacity={0.28}
                  />
                  <Radar
                    name={prospectB.fullName}
                    dataKey="B"
                    stroke="#3B7DDD"
                    fill="#3B7DDD"
                    fillOpacity={0.28}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-6 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={`border-b border-slate-200 dark:border-white/10 ${subSurface}`}>
                    <th className="py-2 px-3">Dimensión</th>
                    <th className="py-2 px-3 text-right text-rose-500">{prospectA.fullName}</th>
                    <th className="py-2 px-3 text-right text-sky-500">{prospectB.fullName}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/5 font-mono tabular-nums">
                  <tr>
                    <td className="py-2 px-3 font-sans">Rating Global</td>
                    <td className="py-2 px-3 text-right font-bold">
                      {computeOverallRating(prospectA.attributes)}
                    </td>
                    <td className="py-2 px-3 text-right font-bold">
                      {computeOverallRating(prospectB.attributes)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans">Año / Altura</td>
                    <td className="py-2 px-3 text-right">
                      {prospectA.birthYear} · {prospectA.heightCm}cm
                    </td>
                    <td className="py-2 px-3 text-right">
                      {prospectB.birthYear} · {prospectB.heightCm}cm
                    </td>
                  </tr>
                  {comparadorRadarData.map((row) => (
                    <tr key={row.axis}>
                      <td className="py-2 px-3 font-sans">{row.axis}</td>
                      <td className="py-2 px-3 text-right">{row.A.toFixed(1)}</td>
                      <td className="py-2 px-3 text-right">{row.B.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ANALÍTICA CAPTACIÓN */}
      {activeTab === 'analitica' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className={`p-5 space-y-3 ${cardSurface}`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
            <h3 className="text-sm font-semibold">Embudo de Prospectos por Etapa</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#FFFFFF',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="prospectos"
                    name="Prospectos"
                    fill="#C83246"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`p-5 space-y-3 ${cardSurface}`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            <h3 className="text-sm font-semibold">Promedio de Atributos en Base Scouting</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attrAvgChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="axis" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[0, 10]} stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#FFFFFF',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="promedio"
                    name="Promedio / 10"
                    fill="#3B7DDD"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NUEVO / EDITAR PROSPECTO */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSaveProspect}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-4 text-xs shadow-2xl ${cardSurface}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className="font-mono text-[11px] text-rose-500">VISORÍA &amp; CAPTACIÓN</p>
                <h2 className="text-lg font-display font-bold">
                  {editingId ? 'Editar Ficha de Prospecto' : 'Registrar Nuevo Prospecto'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Nombre Completo *</label>
                <input
                  type="text"
                  required
                  value={prName}
                  onChange={(e) => setPrName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Año Nacimiento</label>
                <input
                  type="number"
                  min={1995}
                  max={2020}
                  value={prYear}
                  onChange={(e) => setPrYear(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Posición Principal</label>
                <input
                  type="text"
                  value={prPosition}
                  onChange={(e) => setPrPosition(e.target.value)}
                  placeholder="Ej: Volante Mixto"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Perfil Dominante</label>
                <select
                  value={prProfile}
                  onChange={(e) =>
                    setPrProfile(e.target.value as ProspectRecord['dominantProfile'])
                  }
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  <option value="Derecho">Derecho</option>
                  <option value="Izquierdo">Izquierdo</option>
                  <option value="Ambidiestro">Ambidiestro</option>
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Club / Liga Origen</label>
                <input
                  type="text"
                  value={prOriginClub}
                  onChange={(e) => setPrOriginClub(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría Destino</label>
                <input
                  type="text"
                  value={prTargetCat}
                  onChange={(e) => setPrTargetCat(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Etapa</label>
                <select
                  value={prStage}
                  onChange={(e) => setPrStage(e.target.value as ScoutingStage)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {SCOUTING_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Prioridad</label>
                <select
                  value={prPriority}
                  onChange={(e) => setPrPriority(e.target.value as ScoutingPriority)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {SCOUTING_PRIORITIES.map((pr) => (
                    <option key={pr} value={pr}>
                      {pr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Altura (cm) / Peso (kg)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={prHeight}
                    onChange={(e) => setPrHeight(Number(e.target.value))}
                    className={`w-1/2 px-2.5 py-2 rounded-lg border font-mono ${inputSurface}`}
                  />
                  <input
                    type="number"
                    value={prWeight}
                    onChange={(e) => setPrWeight(Number(e.target.value))}
                    className={`w-1/2 px-2.5 py-2 rounded-lg border font-mono ${inputSurface}`}
                  />
                </div>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>DNI</label>
                <input
                  type="text"
                  value={prDni}
                  onChange={(e) => setPrDni(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Contacto Tutor / Teléfono</label>
                <input
                  type="text"
                  value={prTutor}
                  onChange={(e) => setPrTutor(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            {/* 6-Axis Attribute Sliders */}
            <div className={`p-4 rounded-xl border space-y-2.5 ${subSurface}`}>
              <div className="flex items-center justify-between">
                <span className="font-semibold">Evaluación Inicial (1 a 10)</span>
                <span className="font-mono font-bold text-rose-500 tabular-nums">
                  Promedio: {computeOverallRating(prAttrs)} / 10
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    ['tecnica', 'Técnica'],
                    ['tactica', 'Táctica'],
                    ['fisico', 'Físico'],
                    ['velocidad', 'Velocidad'],
                    ['mentalidad', 'Mentalidad'],
                    ['potencial', 'Potencial'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span>{label}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {prAttrs[key].toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={0.5}
                      value={prAttrs[key]}
                      onChange={(e) =>
                        setPrAttrs((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                      }
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                  </div>
                ))}
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto, Video de Jugadas o GIF del prospecto"
              attachments={prMedia}
              onChange={setPrMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className={`px-4 py-2 rounded-xl border cursor-pointer ${cardSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                {editingId ? 'Guardar Prospecto' : 'Registrar Prospecto'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
