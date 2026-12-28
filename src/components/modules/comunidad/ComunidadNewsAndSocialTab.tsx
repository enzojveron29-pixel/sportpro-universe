import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileText,
  Heart,
  MessageCircle,
  Newspaper,
  PenTool,
  Pin,
  Plus,
  Printer,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AudienceSegment,
  ComunidadStoreState,
  NewsBulletinRecord,
  SocialPostRecord,
} from '../../../lib/comunidadUtils';
import { MediaAttachment, saveEntityMedia } from '../../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface Props {
  moduleId: 'noticias_internas' | 'contenidos' | 'documentos';
  store: ComunidadStoreState;
  updateStore: (updater: (prev: ComunidadStoreState) => ComunidadStoreState) => void;
  onSync: (title: string, subtitle: string, metric?: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const SEGMENTS: AudienceSegment[] = [
  'Todos',
  'Familias',
  'Staff Técnico',
  'Plantel Superior',
  'Juveniles',
  'Socios',
];

export const ComunidadNewsAndSocialTab: React.FC<Props> = ({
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

  // --- NOTICIAS INTERNAS STATE ---
  const [segmentFilter, setSegmentFilter] = useState<'Todas' | AudienceSegment>('Todas');
  const [bolTitle, setBolTitle] = useState('');
  const [bolSummary, setBolSummary] = useState('');
  const [bolBody, setBolBody] = useState('');
  const [bolSegment, setBolSegment] = useState<AudienceSegment>('Todos');
  const [bolChannel, setBolChannel] = useState<'App + Web' | 'Cartelera Sede' | 'Urgente'>('App + Web');
  const [bolPinned, setBolPinned] = useState(false);

  // --- MURO / CONTENIDOS STATE ---
  const [postCategoryFilter, setPostCategoryFilter] = useState<string>('Todas');
  const [postCategory, setPostCategory] = useState<SocialPostRecord['category']>('Institucional');
  const [postContent, setPostContent] = useState('');
  const [postMedia, setPostMedia] = useState<MediaAttachment[]>([]);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // --- GENERADOR DE DOCUMENTOS STATE ---
  const [docTemplate, setDocTemplate] = useState<'deslinde' | 'autorizacion' | 'certificado' | 'nota'>('deslinde');
  const [docRecipient, setDocRecipient] = useState('');
  const [docDni, setDocDni] = useState('');
  const [docCategory, setDocCategory] = useState('');
  const [docExtraNote, setDocExtraNote] = useState('');

  const filteredBulletins = useMemo(() => {
    const list =
      segmentFilter === 'Todas'
        ? store.bulletins
        : store.bulletins.filter((b) => b.segment === segmentFilter || b.segment === 'Todos');
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [store.bulletins, segmentFilter]);

  const filteredPosts = useMemo(() => {
    const list =
      postCategoryFilter === 'Todas'
        ? store.posts
        : store.posts.filter((p) => p.category === postCategoryFilter);
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [store.posts, postCategoryFilter]);

  // ========== VIEW: NOTICIAS INTERNAS ==========
  if (moduleId === 'noticias_internas') {
    const totalReads = store.bulletins.reduce((s, b) => s + b.readCount, 0);
    const totalAck = store.bulletins.filter((b) => b.acknowledgedByMe).length;

    const handlePublishBulletin = (e: React.FormEvent) => {
      e.preventDefault();
      if (!bolTitle.trim() || !bolBody.trim()) return;
      const newBol: NewsBulletinRecord = {
        id: `bol_${Date.now()}`,
        title: bolTitle.trim(),
        summary: bolSummary.trim() || bolBody.trim().slice(0, 90),
        body: bolBody.trim(),
        segment: bolSegment,
        channel: bolChannel,
        author: user?.displayName || 'Comunicación Institucional',
        dateISO: new Date().toISOString().slice(0, 10),
        pinned: bolPinned,
        readCount: 1,
        totalTarget: bolSegment === 'Staff Técnico' ? 32 : bolSegment === 'Familias' ? 185 : 220,
        acknowledgedByMe: true,
      };
      updateStore((prev) => ({ ...prev, bulletins: [newBol, ...prev.bulletins] }));
      onSync(`Comunicado: ${newBol.title}`, `${newBol.segment} · ${newBol.channel}`, newBol.channel);
      setBolTitle('');
      setBolSummary('');
      setBolBody('');
      setBolPinned(false);
      onToast('Boletín publicado y notificado a la audiencia seleccionada.');
    };

    const togglePinBulletin = (id: string) => {
      updateStore((prev) => ({
        ...prev,
        bulletins: prev.bulletins.map((b) => (b.id === id ? { ...b, pinned: !b.pinned } : b)),
      }));
    };

    const acknowledgeBulletin = (id: string) => {
      updateStore((prev) => ({
        ...prev,
        bulletins: prev.bulletins.map((b) =>
          b.id === id && !b.acknowledgedByMe
            ? { ...b, acknowledgedByMe: true, readCount: b.readCount + 1 }
            : b
        ),
      }));
      onToast('Lectura confirmada en el registro institucional.');
    };

    const deleteBulletin = (id: string) => {
      updateStore((prev) => ({
        ...prev,
        bulletins: prev.bulletins.filter((b) => b.id !== id),
      }));
    };

    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <NeonKpiCard
            label="Boletines Activos"
            value={store.bulletins.length}
            subtitle="Comunicados institucionales publicados"
            accentColor="#C83246"
            visualKey="prensa comunicados"
            indexSeed={0}
            helpId="noticias_internas.kpi_boletines"
            icon={<Newspaper className="w-4 h-4" />}
          />
          <NeonKpiCard
            label="Lecturas Acumuladas"
            value={totalReads}
            subtitle="Alcance total en comunidad y familias"
            accentColor="#3B7DDD"
            visualKey="lecturas social"
            indexSeed={1}
            helpId="noticias_internas.kpi_lecturas"
            icon={<Eye className="w-4 h-4" />}
          />
          <NeonKpiCard
            label="Confirmados por Vos"
            value={`${totalAck}/${store.bulletins.length}`}
            subtitle="Registro de acuse de lectura"
            accentColor="#2E8B6D"
            visualKey="confirmado"
            indexSeed={2}
            helpId="noticias_internas.kpi_confirmados"
            icon={<CheckCircle2 className="w-4 h-4" />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handlePublishBulletin}
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
            className={`lg:col-span-4 p-5 ${surface} space-y-3 h-fit print:hidden`}
          >
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-sky-400" />
              <span>Publicar Comunicado Oficial</span>
            </h2>
            <input
              type="text"
              value={bolTitle}
              onChange={(e) => setBolTitle(e.target.value)}
              placeholder="Título del boletín..."
              required
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <input
              type="text"
              value={bolSummary}
              onChange={(e) => setBolSummary(e.target.value)}
              placeholder="Bajada / resumen corto (opcional)"
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={bolSegment}
                onChange={(e) => setBolSegment(e.target.value as AudienceSegment)}
                className={`px-2.5 py-2 rounded-lg border text-xs ${inputCls}`}
              >
                {SEGMENTS.map((seg) => (
                  <option key={seg} value={seg}>{seg}</option>
                ))}
              </select>
              <select
                value={bolChannel}
                onChange={(e) => setBolChannel(e.target.value as 'App + Web' | 'Cartelera Sede' | 'Urgente')}
                className={`px-2.5 py-2 rounded-lg border text-xs ${inputCls}`}
              >
                <option value="App + Web">App + Web</option>
                <option value="Cartelera Sede">Cartelera Sede</option>
                <option value="Urgente">Urgente</option>
              </select>
            </div>
            <textarea
              rows={4}
              value={bolBody}
              onChange={(e) => setBolBody(e.target.value)}
              placeholder="Redacción completa del comunicado oficial..."
              required
              className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
            />
            <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={bolPinned}
                onChange={(e) => setBolPinned(e.target.checked)}
                className="rounded"
              />
              <span>Fijar comunicado arriba en cartelera</span>
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Emitir Comunicado</span>
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5 print:hidden">
              {(['Todas', ...SEGMENTS] as const).map((seg) => (
                <button
                  key={seg}
                  type="button"
                  onClick={() => setSegmentFilter(seg)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    segmentFilter === seg
                      ? 'bg-sky-500 text-slate-950'
                      : isDark
                      ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {seg}
                </button>
              ))}
            </div>

            {filteredBulletins.map((b) => {
              const pct = b.totalTarget > 0 ? Math.min(100, Math.round((b.readCount / b.totalTarget) * 100)) : 0;
              return (
                <div
                  key={b.id}
                  style={{ '--neon-accent': b.channel === 'Urgente' ? '#C83246' : '#3B7DDD' } as React.CSSProperties}
                  className={`p-5 ${surface} space-y-3`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                        {b.pinned && <span className="text-amber-400 font-semibold">FIJADO</span>}
                        {b.pinned && <span aria-hidden="true">·</span>}
                        <span className={b.channel === 'Urgente' ? 'text-rose-400 font-semibold' : 'text-sky-400 font-semibold'}>
                          {b.channel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Segmento: {b.segment}</span>
                        <span aria-hidden="true">·</span>
                        <span>{b.dateISO}</span>
                      </div>
                      <h3 className="text-base font-bold mt-1">{b.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{b.summary}</p>
                    </div>
                    <div className="flex items-center gap-1.5 print:hidden">
                      <button
                        type="button"
                        onClick={() => togglePinBulletin(b.id)}
                        title="Fijar / Desfijar"
                        className={`p-1.5 rounded-lg border text-xs cursor-pointer ${
                          b.pinned
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                            : 'border-white/10 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBulletin(b.id)}
                        title="Eliminar"
                        className="p-1.5 rounded-lg border border-white/10 text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{b.body}</p>

                  <div className="pt-2 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-sky-400" />
                        <span>{b.readCount}/{b.totalTarget} lecturas ({pct}%)</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Por {b.author}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => acknowledgeBulletin(b.id)}
                      disabled={b.acknowledgedByMe}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 print:hidden ${
                        b.acknowledgedByMe
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-sky-500 text-slate-950 hover:bg-sky-600 cursor-pointer'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{b.acknowledgedByMe ? 'Lectura Confirmada' : 'Confirmar Lectura'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ========== VIEW: MURO / CONTENIDOS ==========
  if (moduleId === 'contenidos') {
    const handleCreatePost = (e: React.FormEvent) => {
      e.preventDefault();
      if (!postContent.trim() && postMedia.length === 0) return;
      const newId = `post_${Date.now()}`;
      const newPost: SocialPostRecord = {
        id: newId,
        author: user?.displayName || 'Club Oficial',
        authorRole: user?.role || 'Staff',
        category: postCategory,
        content: postContent.trim() || 'Nueva publicación multimedia del club.',
        dateISO: new Date().toISOString().slice(0, 10),
        pinned: false,
        likes: 1,
        likedByMe: true,
        celebrates: 0,
        celebratedByMe: false,
        comments: [],
      };
      if (postMedia.length > 0) {
        saveEntityMedia(newId, postMedia);
      }
      updateStore((prev) => ({ ...prev, posts: [newPost, ...prev.posts] }));
      onSync(`Muro (${postCategory})`, newPost.content.slice(0, 70), 'Publicado');
      setPostContent('');
      setPostMedia([]);
      onToast('Publicación compartida en el muro institucional.');
    };

    const toggleReaction = (id: string, kind: 'like' | 'celebrate') => {
      updateStore((prev) => ({
        ...prev,
        posts: prev.posts.map((p) => {
          if (p.id !== id) return p;
          if (kind === 'like') {
            const nextLiked = !p.likedByMe;
            return { ...p, likedByMe: nextLiked, likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)) };
          }
          const nextCel = !p.celebratedByMe;
          return {
            ...p,
            celebratedByMe: nextCel,
            celebrates: Math.max(0, p.celebrates + (nextCel ? 1 : -1)),
          };
        }),
      }));
    };

    const addComment = (postId: string) => {
      const text = (commentDrafts[postId] || '').trim();
      if (!text) return;
      updateStore((prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: `cm_${Date.now()}`,
                    author: user?.displayName || 'Miembro',
                    text,
                    timeLabel: 'Ahora',
                  },
                ],
              }
            : p
        ),
      }));
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    };

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleCreatePost}
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className={`lg:col-span-5 p-5 ${surface} space-y-3 h-fit print:hidden`}
        >
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400" />
            <span>Nueva Publicación en Muro Social</span>
          </h2>
          <select
            value={postCategory}
            onChange={(e) => setPostCategory(e.target.value as SocialPostRecord['category'])}
            className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          >
            <option value="Institucional">Institucional</option>
            <option value="Partido">Partido / Jornada</option>
            <option value="Entrenamiento">Entrenamiento</option>
            <option value="Logro">Logro Deportivo</option>
            <option value="Comunidad">Comunidad y Familias</option>
          </select>
          <textarea
            rows={4}
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            placeholder="Comparte novedades, resultados, fotos de entrenamientos o avisos para el club..."
            className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          />
          <MediaAttachmentUploader
            attachments={postMedia}
            onChange={setPostMedia}
            label="Fotos, Videos o Clips del Muro"
            compact
            isDark={isDark}
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Publicar en el Muro</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-1.5 print:hidden">
            {['Todas', 'Institucional', 'Partido', 'Entrenamiento', 'Logro', 'Comunidad'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setPostCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  postCategoryFilter === cat
                    ? 'bg-sky-500 text-slate-950'
                    : isDark
                    ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredPosts.map((p) => (
            <div
              key={p.id}
              style={{ '--neon-accent': p.pinned ? '#C68A32' : '#735EC2' } as React.CSSProperties}
              className={`p-5 ${surface} space-y-3`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold">{p.author}</span>
                    <span className="text-slate-500">· {p.authorRole}</span>
                    {p.pinned && <span className="text-amber-400 font-mono text-[11px]">FIJADO</span>}
                  </div>
                  <p className="text-[11px] font-mono text-sky-400 mt-0.5">
                    {p.category} · {p.dateISO}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateStore((prev) => ({
                      ...prev,
                      posts: prev.posts.map((item) =>
                        item.id === p.id ? { ...item, pinned: !item.pinned } : item
                      ),
                    }))
                  }
                  className="p-1.5 rounded-lg border border-white/10 text-slate-400 hover:text-amber-400 cursor-pointer print:hidden"
                  title="Fijar"
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-xs leading-relaxed">{p.content}</p>
              <MediaAttachmentGallery entityId={p.id} compact />

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-white/[0.08] text-xs">
                <button
                  type="button"
                  onClick={() => toggleReaction(p.id, 'like')}
                  className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
                    p.likedByMe
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-400 font-semibold'
                      : 'border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span className="font-mono tabular-nums">{p.likes}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleReaction(p.id, 'celebrate')}
                  className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 cursor-pointer ${
                    p.celebratedByMe
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-400 font-semibold'
                      : 'border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="font-mono tabular-nums">{p.celebrates}</span>
                </button>
                <span className="text-[11px] text-slate-500 ml-auto flex items-center gap-1 font-mono">
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{p.comments.length} comentarios</span>
                </span>
              </div>

              {p.comments.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {p.comments.map((c) => (
                    <div key={c.id} className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-white/5 text-xs">
                      <span className="font-semibold">{c.author}</span>
                      <span className="text-[10px] text-slate-500 ml-2">{c.timeLabel}</span>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">{c.text}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2 print:hidden">
                <input
                  type="text"
                  value={commentDrafts[p.id] || ''}
                  onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addComment(p.id);
                    }
                  }}
                  placeholder="Agregar comentario..."
                  className={`flex-1 px-3 py-1.5 rounded-lg border text-xs ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={() => addComment(p.id)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 dark:bg-white/10 text-xs font-semibold cursor-pointer"
                >
                  Comentar
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ========== VIEW: GENERADOR DE DOCUMENTOS ==========
  const defaultBody =
    docTemplate === 'deslinde'
      ? `Por la presente certifico que los datos personales y antecedentes médico-deportivos declarados para ${docRecipient} (DNI ${docDni}, categoría ${docCategory}) en SPORTPRO UNIVERSE son verídicos y autorizo su participación en entrenamientos, evaluaciones y competencias oficiales organizadas por ${activeInstitution.name}.`
      : docTemplate === 'autorizacion'
      ? `En carácter de padre, madre o tutor legal de ${docRecipient} (DNI ${docDni}, ${docCategory}), autorizo expresamente el traslado, alojamiento y participación deportiva junto a la delegación oficial de ${activeInstitution.name} conforme al cronograma de giras y protocolos vigentes.`
      : docTemplate === 'certificado'
      ? `${activeInstitution.name} deja constancia de que ${docRecipient} (DNI ${docDni}, ${docCategory}) cumple con la asistencia regular y los requisitos administrativos vigentes al día de la fecha para su presentación ante entidades educativas o laborales.`
      : `Por medio de la presente, la Dirección de ${activeInstitution.name} notifica formalmente a ${docRecipient} (${docCategory}) las disposiciones operativas y reglamentarias vigentes para el período en curso.`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div
        style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
        className={`lg:col-span-5 p-5 ${surface} space-y-3 h-fit print:hidden`}
      >
        <h2 className="text-sm font-bold flex items-center gap-2">
          <FileText className="w-4 h-4 text-emerald-400" />
          <span>Configurar Plantilla Oficial</span>
        </h2>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {[
            { id: 'deslinde' as const, label: 'Deslinde Médico' },
            { id: 'autorizacion' as const, label: 'Autorización Gira' },
            { id: 'certificado' as const, label: 'Certificado Asistencia' },
            { id: 'nota' as const, label: 'Nota Oficial' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setDocTemplate(t.id)}
              className={`px-3 py-2 rounded-lg border text-left font-semibold cursor-pointer ${
                docTemplate === t.id
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                  : 'border-slate-200 dark:border-white/[0.08]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={docRecipient}
          onChange={(e) => setDocRecipient(e.target.value)}
          placeholder="Nombre completo del destinatario"
          className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={docDni}
            onChange={(e) => setDocDni(e.target.value)}
            placeholder="DNI / Legajo"
            className={`px-3 py-2 rounded-lg border text-xs font-mono ${inputCls}`}
          />
          <input
            type="text"
            value={docCategory}
            onChange={(e) => setDocCategory(e.target.value)}
            placeholder="Categoría / Área"
            className={`px-3 py-2 rounded-lg border text-xs ${inputCls}`}
          />
        </div>
        <textarea
          rows={3}
          value={docExtraNote}
          onChange={(e) => setDocExtraNote(e.target.value)}
          placeholder="Observaciones adicionales opcionales..."
          className={`w-full px-3 py-2 rounded-lg border text-xs ${inputCls}`}
        />

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => setSignaturePadOpen(true)}
            className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PenTool className="w-4 h-4" />
            <span>Firmar Documento</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSync(`Documento (${docTemplate}): ${docRecipient}`, `DNI ${docDni} · ${docCategory}`, 'Emitido');
              window.print();
            }}
            className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-white/15 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir / PDF</span>
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 space-y-4">
        <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
          <div>
            <p className="text-xs font-mono text-emerald-700">{activeInstitution.name}</p>
            <h2 className="text-lg font-display font-bold">
              {docTemplate === 'deslinde'
                ? 'Deslinde Médico & Autorización Deportiva'
                : docTemplate === 'autorizacion'
                ? 'Autorización de Viaje, Gira y Delegación'
                : docTemplate === 'certificado'
                ? 'Certificado Oficial de Asistencia y Apto'
                : 'Nota Institucional / Circular Oficial'}
            </h2>
          </div>
          <span className="text-xs font-mono">{new Date().toLocaleDateString('es-AR')}</span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div>
            <span className="text-[10px] font-mono text-slate-500 block">TITULAR</span>
            <span className="font-semibold">{docRecipient || '—'}</span>
          </div>
          <div>
            <span className="text-[10px] font-mono text-slate-500 block">DNI / LEGAJO</span>
            <span className="font-mono font-semibold">{docDni || '—'}</span>
          </div>
          <div>
            <span className="text-[10px] font-mono text-slate-500 block">CATEGORÍA</span>
            <span className="font-semibold">{docCategory || '—'}</span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-700">{defaultBody}</p>
        {docExtraNote.trim() && (
          <p className="text-xs leading-relaxed text-slate-600 italic border-l-2 border-emerald-500 pl-3">
            {docExtraNote}
          </p>
        )}

        <div className="pt-4">
          <p className="text-[11px] text-slate-500 mb-1">Firma Digital Verificada:</p>
          {lastSignatureDataUrl ? (
            <img src={lastSignatureDataUrl} alt="Firma" className="h-16 border border-slate-300 rounded p-1 bg-slate-950" />
          ) : (
            <div className="h-16 border border-dashed border-slate-300 rounded flex items-center justify-center text-xs text-slate-400">
              Pendiente de firma táctil (usá el botón Firmar Documento)
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
