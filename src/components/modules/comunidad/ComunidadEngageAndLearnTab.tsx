import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Circle,
  Download,
  Lock,
  PenTool,
  Plus,
  Printer,
  Unlock,
  Vote,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AudienceSegment,
  ComunidadStoreState,
  CourseRecord,
  RadarPollRecord,
  exportComunidadCSV,
} from '../../../lib/comunidadUtils';
import { useSportPro } from '../../../context/SportProContext';

interface Props {
  moduleId: 'encuestas' | 'cursos';
  store: ComunidadStoreState;
  updateStore: (updater: (prev: ComunidadStoreState) => ComunidadStoreState) => void;
  onSync: (title: string, subtitle: string, metric?: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

export const ComunidadEngageAndLearnTab: React.FC<Props> = ({
  moduleId,
  store,
  updateStore,
  onSync,
  onToast,
  isDark,
}) => {
  const { activeInstitution, user, setSignaturePadOpen, lastSignatureDataUrl } = useSportPro();
  const surface = isDark ? 'sp-neon-card text-slate-100' : 'rounded-2xl border bg-white border-slate-200/80 shadow-[var(--sp-card-shadow)]';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder-slate-500 focus:border-rose-500/50'
    : 'bg-slate-50 border-slate-200/80 text-slate-900 placeholder-slate-400 focus:border-rose-500/50';

  // --- ENCUESTAS RADAR STATE ---
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollSegment, setPollSegment] = useState<AudienceSegment>('Todos');
  const [pollOpt1, setPollOpt1] = useState('');
  const [pollOpt2, setPollOpt2] = useState('');
  const [pollOpt3, setPollOpt3] = useState('');

  // --- CURSOS Y CAPACITACIÓN STATE ---
  const [courseTitle, setCourseTitle] = useState('');
  const [courseInstructor, setCourseInstructor] = useState('');
  const [courseCategory, setCourseCategory] = useState<CourseRecord['category']>('Metodología');
  const [courseLevel, setCourseLevel] = useState<CourseRecord['level']>('Inicial');
  const [selectedCertCourseId, setSelectedCertCourseId] = useState<string | null>(
    store.courses.find((c) => c.quizPassed)?.id || null
  );

  // ========== VIEW: ENCUESTAS RADAR ==========
  if (moduleId === 'encuestas') {
    const handleCreatePoll = (e: React.FormEvent) => {
      e.preventDefault();
      const opts = [pollOpt1, pollOpt2, pollOpt3]
        .map((s) => s.trim())
        .filter(Boolean)
        .map((label, idx) => ({ id: `opt_${Date.now()}_${idx}`, label, votes: 0 }));
      if (!pollQuestion.trim() || opts.length < 2) return;

      const newPoll: RadarPollRecord = {
        id: `poll_${Date.now()}`,
        question: pollQuestion.trim(),
        segment: pollSegment,
        closesAtISO: new Date().toISOString().slice(0, 10),
        status: 'Activa',
        options: opts,
      };
      updateStore((prev) => ({ ...prev, polls: [newPoll, ...prev.polls] }));
      onSync(`Encuesta Radar: ${newPoll.question}`, newPoll.segment, `${opts.length} opciones`);
      setPollQuestion('');
      setPollOpt1('');
      setPollOpt2('');
      setPollOpt3('');
      onToast('Encuesta publicada en vivo para la comunidad.');
    };

    const castVote = (pollId: string, optionId: string) => {
      updateStore((prev) => ({
        ...prev,
        polls: prev.polls.map((poll) => {
          if (poll.id !== pollId || poll.status === 'Cerrada') return poll;
          if (poll.votedOptionId === optionId) return poll;
          return {
            ...poll,
            votedOptionId: optionId,
            options: poll.options.map((o) => {
              if (o.id === optionId) return { ...o, votes: o.votes + 1 };
              if (o.id === poll.votedOptionId) return { ...o, votes: Math.max(0, o.votes - 1) };
              return o;
            }),
          };
        }),
      }));
      onToast('Voto registrado en Encuestas Radar.');
    };

    const togglePollStatus = (pollId: string) => {
      updateStore((prev) => ({
        ...prev,
        polls: prev.polls.map((p) =>
          p.id === pollId ? { ...p, status: p.status === 'Activa' ? 'Cerrada' : 'Activa' } : p
        ),
      }));
    };

    const chartData = store.polls[0]?.options.map((o) => ({
      name: o.label.length > 22 ? `${o.label.slice(0, 22)}...` : o.label,
      votos: o.votes,
    })) || [];

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleCreatePoll}
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
            className={`lg:col-span-5 p-5 ${surface} space-y-3 h-fit print:hidden`}
          >
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Vote className="w-4 h-4 text-sky-400" />
              <span>Crear Nueva Encuesta Radar</span>
            </h2>
            <input
              type="text"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Pregunta de la encuesta o sondeo..."
              required
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <select
              value={pollSegment}
              onChange={(e) => setPollSegment(e.target.value as AudienceSegment)}
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            >
              <option value="Todos">Toda la Institución</option>
              <option value="Familias">Familias</option>
              <option value="Staff Técnico">Staff Técnico</option>
              <option value="Plantel Superior">Plantel Superior</option>
              <option value="Juveniles">Juveniles</option>
              <option value="Socios">Socios</option>
            </select>
            <input
              type="text"
              value={pollOpt1}
              onChange={(e) => setPollOpt1(e.target.value)}
              placeholder="Opción 1 (obligatoria)"
              required
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <input
              type="text"
              value={pollOpt2}
              onChange={(e) => setPollOpt2(e.target.value)}
              placeholder="Opción 2 (obligatoria)"
              required
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <input
              type="text"
              value={pollOpt3}
              onChange={(e) => setPollOpt3(e.target.value)}
              placeholder="Opción 3 (opcional)"
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Lanzar Sondeo</span>
            </button>
          </form>

          <div
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
            className={`lg:col-span-7 p-5 ${surface} space-y-3`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-sky-400" />
                <span>Pulso en Vivo (Encuesta Destacada)</span>
              </h3>
              <button
                type="button"
                onClick={() =>
                  exportComunidadCSV(
                    `encuestas_${activeInstitution.id}.csv`,
                    ['Pregunta', 'Segmento', 'Estado', 'Opción', 'Votos'],
                    store.polls.flatMap((p) =>
                      p.options.map((o) => [p.question, p.segment, p.status, o.label, o.votes])
                    )
                  )
                }
                className="px-3 py-1.5 rounded-lg border border-white/10 text-xs font-semibold flex items-center gap-1 cursor-pointer print:hidden"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV Resultados</span>
              </button>
            </div>
            <p className="text-xs text-slate-400">{store.polls[0]?.question || 'Sin encuestas'}</p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1e293b' : '#e2e8f0'} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#475569' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#121722' : '#ffffff',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="votos" fill="#C83246" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {store.polls.map((poll) => {
            const totalVotes = poll.options.reduce((s, o) => s + o.votes, 0);
            return (
              <div
                key={poll.id}
                style={{ '--neon-accent': poll.status === 'Activa' ? '#2E8B6D' : '#C68A32' } as React.CSSProperties}
                className={`p-5 ${surface} space-y-3`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                      <span className={poll.status === 'Activa' ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>
                        {poll.status}
                      </span>
                      <span>·</span>
                      <span>{poll.segment}</span>
                      <span>·</span>
                      <span className="tabular-nums">{totalVotes} votos</span>
                    </div>
                    <h3 className="text-sm font-bold mt-1">{poll.question}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePollStatus(poll.id)}
                    className="p-1.5 rounded-lg border border-white/10 text-slate-400 hover:text-slate-200 cursor-pointer print:hidden"
                    title={poll.status === 'Activa' ? 'Cerrar votación' : 'Reabrir votación'}
                  >
                    {poll.status === 'Activa' ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="space-y-2">
                  {poll.options.map((opt) => {
                    const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                    const chosen = poll.votedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={poll.status === 'Cerrada'}
                        onClick={() => castVote(poll.id, opt.id)}
                        className={`w-full text-left p-3 rounded-xl border transition space-y-1.5 ${
                          chosen
                            ? 'border-sky-500 bg-sky-500/10'
                            : isDark
                            ? 'border-white/10 hover:border-white/25'
                            : 'border-slate-200 hover:border-slate-300'
                        } ${poll.status === 'Cerrada' ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{opt.label}</span>
                          <span className="font-mono tabular-nums text-sky-400 font-bold">
                            {pct}% ({opt.votes})
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                          <div className="h-full bg-sky-400 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ========== VIEW: CURSOS Y CAPACITACIÓN ==========
  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim()) return;
    const code = `CERT-${activeInstitution.id.slice(0, 3).toUpperCase()}-${String(
      store.courses.length + 1
    ).padStart(2, '0')}`;
    const newCourse: CourseRecord = {
      id: `crs_${Date.now()}`,
      title: courseTitle.trim(),
      instructor: courseInstructor.trim() || user?.displayName || 'Dirección Metodológica',
      category: courseCategory,
      level: courseLevel,
      enrolledCount: 1,
      quizPassed: false,
      certificateCode: code,
      lessons: [
        { id: `l_${Date.now()}_1`, title: 'Módulo 1 · Marco conceptual y protocolo', durationMin: 20, type: 'Video', completed: false },
        { id: `l_${Date.now()}_2`, title: 'Módulo 2 · Guía práctica de campo', durationMin: 18, type: 'Lectura', completed: false },
        { id: `l_${Date.now()}_3`, title: 'Evaluación final de certificación', durationMin: 15, type: 'Evaluación', completed: false },
      ],
    };
    updateStore((prev) => ({ ...prev, courses: [newCourse, ...prev.courses] }));
    onSync(`Curso: ${newCourse.title}`, `${newCourse.category} · ${newCourse.level}`, 'Publicado');
    setCourseTitle('');
    setCourseInstructor('');
    onToast('Aula virtual creada con módulos y certificado asociado.');
  };

  const toggleLesson = (courseId: string, lessonId: string) => {
    updateStore((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => {
        if (c.id !== courseId) return c;
        const lessons = c.lessons.map((l) =>
          l.id === lessonId ? { ...l, completed: !l.completed } : l
        );
        const allDone = lessons.every((l) => l.completed);
        return { ...c, lessons, quizPassed: allDone };
      }),
    }));
  };

  const selectedCourse = store.courses.find((c) => c.id === selectedCertCourseId);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleCreateCourse}
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className={`lg:col-span-4 p-5 ${surface} space-y-3 h-fit print:hidden`}
        >
          <h2 className="text-sm font-bold flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-400" />
            <span>Crear Aula / Capacitación</span>
          </h2>
          <input
            type="text"
            value={courseTitle}
            onChange={(e) => setCourseTitle(e.target.value)}
            placeholder="Título del curso o taller..."
            required
            className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          />
          <input
            type="text"
            value={courseInstructor}
            onChange={(e) => setCourseInstructor(e.target.value)}
            placeholder="Docente / Responsable"
            className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={courseCategory}
              onChange={(e) => setCourseCategory(e.target.value as CourseRecord['category'])}
              className={`px-2.5 py-2 rounded-lg border text-xs ${inputCls}`}
            >
              <option value="Metodología">Metodología</option>
              <option value="Seguridad & RCP">Seguridad & RCP</option>
              <option value="Reglamento">Reglamento</option>
              <option value="Gestión">Gestión</option>
            </select>
            <select
              value={courseLevel}
              onChange={(e) => setCourseLevel(e.target.value as CourseRecord['level'])}
              className={`px-2.5 py-2 rounded-lg border text-xs ${inputCls}`}
            >
              <option value="Inicial">Inicial</option>
              <option value="Intermedio">Intermedio</option>
              <option value="Avanzado">Avanzado</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Habilitar Curso</span>
          </button>
        </form>

        <div className="lg:col-span-8 space-y-4">
          {store.courses.map((course) => {
            const doneCount = course.lessons.filter((l) => l.completed).length;
            const pct = Math.round((doneCount / Math.max(1, course.lessons.length)) * 100);
            return (
              <div
                key={course.id}
                style={{ '--neon-accent': course.quizPassed ? '#2E8B6D' : '#735EC2' } as React.CSSProperties}
                className={`p-5 ${surface} space-y-3`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-sky-400">
                      <span>{course.category}</span>
                      <span>·</span>
                      <span>Nivel {course.level}</span>
                      <span>·</span>
                      <span>{course.enrolledCount} inscriptos</span>
                    </div>
                    <h3 className="text-base font-display font-bold mt-0.5">{course.title}</h3>
                    <p className="text-xs text-slate-400">Docente: {course.instructor}</p>
                  </div>

                  <div className="text-right">
                    <span className="text-lg font-bold font-mono tabular-nums text-emerald-400">{pct}%</span>
                    <p className="text-[10px] font-mono text-slate-500">PROGRESO</p>
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div className="h-full bg-emerald-400 transition-all" style={{ width: `${pct}%` }} />
                </div>

                <div className="space-y-1.5">
                  {course.lessons.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => toggleLesson(course.id, l.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs cursor-pointer ${
                        l.completed
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                          : isDark
                          ? 'border-white/10 hover:bg-white/5'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {l.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <span className="font-medium">{l.title}</span>
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {l.type} · {l.durationMin} min
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 print:hidden">
                  <span className="text-[11px] font-mono text-slate-400">
                    Código Certificado: {course.certificateCode}
                  </span>
                  <button
                    type="button"
                    disabled={!course.quizPassed}
                    onClick={() => {
                      setSelectedCertCourseId(course.id);
                      onSync(`Certificación: ${course.title}`, user?.displayName || 'Miembro', course.certificateCode);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                      course.quizPassed
                        ? 'bg-emerald-500 text-slate-950 cursor-pointer'
                        : 'bg-slate-700/40 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>{course.quizPassed ? 'Emitir Certificado' : 'Completa todas las lecciones'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedCourse && (
        <div className="p-8 rounded-2xl border border-slate-200 bg-white text-slate-900 space-y-4 max-w-3xl mx-auto">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <p className="text-xs font-mono text-emerald-700">{activeInstitution.name}</p>
              <h3 className="text-xl font-bold">Certificado Oficial de Capacitación</h3>
            </div>
            <div className="flex gap-2 print:hidden">
              <button
                type="button"
                onClick={() => setSignaturePadOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Firmar</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
            </div>
          </div>
          <p className="text-sm leading-relaxed">
            Se certifica que <span className="font-bold">{user?.displayName || 'Participante Institucional'}</span> completó
            satisfactoriamente el programa formativo <span className="font-bold">"{selectedCourse.title}"</span> (Categoría{' '}
            {selectedCourse.category}, Nivel {selectedCourse.level}) dictado por {selectedCourse.instructor}.
          </p>
          <div className="flex flex-wrap items-end justify-between gap-4 pt-3">
            <div className="text-xs font-mono text-slate-500">
              <p>Registro: {selectedCourse.certificateCode}</p>
              <p>Fecha: {new Date().toLocaleDateString('es-AR')}</p>
            </div>
            {lastSignatureDataUrl ? (
              <img src={lastSignatureDataUrl} alt="Firma Certificado" className="h-14 border border-slate-300 rounded p-1 bg-slate-950" />
            ) : (
              <span className="text-xs text-slate-400 italic">Firma institucional habilitada en panel superior</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
