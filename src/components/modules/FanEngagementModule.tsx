import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Download,
  Flame,
  Gift,
  Heart,
  HelpCircle,
  Megaphone,
  MessageSquare,
  Plus,
  QrCode,
  Search,
  Send,
  Sparkles,
  Ticket,
  Trophy,
  Users,
  Vote,
  X,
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
  BENEFIT_CATEGORIES,
  BenefitCategory,
  FAN_POST_CATEGORIES,
  FAN_TIERS,
  FanBenefit,
  FanEngagementStoreState,
  FanMemberRecord,
  FanPoll,
  FanPostCategory,
  FanTier,
  FanTriviaQuestion,
  FanWallPost,
  buildSeedFanEngagementStore,
  exportFanEngagementCSV,
} from '../../lib/fanEngagementUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';

type FanTab = 'votaciones' | 'desafios' | 'beneficios' | 'muro' | 'comunidad';

export const FanEngagementModule: React.FC = () => {
  const {
    user,
    theme,
    activeInstitution,
    addNotification,
    logAudit,
    openSmartQR,
  } = useSportPro();

  const isDark = theme === 'dark';
  const currentUserName = user?.displayName || 'Socio / Hincha Oficial';
  const storageKey = `sportpro_fan_engagement_v2_${activeInstitution.id}`;

  const hydrateStore = (raw: string | null): FanEngagementStoreState => {
    const seed = buildSeedFanEngagementStore(
      activeInstitution.id,
      activeInstitution.name
    );
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<FanEngagementStoreState>;
      if (parsed && Array.isArray(parsed.polls)) {
        return {
          myPoints: typeof parsed.myPoints === 'number' ? parsed.myPoints : seed.myPoints,
          polls: parsed.polls,
          trivia: Array.isArray(parsed.trivia) ? parsed.trivia : seed.trivia,
          prediction: parsed.prediction || seed.prediction,
          benefits: Array.isArray(parsed.benefits) ? parsed.benefits : seed.benefits,
          wallPosts: Array.isArray(parsed.wallPosts) ? parsed.wallPosts : seed.wallPosts,
          members: Array.isArray(parsed.members) ? parsed.members : seed.members,
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<FanEngagementStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedFanEngagementStore(activeInstitution.id, activeInstitution.name);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedFanEngagementStore(activeInstitution.id, activeInstitution.name));
    }
  }, [storageKey, activeInstitution.id, activeInstitution.name]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore storage write failures
    }
  }, [storageKey, store]);

  const [mediaRevision, setMediaRevision] = useState(0);
  useEffect(() => {
    const handler = () => setMediaRevision((r) => r + 1);
    window.addEventListener('sportpro-media-updated', handler);
    return () => window.removeEventListener('sportpro-media-updated', handler);
  }, []);

  const [activeTab, setActiveTab] = useState<FanTab>('votaciones');
  const [toastMsg, setToastMsg] = useState('');

  // Match Prediction inputs
  const [predHome, setPredHome] = useState<number>(
    store.prediction.userHomeGoals ?? 2
  );
  const [predAway, setPredAway] = useState<number>(
    store.prediction.userAwayGoals ?? 1
  );

  // Benefits Filter
  const [benefitCatFilter, setBenefitCatFilter] = useState<'Todos' | BenefitCategory>('Todos');

  // Fan Wall State
  const [wallCatFilter, setWallCatFilter] = useState<'Todas' | FanPostCategory>('Todas');
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postCategory, setPostCategory] = useState<FanPostCategory>('Matchday');
  const [postMedia, setPostMedia] = useState<MediaAttachment[]>([]);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Community Search
  const [memberSearch, setMemberSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'Todos' | FanTier>('Todos');

  // Create Poll Modal
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [plTitle, setPlTitle] = useState('');
  const [plCategory, setPlCategory] = useState<FanPoll['category']>('Jugador MVP');
  const [plOptionsText, setPlOptionsText] = useState(
    'Opción A\nOpción B\nOpción C'
  );
  const [plPoints, setPlPoints] = useState(80);
  const [plCloses, setPlCloses] = useState(new Date().toISOString().slice(0, 10));
  const [plMedia, setPlMedia] = useState<MediaAttachment[]>([]);

  // Create Trivia Modal
  const [triviaModalOpen, setTriviaModalOpen] = useState(false);
  const [tvQuestion, setTvQuestion] = useState('');
  const [tvOpt0, setTvOpt0] = useState('');
  const [tvOpt1, setTvOpt1] = useState('');
  const [tvOpt2, setTvOpt2] = useState('');
  const [tvOpt3, setTvOpt3] = useState('');
  const [tvCorrectIdx, setTvCorrectIdx] = useState(0);
  const [tvPoints, setTvPoints] = useState(100);
  const [tvExplanation, setTvExplanation] = useState('');
  const [tvMedia, setTvMedia] = useState<MediaAttachment[]>([]);

  // Create Benefit Modal
  const [benefitModalOpen, setBenefitModalOpen] = useState(false);
  const [bnTitle, setBnTitle] = useState('');
  const [bnPartner, setBnPartner] = useState('');
  const [bnCat, setBnCat] = useState<BenefitCategory>('Tienda Oficial');
  const [bnCost, setBnCost] = useState(350);
  const [bnDiscount, setBnDiscount] = useState('20% OFF');
  const [bnStock, setBnStock] = useState(30);
  const [bnDesc, setBnDesc] = useState('');
  const [bnMedia, setBnMedia] = useState<MediaAttachment[]>([]);

  // Create Member / Peña Modal
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [mbName, setMbName] = useState('');
  const [mbCity, setMbCity] = useState('');
  const [mbTier, setMbTier] = useState<FanTier>('Fan Digital');
  const [mbPoints, setMbPoints] = useState(250);
  const [mbMedia, setMbMedia] = useState<MediaAttachment[]>([]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3600);
  };

  // KPIs
  const kpis = useMemo(() => {
    const totalVotes = store.polls.reduce(
      (sum, p) => sum + p.options.reduce((oSum, o) => oSum + o.votes, 0),
      0
    );
    const verifiedMembers = store.members.filter((m) => m.verified).length;
    const totalRedemptions = store.benefits.reduce(
      (sum, b) => sum + b.redeemedCount,
      0
    );
    return {
      totalMembers: store.members.length,
      verifiedMembers,
      totalVotes,
      totalRedemptions,
      myPoints: store.myPoints,
    };
  }, [store]);

  const filteredBenefits = useMemo(() => {
    return store.benefits.filter(
      (b) => benefitCatFilter === 'Todos' || b.category === benefitCatFilter
    );
  }, [store.benefits, benefitCatFilter]);

  const filteredPosts = useMemo(() => {
    return store.wallPosts.filter(
      (p) => wallCatFilter === 'Todas' || p.category === wallCatFilter
    );
  }, [store.wallPosts, wallCatFilter]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return store.members
      .filter((m) => {
        if (tierFilter !== 'Todos' && m.tier !== tierFilter) return false;
        if (!q) return true;
        return `${m.fullName} ${m.code} ${m.cityOrChapter} ${m.tier}`
          .toLowerCase()
          .includes(q);
      })
      .slice()
      .sort((a, b) => b.points - a.points);
  }, [store.members, memberSearch, tierFilter]);

  // Analytics Chart Data
  const pollChartData = useMemo(() => {
    return store.polls.map((p) => ({
      name: p.code,
      votos: p.options.reduce((s, o) => s + o.votes, 0),
    }));
  }, [store.polls]);

  const tierChartData = useMemo(() => {
    return FAN_TIERS.map((tier) => ({
      tier: tier.split(' ')[0],
      puntos: store.members
        .filter((m) => m.tier === tier)
        .reduce((s, m) => s + m.points, 0),
    }));
  }, [store.members]);

  // Actions: Polls
  const handleCastVote = (pollId: string, optionId: string) => {
    let earnedPoints = 0;
    setStore((prev) => ({
      ...prev,
      myPoints:
        prev.polls.find((p) => p.id === pollId)?.userVotedOptionId === undefined
          ? prev.myPoints + (prev.polls.find((p) => p.id === pollId)?.rewardPoints || 0)
          : prev.myPoints,
      polls: prev.polls.map((p) => {
        if (p.id !== pollId) return p;
        const prevOpt = p.userVotedOptionId;
        if (prevOpt === optionId) return p;
        if (!prevOpt) earnedPoints = p.rewardPoints;
        return {
          ...p,
          userVotedOptionId: optionId,
          options: p.options.map((o) => {
            if (o.id === optionId) return { ...o, votes: o.votes + 1 };
            if (o.id === prevOpt) return { ...o, votes: Math.max(0, o.votes - 1) };
            return o;
          }),
        };
      }),
    }));
    showToast(
      earnedPoints > 0
        ? `¡Voto registrado! Sumaste +${earnedPoints} Puntos Fan.`
        : 'Tu voto fue actualizado en la encuesta.'
    );
  };

  const handleCreatePoll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plTitle.trim()) return;
    const rawOpts = plOptionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawOpts.length < 2) return;

    const id = `${activeInstitution.id}_poll_${Date.now()}`;
    const code = `${activeInstitution.crestInitials || 'SP'}-VOT-${String(
      store.polls.length + 1
    ).padStart(2, '0')}`;
    const newPoll: FanPoll = {
      id,
      code,
      title: plTitle.trim(),
      category: plCategory,
      closesISO: plCloses,
      rewardPoints: Math.max(10, plPoints),
      active: true,
      options: rawOpts.map((label, idx) => ({
        id: `opt_${Date.now()}_${idx}`,
        label,
        votes: 0,
      })),
    };

    setStore((prev) => ({ ...prev, polls: [newPoll, ...prev.polls] }));
    if (plMedia.length > 0) saveEntityMedia(id, plMedia);
    addNotification({
      title: 'Nueva Votación Oficial Abierta',
      body: `${newPoll.title} (+${newPoll.rewardPoints} Puntos Fan al votar).`,
      level: 'info',
      moduleId: 'fan_engagement',
    });
    logAudit('Votación Fan Creada', `${code}: ${newPoll.title}`, 'fan_engagement');
    setPlTitle('');
    setPlMedia([]);
    setPollModalOpen(false);
    showToast(`Votación ${code} publicada.`);
  };

  // Actions: Prediction & Trivia
  const handleSubmitPrediction = (e: React.FormEvent) => {
    e.preventDefault();
    const alreadySubmitted = store.prediction.submitted;
    setStore((prev) => ({
      ...prev,
      myPoints: alreadySubmitted
        ? prev.myPoints
        : prev.myPoints + prev.prediction.rewardPoints,
      prediction: {
        ...prev.prediction,
        userHomeGoals: Math.max(0, predHome),
        userAwayGoals: Math.max(0, predAway),
        submitted: true,
      },
    }));
    showToast(
      alreadySubmitted
        ? `Pronóstico actualizado: ${predHome} - ${predAway}.`
        : `¡Pronóstico enviado (${predHome} - ${predAway})! +${store.prediction.rewardPoints} Puntos Fan.`
    );
  };

  const handleAnswerTrivia = (triviaId: string, chosenIdx: number) => {
    const target = store.trivia.find((t) => t.id === triviaId);
    if (!target || target.answeredIndex !== undefined) return;
    const isCorrect = chosenIdx === target.correctIndex;
    setStore((prev) => ({
      ...prev,
      myPoints: isCorrect ? prev.myPoints + target.points : prev.myPoints,
      trivia: prev.trivia.map((t) =>
        t.id === triviaId ? { ...t, answeredIndex: chosenIdx } : t
      ),
    }));
    showToast(
      isCorrect
        ? `¡Respuesta correcta! Ganaste +${target.points} Puntos Fan.`
        : 'Respuesta incorrecta. Revisá el dato histórico debajo.'
    );
  };

  const handleCreateTrivia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tvQuestion.trim() || !tvOpt0.trim() || !tvOpt1.trim()) return;
    const options = [tvOpt0, tvOpt1, tvOpt2, tvOpt3]
      .map((s) => s.trim())
      .filter(Boolean);
    const id = `trv_${Date.now()}`;
    const q: FanTriviaQuestion = {
      id,
      question: tvQuestion.trim(),
      options,
      correctIndex: Math.min(tvCorrectIdx, options.length - 1),
      points: Math.max(20, tvPoints),
      explanation: tvExplanation.trim() || 'Dato oficial del archivo del club.',
    };
    setStore((prev) => ({ ...prev, trivia: [q, ...prev.trivia] }));
    if (tvMedia.length > 0) saveEntityMedia(id, tvMedia);
    setTvQuestion('');
    setTvOpt0('');
    setTvOpt1('');
    setTvOpt2('');
    setTvOpt3('');
    setTvExplanation('');
    setTvMedia([]);
    setTriviaModalOpen(false);
    showToast('Pregunta de trivia publicada.');
  };

  // Actions: Benefits
  const handleRedeemBenefit = (b: FanBenefit) => {
    if (b.stockRemaining <= 0) {
      showToast('Sin cupos disponibles para este beneficio.');
      return;
    }
    if (store.myPoints < b.pointsCost) {
      showToast(
        `Necesitás ${b.pointsCost - store.myPoints} Puntos Fan adicionales para este canje.`
      );
      return;
    }

    setStore((prev) => ({
      ...prev,
      myPoints: prev.myPoints - b.pointsCost,
      benefits: prev.benefits.map((item) =>
        item.id === b.id
          ? {
              ...item,
              stockRemaining: Math.max(0, item.stockRemaining - 1),
              redeemedCount: item.redeemedCount + 1,
            }
          : item
      ),
    }));

    openSmartQR({
      code: `SPORTPRO-FAN-CUPON:${b.code}:${Date.now().toString().slice(-5)}`,
      type: 'public_card',
      institutionId: activeInstitution.id,
      targetId: b.id,
      title: `Cupón Canjeado · ${b.title}`,
      subtitle: `${b.partner} · ${b.discountLabel}`,
      metadata: {
        Beneficiario: currentUserName,
        PuntosCanjeados: String(b.pointsCost),
        Vigencia: b.validUntilISO,
      },
    });
    logAudit('Beneficio Canjeado', `${currentUserName} canjeó ${b.title} (${b.pointsCost} pts)`, 'fan_engagement');
    showToast(`¡Canje exitoso! Mostrá el QR en ${b.partner}.`);
  };

  const handleCreateBenefit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bnTitle.trim()) return;
    const id = `${activeInstitution.id}_ben_${Date.now()}`;
    const code = `${activeInstitution.crestInitials || 'SP'}-BEN-${String(
      store.benefits.length + 1
    ).padStart(2, '0')}`;
    const nb: FanBenefit = {
      id,
      code,
      title: bnTitle.trim(),
      partner: bnPartner.trim() || activeInstitution.name,
      category: bnCat,
      pointsCost: Math.max(50, bnCost),
      discountLabel: bnDiscount.trim() || 'Beneficio',
      stockRemaining: Math.max(1, bnStock),
      validUntilISO: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      redeemedCount: 0,
      description: bnDesc.trim() || 'Presentá el cupón QR en el comercio adherido.',
    };
    setStore((prev) => ({ ...prev, benefits: [nb, ...prev.benefits] }));
    if (bnMedia.length > 0) saveEntityMedia(id, bnMedia);
    setBnTitle('');
    setBnPartner('');
    setBnDesc('');
    setBnMedia([]);
    setBenefitModalOpen(false);
    showToast(`Beneficio ${code} agregado al catálogo.`);
  };

  // Actions: Fan Wall
  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() && !postBody.trim() && postMedia.length === 0) return;
    const id = `post_${Date.now()}`;
    const np: FanWallPost = {
      id,
      authorName: currentUserName,
      authorTier: 'Socio Pleno',
      category: postCategory,
      title: postTitle.trim() || 'Publicación de Hincha',
      body: postBody.trim(),
      createdAtLabel: 'Recién',
      likes: 1,
      cheers: 0,
      likedByMe: true,
      comments: [],
    };
    setStore((prev) => ({
      ...prev,
      myPoints: prev.myPoints + 30,
      wallPosts: [np, ...prev.wallPosts],
    }));
    if (postMedia.length > 0) saveEntityMedia(id, postMedia);
    setPostTitle('');
    setPostBody('');
    setPostMedia([]);
    showToast('¡Publicación compartida en el Muro del Hincha! (+30 Puntos Fan)');
  };

  const handleLikePost = (postId: string) => {
    setStore((prev) => ({
      ...prev,
      wallPosts: prev.wallPosts.map((p) =>
        p.id === postId
          ? {
              ...p,
              likedByMe: !p.likedByMe,
              likes: p.likedByMe ? Math.max(0, p.likes - 1) : p.likes + 1,
            }
          : p
      ),
    }));
  };

  const handleCheerPost = (postId: string) => {
    setStore((prev) => ({
      ...prev,
      wallPosts: prev.wallPosts.map((p) =>
        p.id === postId ? { ...p, cheers: p.cheers + 1 } : p
      ),
    }));
  };

  const handleAddComment = (postId: string) => {
    const txt = (commentInputs[postId] || '').trim();
    if (!txt) return;
    setStore((prev) => ({
      ...prev,
      wallPosts: prev.wallPosts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `c_${Date.now()}`,
                  authorName: currentUserName,
                  text: txt,
                  dateLabel: 'Ahora',
                },
              ],
            }
          : p
      ),
    }));
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  // Actions: Community / Members
  const handleCreateMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mbName.trim()) return;
    const id = `${activeInstitution.id}_fan_${Date.now()}`;
    const code = `${activeInstitution.crestInitials || 'SP'}-FAN-${
      1000 + store.members.length
    }`;
    const nm: FanMemberRecord = {
      id,
      code,
      fullName: mbName.trim(),
      cityOrChapter: mbCity.trim() || 'Sede Central',
      tier: mbTier,
      points: Math.max(0, mbPoints),
      attendanceStreak: 1,
      joinedISO: new Date().toISOString().slice(0, 10),
      verified: true,
    };
    setStore((prev) => ({ ...prev, members: [nm, ...prev.members] }));
    if (mbMedia.length > 0) saveEntityMedia(id, mbMedia);
    setMbName('');
    setMbCity('');
    setMbMedia([]);
    setMemberModalOpen(false);
    showToast(`${nm.fullName} sumado a la comunidad de hinchas.`);
  };

  // Surfaces
  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const modalCard = isDark
    ? 'bg-[#121722] border border-white/[0.10] text-slate-100 shadow-2xl'
    : 'bg-white border border-slate-200 text-slate-900 shadow-2xl';
  const subSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200'
    : 'bg-slate-50 border-slate-200 text-slate-800';
  const inputSurface = isDark
    ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500 focus:border-rose-500 focus:outline-none transition-colors'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none transition-colors';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

  void mediaRevision;

  return (
    <div className="space-y-5 pb-10">
      {/* Header Banner */}
      <CrimsonSectionBanner
        title="Fan Engagement & Club de Hinchas"
        subtitle={`Área Personas y Plantel · ${activeInstitution.name} · Votaciones MVP, trivias, pronósticos, beneficios QR y filiales`}
        icon={<Megaphone className="w-5 h-5 text-rose-200" />}
        helpId="fan_engagement"
        rightSlot={
          <>
            <div className="px-3.5 py-2 rounded-xl border border-white/25 bg-black/30 text-white text-xs font-mono font-bold tabular-nums flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Tus Puntos: {kpis.myPoints.toLocaleString('es-AR')}</span>
              <HelpInfoButton helpId="fan_engagement.puntos" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportFanEngagementCSV(store.members)}
                className="px-3 py-2 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar CSV</span>
              </button>
              <HelpInfoButton helpId="fan_engagement.btn_csv" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPollModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-white text-rose-700 hover:bg-rose-50 transition-colors text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Nueva Votación</span>
              </button>
              <HelpInfoButton helpId="fan_engagement.btn_nueva_votacion" size="xs" />
            </div>
          </>
        }
      />

      {/* Toast */}
      {toastMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-400 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toastMsg}
          </span>
          <button
            type="button"
            onClick={() => setToastMsg('')}
            className="p-1 rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <NeonKpiCard
          label="Socios & Filiales"
          value={kpis.totalMembers}
          secondaryValue={`${kpis.verifiedMembers} verificados`}
          subtitle="Padrón activo en comunidad"
          accentColor="#2E8B6D"
          visualKey="socios"
          indexSeed={0}
          helpId="fan_engagement.kpi_socios"
          icon={<Users className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Votos Emitidos"
          value={kpis.totalVotes.toLocaleString('es-AR')}
          subtitle={`En ${store.polls.length} campañas de participación`}
          accentColor="#3B7DDD"
          visualKey="votos"
          indexSeed={1}
          helpId="fan_engagement.kpi_votos"
          icon={<Vote className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Canjes Realizados"
          value={kpis.totalRedemptions.toLocaleString('es-AR')}
          subtitle={`En ${store.benefits.length} beneficios vigentes`}
          accentColor="#C68A32"
          visualKey="beneficios"
          indexSeed={2}
          helpId="fan_engagement.kpi_canjes"
          icon={<Gift className="w-4 h-4" />}
        />

        <NeonKpiCard
          label="Publicaciones Fan Wall"
          value={store.wallPosts.length}
          subtitle="Fotos, videos y aliento de la hinchada"
          accentColor="#C83246"
          visualKey="social partido"
          indexSeed={3}
          helpId="fan_engagement.kpi_muro"
          icon={<Flame className="w-4 h-4" />}
        />
      </div>

      {/* Navigation Tabs */}
      <div
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
        className={`flex flex-wrap items-center gap-1.5 p-1.5 ${cardSurface}`}
      >
        {(
          [
            ['votaciones', 'Votaciones & MVP', Vote],
            ['desafios', 'Pronósticos & Trivia', Trophy],
            ['beneficios', 'Beneficios & Canjes QR', Ticket],
            ['muro', 'Muro del Hincha', MessageSquare],
            ['comunidad', 'Filiales & Analítica', BarChart3],
          ] as const
        ).map(([tabId, label, Icon]) => {
          const active = activeTab === tabId;
          return (
            <div key={tabId} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-rose-600 text-white shadow-sm'
                    : isDark
                    ? 'text-slate-300 hover:bg-white/5'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
              <HelpInfoButton helpId={`fan_engagement.tab_${tabId}`} size="xs" />
            </div>
          );
        })}
      </div>

      {/* TAB 1: VOTACIONES & MVP */}
      {activeTab === 'votaciones' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {store.polls.map((poll, idx) => {
            const totalPollVotes = poll.options.reduce((s, o) => s + o.votes, 0);
            const pollMedia = getEntityMedia(poll.id);
            return (
              <div
                key={poll.id}
                style={{ '--neon-accent': ['#C83246', '#3B7DDD', '#2E8B6D', '#735EC2'][idx % 4] } as React.CSSProperties}
                className={`p-5 space-y-4 text-xs ${cardSurface}`}
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
                  <div className="space-y-1">
                    <div className={`flex items-center gap-2 text-[11px] ${mutedText}`}>
                      <span className="font-mono text-rose-500">{poll.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{poll.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>Cierra {poll.closesISO}</span>
                    </div>
                    <h3 className="text-base font-display font-bold">{poll.title}</h3>
                  </div>

                  <span className="font-mono font-bold text-amber-400 shrink-0 tabular-nums">
                    +{poll.rewardPoints} pts
                  </span>
                </div>

                {pollMedia.length > 0 && (
                  <MediaAttachmentGallery attachments={pollMedia} />
                )}

                <div className="space-y-2.5">
                  {poll.options.map((opt) => {
                    const pct =
                      totalPollVotes > 0
                        ? Math.round((opt.votes / totalPollVotes) * 100)
                        : 0;
                    const isVoted = poll.userVotedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleCastVote(poll.id, opt.id)}
                        className={`w-full text-left rounded-xl border p-3 space-y-1.5 cursor-pointer transition-colors ${
                          isVoted
                            ? 'border-rose-500 bg-rose-500/10'
                            : `${subSurface} hover:border-slate-400/50`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm flex items-center gap-1.5">
                              <span>{opt.label}</span>
                              {isVoted && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-rose-500" />
                              )}
                            </p>
                            {opt.subtitle && (
                              <p className={`text-[11px] ${mutedText}`}>{opt.subtitle}</p>
                            )}
                          </div>
                          <div className="text-right font-mono tabular-nums shrink-0">
                            <p className="font-bold text-sm">{pct}%</p>
                            <p className={`text-[10px] ${mutedText}`}>
                              {opt.votes.toLocaleString('es-AR')} votos
                            </p>
                          </div>
                        </div>

                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              isVoted ? 'bg-rose-500' : 'bg-sky-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className={`flex items-center justify-between text-[11px] tabular-nums ${mutedText}`}>
                  <span>Total acumulado: {totalPollVotes.toLocaleString('es-AR')} votos</span>
                  <span>
                    {poll.userVotedOptionId
                      ? 'Voto confirmado (podés cambiar tu elección)'
                      : 'Seleccioná una opción para votar'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: PRONÓSTICOS & TRIVIA */}
      {activeTab === 'desafios' && (
        <div className="space-y-4 text-xs">
          {/* Pronóstico Matchday */}
          <div style={{ '--neon-accent': '#C68A32' } as React.CSSProperties} className={`p-5 space-y-4 ${cardSurface}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
              <div>
                <p className={`text-[11px] ${mutedText}`}>
                  {store.prediction.competition} · {store.prediction.kickoffLabel}
                </p>
                <h3 className="text-lg font-display font-bold flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  <span>Prode Oficial Matchday: {store.prediction.matchLabel}</span>
                </h3>
              </div>
              <span className="font-mono font-bold text-emerald-500 shrink-0 tabular-nums">
                Recompensa: +{store.prediction.rewardPoints} Puntos Fan
              </span>
            </div>

            <form
              onSubmit={handleSubmitPrediction}
              className="flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className={`rounded-xl border p-3 flex items-center gap-3 ${subSurface}`}>
                  <span className="font-semibold">{store.prediction.homeTeam}</span>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={predHome}
                    onChange={(e) => setPredHome(Number(e.target.value))}
                    className={`w-16 px-2.5 py-1.5 rounded-lg border text-center font-mono text-base font-bold ${inputSurface}`}
                  />
                </div>

                <span className="font-mono font-bold text-slate-400">VS</span>

                <div className={`rounded-xl border p-3 flex items-center gap-3 ${subSurface}`}>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={predAway}
                    onChange={(e) => setPredAway(Number(e.target.value))}
                    className={`w-16 px-2.5 py-1.5 rounded-lg border text-center font-mono text-base font-bold ${inputSurface}`}
                  />
                  <span className="font-semibold">{store.prediction.awayTeam}</span>
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer whitespace-nowrap"
              >
                {store.prediction.submitted ? 'Actualizar Pronóstico' : 'Confirmar Resultado'}
              </button>
            </form>
          </div>

          {/* Trivia Section */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-sky-400" />
              <span>Trivia Histórica &amp; Reglamentaria</span>
            </h3>
            <button
              type="button"
              onClick={() => setTriviaModalOpen(true)}
              className="px-3 py-1.5 rounded-xl border border-sky-500/40 text-sky-400 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar Pregunta</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {store.trivia.map((q, idx) => {
              const answered = q.answeredIndex !== undefined;
              const tMedia = getEntityMedia(q.id);
              return (
                <div
                  key={q.id}
                  style={{ '--neon-accent': ['#3B7DDD', '#735EC2', '#2E8B6D'][idx % 3] } as React.CSSProperties}
                  className={`p-4 space-y-3 flex flex-col justify-between ${cardSurface}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-amber-400 font-bold tabular-nums">
                        +{q.points} pts
                      </span>
                      {answered && (
                        <span
                          className={`font-semibold ${
                            q.answeredIndex === q.correctIndex
                              ? 'text-emerald-500'
                              : 'text-red-500'
                          }`}
                        >
                          {q.answeredIndex === q.correctIndex ? '¡Correcto!' : 'Incorrecto'}
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-semibold">{q.question}</h4>

                    {tMedia.length > 0 && (
                      <MediaAttachmentGallery attachments={tMedia} compact />
                    )}

                    <div className="space-y-1.5">
                      {q.options.map((opt, idx) => {
                        const isPicked = q.answeredIndex === idx;
                        const isRight = q.correctIndex === idx;
                        let style = `${subSurface} hover:border-slate-400/50`;
                        if (answered) {
                          if (isRight) {
                            style = 'border-emerald-500 bg-emerald-500/10 text-emerald-400';
                          } else if (isPicked) {
                            style = 'border-red-500 bg-red-500/10 text-red-400';
                          }
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={answered}
                            onClick={() => handleAnswerTrivia(q.id, idx)}
                            className={`w-full text-left px-3 py-2 rounded-lg border font-medium cursor-pointer disabled:cursor-default ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {answered && (
                    <p className={`text-[11px] pt-2 border-t border-slate-200 dark:border-white/10 ${mutedText}`}>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: BENEFICIOS & CANJES QR */}
      {activeTab === 'beneficios' && (
        <div className="space-y-4 text-xs">
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-3.5 flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Todos', ...BENEFIT_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setBenefitCatFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    benefitCatFilter === cat
                      ? 'bg-rose-600 text-white'
                      : `${subSurface} hover:border-slate-400/50`
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setBenefitModalOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-sky-500/40 text-sky-400 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Beneficio / Sponsor</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBenefits.map((b, idx) => {
              const bMedia = getEntityMedia(b.id);
              const canAfford = store.myPoints >= b.pointsCost && b.stockRemaining > 0;
              return (
                <div
                  key={b.id}
                  style={{ '--neon-accent': ['#2E8B6D', '#C83246', '#3B7DDD', '#C68A32'][idx % 4] } as React.CSSProperties}
                  className={`p-5 space-y-3 flex flex-col justify-between ${cardSurface}`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className={`text-[11px] ${mutedText}`}>
                          <span className="font-mono text-rose-500">{b.code}</span> · {b.category} ·{' '}
                          {b.partner}
                        </p>
                        <h3 className="text-base font-display font-bold mt-0.5">{b.title}</h3>
                      </div>
                      <span className="font-mono font-bold text-sm text-emerald-500 shrink-0">
                        {b.discountLabel}
                      </span>
                    </div>

                    <p className={mutedText}>{b.description}</p>

                    {bMedia.length > 0 && <MediaAttachmentGallery attachments={bMedia} />}
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 tabular-nums">
                    <div>
                      <p className="font-mono font-bold text-amber-400">
                        {b.pointsCost} Puntos Fan
                      </p>
                      <p className={`text-[11px] ${mutedText}`}>
                        Cupos: {b.stockRemaining} · Canjes: {b.redeemedCount} · Hasta {b.validUntilISO}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRedeemBenefit(b)}
                      className={`px-4 py-2 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                        canAfford
                          ? 'bg-rose-600 hover:bg-rose-500 text-white'
                          : `${subSurface} opacity-75`
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Canjear Cupón QR</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: MURO DEL HINCHA */}
      {activeTab === 'muro' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs items-start">
          {/* Composer */}
          <form
            onSubmit={handlePublishPost}
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
            className={`lg:col-span-5 p-5 space-y-3 ${cardSurface}`}
          >
            <h3 className="text-base font-display font-bold">
              Publicar en el Muro del Hincha
            </h3>
            <p className={mutedText}>
              Compartí fotos de la tribuna, videos de goles, GIFs o convocatorias de tu filial (+30 Puntos Fan).
            </p>

            <div>
              <label className={`block mb-1 ${mutedText}`}>Categoría</label>
              <select
                value={postCategory}
                onChange={(e) => setPostCategory(e.target.value as FanPostCategory)}
                className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
              >
                {FAN_POST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={`block mb-1 ${mutedText}`}>Título</label>
              <input
                type="text"
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="Ej: ¡Alentando desde la Popular Norte!"
                className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
              />
            </div>

            <div>
              <label className={`block mb-1 ${mutedText}`}>Mensaje</label>
              <textarea
                rows={3}
                value={postBody}
                onChange={(e) => setPostBody(e.target.value)}
                placeholder="Contá cómo vivís la previa o subí tu material multimedia..."
                className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
              />
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto, Video de Tribuna o GIF"
              attachments={postMedia}
              onChange={setPostMedia}
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
            >
              Publicar en Muro Oficial
            </button>
          </form>

          {/* Feed */}
          <div className="lg:col-span-7 space-y-3">
            <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-2.5 flex flex-wrap gap-1.5 ${cardSurface}`}>
              {(['Todas', ...FAN_POST_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setWallCatFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                    wallCatFilter === cat ? 'bg-rose-600 text-white' : subSurface
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filteredPosts.map((post, idx) => {
              const pMedia = getEntityMedia(post.id);
              return (
                <div
                  key={post.id}
                  style={{ '--neon-accent': ['#C83246', '#2E8B6D', '#735EC2', '#C96846'][idx % 4] } as React.CSSProperties}
                  className={`p-4 space-y-3 ${cardSurface}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={`text-[11px] ${mutedText}`}>
                        <span className="font-semibold text-rose-500">{post.authorName}</span> ·{' '}
                        {post.authorTier} · {post.category} · {post.createdAtLabel}
                      </p>
                      <h4 className="text-sm font-bold mt-0.5">{post.title}</h4>
                    </div>
                  </div>

                  {post.body && <p>{post.body}</p>}

                  {pMedia.length > 0 && <MediaAttachmentGallery attachments={pMedia} />}

                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-white/10 tabular-nums">
                    <button
                      type="button"
                      onClick={() => handleLikePost(post.id)}
                      className={`px-3 py-1 rounded-lg border flex items-center gap-1.5 cursor-pointer transition-colors ${
                        post.likedByMe
                          ? 'border-rose-500/50 bg-rose-500/10 text-rose-500'
                          : subSurface
                      }`}
                    >
                      <Heart className="w-3.5 h-3.5" />
                      <span>Me gusta ({post.likes})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCheerPost(post.id)}
                      className={`px-3 py-1 rounded-lg border flex items-center gap-1.5 cursor-pointer ${subSurface}`}
                    >
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      <span>Aliento ({post.cheers})</span>
                    </button>
                  </div>

                  {post.comments.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {post.comments.map((cm) => (
                        <div key={cm.id} className={`rounded-lg border px-3 py-2 ${subSurface}`}>
                          <span className="font-semibold mr-1.5">{cm.authorName}:</span>
                          <span>{cm.text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentInputs[post.id] || ''}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      placeholder="Escribí un comentario..."
                      className={`flex-1 px-3 py-1.5 rounded-lg border ${inputSurface}`}
                    />
                    <button
                      type="button"
                      onClick={() => handleAddComment(post.id)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white cursor-pointer flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: COMUNIDAD, FILIALES & ANALÍTICA */}
      {activeTab === 'comunidad' && (
        <div className="space-y-4 text-xs">
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-5 space-y-3 ${cardSurface}`}>
              <h3 className="text-sm font-semibold">Participación por Campaña de Votación</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pollChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#121722' : '#ffffff',
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="votos" name="Votos" fill="#C83246" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties} className={`p-5 space-y-3 ${cardSurface}`}>
              <h3 className="text-sm font-semibold">Puntos Fan Acumulados por Categoría</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={tierChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                    <XAxis dataKey="tier" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#121722' : '#ffffff',
                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="puntos" name="Puntos" fill="#2E8B6D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Directory & Ranking */}
          <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-4 space-y-3 ${cardSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Buscar socio, hincha o filial..."
                    className={`w-full pl-9 pr-3 py-2 rounded-lg border ${inputSurface}`}
                  />
                </div>
                <select
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value as 'Todos' | FanTier)}
                  className={`px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  <option value="Todos">Todas las categorías</option>
                  {FAN_TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setMemberModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Hincha / Filial</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={`border-b border-slate-200 dark:border-white/10 ${subSurface}`}>
                    <th className="py-2 px-3">Ranking / Socio</th>
                    <th className="py-2 px-3">Categoría</th>
                    <th className="py-2 px-3">Ciudad / Filial</th>
                    <th className="py-2 px-3 text-right">Racha</th>
                    <th className="py-2 px-3 text-right">Puntos Fan</th>
                    <th className="py-2 px-3 text-right">Carnet QR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/5 tabular-nums">
                  {filteredMembers.map((m, idx) => (
                    <tr key={m.id}>
                      <td className="py-2.5 px-3">
                        <p className="font-semibold flex items-center gap-1.5">
                          <span className="font-mono text-rose-500">#{idx + 1}</span>
                          <span>{m.fullName}</span>
                          {m.verified && <Award className="w-3.5 h-3.5 text-emerald-500" />}
                        </p>
                        <p className={`text-[11px] font-mono ${mutedText}`}>{m.code}</p>
                      </td>
                      <td className="py-2.5 px-3">{m.tier}</td>
                      <td className="py-2.5 px-3">{m.cityOrChapter}</td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {m.attendanceStreak} partidos
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-400">
                        {m.points.toLocaleString('es-AR')}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            openSmartQR({
                              code: `SPORTPRO-FAN:${m.code}`,
                              type: 'public_card',
                              institutionId: activeInstitution.id,
                              targetId: m.id,
                              title: `Carnet Fan Oficial · ${m.fullName}`,
                              subtitle: `${m.code} · ${m.tier} · ${m.cityOrChapter}`,
                              metadata: {
                                PuntosFan: String(m.points),
                                Racha: `${m.attendanceStreak} partidos`,
                                Alta: m.joinedISO,
                              },
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${subSurface}`}
                        >
                          <QrCode className="w-3.5 h-3.5 text-sky-400" />
                          <span>QR</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NUEVA VOTACIÓN */}
      {pollModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPollModalOpen(false)}
        >
          <form
            onSubmit={handleCreatePoll}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-4 text-xs ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h2 className="text-lg font-display font-bold">Nueva Votación o Encuesta Fan</h2>
              <button
                type="button"
                onClick={() => setPollModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Pregunta / Consigna *</label>
                <input
                  type="text"
                  required
                  value={plTitle}
                  onChange={(e) => setPlTitle(e.target.value)}
                  placeholder="Ej: Elegí el mejor gol del mes de mayo"
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría</label>
                <select
                  value={plCategory}
                  onChange={(e) => setPlCategory(e.target.value as FanPoll['category'])}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  <option value="Jugador MVP">Jugador MVP</option>
                  <option value="Camiseta / Identidad">Camiseta / Identidad</option>
                  <option value="Experiencia Estadio">Experiencia Estadio</option>
                  <option value="Encuesta Socio">Encuesta Socio</option>
                </select>
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Puntos al votar</label>
                <input
                  type="number"
                  min={10}
                  value={plPoints}
                  onChange={(e) => setPlPoints(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>
                  Opciones (una por línea, mínimo 2)
                </label>
                <textarea
                  rows={4}
                  value={plOptionsText}
                  onChange={(e) => setPlOptionsText(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block mb-1 ${mutedText}`}>Fecha Cierre</label>
                <input
                  type="date"
                  value={plCloses}
                  onChange={(e) => setPlCloses(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto, Video de Jugadas o GIF para la votación"
              attachments={plMedia}
              onChange={setPlMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setPollModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                Publicar Votación
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NUEVA TRIVIA */}
      {triviaModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setTriviaModalOpen(false)}
        >
          <form
            onSubmit={handleCreateTrivia}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-4 text-xs ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h2 className="text-lg font-display font-bold">Nueva Pregunta de Trivia</h2>
              <button
                type="button"
                onClick={() => setTriviaModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Pregunta *</label>
                <input
                  type="text"
                  required
                  value={tvQuestion}
                  onChange={(e) => setTvQuestion(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <input
                type="text"
                required
                placeholder="Opción 1 *"
                value={tvOpt0}
                onChange={(e) => setTvOpt0(e.target.value)}
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              />
              <input
                type="text"
                required
                placeholder="Opción 2 *"
                value={tvOpt1}
                onChange={(e) => setTvOpt1(e.target.value)}
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              />
              <input
                type="text"
                placeholder="Opción 3"
                value={tvOpt2}
                onChange={(e) => setTvOpt2(e.target.value)}
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              />
              <input
                type="text"
                placeholder="Opción 4"
                value={tvOpt3}
                onChange={(e) => setTvOpt3(e.target.value)}
                className={`px-3 py-2 rounded-lg border ${inputSurface}`}
              />

              <div>
                <label className={`block mb-1 ${mutedText}`}>Índice Respuesta Correcta</label>
                <select
                  value={tvCorrectIdx}
                  onChange={(e) => setTvCorrectIdx(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  <option value={0}>Opción 1</option>
                  <option value={1}>Opción 2</option>
                  <option value={2}>Opción 3</option>
                  <option value={3}>Opción 4</option>
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Puntos Recompensa</label>
                <input
                  type="number"
                  min={20}
                  value={tvPoints}
                  onChange={(e) => setTvPoints(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Explicación Histórica</label>
                <input
                  type="text"
                  value={tvExplanation}
                  onChange={(e) => setTvExplanation(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto histórica, Video o GIF"
              attachments={tvMedia}
              onChange={setTvMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setTriviaModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                Publicar Trivia
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NUEVO BENEFICIO */}
      {benefitModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setBenefitModalOpen(false)}
        >
          <form
            onSubmit={handleCreateBenefit}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-4 text-xs ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h2 className="text-lg font-display font-bold">Nuevo Beneficio o Experiencia VIP</h2>
              <button
                type="button"
                onClick={() => setBenefitModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Título del Beneficio *</label>
                <input
                  type="text"
                  required
                  value={bnTitle}
                  onChange={(e) => setBnTitle(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Sponsor / Comercio</label>
                <input
                  type="text"
                  value={bnPartner}
                  onChange={(e) => setBnPartner(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría</label>
                <select
                  value={bnCat}
                  onChange={(e) => setBnCat(e.target.value as BenefitCategory)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {BENEFIT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Costo (Puntos Fan)</label>
                <input
                  type="number"
                  min={50}
                  value={bnCost}
                  onChange={(e) => setBnCost(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Etiqueta Descuento / Pase</label>
                <input
                  type="text"
                  value={bnDiscount}
                  onChange={(e) => setBnDiscount(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Cupos Disponibles</label>
                <input
                  type="number"
                  min={1}
                  value={bnStock}
                  onChange={(e) => setBnStock(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Descripción / Condiciones</label>
                <textarea
                  rows={2}
                  value={bnDesc}
                  onChange={(e) => setBnDesc(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto del Premio, Video o GIF"
              attachments={bnMedia}
              onChange={setBnMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setBenefitModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                Publicar Beneficio
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NUEVO HINCHA / FILIAL */}
      {memberModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setMemberModalOpen(false)}
        >
          <form
            onSubmit={handleCreateMember}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-4 text-xs ${modalCard}`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h2 className="text-lg font-display font-bold">Registrar Socio, Hincha o Filial</h2>
              <button
                type="button"
                onClick={() => setMemberModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className={`block mb-1 ${mutedText}`}>Nombre Completo o Peña *</label>
                <input
                  type="text"
                  required
                  value={mbName}
                  onChange={(e) => setMbName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Ciudad / Filial</label>
                <input
                  type="text"
                  value={mbCity}
                  onChange={(e) => setMbCity(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                />
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Categoría</label>
                <select
                  value={mbTier}
                  onChange={(e) => setMbTier(e.target.value as FanTier)}
                  className={`w-full px-3 py-2 rounded-lg border ${inputSurface}`}
                >
                  {FAN_TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block mb-1 ${mutedText}`}>Puntos Iniciales</label>
                <input
                  type="number"
                  min={0}
                  value={mbPoints}
                  onChange={(e) => setMbPoints(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${inputSurface}`}
                />
              </div>
            </div>

            <MediaAttachmentUploader
              isDark={isDark}
              label="Importar Foto de Carnet / Escudo de Filial, Video o GIF"
              attachments={mbMedia}
              onChange={setMbMedia}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setMemberModalOpen(false)}
                className={`px-4 py-2 rounded-lg border cursor-pointer ${subSurface}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
              >
                Registrar en Comunidad
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
