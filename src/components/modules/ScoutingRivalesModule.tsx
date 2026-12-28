import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Compass,
  Copy,
  Cpu,
  Crosshair,
  Download,
  FileSpreadsheet,
  Film,
  Flag,
  GitCompare,
  Plus,
  QrCode,
  Save,
  Search,
  Share2,
  Shield,
  SlidersHorizontal,
  Star,
  Target,
  Trash2,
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
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  PressingStyle,
  RIVAL_FORMATION_NODES,
  RivalDossier,
  RivalFormation,
  RivalKeyPlayer,
  RivalPitchPin,
  ZonePinKind,
  evaluateMatchup,
  exportAllRivalsCSV,
  exportRivalDossierPDF,
  formatRivalBriefWhatsApp,
  loadRivalDossiers,
  saveRivalDossiers,
} from '../../lib/scoutingRivalesUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';

type RivalTab = 'radiografia' | 'pizarra_jugadores' | 'abp' | 'plan_matchup' | 'archivo';
type ThreatFilter = 'todas' | 'alta' | 'media' | 'baja';

const FORMATIONS: RivalFormation[] = ['4-3-3', '4-4-2', '3-5-2', '4-2-3-1', '5-3-2', '4-1-4-1'];
const PRESSING_STYLES: PressingStyle[] = ['Presión Alta', 'Bloque Medio', 'Bloque Bajo', 'Marcaje Mixto'];

export const ScoutingRivalesModule: React.FC = () => {
  const {
    activeInstitution,
    createModuleItem,
    updateModuleItem,
    softDeleteModuleItem,
    openSmartQR,
    navigateTo,
    navigateWithContext,
    logAudit,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const instId = activeInstitution.id;

  const [dossiers, setDossiers] = useState<RivalDossier[]>(() => loadRivalDossiers(instId));
  const [selectedId, setSelectedId] = useState<string>(() => loadRivalDossiers(instId)[0]?.id ?? '');

  useEffect(() => {
    const loaded = loadRivalDossiers(instId);
    setDossiers(loaded);
    setSelectedId(loaded[0]?.id ?? '');
  }, [instId]);

  const [activeTab, setActiveTab] = useState<RivalTab>('radiografia');
  const [threatFilter, setThreatFilter] = useState<ThreatFilter>('todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [copyMsg, setCopyMsg] = useState<string | null>(null);

  // New Dossier Modal
  const [newOpen, setNewOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    clubName: '',
    competition: 'Liga Metropolitana',
    coachName: '',
    formation: '4-3-3' as RivalFormation,
    pressingStyle: 'Bloque Medio' as PressingStyle,
    threatLevel: 4,
    eloRating: 75,
  });

  // Pitch Pin Controls
  const [pinKind, setPinKind] = useState<ZonePinKind>('peligro');
  const [pinLabel, setPinLabel] = useState('');

  // Add Key Player Form
  const [kpForm, setKpForm] = useState({
    shirtNumber: 10,
    name: '',
    position: 'MED' as RivalKeyPlayer['position'],
    foot: 'Derecho' as RivalKeyPlayer['foot'],
    threatLevel: 4,
    profileNote: '',
    neutralizePlan: '',
  });

  // Counter-Matchup Simulator State
  const [ourFormation, setOurFormation] = useState<RivalFormation>('4-3-3');
  const [ourPressing, setOurPressing] = useState(74);
  const [ourTempo, setOurTempo] = useState(72);
  const [newTaskText, setNewTaskText] = useState('');

  // Comparator B Selector & Media
  const [compareRivalId, setCompareRivalId] = useState<string>('');
  const [rivalMedia, setRivalMedia] = useState<MediaAttachment[]>([]);

  const updateAndPersist = (updater: (prev: RivalDossier[]) => RivalDossier[]) => {
    setDossiers((prev) => {
      const next = updater(prev);
      saveRivalDossiers(instId, next);
      return next;
    });
  };

  const activeDossier = useMemo(
    () => dossiers.find((d) => d.id === selectedId) ?? dossiers[0] ?? null,
    [dossiers, selectedId]
  );

  useEffect(() => {
    if (!activeDossier) return;
    setRivalMedia(getEntityMedia(activeDossier.id));
    if (!compareRivalId || compareRivalId === activeDossier.id) {
      const other = dossiers.find((d) => d.id !== activeDossier.id);
      setCompareRivalId(other?.id ?? activeDossier.id);
    }
  }, [activeDossier?.id, dossiers]);

  const updateActive = (patch: Partial<RivalDossier>) => {
    if (!activeDossier) return;
    updateAndPersist((prev) =>
      prev.map((d) =>
        d.id === activeDossier.id ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d
      )
    );
  };

  const filteredDossiers = useMemo(() => {
    return dossiers.filter((d) => {
      if (threatFilter === 'alta' && d.threatLevel < 4) return false;
      if (threatFilter === 'media' && d.threatLevel !== 3) return false;
      if (threatFilter === 'baja' && d.threatLevel > 2) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${d.clubName} ${d.competition} ${d.coachName} ${d.formation} ${d.weaknesses}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dossiers, threatFilter, searchQuery]);

  const radarData = useMemo(() => {
    if (!activeDossier) return [];
    const r = activeDossier.radar;
    return [
      { metric: 'Ataque Pos.', rival: r.ataquePosicional, club: 0 },
      { metric: 'Transiciones', rival: r.transiciones, club: 0 },
      { metric: 'Presión Alta', rival: r.presionAlta, club: ourPressing },
      { metric: 'Solidez Def.', rival: r.solidezDefensiva, club: 0 },
      { metric: 'Balón Parado', rival: r.balonParado, club: 0 },
      { metric: 'Intensidad', rival: r.intensidadFisica, club: ourTempo },
    ];
  }, [activeDossier, ourPressing, ourTempo]);

  const matchupEval = useMemo(
    () => (activeDossier ? evaluateMatchup(ourFormation, ourPressing, ourTempo, activeDossier) : null),
    [ourFormation, ourPressing, ourTempo, activeDossier]
  );

  const compareDossier = useMemo(
    () => dossiers.find((d) => d.id === compareRivalId) ?? dossiers[1] ?? activeDossier,
    [dossiers, compareRivalId, activeDossier]
  );

  const compareChartData = useMemo(() => {
    if (!activeDossier || !compareDossier) return [];
    return [
      { dim: 'ELO', A: activeDossier.eloRating, B: compareDossier.eloRating },
      { dim: 'Posesión %', A: activeDossier.possessionAvg, B: compareDossier.possessionAvg },
      { dim: 'Presión', A: activeDossier.radar.presionAlta, B: compareDossier.radar.presionAlta },
      { dim: 'Solidez', A: activeDossier.radar.solidezDefensiva, B: compareDossier.radar.solidezDefensiva },
      { dim: 'Balón Parado', A: activeDossier.radar.balonParado, B: compareDossier.radar.balonParado },
    ];
  }, [activeDossier, compareDossier]);

  const handleCreateDossier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.clubName.trim()) return;
    const id = `riv_${instId}_${Date.now()}`;
    const linkedId = await createModuleItem({
      moduleId: 'scouting_rivales',
      areaId: 'area_competicion',
      title: `${newForm.clubName.trim()} (${newForm.formation})`,
      subtitle: `${newForm.competition} · ${newForm.pressingStyle}`,
      category: newForm.competition,
      status: 'Analizado',
      metricValue: `Amenaza ${newForm.threatLevel}/5`,
      dateStr: new Date().toISOString().slice(0, 10),
    });

    const created: RivalDossier = {
      id,
      institutionId: instId,
      linkedModuleItemId: linkedId,
      clubName: newForm.clubName.trim(),
      competition: newForm.competition,
      coachName: newForm.coachName.trim() || 'Por relevar',
      formation: newForm.formation,
      altFormation: '4-4-2',
      pressingStyle: newForm.pressingStyle,
      threatLevel: newForm.threatLevel,
      eloRating: newForm.eloRating,
      possessionAvg: 50,
      ppda: 0,
      blockHeightM: 45,
      xgPerMatch: 0,
      xgaPerMatch: 0,
      abpSharePct: 0,
      lanes: { left: 34, center: 32, right: 34 },
      radar: {
        ataquePosicional: 50,
        transiciones: 50,
        presionAlta: 50,
        solidezDefensiva: 50,
        balonParado: 50,
        intensidadFisica: 50,
      },
      strengths: '',
      weaknesses: '',
      tacticalSummary: '',
      recentMatches: [],
      keyPlayers: [],
      pitchPins: [],
      setPieces: {
        cornerDefenseMode: 'Mixto (3 Zonas + Marcas)',
        offensiveCornerZones: { primerPalo: 0, puntoPenal: 0, segundoPalo: 0, cortoRebote: 0 },
        primaryTaker: '',
        takerFoot: 'Derecho',
        setPieceDangerRating: 3,
        setPieceNotes: '',
      },
      counterChecklist: [],
      updatedAt: new Date().toISOString(),
    };

    updateAndPersist((prev) => [created, ...prev]);
    setSelectedId(id);
    setNewOpen(false);
    setNewForm((f) => ({ ...f, clubName: '', coachName: '' }));
  };

  const handleSyncToInstitution = async () => {
    if (!activeDossier) return;
    const keysSummary = activeDossier.keyPlayers
      .slice(0, 3)
      .map((k) => `#${k.shirtNumber} ${k.name}`)
      .join(', ');
    const title = `${activeDossier.clubName} (${activeDossier.formation})`;
    const subtitle = `Claves: ${keysSummary || 'A relevar'} · Debilidad: ${activeDossier.weaknesses.slice(0, 70)}`;

    if (activeDossier.linkedModuleItemId) {
      await updateModuleItem(activeDossier.linkedModuleItemId, {
        title,
        subtitle,
        category: activeDossier.competition,
        status: 'Analizado',
        metricValue: `Amenaza ${activeDossier.threatLevel}/5`,
      });
    } else {
      const linkedId = await createModuleItem({
        moduleId: 'scouting_rivales',
        areaId: 'area_competicion',
        title,
        subtitle,
        category: activeDossier.competition,
        status: 'Analizado',
        metricValue: `Amenaza ${activeDossier.threatLevel}/5`,
        dateStr: new Date().toISOString().slice(0, 10),
        mediaAttachments: rivalMedia,
      });
      updateActive({ linkedModuleItemId: linkedId });
    }

    logAudit('SYNC_RIVAL_SCOUTING', 'scouting_rivales', `${title} (ELO ${activeDossier.eloRating})`);
    setSyncMsg('Dossier sincronizado');
    window.setTimeout(() => setSyncMsg(null), 2200);
  };

  const handleAddPitchPin = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!activeDossier) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(5, Math.min(95, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(7, Math.min(93, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    const defaultLabel =
      pinKind === 'peligro' ? 'Zona Peligro' : pinKind === 'espacio' ? 'Espacio Libre' : 'Trampa Presión';
    const pin: RivalPitchPin = {
      id: `pp_${Date.now()}`,
      kind: pinKind,
      x,
      y,
      label: pinLabel.trim() || defaultLabel,
    };
    updateActive({ pitchPins: [...activeDossier.pitchPins, pin] });
    setPinLabel('');
  };

  const handleAddKeyPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDossier || !kpForm.name.trim()) return;
    const next: RivalKeyPlayer = {
      id: `kp_${Date.now()}`,
      shirtNumber: kpForm.shirtNumber,
      name: kpForm.name.trim(),
      position: kpForm.position,
      foot: kpForm.foot,
      threatLevel: kpForm.threatLevel,
      profileNote: kpForm.profileNote.trim() || 'Jugador determinante en fase ofensiva.',
      neutralizePlan: kpForm.neutralizePlan.trim() || 'Cobertura escalonada y orientación hacia banda.',
    };
    updateActive({ keyPlayers: [...activeDossier.keyPlayers, next] });
    setKpForm({
      shirtNumber: 7,
      name: '',
      position: 'DEL',
      foot: 'Derecho',
      threatLevel: 4,
      profileNote: '',
      neutralizePlan: '',
    });
  };

  const handleDuplicateDossier = (d: RivalDossier) => {
    const copy: RivalDossier = {
      ...d,
      id: `riv_${instId}_${Date.now()}`,
      linkedModuleItemId: undefined,
      clubName: `${d.clubName} (Copa / Revancha)`,
      updatedAt: new Date().toISOString(),
    };
    updateAndPersist((prev) => [copy, ...prev]);
    setSelectedId(copy.id);
  };

  const handleDeleteDossier = async (d: RivalDossier) => {
    if (d.linkedModuleItemId) {
      await softDeleteModuleItem(d.linkedModuleItemId);
    }
    updateAndPersist((prev) => {
      const rem = prev.filter((item) => item.id !== d.id);
      if (selectedId === d.id) setSelectedId(rem[0]?.id ?? '');
      return rem;
    });
  };

  const handleCopyWhatsApp = async () => {
    if (!activeDossier) return;
    try {
      await navigator.clipboard.writeText(formatRivalBriefWhatsApp(activeDossier));
      setCopyMsg('Resumen copiado');
    } catch {
      setCopyMsg('Copiado');
    }
    window.setTimeout(() => setCopyMsg(null), 2200);
  };

  const chartGridColor = isDark ? '#1e293b' : '#e2e8f0';
  const chartTextColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#1e293b' : '#cbd5e1',
    borderRadius: '0.5rem',
    fontSize: '12px',
    color: isDark ? '#f8fafc' : '#0f172a',
  };

  const recentFormStr = activeDossier
    ? activeDossier.recentMatches.map((m) => m.result).join('-')
    : '—';

  return (
    <div className="space-y-5">
      <CrimsonSectionBanner
        title="Scouting de Rivales"
        subtitle={`COMPETICIÓN Y TORNEOS · INTELIGENCIA TÁCTICA PRE-PARTIDO · ${activeInstitution.name}`}
        icon={<Target className="w-5 h-5" />}
        helpId="scouting_rivales"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportAllRivalsCSV(dossiers, activeInstitution.name)}
                className="px-3 py-2 rounded-xl text-xs font-medium border border-white/20 bg-black/30 text-white hover:bg-black/50 flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>CSV Rivales</span>
              </button>
              <HelpInfoButton helpId="scouting_rivales.btn_csv" size="xs" />
            </div>

            {activeDossier && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => exportRivalDossierPDF(activeDossier, activeInstitution.name)}
                  className="px-3 py-2 rounded-xl text-xs font-medium border border-white/20 bg-black/30 text-white hover:bg-black/50 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar Dossier PDF</span>
                </button>
                <HelpInfoButton helpId="scouting_rivales.btn_pdf" size="xs" />
              </div>
            )}

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setNewOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-black/45 border border-white/25 hover:bg-black/65 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span>Nuevo Dossier Rival</span>
              </button>
              <HelpInfoButton helpId="scouting_rivales.btn_nuevo" size="xs" />
            </div>
          </div>
        }
      />

      {/* 4-Column KPI Summary Strip */}
      {activeDossier && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <NeonKpiCard
            label="Nivel de Amenaza & ELO"
            value={`${activeDossier.threatLevel}/5`}
            secondaryValue={`ELO ${activeDossier.eloRating}`}
            subtitle={`Racha: ${recentFormStr} · DT ${activeDossier.coachName}`}
            accentColor="#C83246"
            visualKey="amenaza rival"
            indexSeed={0}
            helpId="scouting_rivales.kpi_amenaza"
            icon={<AlertTriangle className="w-4 h-4" />}
          />

          <NeonKpiCard
            label="Modelo & Presión (PPDA)"
            value={activeDossier.formation}
            secondaryValue={activeDossier.pressingStyle}
            subtitle={`Posesión ${activeDossier.possessionAvg}% · PPDA ${activeDossier.ppda} · Bloque ${activeDossier.blockHeightM}m`}
            accentColor="#3B7DDD"
            visualKey="tactica pizarra"
            indexSeed={1}
            helpId="scouting_rivales.kpi_modelo"
            icon={<Compass className="w-4 h-4" />}
          />

          <NeonKpiCard
            label="Producción xG & Pelota Parada"
            value={`${activeDossier.xgPerMatch.toFixed(2)} xG`}
            secondaryValue={`ABP ${activeDossier.abpSharePct}% goles`}
            subtitle={`Concede ${activeDossier.xgaPerMatch.toFixed(2)} xGA/p · ${activeDossier.keyPlayers.length} jugadores clave`}
            accentColor="#C96846"
            visualKey="abp partido"
            indexSeed={2}
            helpId="scouting_rivales.kpi_xg"
            icon={<Crosshair className="w-4 h-4" />}
          />

          <NeonKpiCard
            label={`Ventaja Matchup (${ourFormation})`}
            value={`${matchupEval?.advantageScore ?? 60}%`}
            secondaryValue={`${dossiers.length} dossiers`}
            subtitle={matchupEval?.verdict}
            subtitleAccent
            accentColor="#2E8B6D"
            visualKey="matchup rendimiento"
            indexSeed={3}
            helpId="scouting_rivales.kpi_matchup"
            icon={<Target className="w-4 h-4" />}
          />
        </div>
      )}

      {/* Rival Selector & Filter Toolbar */}
      <div
        className="sp-neon-card p-3.5 flex flex-wrap items-center justify-between gap-3"
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeDossier?.id ?? ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-semibold min-w-60"
          >
            {dossiers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.clubName} ({d.formation}) · Amenaza {d.threatLevel}/5
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {(
              [
                { id: 'todas', label: 'Todos' },
                { id: 'alta', label: 'Alta (4-5★)' },
                { id: 'media', label: 'Media (3★)' },
                { id: 'baja', label: 'Baja (1-2★)' },
              ] as Array<{ id: ThreatFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setThreatFilter(f.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                  threatFilter === f.id
                    ? 'bg-white dark:bg-slate-800 text-emerald-500 font-semibold'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
            <HelpInfoButton helpId="scouting_rivales.filtro_amenaza" size="xs" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeDossier && (
            <>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleCopyWhatsApp()}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex items-center gap-1.5 cursor-pointer hover:border-slate-300 dark:hover:border-slate-700"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{copyMsg ?? 'Copiar Resumen'}</span>
                </button>
                <HelpInfoButton helpId="scouting_rivales.btn_resumen" size="xs" />
              </div>

              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    openSmartQR({
                      title: `Scouting Rival · ${activeDossier.clubName}`,
                      subtitle: `${activeDossier.formation} · ${activeDossier.pressingStyle} · Amenaza ${activeDossier.threatLevel}/5`,
                      code: `RIVAL-${activeDossier.id.slice(-8).toUpperCase()}`,
                      type: 'public_card',
                      institutionId: instId,
                      targetId: activeDossier.id,
                      metadata: {
                        Torneo: activeDossier.competition,
                        DT: activeDossier.coachName,
                        Debilidad: activeDossier.weaknesses.slice(0, 48),
                      },
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex items-center gap-1.5 cursor-pointer hover:border-slate-300 dark:hover:border-slate-700"
                >
                  <QrCode className="w-3.5 h-3.5 text-sky-500" />
                  <span>QR</span>
                </button>
                <HelpInfoButton helpId="scouting_rivales.btn_qr" size="xs" />
              </div>

              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    navigateWithContext({
                      targetModuleId: 'videolab',
                      rivalId: activeDossier.id,
                      rivalName: activeDossier.clubName,
                      section: 'rival',
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex items-center gap-1.5 cursor-pointer hover:border-sky-500"
                >
                  <Film className="w-3.5 h-3.5 text-sky-500" />
                  <span>VideoLab Rival</span>
                </button>
                <HelpInfoButton helpId="scouting_rivales.btn_videolab" size="xs" />
              </div>

              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleSyncToInstitution()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{syncMsg ?? 'Sincronizar Dossier'}</span>
                </button>
                <HelpInfoButton helpId="scouting_rivales.btn_sync" size="xs" />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { id: 'radiografia', label: 'Radiografía & Radar Táctico', icon: Activity },
          { id: 'pizarra_jugadores', label: 'Pizarra Rival & Jugadores Clave', icon: Compass },
          { id: 'abp', label: 'Balón Parado Rival (ABP)', icon: Flag },
          { id: 'plan_matchup', label: 'Plan Anti-Rival & Matchup', icon: SlidersHorizontal },
          { id: 'archivo', label: `Comparador & Archivo (${filteredDossiers.length})`, icon: GitCompare },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <div key={tab.id} className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setActiveTab(tab.id as RivalTab)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                  active
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
              <HelpInfoButton helpId={`scouting_rivales.tab_${tab.id}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* Empty state when no rival dossiers exist */}
      {!activeDossier && (
        <div className="sp-neon-card p-10 text-center space-y-3">
          <Award className="w-8 h-8 text-emerald-500 mx-auto opacity-80" />
          <h3 className="font-display text-sm font-bold">Sin dossiers de rivales cargados</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Crea un nuevo dossier de scouting rival para analizar formación, balón parado, jugadores clave y plan táctico.
          </p>
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Crear Primer Rival</span>
          </button>
        </div>
      )}

      {/* TAB 1: RADIOGRAFÍA TÁCTICA & RADAR */}
      {activeDossier && activeTab === 'radiografia' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: Metrics & Tactical FODA */}
          <div className="xl:col-span-7 sp-neon-card p-5 space-y-4 text-xs" style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Club / Rival</label>
                <input
                  type="text"
                  value={activeDossier.clubName}
                  onChange={(e) => updateActive({ clubName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-semibold"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Sistema Principal</label>
                <select
                  value={activeDossier.formation}
                  onChange={(e) => updateActive({ formation: e.target.value as RivalFormation })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono"
                >
                  {FORMATIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Estilo Defensivo</label>
                <select
                  value={activeDossier.pressingStyle}
                  onChange={(e) => updateActive({ pressingStyle: e.target.value as PressingStyle })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  {PRESSING_STYLES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-500">Posesión</span>
                  <span className="font-mono font-bold tabular-nums">{activeDossier.possessionAvg}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={75}
                  value={activeDossier.possessionAvg}
                  onChange={(e) => updateActive({ possessionAvg: Number(e.target.value) })}
                  className="w-full accent-sky-500"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-500">PPDA</span>
                  <span className="font-mono font-bold tabular-nums">{activeDossier.ppda}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={20}
                  step={0.2}
                  value={activeDossier.ppda}
                  onChange={(e) => updateActive({ ppda: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-500">Altura Bloque</span>
                  <span className="font-mono font-bold tabular-nums">{activeDossier.blockHeightM}m</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={68}
                  value={activeDossier.blockHeightM}
                  onChange={(e) => updateActive({ blockHeightM: Number(e.target.value) })}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-500">Amenaza</span>
                  <span className="font-mono font-bold tabular-nums text-rose-500">{activeDossier.threatLevel}/5</span>
                </div>
                <div className="flex items-center gap-1 pt-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateActive({ threatLevel: n })}
                      className="cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          n <= activeDossier.threatLevel ? 'text-amber-400 fill-amber-400' : 'text-slate-500'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Attacking Lanes Distribution */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Distribución de Ataque por Carril</span>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                  Izq {activeDossier.lanes.left}% · Cen {activeDossier.lanes.center}% · Der {activeDossier.lanes.right}%
                </span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
                <div className="bg-emerald-500" style={{ width: `${activeDossier.lanes.left}%` }} />
                <div className="bg-sky-500" style={{ width: `${activeDossier.lanes.center}%` }} />
                <div className="bg-amber-500" style={{ width: `${activeDossier.lanes.right}%` }} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: 'left', label: 'Banda Izq.' },
                    { key: 'center', label: 'Carril Central' },
                    { key: 'right', label: 'Banda Der.' },
                  ] as const
                ).map((ln) => (
                  <div key={ln.key}>
                    <label className="text-[10px] text-slate-500 block">{ln.label}</label>
                    <input
                      type="number"
                      min={10}
                      max={70}
                      value={activeDossier.lanes[ln.key]}
                      onChange={(e) => {
                        const val = Math.max(10, Math.min(70, Number(e.target.value)));
                        const rest = 100 - val;
                        if (ln.key === 'left') {
                          updateActive({
                            lanes: { left: val, center: Math.round(rest / 2), right: rest - Math.round(rest / 2) },
                          });
                        } else if (ln.key === 'center') {
                          updateActive({
                            lanes: { center: val, left: Math.round(rest / 2), right: rest - Math.round(rest / 2) },
                          });
                        } else {
                          updateActive({
                            lanes: { right: val, left: Math.round(rest / 2), center: rest - Math.round(rest / 2) },
                          });
                        }
                      }}
                      className="w-full mt-0.5 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-rose-500 block mb-1">
                  Fortalezas &amp; Patrones Peligrosos
                </label>
                <textarea
                  rows={3}
                  value={activeDossier.strengths}
                  onChange={(e) => updateActive({ strengths: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-emerald-500 block mb-1">
                  Debilidades Explotables
                </label>
                <textarea
                  rows={3}
                  value={activeDossier.weaknesses}
                  onChange={(e) => updateActive({ weaknesses: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>

            {/* Recent 5 Results */}
            <div className="space-y-2">
              <p className="font-semibold">Últimos Resultados del Rival</p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {activeDossier.recentMatches.map((rm) => (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={() => {
                      const nextRes: 'G' | 'E' | 'P' =
                        rm.result === 'G' ? 'E' : rm.result === 'E' ? 'P' : 'G';
                      updateActive({
                        recentMatches: activeDossier.recentMatches.map((item) =>
                          item.id === rm.id ? { ...item, result: nextRes } : item
                        ),
                      });
                    }}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-left cursor-pointer hover:border-slate-400"
                  >
                    <div className="flex items-center justify-between font-mono font-bold">
                      <span
                        className={
                          rm.result === 'G'
                            ? 'text-emerald-500'
                            : rm.result === 'E'
                            ? 'text-sky-500'
                            : 'text-rose-500'
                        }
                      >
                        {rm.result}
                      </span>
                      <span>{rm.score}</span>
                    </div>
                    <p className="text-[10px] text-slate-500 truncate mt-0.5">
                      ({rm.venue}) {rm.opponent}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Radar Chart Comparison & Dimension Sliders */}
          <div className="xl:col-span-5 sp-neon-card p-5 space-y-4" style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            <div>
              <h3 className="text-sm font-semibold">Radar Comparativo: {activeInstitution.crestInitials} vs {activeDossier.clubName}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ajustá los índices tácticos del rival para visualizar asimetrías
              </p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke={chartGridColor} />
                  <PolarAngleAxis dataKey="metric" tick={{ fill: chartTextColor, fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Radar
                    name={activeDossier.clubName}
                    dataKey="rival"
                    stroke="#C83246"
                    fill="#C83246"
                    fillOpacity={0.28}
                  />
                  <Radar
                    name={activeInstitution.crestInitials}
                    dataKey="club"
                    stroke="#2E8B6D"
                    fill="#2E8B6D"
                    fillOpacity={0.24}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2.5 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
              {(
                [
                  { key: 'ataquePosicional', label: 'Ataque Posicional' },
                  { key: 'transiciones', label: 'Transición / Contragolpe' },
                  { key: 'presionAlta', label: 'Presión Tras Pérdida' },
                  { key: 'solidezDefensiva', label: 'Solidez Defensiva' },
                  { key: 'balonParado', label: 'Peligro Balón Parado' },
                ] as const
              ).map((dim) => (
                <div key={dim.key}>
                  <div className="flex justify-between mb-0.5">
                    <span className="text-slate-500">{dim.label}</span>
                    <span className="font-mono font-bold tabular-nums">{activeDossier.radar[dim.key]}</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={98}
                    value={activeDossier.radar[dim.key]}
                    onChange={(e) =>
                      updateActive({
                        radar: { ...activeDossier.radar, [dim.key]: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-rose-500"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PIZARRA RIVAL & JUGADORES CLAVE */}
      {activeDossier && activeTab === 'pizarra_jugadores' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Interactive Hazard & Exploitable Space Pitch */}
          <div className="xl:col-span-5 sp-neon-card p-5 space-y-3 text-xs" style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-emerald-500" />
                  <span>Mapa Táctico del Rival ({activeDossier.formation})</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Hacé clic en la cancha para fijar zonas de peligro o espacios explotables
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateActive({ pitchPins: [] })}
                className="text-[11px] text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Limpiar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                {(
                  [
                    { id: 'peligro', label: 'Peligro' },
                    { id: 'espacio', label: 'Espacio' },
                    { id: 'presion', label: 'Presión' },
                  ] as Array<{ id: ZonePinKind; label: string }>
                ).map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setPinKind(k.id)}
                    className={`py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      pinKind === k.id
                        ? k.id === 'peligro'
                          ? 'bg-rose-500 text-white'
                          : k.id === 'espacio'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-amber-500 text-slate-950'
                        : 'text-slate-500'
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={pinLabel}
                onChange={(e) => setPinLabel(e.target.value)}
                placeholder="Etiqueta de zona (ej. Espalda #3)"
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-emerald-500/30 bg-emerald-950">
              <svg viewBox="0 0 100 62.5" onClick={handleAddPitchPin} className="w-full h-full block cursor-crosshair">
                <rect x="0" y="0" width="100" height="62.5" fill="#064e3b" />
                {[0, 20, 40, 60, 80].map((s) => (
                  <rect key={s} x={s} y="0" width="10" height="62.5" fill="#065f46" opacity="0.45" />
                ))}
                <rect x="2" y="2" width="96" height="58.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <line x1="50" y1="2" x2="50" y2="60.5" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <circle cx="50" cy="31.25" r="8.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <rect x="2" y="15.5" width="13.5" height="31.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />
                <rect x="84.5" y="15.5" width="13.5" height="31.5" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.55" />

                {/* Rival Formation Positions */}
                {RIVAL_FORMATION_NODES[activeDossier.formation].map((node, idx) => (
                  <g key={`${node.label}_${idx}`}>
                    <circle
                      cx={node.x}
                      cy={(node.y / 100) * 62.5}
                      r="3"
                      fill="#C83246"
                      stroke="#ffffff"
                      strokeWidth="0.45"
                      opacity="0.9"
                    />
                    <text
                      x={node.x}
                      y={(node.y / 100) * 62.5 + 1.1}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="2.2"
                      fontWeight="bold"
                    >
                      {node.label}
                    </text>
                  </g>
                ))}

                {/* Custom Analyst Pins */}
                {activeDossier.pitchPins.map((pin) => {
                  const cy = (pin.y / 100) * 62.5;
                  const stroke =
                    pin.kind === 'peligro' ? '#C83246' : pin.kind === 'espacio' ? '#2E8B6D' : '#C68A32';
                  return (
                    <g key={pin.id}>
                      <circle cx={pin.x} cy={cy} r="5.5" fill={stroke} opacity="0.28" stroke={stroke} strokeWidth="0.6" />
                      <text x={pin.x} y={cy - 6.5} textAnchor="middle" fill="#ffffff" fontSize="2.6" fontWeight="bold">
                        {pin.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {activeDossier.pitchPins.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {activeDossier.pitchPins.map((pin) => (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() =>
                      updateActive({
                        pitchPins: activeDossier.pitchPins.filter((p) => p.id !== pin.id),
                      })
                    }
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-800 text-[11px] flex items-center gap-1 cursor-pointer hover:border-rose-500"
                  >
                    <span
                      className={
                        pin.kind === 'peligro'
                          ? 'text-rose-500 font-semibold'
                          : pin.kind === 'espacio'
                          ? 'text-emerald-500 font-semibold'
                          : 'text-amber-500 font-semibold'
                      }
                    >
                      {pin.label}
                    </span>
                    <X className="w-3 h-3 text-slate-400" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Key Players Scouting Roster */}
          <div className="xl:col-span-7 sp-neon-card p-5 space-y-4 text-xs" style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Users className="w-4 h-4 text-rose-500" />
              <span>Jugadores Clave &amp; Plan de Neutralización ({activeDossier.keyPlayers.length})</span>
            </h3>

            <form
              onSubmit={handleAddKeyPlayer}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5"
            >
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={kpForm.shirtNumber}
                  onChange={(e) => setKpForm((f) => ({ ...f, shirtNumber: Number(e.target.value) }))}
                  placeholder="#"
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono"
                />
                <input
                  type="text"
                  required
                  value={kpForm.name}
                  onChange={(e) => setKpForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Nombre jugador rival"
                  className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
                <select
                  value={kpForm.position}
                  onChange={(e) =>
                    setKpForm((f) => ({ ...f, position: e.target.value as RivalKeyPlayer['position'] }))
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono"
                >
                  <option value="ARQ">ARQ</option>
                  <option value="DEF">DEF</option>
                  <option value="MED">MED</option>
                  <option value="DEL">DEL</option>
                </select>
                <select
                  value={kpForm.foot}
                  onChange={(e) => setKpForm((f) => ({ ...f, foot: e.target.value as RivalKeyPlayer['foot'] }))}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <option value="Derecho">Derecho</option>
                  <option value="Zurdo">Zurdo</option>
                  <option value="Ambidiestro">Ambidiestro</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={kpForm.profileNote}
                  onChange={(e) => setKpForm((f) => ({ ...f, profileNote: e.target.value }))}
                  placeholder="Tendencia ofensiva / fortaleza principal"
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
                <input
                  type="text"
                  value={kpForm.neutralizePlan}
                  onChange={(e) => setKpForm((f) => ({ ...f, neutralizePlan: e.target.value }))}
                  placeholder="Consigna defensiva para neutralizarlo"
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">Amenaza:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setKpForm((f) => ({ ...f, threatLevel: n }))}
                      className="cursor-pointer"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          n <= kpForm.threatLevel ? 'text-amber-400 fill-amber-400' : 'text-slate-500'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold cursor-pointer"
                >
                  Agregar Jugador Clave
                </button>
              </div>
            </form>

            {activeDossier.keyPlayers.length === 0 ? (
              <p className="text-slate-500 text-center py-6">
                Sin jugadores clave cargados todavía. Registrá dorsales peligrosos arriba.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeDossier.keyPlayers.map((kp) => (
                  <div key={kp.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-rose-500">#{kp.shirtNumber}</span>
                        <span className="font-semibold text-sm">{kp.name}</span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {kp.position} · {kp.foot} · Amenaza {kp.threatLevel}/5
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400">{kp.profileNote}</p>
                      <p className="text-emerald-600 dark:text-emerald-400 font-medium">
                        Plan: {kp.neutralizePlan}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateActive({
                          keyPlayers: activeDossier.keyPlayers.filter((item) => item.id !== kp.id),
                        })
                      }
                      className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BALÓN PARADO RIVAL (ABP) */}
      {activeDossier && activeTab === 'abp' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <div className="lg:col-span-6 sp-neon-card p-5 space-y-4" style={{ '--neon-accent': '#C96846' } as React.CSSProperties}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Flag className="w-4 h-4 text-amber-500" />
                <span>Zonas de Envío en Córners Ofensivos del Rival</span>
              </h3>
              <button
                type="button"
                onClick={() => navigateTo('abp_balon_parado')}
                className="text-xs font-semibold text-emerald-500 hover:underline cursor-pointer"
              >
                Abrir Pizarra ABP
              </button>
            </div>

            {/* Visual Attacking Box Zone Heatmap */}
            <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-emerald-500/30 bg-emerald-950">
              <svg viewBox="0 0 100 56" className="w-full h-full block">
                <rect x="0" y="0" width="100" height="56" fill="#064e3b" />
                <rect x="4" y="3" width="92" height="50" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.6" />
                <rect x="42" y="1" width="16" height="2" fill="none" stroke="#ffffff" strokeWidth="0.6" />
                <rect x="22" y="3" width="56" height="24" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.6" />
                <rect x="36" y="3" width="28" height="9" fill="none" stroke="#a7f3d0" strokeWidth="0.4" opacity="0.6" />

                {/* 1st Post Zone */}
                <rect x="33" y="5" width="11" height="10" rx="1.5" fill="#C83246" opacity="0.35" stroke="#DB6D7F" strokeWidth="0.5" />
                <text x="38.5" y="9.5" textAnchor="middle" fill="#ffffff" fontSize="2.8" fontWeight="bold">
                  {activeDossier.setPieces.offensiveCornerZones.primerPalo}%
                </text>
                <text x="38.5" y="13" textAnchor="middle" fill="#fecdd3" fontSize="2">
                  1° Palo
                </text>

                {/* Penalty Spot Zone */}
                <rect x="45" y="13" width="12" height="10" rx="1.5" fill="#C68A32" opacity="0.35" stroke="#DFB26D" strokeWidth="0.5" />
                <text x="51" y="17.5" textAnchor="middle" fill="#ffffff" fontSize="2.8" fontWeight="bold">
                  {activeDossier.setPieces.offensiveCornerZones.puntoPenal}%
                </text>
                <text x="51" y="21" textAnchor="middle" fill="#fde68a" fontSize="2">
                  Penal
                </text>

                {/* 2nd Post Zone */}
                <rect x="57" y="5" width="11" height="10" rx="1.5" fill="#3B7DDD" opacity="0.35" stroke="#7AAAE9" strokeWidth="0.5" />
                <text x="62.5" y="9.5" textAnchor="middle" fill="#ffffff" fontSize="2.8" fontWeight="bold">
                  {activeDossier.setPieces.offensiveCornerZones.segundoPalo}%
                </text>
                <text x="62.5" y="13" textAnchor="middle" fill="#bae6fd" fontSize="2">
                  2° Palo
                </text>

                {/* Edge / Short */}
                <rect x="42" y="29" width="16" height="8" rx="1.5" fill="#2E8B6D" opacity="0.3" stroke="#2E8B6D" strokeWidth="0.5" />
                <text x="50" y="33.5" textAnchor="middle" fill="#ffffff" fontSize="2.5" fontWeight="bold">
                  {activeDossier.setPieces.offensiveCornerZones.cortoRebote}% Corto/Rebote
                </text>
              </svg>
            </div>
          </div>

          <div className="lg:col-span-6 sp-neon-card p-5 space-y-4" style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            <h3 className="text-sm font-semibold">Configuración ABP del Rival</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Marcaje Defensivo en Córners</label>
                <select
                  value={activeDossier.setPieces.cornerDefenseMode}
                  onChange={(e) =>
                    updateActive({
                      setPieces: {
                        ...activeDossier.setPieces,
                        cornerDefenseMode: e.target.value as RivalDossier['setPieces']['cornerDefenseMode'],
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  <option value="Zonal Puro">Zonal Puro</option>
                  <option value="Mixto (3 Zonas + Marcas)">Mixto (3 Zonas + Marcas)</option>
                  <option value="Hombre a Hombre">Hombre a Hombre</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Ejecutante Principal</label>
                <input
                  type="text"
                  value={activeDossier.setPieces.primaryTaker}
                  onChange={(e) =>
                    updateActive({
                      setPieces: { ...activeDossier.setPieces, primaryTaker: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { key: 'primerPalo', label: '1° Palo %' },
                  { key: 'puntoPenal', label: 'Penal %' },
                  { key: 'segundoPalo', label: '2° Palo %' },
                  { key: 'cortoRebote', label: 'Corto %' },
                ] as const
              ).map((z) => (
                <div key={z.key}>
                  <label className="text-[10px] text-slate-500 block mb-1">{z.label}</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={activeDossier.setPieces.offensiveCornerZones[z.key]}
                    onChange={(e) =>
                      updateActive({
                        setPieces: {
                          ...activeDossier.setPieces,
                          offensiveCornerZones: {
                            ...activeDossier.setPieces.offensiveCornerZones,
                            [z.key]: Math.max(0, Math.min(100, Number(e.target.value))),
                          },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="text-[11px] text-slate-500 block mb-1">
                Movimientos de Bloqueo y Contraestrategia ABP
              </label>
              <textarea
                rows={4}
                value={activeDossier.setPieces.setPieceNotes}
                onChange={(e) =>
                  updateActive({
                    setPieces: { ...activeDossier.setPieces, setPieceNotes: e.target.value },
                  })
                }
                className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PLAN ANTI-RIVAL & MATCHUP */}
      {activeDossier && matchupEval && activeTab === 'plan_matchup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <div className="lg:col-span-6 sp-neon-card p-5 space-y-4" style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-emerald-500" />
              <span>Simulador de Emparejamiento (Nuestro Plan vs {activeDossier.clubName})</span>
            </h3>

            <div>
              <label className="text-[11px] text-slate-500 block mb-1.5">Nuestro Esquema Propuesto</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {FORMATIONS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setOurFormation(f)}
                    className={`py-1.5 rounded-lg font-mono font-semibold border cursor-pointer ${
                      ourFormation === f
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-500">Nuestra Presión Tras Pérdida</span>
                  <span className="font-mono font-bold tabular-nums">{ourPressing}%</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={98}
                  value={ourPressing}
                  onChange={(e) => setOurPressing(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-500">Velocidad de Circulación</span>
                  <span className="font-mono font-bold tabular-nums">{ourTempo}%</span>
                </div>
                <input
                  type="range"
                  min={35}
                  max={98}
                  value={ourTempo}
                  onChange={(e) => setOurTempo(Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{matchupEval.verdict}</span>
                <span className="text-xl font-mono font-bold text-emerald-500 tabular-nums">
                  {matchupEval.advantageScore}/100
                </span>
              </div>
              {matchupEval.keyEdges.map((edge) => (
                <p key={edge} className="flex items-start gap-2 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{edge}</span>
                </p>
              ))}
              {matchupEval.riskWarnings.map((warn) => (
                <p key={warn} className="flex items-start gap-2 text-amber-500">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{warn}</span>
                </p>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await createModuleItem({
                    moduleId: 'cuaderno_dt',
                    areaId: 'area_tactica',
                    title: `Plan Anti-${activeDossier.clubName} (${ourFormation} vs ${activeDossier.formation})`,
                    subtitle: matchupEval.keyEdges[0] || activeDossier.weaknesses,
                    category: activeDossier.competition,
                    status: 'Planificado',
                    metricValue: `Matchup ${matchupEval.advantageScore}/100`,
                    dateStr: new Date().toISOString().slice(0, 10),
                  });
                  navigateWithContext({ targetModuleId: 'cuaderno_dt' });
                }}
                className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Enviar Plan a Cuaderno DT</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('gemelo_digital_simulador')}
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-500 flex items-center gap-1.5 cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5 text-emerald-500" />
                <span>Simular Carga en Gemelo What-If</span>
              </button>
            </div>
          </div>

          {/* Counter-Strategy Microcycle Checklist */}
          <div className="lg:col-span-6 sp-neon-card p-5 space-y-3" style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-sky-500" />
              <span>Checklist de Entrenamiento Anti-Rival</span>
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTaskText.trim()) return;
                updateActive({
                  counterChecklist: [
                    ...activeDossier.counterChecklist,
                    { id: `cc_${Date.now()}`, label: newTaskText.trim(), done: false },
                  ],
                });
                setNewTaskText('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder="Ej. Practicar salida 3+1 ante presión alta..."
                className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
              >
                Agregar
              </button>
            </form>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeDossier.counterChecklist.map((task) => (
                <div key={task.id} className="py-2.5 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() =>
                        updateActive({
                          counterChecklist: activeDossier.counterChecklist.map((t) =>
                            t.id === task.id ? { ...t, done: !t.done } : t
                          ),
                        })
                      }
                      className="accent-emerald-500"
                    />
                    <span className={task.done ? 'line-through text-slate-400' : ''}>{task.label}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateActive({
                        counterChecklist: activeDossier.counterChecklist.filter((t) => t.id !== task.id),
                      })
                    }
                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: COMPARADOR, MULTIMEDIA & ARCHIVO */}
      {activeTab === 'archivo' && (
        <div className="space-y-5">
          {activeDossier && compareDossier && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 sp-neon-card p-5 space-y-3" style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">Comparativa Directa entre Rivales</h3>
                  <select
                    value={compareDossier.id}
                    onChange={(e) => setCompareRivalId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    {dossiers.map((d) => (
                      <option key={d.id} value={d.id}>
                        Comparar con: {d.clubName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={compareChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                      <XAxis dataKey="dim" tick={{ fill: chartTextColor, fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: chartTextColor, fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="A" name={activeDossier.clubName} fill="#C83246" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="B" name={compareDossier.clubName} fill="#3B7DDD" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 sp-neon-card p-5 space-y-3 text-xs" style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
                <h3 className="text-sm font-semibold">Clips, Pizarras y Evidencia de {activeDossier.clubName}</h3>
                <MediaAttachmentUploader
                  compact
                  isDark={isDark}
                  label="Adjuntar Video, Captura o Pizarra del rival"
                  attachments={rivalMedia}
                  onChange={(next) => {
                    setRivalMedia(next);
                    saveEntityMedia(activeDossier.id, next);
                  }}
                />
                <MediaAttachmentGallery entityId={activeDossier.id} compact />
              </div>
            </div>
          )}

          {/* Master Dossiers Table */}
          <div className="sp-neon-card p-5 space-y-3" style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Dossiers de Rivales ({filteredDossiers.length})</h3>
              <div className="relative w-60">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar rival, DT o esquema..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500">
                    <th className="py-2 pr-3">Club Rival</th>
                    <th className="py-2 pr-3">Sistema</th>
                    <th className="py-2 pr-3">Estilo</th>
                    <th className="py-2 pr-3 text-right">ELO</th>
                    <th className="py-2 pr-3 text-right">Amenaza</th>
                    <th className="py-2 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredDossiers.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold">{d.clubName}</p>
                        <p className="text-[11px] text-slate-500">
                          {d.competition} · DT {d.coachName}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 font-mono">{d.formation}</td>
                      <td className="py-2.5 pr-3">{d.pressingStyle}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{d.eloRating}</td>
                      <td className="py-2.5 pr-3 text-right font-mono font-bold text-rose-500 tabular-nums">
                        {d.threatLevel}/5
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(d.id);
                              setActiveTab('radiografia');
                            }}
                            className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold hover:bg-emerald-500/25 cursor-pointer"
                          >
                            Abrir
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateDossier(d)}
                            title="Duplicar dossier"
                            className="p-1 text-slate-400 hover:text-sky-500 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => exportRivalDossierPDF(d, activeInstitution.name)}
                            title="Exportar PDF"
                            className="p-1 text-slate-400 hover:text-emerald-500 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteDossier(d)}
                            title="Eliminar dossier"
                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Nuevo Dossier Rival */}
      {newOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateDossier}
            className="w-full max-w-lg p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-display font-bold flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-500" />
                <span>Crear Dossier de Scouting Rival</span>
              </h3>
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Nombre del Club Rival</label>
                <input
                  type="text"
                  required
                  value={newForm.clubName}
                  onChange={(e) => setNewForm((f) => ({ ...f, clubName: e.target.value }))}
                  placeholder="Ej. Ferro Unido"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Competición</label>
                <input
                  type="text"
                  value={newForm.competition}
                  onChange={(e) => setNewForm((f) => ({ ...f, competition: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Director Técnico Rival</label>
                <input
                  type="text"
                  value={newForm.coachName}
                  onChange={(e) => setNewForm((f) => ({ ...f, coachName: e.target.value }))}
                  placeholder="Ej. M. Gallardo"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Sistema Táctico</label>
                <select
                  value={newForm.formation}
                  onChange={(e) => setNewForm((f) => ({ ...f, formation: e.target.value as RivalFormation }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono"
                >
                  {FORMATIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Estilo Defensivo</label>
                <select
                  value={newForm.pressingStyle}
                  onChange={(e) =>
                    setNewForm((f) => ({ ...f, pressingStyle: e.target.value as PressingStyle }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  {PRESSING_STYLES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Rating ELO (55–95)</label>
                <input
                  type="number"
                  min={55}
                  max={95}
                  value={newForm.eloRating}
                  onChange={(e) => setNewForm((f) => ({ ...f, eloRating: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold cursor-pointer"
              >
                Crear Dossier
              </button>
            </div>
          </form>
        </div>
      )}

      <Stage15CapabilityWorkbench
        lockedCapabilityCodes={['AX-15-046']}
        showAuditMatrix={false}
        compactMode={true}
        title="Ficha de Rivales de Combate con Notas Técnicas y Guardia Habitual"
        subtitle="Lectura de guardia preferida, patrones de entrada/contraataque y plan táctico sin contenido clínico."
      />
    </div>
  );
};
