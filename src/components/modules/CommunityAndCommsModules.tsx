import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { SYSTEM_MODULES } from '../../data/catalog';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import {
  ComunidadStoreState,
  buildSeedComunidadStore,
  exportComunidadCSV,
} from '../../lib/comunidadUtils';
import { CommunicationAndDriveModules } from './CommunicationAndDriveModules';
import { ComunidadHeaderBar } from './comunidad/ComunidadHeaderBar';
import { ComunidadNewsAndSocialTab } from './comunidad/ComunidadNewsAndSocialTab';
import { ComunidadOpsAndCommsTab } from './comunidad/ComunidadOpsAndCommsTab';
import { ComunidadEngageAndLearnTab } from './comunidad/ComunidadEngageAndLearnTab';
import { MuroInstagramModule } from './comunidad/MuroInstagramModule';
import { TablonCentroNoticiasModule } from './comunidad/TablonCentroNoticiasModule';
import { EmailOficialModule } from './comunidad/EmailOficialModule';
import { NoticiasFacebookModule } from './noticias/NoticiasFacebookModule';
import { FeedPost } from '../../types/sportpro';
import { getTotalReactionsCount } from '../../lib/feedService';
import { Stage6CapabilityWorkbench } from './shared/Stage6CapabilityWorkbench';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage9CapabilityWorkbench } from './shared/Stage9CapabilityWorkbench';
import { Stage10CapabilityWorkbench } from './shared/Stage10CapabilityWorkbench';
import { Stage11CapabilityWorkbench } from './shared/Stage11CapabilityWorkbench';
import { Stage12CapabilityWorkbench } from './shared/Stage12CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';

export const CommunityAndCommsModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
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
  const storageKey = `sportpro_comunidad_v2_${activeInstitution.id}`;

  const hydrateStore = (raw: string | null): ComunidadStoreState => {
    const seed = buildSeedComunidadStore(activeInstitution.id);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<ComunidadStoreState>;
      if (parsed && Array.isArray(parsed.bulletins)) {
        const rawPosts = Array.isArray(parsed.posts) ? parsed.posts : seed.posts;
        const enrichedPosts = rawPosts.map((p) => {
          const seedMatch = seed.posts.find((sp) => sp.id === p.id);
          if (seedMatch && (!p.mediaUrls || p.mediaUrls.length === 0)) {
            return {
              ...p,
              mediaUrls: seedMatch.mediaUrls,
              location: p.location || seedMatch.location,
            };
          }
          return p;
        });

        const rawTasks = Array.isArray(parsed.tasks) ? parsed.tasks : seed.tasks;
        const enrichedTasks = rawTasks.map((t) => {
          const seedMatch = seed.tasks.find((st) => st.id === t.id);
          if (seedMatch && !t.coverImage) {
            return {
              ...t,
              coverImage: seedMatch.coverImage,
              summary: t.summary || seedMatch.summary,
              author: t.author || seedMatch.author,
            };
          }
          return t;
        });

        return {
          bulletins: parsed.bulletins,
          posts: enrichedPosts,
          stories: Array.isArray(parsed.stories) && parsed.stories.length > 0 ? parsed.stories : seed.stories,
          tasks: enrichedTasks,
          emails: Array.isArray(parsed.emails) ? parsed.emails : seed.emails,
          accreditations: Array.isArray(parsed.accreditations)
            ? parsed.accreditations
            : seed.accreditations,
          pressReleases: Array.isArray(parsed.pressReleases)
            ? parsed.pressReleases
            : seed.pressReleases,
          polls: Array.isArray(parsed.polls) ? parsed.polls : seed.polls,
          courses: Array.isArray(parsed.courses) ? parsed.courses : seed.courses,
        };
      }
    } catch {
      // Ignore parse error and fallback to seed
    }
    return seed;
  };

  const [store, setStore] = useState<ComunidadStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedComunidadStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedComunidadStore(activeInstitution.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const updateStore = (updater: (prev: ComunidadStoreState) => ComunidadStoreState) => {
    setStore((prev) => {
      const next = updater(prev);
      try {
        setCloudLocalItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota error
      }
      return next;
    });
  };

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 3200);
  };

  // Manual bottom ledger
  const [manualTitle, setManualTitle] = useState('');
  const [manualMetric, setManualMetric] = useState('');
  const [manualMedia, setManualMedia] = useState<MediaAttachment[]>([]);
  const [feedPostsForCsv, setFeedPostsForCsv] = useState<FeedPost[]>([]);

  const records = useMemo(() => {
    const scoped = moduleItems.filter(
      (i) =>
        !i.deleted &&
        i.institutionId === activeInstitution.id &&
        (i.areaId === 'area_comunidad' || i.moduleId === moduleId)
    );
    const exact = scoped.filter((i) => i.moduleId === moduleId);
    return exact.length > 0 ? exact : scoped;
  }, [moduleItems, activeInstitution.id, moduleId]);

  const syncItem = (
    title: string,
    subtitle: string,
    metricValue?: string,
    attachments?: MediaAttachment[]
  ) => {
    void createModuleItem({
      moduleId,
      areaId: modInfo?.areaId ?? 'area_comunidad',
      title,
      subtitle,
      metricValue,
      status: 'Activo',
      mediaAttachments: attachments,
    });
    addNotification({
      title: modInfo?.shortTitle ?? 'Comunidad',
      body: `${title} · ${subtitle}`,
      level: 'info',
      moduleId,
    });
    logAudit('comunidad_sync', moduleId, title);
  };

  const handleExportCsv = () => {
    if (moduleId === 'noticias_internas') {
      if (feedPostsForCsv.length > 0) {
        exportComunidadCSV(
          `noticias_internas_${activeInstitution.id}.csv`,
          ['Título / Resumen', 'Tipo', 'Audiencia', 'Prioridad', 'Autor', 'Fecha', 'Reacciones', 'Comentarios', 'Lecturas Confirmadas'],
          feedPostsForCsv.map((p) => [
            p.title || p.body.slice(0, 90),
            p.postType,
            p.audienceSegment,
            p.urgency,
            p.authorName,
            p.createdAt.slice(0, 10),
            getTotalReactionsCount(p.reactions),
            p.comments.length,
            p.readAckUids.length,
          ])
        );
      } else {
        exportComunidadCSV(
          `noticias_${activeInstitution.id}.csv`,
          ['Título', 'Segmento', 'Canal', 'Fecha', 'Lecturas', 'Objetivo'],
          store.bulletins.map((b) => [b.title, b.segment, b.channel, b.dateISO, b.readCount, b.totalTarget])
        );
      }
    } else if (moduleId === 'tareas_comunicados_tablon') {
      exportComunidadCSV(
        `tablon_tareas_${activeInstitution.id}.csv`,
        ['Título', 'Responsable', 'Área', 'Prioridad', 'Estado', 'Vencimiento'],
        store.tasks.map((t) => [t.title, t.assignee, t.areaTag, t.priority, t.status, t.dueDateISO])
      );
    } else if (moduleId === 'email_oficial') {
      exportComunidadCSV(
        `emails_oficiales_${activeInstitution.id}.csv`,
        ['Asunto', 'Plantilla', 'Segmento', 'Destinatarios', 'Apertura %', 'Fecha'],
        store.emails.map((e) => [e.subject, e.templateName, e.segment, e.recipientCount, e.openRate, e.sentAt])
      );
    } else if (moduleId === 'prensa_medios') {
      exportComunidadCSV(
        `prensa_${activeInstitution.id}.csv`,
        ['Periodista', 'Medio', 'Rol', 'Zona', 'Código', 'Estado'],
        store.accreditations.map((a) => [a.journalist, a.outlet, a.role, a.zone, a.badgeCode, a.status])
      );
    } else if (moduleId === 'encuestas') {
      exportComunidadCSV(
        `encuestas_${activeInstitution.id}.csv`,
        ['Pregunta', 'Segmento', 'Estado', 'Opción', 'Votos'],
        store.polls.flatMap((p) => p.options.map((o) => [p.question, p.segment, p.status, o.label, o.votes]))
      );
    } else if (moduleId === 'cursos') {
      exportComunidadCSV(
        `cursos_${activeInstitution.id}.csv`,
        ['Curso', 'Docente', 'Categoría', 'Nivel', 'Inscriptos', 'Certificado'],
        store.courses.map((c) => [c.title, c.instructor, c.category, c.level, c.enrolledCount, c.certificateCode])
      );
    } else {
      exportComunidadCSV(
        `comunidad_${moduleId}_${activeInstitution.id}.csv`,
        ['Título', 'Detalle', 'Estado', 'Métrica', 'Fecha'],
        records.map((r) => [r.title, r.subtitle || '', r.status, r.metricValue || '', r.dateStr || ''])
      );
    }
    showToast('Archivo CSV de Comunidad exportado.');
  };

  const surface = isDark ? 'sp-neon-card text-slate-100' : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)]';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder-slate-500 focus:border-rose-500/50'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder-slate-400 focus:border-rose-500/50';

  const handleManualSync = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    syncItem(manualTitle.trim(), 'Registro manual de Comunidad', manualMetric.trim() || undefined, manualMedia);
    setManualTitle('');
    setManualMetric('');
    setManualMedia([]);
    showToast('Registro guardado en el historial institucional.');
  };

  return (
    <div className="space-y-6">
      <ComunidadHeaderBar moduleId={moduleId} onExportCsv={handleExportCsv} isDark={isDark} />

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs shadow-xl flex items-center gap-2 print:hidden">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="ml-1 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Module Workspace */}
      {moduleId === 'chat' && <CommunicationAndDriveModules moduleId="chat" />}

      {moduleId === 'noticias_internas' && (
        <NoticiasFacebookModule
          onToast={showToast}
          onSyncAudit={(t, s, m) => syncItem(t, s, m)}
          onPostsChange={setFeedPostsForCsv}
        />
      )}

      {moduleId === 'contenidos' && (
        <MuroInstagramModule
          store={store}
          updateStore={updateStore}
          onSync={syncItem}
          onToast={showToast}
          isDark={isDark}
        />
      )}

      {moduleId === 'documentos' && (
        <div className="space-y-4">
          <ComunidadNewsAndSocialTab
            moduleId={moduleId}
            store={store}
            updateStore={updateStore}
            onSync={syncItem}
            onToast={showToast}
            isDark={isDark}
          />
          <Stage6CapabilityWorkbench
            defaultCategoryIds={['6.8']}
            showAuditMatrix={false}
            compactMode={true}
            title="Educación Alimentaria, Lectura de Etiquetas y Talleres"
            subtitle="Biblioteca nutricional con fuente validada, guías de hidratación saludable, higiene alimentaria y talleres para deportistas y familias."
          />
          <Stage7CapabilityWorkbench
            defaultCategoryIds={['7.9']}
            showAuditMatrix={false}
            compactMode={true}
            title="Educación Culinaria, Talleres Prácticos, Higiene y Recetarios Juveniles"
            subtitle="Recetario para deportistas jóvenes, talleres de desayuno, guías de meriendas, videos internos y cocina económica."
          />
          <Stage10CapabilityWorkbench
            lockedCapabilityCodes={['AX-10-063', 'AX-10-089']}
            showAuditMatrix={false}
            compactMode={true}
            title="Guías de Primera Clase y Certificados de Talleres de Estudio"
            subtitle="Instructivos de ingreso para nuevos participantes y emisión PDF oficial de participación en talleres."
          />
          <Stage11CapabilityWorkbench
            lockedCapabilityCodes={['AX-11-045', 'AX-11-074', 'AX-11-077', 'AX-11-080']}
            showAuditMatrix={false}
            compactMode={true}
            title="Documentación Académica, Certificados, Actas Terciarias y Seguimiento de Egreso"
            subtitle="Constancias de alumno regular, actas digitales de finales, equivalencias académicas y carpeta de título/egreso."
          />
          <Stage12CapabilityWorkbench
            defaultCategoryIds={['12.7']}
            showAuditMatrix={false}
            compactMode={true}
            title="Certificación de Cursos, Constancia vs. Aprobación, Microcredenciales y Reválida"
            subtitle="Emisión PDF con código único verificable, control anti-duplicación y renovación periódica."
          />
          <Stage15CapabilityWorkbench
            lockedCapabilityCodes={['AX-15-010', 'AX-15-091', 'AX-15-092', 'AX-15-096', 'AX-15-097', 'AX-15-098']}
            showAuditMatrix={false}
            compactMode={true}
            title="Linaje Marcial, Historia de la Disciplina, Becas, Código de Conducta y Credenciales"
            subtitle="Registro de linaje y escuela de referencia, biblioteca histórica, becas, reconocimientos de trayectoria y código de ética por dojo."
          />
        </div>
      )}

      {moduleId === 'tareas_comunicados_tablon' && (
        <TablonCentroNoticiasModule
          store={store}
          updateStore={updateStore}
          onSync={syncItem}
          onToast={showToast}
          isDark={isDark}
        />
      )}

      {moduleId === 'email_oficial' && (
        <EmailOficialModule
          store={store}
          updateStore={updateStore}
          onSync={syncItem}
          onToast={showToast}
          isDark={isDark}
        />
      )}

      {moduleId === 'prensa_medios' && (
        <ComunidadOpsAndCommsTab
          moduleId={moduleId}
          store={store}
          updateStore={updateStore}
          onSync={syncItem}
          onToast={showToast}
          isDark={isDark}
        />
      )}

      {(moduleId === 'encuestas' || moduleId === 'cursos') && (
        <div className="space-y-4">
          <ComunidadEngageAndLearnTab
            moduleId={moduleId}
            store={store}
            updateStore={updateStore}
            onSync={syncItem}
            onToast={showToast}
            isDark={isDark}
          />
          <Stage7CapabilityWorkbench
            lockedCapabilityCodes={
              moduleId === 'encuestas'
                ? ['AX-07-067', 'AX-07-070', 'AX-07-088', 'AX-07-099']
                : ['AX-07-081', 'AX-07-082', 'AX-07-083', 'AX-07-084', 'AX-07-085', 'AX-07-086', 'AX-07-087', 'AX-07-089', 'AX-07-090']
            }
            showAuditMatrix={false}
            compactMode={true}
            title={
              moduleId === 'encuestas'
                ? 'Encuestas de Aceptación del Menú y Calidad del Comedor'
                : 'Cursos de Cocina Saludable, Higiene y Técnicas Culinarias'
            }
            subtitle="Relevamiento de aceptación en comedor y talleres formativos con trazabilidad y evaluación."
          />
          <Stage9CapabilityWorkbench
            lockedCapabilityCodes={
              moduleId === 'encuestas'
                ? ['AX-09-086', 'AX-09-095']
                : [
                    'AX-09-081',
                    'AX-09-082',
                    'AX-09-083',
                    'AX-09-084',
                    'AX-09-085',
                    'AX-09-087',
                  ]
            }
            showAuditMatrix={false}
            compactMode={true}
            title={
              moduleId === 'encuestas'
                ? 'Encuestas de Satisfacción en Entrenamiento Personal'
                : 'Micro-cápsulas, Guías de Técnica, Descanso y Movimiento Diario'
            }
            subtitle="Material educativo breve no clínico, preguntas frecuentes resueltas y valoración simple del acompañamiento."
          />
          <Stage10CapabilityWorkbench
            lockedCapabilityCodes={
              moduleId === 'encuestas'
                ? ['AX-10-056', 'AX-10-070', 'AX-10-088']
                : ['AX-10-058', 'AX-10-089']
            }
            showAuditMatrix={false}
            compactMode={true}
            title={
              moduleId === 'encuestas'
                ? 'Encuestas de Experiencia de Clases Grupales, Clima y Talleres'
                : 'Formación Interna de Instructores y Certificados de Talleres del Estudio'
            }
            subtitle="Feedback de participantes, encuestas post-taller y registro de capacitaciones del equipo docente."
          />
          <Stage11CapabilityWorkbench
            defaultCategoryIds={moduleId === 'encuestas' ? ['11.6'] : ['11.8', '11.1', '11.2', '11.3']}
            lockedCapabilityCodes={moduleId === 'encuestas' ? ['AX-11-058', 'AX-11-070'] : undefined}
            showAuditMatrix={moduleId === 'cursos'}
            compactMode={moduleId === 'encuestas'}
            title={
              moduleId === 'encuestas'
                ? 'Clima Áulico Anónimo y Evaluación de Impacto de Proyectos Escolares'
                : 'Gestión Terciaria, Planes de Estudio, Correlatividades, Prácticas y Campus Académico'
            }
            subtitle={
              moduleId === 'encuestas'
                ? 'Relevamiento anónimo de clima escolar e indicadores de impacto en proyectos institucionales.'
                : 'Suite completa de Educación Superior/Terciario (correlatividades, mesas, actas, residencias y tesinas).'
            }
          />
          <Stage12CapabilityWorkbench
            defaultCategoryIds={
              moduleId === 'encuestas'
                ? ['12.6', '12.10']
                : ['12.1', '12.2', '12.3', '12.4', '12.5', '12.6', '12.7', '12.8', '12.9', '12.10']
            }
            lockedCapabilityCodes={
              moduleId === 'encuestas' ? ['AX-12-056', 'AX-12-093', 'AX-12-097'] : undefined
            }
            showAuditMatrix={moduleId === 'cursos'}
            compactMode={moduleId === 'encuestas'}
            title={
              moduleId === 'encuestas'
                ? 'Encuestas de Satisfacción Docente, Impacto y Experiencia del Cursante'
                : 'Centro de Capacitación, Cursos, Certificación y Formación Profesional'
            }
            subtitle={
              moduleId === 'encuestas'
                ? 'Relevamiento post-cohorte, satisfacción docente y seguimiento de impacto profesional.'
                : 'Diseño curricular, aula virtual, admisión y becas, rúbricas, simulaciones, tutoría, credenciales SmartQR y capacitación interna.'
            }
          />
          <Stage15CapabilityWorkbench
            lockedCapabilityCodes={
              moduleId === 'encuestas'
                ? ['AX-15-099']
                : ['AX-15-086', 'AX-15-087', 'AX-15-088', 'AX-15-092']
            }
            showAuditMatrix={false}
            compactMode={true}
            title={
              moduleId === 'encuestas'
                ? 'Encuesta de Pertenencia y Clima Grupal en el Dojo'
                : 'Formación Marcial de Staff, Didáctica Infantil, Reglamentos e Historia'
            }
            subtitle="Encuestas de clima marcial y capacitación continua en primeros auxilios, enseñanza infantil y reglamento."
          />
        </div>
      )}

      {/* Synced Firestore / Institution Ledger */}
      {moduleId !== 'chat' && moduleId !== 'noticias_internas' && (
        <div
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className={`p-5 ${surface} space-y-4 print:hidden`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-display font-bold">Bitácora Sincronizada de Comunidad y Comunicación</h3>
              <p className="text-xs text-slate-500">
                Trazabilidad de comunicados, documentos firmados y acciones emitidas en {activeInstitution.name}.
              </p>
            </div>
            <span className="text-xs font-mono text-sky-400 tabular-nums">{records.length} registros</span>
          </div>

          <form onSubmit={handleManualSync} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="Registrar novedad, nota o constancia..."
              className={`md:col-span-5 px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <input
              type="text"
              value={manualMetric}
              onChange={(e) => setManualMetric(e.target.value)}
              placeholder="Etiqueta / Referencia"
              className={`md:col-span-3 px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <div className="md:col-span-4 flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2 px-3 rounded-lg bg-sky-500 hover:bg-sky-600 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Guardar Constancia</span>
              </button>
            </div>
            <div className="md:col-span-12">
              <MediaAttachmentUploader
                attachments={manualMedia}
                onChange={setManualMedia}
                label="Adjuntar respaldo visual opcional"
                compact
                isDark={isDark}
              />
            </div>
          </form>

          {records.length > 0 && (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {records.slice(0, 12).map((r) => (
                <div
                  key={r.id}
                  className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold truncate">{r.title}</span>
                      {r.metricValue && <span className="font-mono text-sky-400 text-[11px]">{r.metricValue}</span>}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {r.subtitle} · {r.dateStr || ''}
                    </p>
                    <MediaAttachmentGallery entityId={r.id} compact />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateModuleItemStatus(r.id, r.status === 'Activo' ? 'Resuelto' : 'Activo')
                      }
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold cursor-pointer"
                    >
                      {r.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => softDeleteModuleItem(r.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 cursor-pointer"
                      title="Mover a papelera"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
