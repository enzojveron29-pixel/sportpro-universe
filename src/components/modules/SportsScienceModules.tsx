import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { SYSTEM_MODULES } from '../../data/catalog';
import { useSportPro } from '../../context/SportProContext';
import { toLocalDateISO } from '../../lib/calendarUtils';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { ExerciseLibraryStudio } from './exercises/ExerciseLibraryStudio';
import { EvaluacionFisicaProModule } from './EvaluacionFisicaProModule';
import {
  AntidopingTueRecord,
  EvaluationTestRecord,
  FemaleCycleEntry,
  GpsSessionRecord,
  IsakRecord,
  KineInjuryCase,
  NutritionPlanRecord,
  ProgressionPRRecord,
  PsychologyEntry,
  SaludAthleteProfile,
  SaludStoreState,
  SleepCircadianEntry,
  WellnessCheckIn,
  buildSeedSaludStore,
  exportSaludModuleCSV,
} from '../../lib/saludUtils';
import { SaludHeaderAndRosterBar } from './salud/SaludHeaderAndRosterBar';
import { SaludPerformanceOverviewTab } from './salud/SaludPerformanceOverviewTab';
import { SaludClinicalMedicalTab } from './salud/SaludClinicalMedicalTab';
import { SaludLoadTelemetryTab } from './salud/SaludLoadTelemetryTab';
import { SaludLabBiometricsTab } from './salud/SaludLabBiometricsTab';
import { Stage3CapabilityWorkbench } from './shared/Stage3CapabilityWorkbench';
import { Stage4CapabilityWorkbench } from './shared/Stage4CapabilityWorkbench';
import { Stage5CapabilityWorkbench } from './shared/Stage5CapabilityWorkbench';
import { Stage6CapabilityWorkbench } from './shared/Stage6CapabilityWorkbench';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage9CapabilityWorkbench } from './shared/Stage9CapabilityWorkbench';
import { Stage11CapabilityWorkbench } from './shared/Stage11CapabilityWorkbench';
import { Stage12CapabilityWorkbench } from './shared/Stage12CapabilityWorkbench';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import {
  isDerivedClinicalViewerStage5Pure,
  isKineClinicalAuthorStage5Pure,
} from '../../lib/athlonixStage5Pure';

export const SportsScienceModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  if (moduleId === 'ejercicios') {
    return <ExerciseLibraryStudio />;
  }
  if (moduleId === 'evaluaciones') {
    return <EvaluacionFisicaProModule />;
  }
  return <SportsScienceModulesInner moduleId={moduleId} />;
};

const SportsScienceModulesInner: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const {
    lastSignatureDataUrl,
    moduleItems,
    createModuleItem,
    updateModuleItemStatus,
    softDeleteModuleItem,
    activeInstitution,
    effectiveRole,
    activeAx02Role,
    theme,
    addNotification,
    logAudit,
  } = useSportPro();

  const isDark = theme === 'dark';
  const canViewClinicalDetails =
    isKineClinicalAuthorStage5Pure(effectiveRole, activeAx02Role?.code) ||
    isDerivedClinicalViewerStage5Pure(activeAx02Role?.code);
  const modInfo = SYSTEM_MODULES.find((m) => m.id === moduleId);
  const storageKey = `sportpro_salud_v2_${activeInstitution.id}`;
  const todayISO = toLocalDateISO(new Date());

  const hydrateStore = (raw: string | null): SaludStoreState => {
    const seed = buildSeedSaludStore(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<SaludStoreState>;
      if (parsed && Array.isArray(parsed.athletes) && parsed.athletes.length > 0) {
        return {
          athletes: parsed.athletes,
          evaluations: Array.isArray(parsed.evaluations) ? parsed.evaluations : seed.evaluations,
          progressions: Array.isArray(parsed.progressions) ? parsed.progressions : seed.progressions,
          injuries: Array.isArray(parsed.injuries) ? parsed.injuries : seed.injuries,
          gpsSessions: Array.isArray(parsed.gpsSessions) ? parsed.gpsSessions : seed.gpsSessions,
          nutritionPlans: Array.isArray(parsed.nutritionPlans)
            ? parsed.nutritionPlans
            : seed.nutritionPlans,
          wellnessLogs: Array.isArray(parsed.wellnessLogs) ? parsed.wellnessLogs : seed.wellnessLogs,
          psychLogs: Array.isArray(parsed.psychLogs) ? parsed.psychLogs : seed.psychLogs,
          sleepLogs: Array.isArray(parsed.sleepLogs) ? parsed.sleepLogs : seed.sleepLogs,
          femaleCycleLogs: Array.isArray(parsed.femaleCycleLogs)
            ? parsed.femaleCycleLogs
            : seed.femaleCycleLogs,
          isakLogs: Array.isArray(parsed.isakLogs) ? parsed.isakLogs : seed.isakLogs,
          tueRecords: Array.isArray(parsed.tueRecords) ? parsed.tueRecords : seed.tueRecords,
        };
      }
    } catch {
      // fallback to seed
    }
    return seed;
  };

  const [store, setStore] = useState<SaludStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedSaludStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedSaludStore(activeInstitution.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore storage quota
    }
  }, [storageKey, store]);

  const [selectedAthleteId, setSelectedAthleteId] = useState<string>(
    () => store.athletes[0]?.id || 'ath_1'
  );
  const [toastMsg, setToastMsg] = useState('');
  const [newEntryTitle, setNewEntryTitle] = useState('');
  const [newEntryMetric, setNewEntryMetric] = useState('');
  const [recordMedia, setRecordMedia] = useState<MediaAttachment[]>([]);

  const selectedAthlete = useMemo(() => {
    return store.athletes.find((a) => a.id === selectedAthleteId) || store.athletes[0];
  }, [store.athletes, selectedAthleteId]);

  const records = useMemo(
    () =>
      moduleItems.filter(
        (i) => !i.deleted && i.institutionId === activeInstitution.id && i.moduleId === moduleId
      ),
    [moduleItems, activeInstitution.id, moduleId]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  const syncRecord = (
    title: string,
    subtitle: string,
    status: string,
    metricValue: string,
    level: 'info' | 'warning' | 'critical' = 'info'
  ) => {
    void createModuleItem({
      moduleId,
      areaId: 'area_salud',
      title,
      subtitle,
      category: selectedAthlete?.category,
      status,
      metricValue,
    });
    logAudit('Registro Ciencias del Deporte', moduleId, `${title} (${metricValue})`);
    if (level !== 'info') {
      addNotification({
        title: `${modInfo?.shortTitle ?? 'Salud'}: Alerta Clínica`,
        body: `${title} — ${subtitle}`,
        level,
        moduleId,
      });
    }
    showToast(`${title} guardado en legajo institucional.`);
  };

  const handleExportCsv = () => {
    if (moduleId === 'evaluaciones') {
      exportSaludModuleCSV(
        'evaluaciones',
        ['Fecha', 'Deportista', 'Bateria', 'Test', 'Marca', 'Unidad', 'Benchmark', 'Percentil'],
        store.evaluations.map((e) => [
          e.dateISO,
          e.athleteName,
          e.battery,
          e.testName,
          e.value,
          e.unit,
          e.benchmark,
          e.percentile,
        ])
      );
      return;
    }
    if (moduleId === 'ficha_medica') {
      exportSaludModuleCSV(
        'ficha_medica',
        ['Deportista', 'DNI', 'Categoria', 'Estado Apto', 'Vencimiento', 'Grupo', 'Alergias', 'ECG'],
        store.athletes.map((a) => [
          a.name,
          a.dni,
          a.category,
          a.medicalStatus,
          a.medicalValidUntil,
          a.bloodType,
          a.allergies,
          a.ecgDone ? 'Si' : 'Pendiente',
        ])
      );
      return;
    }
    if (moduleId === 'telemetria_gps') {
      exportSaludModuleCSV(
        'telemetria_gps',
        ['Fecha', 'Deportista', 'Tipo', 'Duracion', 'Distancia', 'HSR', 'Sprint', 'VMax', 'ACWR'],
        store.gpsSessions.map((g) => [
          g.dateISO,
          g.athleteName,
          g.sessionType,
          g.durationMin,
          g.totalDistanceM,
          g.hsrMeters,
          g.sprintMeters,
          g.maxSpeedKmh,
          g.acwr,
        ])
      );
      return;
    }
    exportSaludModuleCSV(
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
      areaId: 'area_salud',
      title: newEntryTitle.trim(),
      subtitle: `${selectedAthlete?.name ?? 'Plantel'} · ${modInfo?.title ?? moduleId}`,
      status: 'Validado',
      metricValue: newEntryMetric.trim() || 'Nominal',
      mediaAttachments: recordMedia,
    });
    logAudit('Registro Manual Salud', moduleId, newEntryTitle.trim());
    setNewEntryTitle('');
    setNewEntryMetric('');
    setRecordMedia([]);
    showToast('Registro clínico adjuntado.');
  };

  const surface = isDark ? 'sp-neon-card text-slate-100' : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  return (
    <div className="space-y-5">
      <SaludHeaderAndRosterBar
        moduleId={moduleId}
        athletes={store.athletes}
        selectedAthleteId={selectedAthlete?.id || ''}
        onSelectAthlete={setSelectedAthleteId}
        onExportCsv={handleExportCsv}
        isDark={isDark}
      />

      {toastMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-medium flex items-center justify-between">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Group 1: Progreso 360, Evaluaciones, Lab Progresión */}
      {(moduleId === 'progreso_360' ||
        moduleId === 'evaluaciones' ||
        moduleId === 'laboratorio_progresion') &&
        selectedAthlete && (
          <SaludPerformanceOverviewTab
            moduleId={moduleId}
            store={store}
            selectedAthlete={selectedAthlete}
            isDark={isDark}
            institutionName={activeInstitution.name}
            onAddEvaluation={(rec: EvaluationTestRecord) => {
              setStore((prev) => ({ ...prev, evaluations: [rec, ...prev.evaluations] }));
              syncRecord(
                `${rec.testName} — ${rec.athleteName}`,
                `${rec.battery} · P${rec.percentile}`,
                'Validado',
                `${rec.value} ${rec.unit}`
              );
            }}
            onAddProgressionPoint={(prId: string, value: number) => {
              setStore((prev) => ({
                ...prev,
                progressions: prev.progressions.map((p) =>
                  p.id === prId
                    ? {
                        ...p,
                        currentValue: value,
                        dateISO: todayISO,
                        history: [...p.history, { dateISO: todayISO, value }],
                      }
                    : p
                ),
              }));
              showToast(`Marca actualizada a ${value}.`);
            }}
            onCreateProgressionTrack={(rec: ProgressionPRRecord) => {
              setStore((prev) => ({ ...prev, progressions: [rec, ...prev.progressions] }));
              syncRecord(
                `PR Track: ${rec.exerciseOrTest}`,
                `${rec.athleteName} · Meta ${rec.targetValue} ${rec.unit}`,
                'Activo',
                `${rec.currentValue} ${rec.unit}`
              );
            }}
          />
        )}

      {/* Group 2: Ficha Médica, Kinesiología RTP, Antidopaje */}
      {(moduleId === 'ficha_medica' ||
        moduleId === 'kinesiologia_rtp' ||
        moduleId === 'antidopaje') &&
        selectedAthlete && (
          <SaludClinicalMedicalTab
            moduleId={moduleId}
            store={store}
            selectedAthlete={selectedAthlete}
            isDark={isDark}
            institutionName={activeInstitution.name}
            lastSignatureDataUrl={lastSignatureDataUrl}
            canViewClinicalDetails={canViewClinicalDetails}
            onUpdateAthlete={(athId, patch) => {
              setStore((prev) => ({
                ...prev,
                athletes: prev.athletes.map((a) => (a.id === athId ? { ...a, ...patch } : a)),
              }));
            }}
            onAddAthlete={(ath: SaludAthleteProfile) => {
              setStore((prev) => ({ ...prev, athletes: [ath, ...prev.athletes] }));
              setSelectedAthleteId(ath.id);
              syncRecord(`Ficha Médica ${ath.name}`, `DNI ${ath.dni}`, ath.medicalStatus, ath.bloodType);
            }}
            onUpdateInjury={(injuryId, patch) => {
              setStore((prev) => ({
                ...prev,
                injuries: prev.injuries.map((inj) =>
                  inj.id === injuryId ? { ...inj, ...patch } : inj
                ),
              }));
            }}
            onAddInjury={(inj: KineInjuryCase) => {
              setStore((prev) => ({ ...prev, injuries: [inj, ...prev.injuries] }));
              syncRecord(
                `Lesión RTP: ${inj.athleteName}`,
                inj.injuryTitle,
                inj.status,
                `Fase ${inj.rtpPhase}/5`,
                'warning'
              );
            }}
            onAddTue={(tue: AntidopingTueRecord) => {
              setStore((prev) => ({ ...prev, tueRecords: [tue, ...prev.tueRecords] }));
              syncRecord(
                `${tue.tueCode} · ${tue.athleteName}`,
                tue.substanceOrMed,
                tue.status,
                tue.validUntilISO
              );
            }}
            onUpdateTueStatus={(tueId, status) => {
              setStore((prev) => ({
                ...prev,
                tueRecords: prev.tueRecords.map((t) => (t.id === tueId ? { ...t, status } : t)),
              }));
            }}
          />
        )}

      {/* Group 3: Telemetría GPS, Wellness, Psicología, Sueño, Salud Femenina */}
      {(moduleId === 'telemetria_gps' ||
        moduleId === 'recuperacion_wellness' ||
        moduleId === 'psicologia_deportiva' ||
        moduleId === 'cronobiologia_sueno' ||
        moduleId === 'salud_femenina') &&
        selectedAthlete && (
          <SaludLoadTelemetryTab
            moduleId={moduleId}
            store={store}
            selectedAthlete={selectedAthlete}
            isDark={isDark}
            onAddGps={(rec: GpsSessionRecord) => {
              setStore((prev) => ({ ...prev, gpsSessions: [rec, ...prev.gpsSessions] }));
              syncRecord(
                `GPS ${rec.athleteName} · ${rec.sessionType}`,
                `${rec.totalDistanceM} m · HSR ${rec.hsrMeters} m`,
                rec.acwr > 1.5 ? 'Riesgo Carga' : 'Validado',
                `ACWR ${rec.acwr.toFixed(2)}`,
                rec.acwr > 1.5 ? 'warning' : 'info'
              );
            }}
            onAddWellness={(rec: WellnessCheckIn) => {
              setStore((prev) => ({ ...prev, wellnessLogs: [rec, ...prev.wellnessLogs] }));
              syncRecord(
                `Wellness ${rec.athleteName}`,
                rec.recommendation,
                rec.scorePct >= 75 ? 'Óptimo' : 'Seguimiento',
                `${rec.scorePct}%`,
                rec.scorePct < 60 ? 'warning' : 'info'
              );
            }}
            onAddPsych={(rec: PsychologyEntry) => {
              setStore((prev) => ({ ...prev, psychLogs: [rec, ...prev.psychLogs] }));
              syncRecord(
                `Check-in Mental ${rec.athleteName}`,
                rec.protocol,
                rec.somaticAnxiety >= 7 ? 'Contención' : 'Óptimo',
                `${rec.readinessPct}%`
              );
            }}
            onAddSleep={(rec: SleepCircadianEntry) => {
              setStore((prev) => ({ ...prev, sleepLogs: [rec, ...prev.sleepLogs] }));
              syncRecord(
                `Sueño ${rec.athleteName} (${rec.hoursSlept} h)`,
                `Eficiencia ${rec.sleepEfficiencyPct}% · ${rec.chronotype}`,
                rec.hoursSlept >= 7.5 ? 'Recuperado' : 'Déficit Sueño',
                `${rec.hoursSlept} h`
              );
            }}
            onAddCycle={(rec: FemaleCycleEntry) => {
              setStore((prev) => ({
                ...prev,
                femaleCycleLogs: [rec, ...prev.femaleCycleLogs],
              }));
              syncRecord(
                `Ciclo ${rec.athleteName} — ${rec.phase}`,
                `Día ${rec.cycleDay}/${rec.cycleLength} · ${rec.loadAdjustment}`,
                'Activo',
                rec.phase
              );
            }}
          />
        )}

      {/* Group 4: Nutrición, Bio-Banding, Biomecánica, Neuro, Termorregulación, VO2/Lactato, ISAK, Fuerza-Velocidad */}
      {(moduleId === 'nutricion' ||
        moduleId === 'cantera_biobanding' ||
        moduleId === 'biomecanica' ||
        moduleId === 'neuro_deporte' ||
        moduleId === 'termoregulacion_hidratacion' ||
        moduleId === 'fisiologia_vo2_lactato' ||
        moduleId === 'antropometria_isak' ||
        moduleId === 'perfil_fuerza_velocidad') &&
        selectedAthlete && (
          <SaludLabBiometricsTab
            moduleId={moduleId}
            store={store}
            selectedAthlete={selectedAthlete}
            isDark={isDark}
            onSaveNutrition={(rec: NutritionPlanRecord) => {
              setStore((prev) => ({
                ...prev,
                nutritionPlans: [rec, ...prev.nutritionPlans],
              }));
              syncRecord(
                `Plan Nutricional ${rec.athleteName}`,
                `${rec.goal} · P ${rec.proteinGr}g / C ${rec.carbsGr}g / G ${rec.fatsGr}g`,
                'Activo',
                `${rec.targetKcal} kcal`
              );
            }}
            onSaveIsak={(rec: IsakRecord) => {
              setStore((prev) => ({ ...prev, isakLogs: [rec, ...prev.isakLogs] }));
              syncRecord(
                `ISAK ${rec.athleteName}`,
                `Σ6 ${rec.sum6Mm} mm · ${rec.somatotype}`,
                'Validado',
                `${rec.bodyFatPct}% Grasa`
              );
            }}
            onSaveLabRecord={(title, subtitle, status, metricValue) => {
              syncRecord(title, subtitle, status, metricValue);
            }}
          />
        )}

      <Stage3CapabilityWorkbench
        defaultCategoryIds={['3.9']}
        showAuditMatrix={false}
        compactMode={true}
        title="Coordinación del Equipo Interdisciplinario"
        subtitle="Alertas de riesgo físico, plan de recuperación conjunto, alergias/hidratación con fuente y validación profesional, cargas adaptadas y restricciones operativas visibles sin exponer diagnósticos clínicos."
      />

      <Stage4CapabilityWorkbench
        defaultCategoryIds={['4.4', '4.9', '4.10']}
        showAuditMatrix={false}
        compactMode={true}
        title="Preparación Física, Simetría LSI, Monitoreo y Coordinación Salud"
        subtitle="Aterrizajes, índice de simetría bilateral (LSI), tolerancia semanal, alertas estímulo-respuesta, aptitud operativa y coordinación reservada con Kinesiología y Nutrición."
      />

      {moduleId === 'kinesiologia_rtp' && (
        <>
          <Stage5CapabilityWorkbench
            showAuditMatrix={true}
            compactMode={false}
            selectedAthleteId={selectedAthlete?.id}
            selectedAthleteName={selectedAthlete?.name}
          />
          <Stage9CapabilityWorkbench
            lockedCapabilityCodes={['AX-09-005', 'AX-09-073', 'AX-09-079', 'AX-09-080']}
            showAuditMatrix={false}
            compactMode={true}
            title="Restricciones Declaradas en Sala, Retorno Gradual y Derivación desde PT"
            subtitle="Coordinación no clínica entre Entrenadores Personales y Kinesiología ante molestias declaradas o seguimiento de tolerancia."
          />
          <Stage12CapabilityWorkbench
            lockedCapabilityCodes={['AX-12-086', 'AX-12-088']}
            showAuditMatrix={false}
            compactMode={true}
            title="Actualización Kinésica y Prevención de Lesiones para Staff"
            subtitle="Formación continua para profesionales de Salud habilitados, con fuente verificable y validación matriculada."
          />
          <Stage15CapabilityWorkbench
            lockedCapabilityCodes={['AX-15-027', 'AX-15-029']}
            showAuditMatrix={false}
            compactMode={true}
            title="Restricción Temporal de Contacto Marcial y Reintegro Progresivo al Tatami"
            subtitle="Registro reservado a profesionales autorizados sobre restricción de contacto físico y pautas graduales no diagnósticas de retorno tras pausa."
          />
          <Stage17CapabilityWorkbench
            lockedCapabilityCodes={['AX-17-001', 'AX-17-012', 'AX-17-038', 'AX-17-071', 'AX-17-072', 'AX-17-075', 'AX-17-078']}
            showAuditMatrix={false}
            compactMode={true}
            title="Derivación No Clínica Cabina -> Kinesiología y Planteles Postpartido"
            subtitle="Canal reservado ante síntomas o molestias hacia kinesiología sin diagnóstico automático, más coordinación operativa de planteles."
          />
        </>
      )}
      {moduleId === 'ficha_medica' && (
        <Stage5CapabilityWorkbench
          defaultCategoryIds={['5.8', '5.9']}
          showAuditMatrix={false}
          compactMode={true}
          selectedAthleteId={selectedAthlete?.id}
          selectedAthleteName={selectedAthlete?.name}
          title="Documentación Clínica Protegida & Derivación Kinésica"
          subtitle="Notas clínicas bloqueadas post-cierre, correcciones aditivas, exportación minimizada y coordinación médica."
        />
      )}
      {(moduleId === 'nutricion' || moduleId === 'psicologia_deportiva') && (
        <Stage5CapabilityWorkbench
          defaultCategoryIds={['5.9']}
          showAuditMatrix={false}
          compactMode={true}
          selectedAthleteId={selectedAthlete?.id}
          selectedAthleteName={selectedAthlete?.name}
          title="Coordinación Interdisciplinaria con Kinesiología"
          subtitle="Derivaciones, pautas funcionales no-clínicas y articulación con Nutrición y Psicología Deportiva."
        />
      )}
      {(moduleId === 'evaluaciones' || moduleId === 'biomecanica' || moduleId === 'progreso_360' || moduleId === 'laboratorio_progresion') && (
        <>
          <Stage5CapabilityWorkbench
            defaultCategoryIds={['5.2', '5.6']}
            showAuditMatrix={false}
            compactMode={true}
            selectedAthleteId={selectedAthlete?.id}
            selectedAthleteName={selectedAthlete?.name}
            title="Medición Funcional & Criterios de Retorno Deportivo RTW"
            subtitle="ROM articular, MMT, equilibrio, saltos bajo protocolo y matriz objetiva de retorno a actividad."
          />
          {(moduleId === 'evaluaciones' || moduleId === 'progreso_360' || moduleId === 'laboratorio_progresion') && (
            <>
              <Stage9CapabilityWorkbench
                defaultCategoryIds={['9.1', '9.5']}
                showAuditMatrix={false}
                compactMode={true}
                title="Alta Inicial, Evaluación Base No Clínica y Progresión de Fuerza PT"
                subtitle="Entrevista de objetivos, disponibilidad, marcas personales 1RM Epley, comparativa por ciclos y reevaluaciones programadas."
              />
              {moduleId === 'evaluaciones' && (
                <>
                  <Stage11CapabilityWorkbench
                    defaultCategoryIds={['11.3']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Evaluación por Competencias, Rúbricas, Portafolio e Informes Descriptivos de Trayectoria"
                    subtitle="Constructor por competencia, banco de preguntas, recuperatorios, progreso estudiantil y emisión PDF de trayectoria no clínica."
                  />
                  <Stage12CapabilityWorkbench
                    defaultCategoryIds={['12.4', '12.5']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Evaluación de Competencias, Prácticas Simuladas y Observación en Campo"
                    subtitle="Rúbricas ponderadas, casos prácticos, evaluación por pares, simulaciones con checklist y acta final por criterio."
                  />
                  <Stage14CapabilityWorkbench
                    lockedCapabilityCodes={['AX-14-001', 'AX-14-010', 'AX-14-027', 'AX-14-028', 'AX-14-037', 'AX-14-038']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Evaluaciones Acuáticas: Adaptación Inicial, Pase de Nivel, Suficiencia Profunda y Tests Cronometrados"
                    subtitle="Valoración pedagógica de ingreso al agua, promoción de escuela de natación, autonomía sin flotadores y marcas de 25m/50m/100m."
                  />
                  <Stage15CapabilityWorkbench
                    lockedCapabilityCodes={['AX-15-006', 'AX-15-008', 'AX-15-020', 'AX-15-033', 'AX-15-037', 'AX-15-060', 'AX-15-083']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Evaluaciones Marciales: Katas, Actas de Cinturón, Reacción/Velocidad y Conducción Docente"
                    subtitle="Evaluación de formas, acta digital de examen, comparador entre ciclos, test de reacción, velocidad de golpeo y autonomía."
                  />
                  <Stage17CapabilityWorkbench
                    lockedCapabilityCodes={['AX-17-018', 'AX-17-027', 'AX-17-030', 'AX-17-073', 'AX-17-078']}
                    showAuditMatrix={false}
                    compactMode={true}
                    title="Comparador de Confort Percibido y Preferencias de Recuperación"
                    subtitle="Seguimiento longitudinal de presión tolerada, confort entre visitas y resumen no clínico."
                  />
                </>
              )}
            </>
          )}
        </>
      )}
      {moduleId === 'gps_cargas' && (
        <Stage15CapabilityWorkbench
          lockedCapabilityCodes={['AX-15-036', 'AX-15-039', 'AX-15-040']}
          showAuditMatrix={false}
          compactMode={true}
          title="Cargas Específicas por Asalto, Recuperación Entre Rounds y Carga Técnica de Combate"
          subtitle="Seguimiento de resistencia por asaltos, caída FC en 60s de descanso y carga técnica acumulada en tatami."
        />
      )}

      {(moduleId === 'nutricion' ||
        moduleId === 'antropometria_isak' ||
        moduleId === 'termoregulacion_hidratacion') && (
        <Stage6CapabilityWorkbench
          defaultCategoryIds={
            moduleId === 'antropometria_isak'
              ? ['6.2', '6.1']
              : moduleId === 'termoregulacion_hidratacion'
                ? ['6.5', '6.4']
                : undefined
          }
          showAuditMatrix={true}
          compactMode={false}
          selectedAthleteId={selectedAthlete?.id}
          selectedAthleteName={selectedAthlete?.name}
        />
      )}
      {moduleId === 'nutricion' && (
        <>
          <Stage7CapabilityWorkbench
            defaultCategoryIds={['7.1', '7.2', '7.3', '7.4', '7.7']}
            showAuditMatrix={true}
            compactMode={false}
            selectedAthleteId={selectedAthlete?.id}
            selectedAthleteName={selectedAthlete?.name}
            title="Recetario Deportivo, Aprobación Profesional de Menús, Composición Local y Dietas Autorizadas"
            subtitle="Cálculo nutricional desde tabla local ARGENFOODS/USDA, comparación de variantes, aprobación profesional de menús y resguardo de dietas especiales."
          />
          <Stage12CapabilityWorkbench
            lockedCapabilityCodes={['AX-12-087']}
            showAuditMatrix={false}
            compactMode={true}
            title="Capacitación en Nutrición Deportiva con Fuente y Validación Matriculada"
            subtitle="Contenidos formativos referenciales para staff con bibliografía citada, nota estimativa y firma profesional (sin dietas automáticas)."
          />
        </>
      )}
      {moduleId === 'ficha_medica' && (
        <>
          <Stage6CapabilityWorkbench
            lockedCapabilityCodes={['AX-06-004', 'AX-06-010', 'AX-06-082', 'AX-06-096', 'AX-06-097']}
            showAuditMatrix={false}
            compactMode={true}
            selectedAthleteId={selectedAthlete?.id}
            selectedAthleteName={selectedAthlete?.name}
            title="Alergias Declaradas, Consentimientos Nutricionales e Interconsultas"
            subtitle="Dossier de alergias con fuente y validación profesional, consentimientos de menores y derivación interdisciplinaria segura."
          />
          <Stage7CapabilityWorkbench
            lockedCapabilityCodes={[
              'AX-07-011',
              'AX-07-012',
              'AX-07-015',
              'AX-07-037',
              'AX-07-064',
              'AX-07-065',
              'AX-07-075',
            ]}
            showAuditMatrix={false}
            compactMode={true}
            selectedAthleteId={selectedAthlete?.id}
            selectedAthleteName={selectedAthlete?.name}
            title="Dietas Especiales Autorizadas, Alérgenos por Receta e Identificación Privada de Raciones"
            subtitle="Acceso clínico aislado para dietas autorizadas, etiquetado Sin TACC verificado e identificación protegida en comedor y viajes."
          />
        </>
      )}
      {moduleId === 'antidopaje' && (
        <Stage6CapabilityWorkbench
          lockedCapabilityCodes={['AX-06-009', 'AX-06-074']}
          showAuditMatrix={false}
          compactMode={true}
          selectedAthleteId={selectedAthlete?.id}
          selectedAthleteName={selectedAthlete?.name}
          title="Objetivos Nutricionales, Suplementos Informados y Prevención Clean Sport"
          subtitle="Registro declarativo de suplementos con lote/fuente verificada y prevención de bebidas riesgosas sin prescripción automática."
        />
      )}
      {moduleId === 'cantera_biobanding' && (
        <Stage6CapabilityWorkbench
          lockedCapabilityCodes={['AX-06-012', 'AX-06-061', 'AX-06-062', 'AX-06-063']}
          showAuditMatrix={false}
          compactMode={true}
          selectedAthleteId={selectedAthlete?.id}
          selectedAthleteName={selectedAthlete?.name}
          title="Crecimiento PHV, Talla Sentado y Pautas Nutricionales Infanto-Juveniles"
          subtitle="Seguimiento nutricional en etapa de pico de crecimiento con consentimiento obligatorio de responsable legal."
        />
      )}
      {moduleId === 'recuperacion_wellness' && (
        <>
          <Stage6CapabilityWorkbench
            lockedCapabilityCodes={['AX-06-048', 'AX-06-054', 'AX-06-057', 'AX-06-058', 'AX-06-070']}
            showAuditMatrix={false}
            compactMode={true}
            selectedAthleteId={selectedAthlete?.id}
            selectedAthleteName={selectedAthlete?.name}
            title="Disponibilidad Energética, Apetito, Recuperación y Síntomas GI"
            subtitle="Seguimiento no diagnóstico de energía peri-entreno, saciedad, hidratación y retorno nutricional post-lesión."
          />
          <Stage9CapabilityWorkbench
            lockedCapabilityCodes={['AX-09-076', 'AX-09-077']}
            showAuditMatrix={false}
            compactMode={true}
            title="Alertas de Molestias Reportadas y Ajuste PT por Fatiga / Descanso"
            subtitle="Reducción determinística de volumen e intensidad ante fatiga o falta de sueño, sin prescripción clínica."
          />
          <Stage17CapabilityWorkbench
            defaultCategoryIds={['17.1', '17.2', '17.3', '17.5', '17.8', '17.9']}
            showAuditMatrix={false}
            compactMode={false}
            title="Masoterapia, Cabinas, Circuitos de Recuperación y Programas de Bienestar"
            subtitle="Catálogo no invasivo (masaje deportivo/relajación, presoterapia, crioterapia con protocolo, hidroterapia, miofascial), checklist, confort y circuitos."
          />
        </>
      )}

      {/* Unified Clinical & Multimedia Record Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleAddManualRecord}
          style={{ '--neon-accent': '#2B8499' } as React.CSSProperties}
          className={`lg:col-span-5 p-5 ${surface} space-y-3 text-xs`}
        >
          <h3 className="text-sm font-bold">Adjuntar Estudio, Acta o Nota Clínica</h3>
          <input
            type="text"
            required
            value={newEntryTitle}
            onChange={(e) => setNewEntryTitle(e.target.value)}
            placeholder="Título del estudio o evolución..."
            className={`w-full px-3 py-2 rounded-xl border ${inputCls}`}
          />
          <input
            type="text"
            value={newEntryMetric}
            onChange={(e) => setNewEntryMetric(e.target.value)}
            placeholder="Valor / Referencia (ej. Eco Normal, CMJ 44cm)"
            className={`w-full px-3 py-2 rounded-xl border font-mono ${inputCls}`}
          />
          <MediaAttachmentUploader
            compact
            isDark={isDark}
            label="Foto, Video, Estudio o GIF evaluativo"
            attachments={recordMedia}
            onChange={setRecordMedia}
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar en Historial de {modInfo?.shortTitle}</span>
          </button>
        </form>

        <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`lg:col-span-7 p-5 ${surface} space-y-2.5`}>
          <div className="flex items-center justify-between text-xs">
            <h3 className="text-sm font-bold">
              Historial Sincronizado — {modInfo?.title ?? 'Salud'}
            </h3>
            <span className="font-mono text-slate-500">{records.length} registros</span>
          </div>
          {records.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
              Aún no hay registros guardados en este laboratorio. Usa los formularios superiores para registrar la primera medición.
            </p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {records.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold truncate">{r.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {r.dateStr} · {r.subtitle} · {r.status}
                    </p>
                    <MediaAttachmentGallery entityId={r.id} compact />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-emerald-500 font-semibold tabular-nums">
                      {r.metricValue}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void updateModuleItemStatus(
                          r.id,
                          r.status === 'Completado' ? 'Validado' : 'Completado'
                        )
                      }
                      title="Alternar estado"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-emerald-500 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void softDeleteModuleItem(r.id)}
                      title="Mover a Papelera"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-rose-500 cursor-pointer"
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
    </div>
  );
};
