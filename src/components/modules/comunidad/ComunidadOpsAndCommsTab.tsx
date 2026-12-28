import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardList,
  Mail,
  Pin,
  Plus,
  Printer,
  QrCode,
  Send,
  Trash2,
} from 'lucide-react';
import {
  AudienceSegment,
  BoardTaskPriority,
  BoardTaskRecord,
  BoardTaskStatus,
  ComunidadStoreState,
  OfficialEmailRecord,
  PressAccreditationRecord,
  PressReleaseRecord,
} from '../../../lib/comunidadUtils';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface Props {
  moduleId: 'tareas_comunicados_tablon' | 'email_oficial' | 'prensa_medios';
  store: ComunidadStoreState;
  updateStore: (updater: (prev: ComunidadStoreState) => ComunidadStoreState) => void;
  onSync: (title: string, subtitle: string, metric?: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const EMAIL_TEMPLATES: { name: string; subject: string; body: string }[] = [
  {
    name: 'Convocatoria Oficial',
    subject: 'Convocatoria Oficial · Citación de Delegación',
    body: 'Informamos a las familias y deportistas convocados el horario de citación, sede del compromiso, indumentaria oficial requerida y responsable médico de turno.',
  },
  {
    name: 'Aviso de Cuota',
    subject: 'Recordatorio Administrativo · Vencimiento Mensual',
    body: 'Recordamos que el vencimiento de cuota social y deportiva opera el día 10 del mes en curso. Puede abonar vía transferencia o MercadoPago QR desde su portal.',
  },
  {
    name: 'Suspensión por Clima',
    subject: 'Alerta Operativa · Reprogramación por Condiciones Climáticas',
    body: 'Debido a las condiciones climáticas adversas, las actividades al aire libre quedan suspendidas y reprogramadas. Se mantienen los turnos de gimnasio indoor.',
  },
  {
    name: 'Boletín Mensual',
    subject: 'Resumen Mensual Institucional · Novedades y Agenda',
    body: 'Compartimos los hitos deportivos del mes, próximos campus intensivos y avances en infraestructura y medicina deportiva del club.',
  },
];

export const ComunidadOpsAndCommsTab: React.FC<Props> = ({
  moduleId,
  store,
  updateStore,
  onSync,
  onToast,
  isDark,
}) => {
  const { activeInstitution, user, openSmartQR } = useSportPro();
  const surface = isDark ? 'sp-neon-card text-slate-100' : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)]';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder-slate-500 focus:border-rose-500/50'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder-slate-400 focus:border-rose-500/50';

  // --- TABLON DE TAREAS STATE ---
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('Secretaría Técnica');
  const [taskArea, setTaskArea] = useState('Operaciones');
  const [taskPriority, setTaskPriority] = useState<BoardTaskPriority>('Media');
  const [taskDue, setTaskDue] = useState(new Date().toISOString().slice(0, 10));
  const [taskAnnouncement, setTaskAnnouncement] = useState(false);

  // --- EMAIL OFICIAL STATE ---
  const [mailTemplate, setMailTemplate] = useState(EMAIL_TEMPLATES[0].name);
  const [mailSegment, setMailSegment] = useState<AudienceSegment>('Todos');
  const [mailSubject, setMailSubject] = useState(EMAIL_TEMPLATES[0].subject);
  const [mailBody, setMailBody] = useState(EMAIL_TEMPLATES[0].body);

  // --- PRENSA Y MEDIOS STATE ---
  const [pressTab, setPressTab] = useState<'acreditaciones' | 'gacetillas'>('acreditaciones');
  const [journalist, setJournalist] = useState('');
  const [outlet, setOutlet] = useState('');
  const [pressRole, setPressRole] = useState<PressAccreditationRecord['role']>('Prensa Escrita');
  const [pressZone, setPressZone] = useState<PressAccreditationRecord['zone']>('Cabina + Zona Mixta');
  const [pressEvent, setPressEvent] = useState('Primera División · Fecha Oficial');
  const [gacHeadline, setGacHeadline] = useState('');
  const [gacSub, setGacSub] = useState('');
  const [gacBody, setGacBody] = useState('');

  const audienceCounts: Record<AudienceSegment, number> = {
    Todos: 268,
    Familias: 185,
    'Staff Técnico': 32,
    'Plantel Superior': 28,
    Juveniles: 78,
    Socios: 214,
  };

  const avgOpenRate = useMemo(() => {
    if (store.emails.length === 0) return 0;
    return Math.round(store.emails.reduce((s, m) => s + m.openRate, 0) / store.emails.length);
  }, [store.emails]);

  // ========== VIEW: TABLÓN DE TAREAS Y COMUNICADOS ==========
  if (moduleId === 'tareas_comunicados_tablon') {
    const handleCreateTask = (e: React.FormEvent) => {
      e.preventDefault();
      if (!taskTitle.trim()) return;
      const newTask: BoardTaskRecord = {
        id: `tsk_${Date.now()}`,
        title: taskTitle.trim(),
        description: taskDesc.trim() || 'Seguimiento operativo institucional.',
        assignee: taskAssignee.trim() || 'Equipo',
        areaTag: taskArea.trim() || 'General',
        dueDateISO: taskDue,
        priority: taskPriority,
        status: 'Pendiente',
        pinned: taskAnnouncement,
        isAnnouncement: taskAnnouncement,
      };
      updateStore((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
      onSync(`Tablón: ${newTask.title}`, `${newTask.assignee} · ${newTask.priority}`, newTask.status);
      setTaskTitle('');
      setTaskDesc('');
      setTaskAnnouncement(false);
      onToast('Tarjeta agregada al tablón de coordinación.');
    };

    const advanceTask = (id: string) => {
      const nextStatus: Record<BoardTaskStatus, BoardTaskStatus> = {
        Pendiente: 'En Progreso',
        'En Progreso': 'Completada',
        Completada: 'Pendiente',
      };
      updateStore((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status: nextStatus[t.status] } : t)),
      }));
    };

    const statuses: BoardTaskStatus[] = ['Pendiente', 'En Progreso', 'Completada'];

    return (
      <div className="space-y-5">
        <form
          onSubmit={handleCreateTask}
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className={`p-5 ${surface} space-y-3 print:hidden`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-sky-400" />
              <span>Nueva Tarea o Comunicado Fijado</span>
            </h2>
            <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={taskAnnouncement}
                onChange={(e) => setTaskAnnouncement(e.target.checked)}
              />
              <span>Marcar como comunicado fijado</span>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Título de la tarea o aviso..."
              required
              className={`md:col-span-2 px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <input
              type="text"
              value={taskAssignee}
              onChange={(e) => setTaskAssignee(e.target.value)}
              placeholder="Responsable"
              className={`px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as BoardTaskPriority)}
              className={`px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            >
              <option value="Alta">Prioridad Alta</option>
              <option value="Media">Prioridad Media</option>
              <option value="Baja">Prioridad Baja</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <input
              type="text"
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              placeholder="Detalle breve..."
              className={`md:col-span-2 px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <input
              type="text"
              value={taskArea}
              onChange={(e) => setTaskArea(e.target.value)}
              placeholder="Área / Sector"
              className={`px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <div className="flex gap-2">
              <input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                className={`flex-1 px-2.5 py-2 rounded-lg border text-xs font-mono ${inputCls}`}
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-600 text-slate-950 font-semibold text-xs flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Crear</span>
              </button>
            </div>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {statuses.map((st) => {
            const colTasks = [...store.tasks]
              .filter((t) => t.status === st)
              .sort((a, b) => Number(b.pinned) - Number(a.pinned));
            return (
              <div
                key={st}
                style={{ '--neon-accent': st === 'Completada' ? '#2E8B6D' : st === 'En Progreso' ? '#3B7DDD' : '#C68A32' } as React.CSSProperties}
                className={`p-4 ${surface} space-y-3`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">{st}</h3>
                  <span className="text-xs font-mono tabular-nums text-sky-400 font-bold">{colTasks.length}</span>
                </div>

                {colTasks.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Sin tareas en esta columna.</p>
                ) : (
                  <div className="space-y-2.5">
                    {colTasks.map((t) => (
                      <div
                        key={t.id}
                        className={`p-3.5 rounded-xl border space-y-2 ${
                          isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[11px] font-mono flex flex-wrap items-center gap-1.5">
                            {t.isAnnouncement && <span className="text-amber-400 font-semibold">AVISO</span>}
                            <span
                              className={
                                t.priority === 'Alta'
                                  ? 'text-rose-400 font-semibold'
                                  : t.priority === 'Media'
                                  ? 'text-amber-400'
                                  : 'text-emerald-400'
                              }
                            >
                              {t.priority}
                            </span>
                            <span className="text-slate-500">· {t.areaTag}</span>
                          </div>
                          <div className="flex items-center gap-1 print:hidden">
                            <button
                              type="button"
                              onClick={() =>
                                updateStore((prev) => ({
                                  ...prev,
                                  tasks: prev.tasks.map((item) =>
                                    item.id === t.id ? { ...item, pinned: !item.pinned } : item
                                  ),
                                }))
                              }
                              className={`p-1 rounded cursor-pointer ${
                                t.pinned ? 'text-amber-400' : 'text-slate-500 hover:text-slate-300'
                              }`}
                            >
                              <Pin className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateStore((prev) => ({
                                  ...prev,
                                  tasks: prev.tasks.filter((item) => item.id !== t.id),
                                }))
                              }
                              className="p-1 rounded text-slate-500 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs font-bold">{t.title}</p>
                        <p className="text-[11px] text-slate-400">{t.description}</p>

                        <div className="flex items-center justify-between pt-1.5 border-t border-white/5 text-[11px]">
                          <span className="text-slate-400 truncate">
                            {t.assignee} · <span className="font-mono">{t.dueDateISO}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => advanceTask(t.id)}
                            className="px-2 py-1 rounded-md bg-sky-500/15 text-sky-400 hover:bg-sky-500/25 font-semibold flex items-center gap-1 cursor-pointer shrink-0 print:hidden"
                          >
                            <span>Mover</span>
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
      </div>
    );
  }

  // ========== VIEW: EMAIL OFICIAL ==========
  if (moduleId === 'email_oficial') {
    const applyTemplate = (name: string) => {
      setMailTemplate(name);
      const found = EMAIL_TEMPLATES.find((t) => t.name === name);
      if (found) {
        setMailSubject(found.subject);
        setMailBody(found.body);
      }
    };

    const handleSendEmail = (e: React.FormEvent) => {
      e.preventDefault();
      if (!mailSubject.trim() || !mailBody.trim()) return;
      const newMail: OfficialEmailRecord = {
        id: `mail_${Date.now()}`,
        subject: mailSubject.trim(),
        templateName: mailTemplate,
        segment: mailSegment,
        recipientCount: audienceCounts[mailSegment],
        body: mailBody.trim(),
        sentAt: new Date().toLocaleString('es-AR', { hour12: false }).slice(0, 16),
        openRate: 100,
        status: 'Enviado',
      };
      updateStore((prev) => ({ ...prev, emails: [newMail, ...prev.emails] }));
      onSync(`Email Oficial: ${newMail.subject}`, `${newMail.segment} · ${newMail.recipientCount} dest.`, 'Enviado');
      onToast(`Correo enviado a ${newMail.recipientCount} destinatarios (${mailSegment}).`);
    };

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSendEmail}
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          className={`lg:col-span-6 p-5 ${surface} space-y-3 h-fit print:hidden`}
        >
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Mail className="w-4 h-4 text-sky-400" />
            <span>Redactor de Correo Institucional</span>
          </h2>

          <div className="flex flex-wrap gap-1.5">
            {EMAIL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.name}
                type="button"
                onClick={() => applyTemplate(tpl.name)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  mailTemplate === tpl.name
                    ? 'bg-sky-500 text-slate-950'
                    : isDark
                    ? 'bg-white/5 text-slate-300'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {tpl.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={mailSegment}
              onChange={(e) => setMailSegment(e.target.value as AudienceSegment)}
              className={`px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            >
              {(Object.keys(audienceCounts) as AudienceSegment[]).map((seg) => (
                <option key={seg} value={seg}>
                  {seg} ({audienceCounts[seg]} destinatarios)
                </option>
              ))}
            </select>
            <div className="px-3 py-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-mono flex items-center justify-between">
              <span>Alcance:</span>
              <span className="font-bold tabular-nums">{audienceCounts[mailSegment]} emails</span>
            </div>
          </div>

          <input
            type="text"
            value={mailSubject}
            onChange={(e) => setMailSubject(e.target.value)}
            placeholder="Asunto oficial..."
            required
            className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold ${inputCls}`}
          />
          <textarea
            rows={5}
            value={mailBody}
            onChange={(e) => setMailBody(e.target.value)}
            placeholder="Cuerpo del correo institucional..."
            required
            className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Enviar Campaña Oficial</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>PDF</span>
            </button>
          </div>
        </form>

        <div className="lg:col-span-6 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <NeonKpiCard
              label="Campañas Enviadas"
              value={store.emails.length}
              subtitle="Comunicaciones oficiales emitidas"
              accentColor="#3B7DDD"
              visualKey="email comunicacion"
              indexSeed={0}
              helpId="noticias_internas.kpi_campanas"
              icon={<Mail className="w-4 h-4" />}
            />
            <NeonKpiCard
              label="Tasa de Apertura Prom."
              value={`${avgOpenRate}%`}
              subtitle="Lectura verificada en destinatarios"
              accentColor="#2E8B6D"
              visualKey="rendimiento"
              indexSeed={1}
              helpId="noticias_internas.kpi_apertura"
              icon={<CheckCircle2 className="w-4 h-4" />}
            />
          </div>

          <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-5 ${surface} space-y-3`}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Historial de Envíos</h3>
            {store.emails.map((m) => (
              <div
                key={m.id}
                className={`p-3.5 rounded-xl border space-y-1.5 ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-50 border-slate-200/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{m.subject}</span>
                  <span className="text-[11px] font-mono text-emerald-400">{m.status}</span>
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-2">{m.body}</p>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-1">
                  <span>{m.segment} · {m.recipientCount} envíos</span>
                  <span>Apertura {m.openRate}% · {m.sentAt}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ========== VIEW: PRENSA Y MEDIOS ==========
  const handleAddAccreditation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!journalist.trim() || !outlet.trim()) return;
    const code = `PR-${activeInstitution.id.slice(0, 3).toUpperCase()}-${String(
      store.accreditations.length + 17
    ).padStart(3, '0')}`;
    const newAcc: PressAccreditationRecord = {
      id: `acc_${Date.now()}`,
      journalist: journalist.trim(),
      outlet: outlet.trim(),
      role: pressRole,
      zone: pressZone,
      eventLabel: pressEvent.trim() || 'Evento Oficial',
      badgeCode: code,
      status: 'Acreditado',
    };
    updateStore((prev) => ({ ...prev, accreditations: [newAcc, ...prev.accreditations] }));
    onSync(`Prensa: ${newAcc.journalist}`, `${newAcc.outlet} · ${newAcc.zone}`, newAcc.badgeCode);
    setJournalist('');
    setOutlet('');
    onToast(`Acreditación emitida (${code}).`);
  };

  const handlePublishGacetilla = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gacHeadline.trim() || !gacBody.trim()) return;
    const code = `GAC-${activeInstitution.id.slice(0, 3).toUpperCase()}-${String(
      store.pressReleases.length + 43
    ).padStart(3, '0')}`;
    const newPr: PressReleaseRecord = {
      id: `pr_${Date.now()}`,
      code,
      headline: gacHeadline.trim(),
      subtitle: gacSub.trim() || 'Comunicado oficial de Prensa y Medios.',
      body: gacBody.trim(),
      dateISO: new Date().toISOString().slice(0, 10),
      author: user?.displayName || 'Jefatura de Prensa',
      status: 'Publicada',
    };
    updateStore((prev) => ({ ...prev, pressReleases: [newPr, ...prev.pressReleases] }));
    onSync(`Gacetilla: ${newPr.headline}`, newPr.code, 'Publicada');
    setGacHeadline('');
    setGacSub('');
    setGacBody('');
    onToast(`Gacetilla oficial publicada (${code}).`);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 print:hidden">
        <button
          type="button"
          onClick={() => setPressTab('acreditaciones')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
            pressTab === 'acreditaciones'
              ? 'bg-sky-500 text-slate-950'
              : isDark
              ? 'bg-white/5 text-slate-300'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          Acreditaciones & Zona Mixta ({store.accreditations.length})
        </button>
        <button
          type="button"
          onClick={() => setPressTab('gacetillas')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
            pressTab === 'gacetillas'
              ? 'bg-sky-500 text-slate-950'
              : isDark
              ? 'bg-white/5 text-slate-300'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          Gacetillas de Prensa ({store.pressReleases.length})
        </button>
      </div>

      {pressTab === 'acreditaciones' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleAddAccreditation}
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
            className={`lg:col-span-4 p-5 ${surface} space-y-3 h-fit print:hidden`}
          >
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Camera className="w-4 h-4 text-sky-400" />
              <span>Acreditar Medio / Periodista</span>
            </h2>
            <input
              type="text"
              value={journalist}
              onChange={(e) => setJournalist(e.target.value)}
              placeholder="Nombre completo del periodista"
              required
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <input
              type="text"
              value={outlet}
              onChange={(e) => setOutlet(e.target.value)}
              placeholder="Medio / Canal / Agencia"
              required
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <select
              value={pressRole}
              onChange={(e) => setPressRole(e.target.value as PressAccreditationRecord['role'])}
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            >
              <option value="Prensa Escrita">Prensa Escrita</option>
              <option value="Fotógrafo">Fotógrafo</option>
              <option value="TV / Streaming">TV / Streaming</option>
              <option value="Radio">Radio</option>
            </select>
            <select
              value={pressZone}
              onChange={(e) => setPressZone(e.target.value as PressAccreditationRecord['zone'])}
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            >
              <option value="Cabina + Zona Mixta">Cabina + Zona Mixta</option>
              <option value="Campo de Juego">Campo de Juego</option>
              <option value="Conferencia Post-Partido">Conferencia Post-Partido</option>
            </select>
            <input
              type="text"
              value={pressEvent}
              onChange={(e) => setPressEvent(e.target.value)}
              placeholder="Evento / Fecha"
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Emitir Pase de Prensa</span>
            </button>
          </form>

          <div className="lg:col-span-8 space-y-2.5">
            {store.accreditations.map((a) => (
              <div
                key={a.id}
                style={{ '--neon-accent': a.status === 'Acreditado' ? '#2E8B6D' : '#C68A32' } as React.CSSProperties}
                className={`p-4 ${surface} flex flex-wrap items-center justify-between gap-3`}
              >
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold">{a.journalist}</span>
                    <span className="text-slate-400">· {a.outlet}</span>
                    <span className="font-mono text-sky-400 text-[11px]">{a.badgeCode}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {a.role} · Acceso: {a.zone} · {a.eventLabel}
                  </p>
                </div>
                <div className="flex items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() =>
                      updateStore((prev) => ({
                        ...prev,
                        accreditations: prev.accreditations.map((item) =>
                          item.id === a.id
                            ? {
                                ...item,
                                status: item.status === 'Acreditado' ? 'Revocado' : 'Acreditado',
                              }
                            : item
                        ),
                      }))
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      a.status === 'Acreditado'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    {a.status}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openSmartQR({
                        code: a.badgeCode,
                        type: 'public_card',
                        institutionId: activeInstitution.id,
                        targetId: a.id,
                        title: `Pase Prensa · ${a.journalist}`,
                        subtitle: `${a.outlet} · ${a.zone}`,
                        metadata: {
                          Medio: a.outlet,
                          Función: a.role,
                          Zona: a.zone,
                          Evento: a.eventLabel,
                          Estado: a.status,
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-white/10 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Credencial QR</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handlePublishGacetilla}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
            className={`lg:col-span-5 p-5 ${surface} space-y-3 h-fit print:hidden`}
          >
            <h2 className="text-sm font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-sky-400" />
              <span>Redactar Gacetilla Oficial</span>
            </h2>
            <input
              type="text"
              value={gacHeadline}
              onChange={(e) => setGacHeadline(e.target.value)}
              placeholder="Titular principal de gacetilla..."
              required
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <input
              type="text"
              value={gacSub}
              onChange={(e) => setGacSub(e.target.value)}
              placeholder="Volanta o subtítulo..."
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <textarea
              rows={5}
              value={gacBody}
              onChange={(e) => setGacBody(e.target.value)}
              placeholder="Texto oficial para difusión en medios..."
              required
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-slate-950 font-semibold text-xs cursor-pointer"
            >
              Publicar Gacetilla
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {store.pressReleases.map((pr) => (
              <div
                key={pr.id}
                style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
                className={`p-5 ${surface} space-y-2`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-sky-400">
                  <span>{pr.code} · {pr.dateISO}</span>
                  <span>{pr.status}</span>
                </div>
                <h3 className="text-base font-bold">{pr.headline}</h3>
                <p className="text-xs text-slate-400">{pr.subtitle}</p>
                <p className="text-xs leading-relaxed pt-1">{pr.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
