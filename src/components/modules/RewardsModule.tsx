import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Dumbbell,
  Flame,
  Gift,
  HeartPulse,
  History,
  Plus,
  QrCode,
  RotateCw,
  Search,
  Send,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Target,
  Ticket,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment } from '../../lib/mediaUtils';
import { MediaAttachmentUploader } from '../MediaAttachmentUploader';

type RewardsTab = 'catalogo' | 'misiones' | 'ruleta' | 'vouchers' | 'historial';

type RewardCategory =
  | 'Todos'
  | 'Salud & Recuperación'
  | 'Equipamiento'
  | 'Gimnasio & Pases'
  | 'Experiencias Club'
  | 'Cantina & Nutrición';

interface RewardCatalogItem {
  id: string;
  title: string;
  category: Exclude<RewardCategory, 'Todos'>;
  cost: number;
  stock: number;
  sector: string;
  targetModuleId: string;
  validityDays: number;
  detail: string;
  featured?: boolean;
}

interface MissionItem {
  id: string;
  title: string;
  description: string;
  cadence: 'Diaria' | 'Semanal' | 'Mensual';
  rewardPts: number;
  xpBonus: number;
  current: number;
  target: number;
  claimed: boolean;
  areaLabel: string;
}

interface RedeemedVoucher {
  voucherId: string;
  rewardId: string;
  title: string;
  category: string;
  sector: string;
  targetModuleId: string;
  code: string;
  cost: number;
  redeemedAt: string;
  expiresAt: string;
  status: 'disponible' | 'utilizado';
}

interface LedgerEntry {
  id: string;
  date: string;
  concept: string;
  source: string;
  type: 'ingreso' | 'canje' | 'transferencia';
  delta: number;
  balanceAfter: number;
}

interface TierSpec {
  id: string;
  name: string;
  minXp: number;
  multiplier: number;
  guestPasses: number;
  storeDiscount: string;
  priorityWindow: string;
}

interface StoredRewardsState {
  points: number;
  xp: number;
  streakDays: number;
  lastCheckInDate: string | null;
  weekDaysChecked: number[];
  vouchers: RedeemedVoucher[];
  missions: MissionItem[];
  ledger: LedgerEntry[];
  lastSpinDate?: string | null;
  streakShields?: number;
  claimedBadgeIds?: string[];
  totalSpins?: number;
}

interface WheelSegment {
  id: string;
  label: string;
  color: string;
  pts: number;
  xp: number;
  shield?: boolean;
}

const WHEEL_SEGMENTS: WheelSegment[] = [
  { id: 'w1', label: '+40 pts', color: '#C83246', pts: 40, xp: 30 },
  { id: 'w2', label: '+80 pts', color: '#2E8B6D', pts: 80, xp: 45 },
  { id: 'w3', label: '+120 XP', color: '#3B7DDD', pts: 20, xp: 120 },
  { id: 'w4', label: 'Escudo', color: '#735EC2', pts: 0, xp: 40, shield: true },
  { id: 'w5', label: '+60 pts', color: '#C96846', pts: 60, xp: 35 },
  { id: 'w6', label: '+150 pts', color: '#C68A32', pts: 150, xp: 80 },
];

const STREAK_SHIELD_COST = 200;

interface BadgeSpec {
  id: string;
  title: string;
  description: string;
  rewardPts: number;
  check: (s: StoredRewardsState) => boolean;
}

const BADGE_SPECS: BadgeSpec[] = [
  {
    id: 'bd_first_checkin',
    title: 'Primer Paso',
    description: 'Registra tu primera asistencia diaria.',
    rewardPts: 50,
    check: (s) => s.streakDays >= 1 || s.lastCheckInDate !== null,
  },
  {
    id: 'bd_streak_3',
    title: 'Constancia Inicial',
    description: 'Alcanza una racha de 3 días seguidos.',
    rewardPts: 100,
    check: (s) => s.streakDays >= 3,
  },
  {
    id: 'bd_streak_7',
    title: 'Semana Perfecta',
    description: 'Mantén una racha activa de 7 días.',
    rewardPts: 250,
    check: (s) => s.streakDays >= 7,
  },
  {
    id: 'bd_first_spin',
    title: 'Suerte del Club',
    description: 'Gira la ruleta diaria por primera vez.',
    rewardPts: 40,
    check: (s) => (s.totalSpins ?? 0) >= 1,
  },
  {
    id: 'bd_shield_owner',
    title: 'Racha Protegida',
    description: 'Obtén al menos 1 escudo de racha.',
    rewardPts: 60,
    check: (s) => (s.streakShields ?? 0) >= 1,
  },
  {
    id: 'bd_mission_creator',
    title: 'Impulsor de Retos',
    description: 'Crea o registra al menos 1 misión activa.',
    rewardPts: 75,
    check: (s) => s.missions.length >= 1,
  },
  {
    id: 'bd_first_voucher',
    title: 'Primer Canje',
    description: 'Canjea tu primer beneficio del catálogo.',
    rewardPts: 120,
    check: (s) => s.vouchers.length >= 1,
  },
  {
    id: 'bd_xp_1500',
    title: 'Ascenso a Plata',
    description: 'Alcanza 1.500 XP acumulados.',
    rewardPts: 200,
    check: (s) => s.xp >= 1500,
  },
];

const TIER_SPECS: TierSpec[] = [
  {
    id: 'bronce',
    name: 'Bronce',
    minXp: 0,
    multiplier: 1.0,
    guestPasses: 1,
    storeDiscount: '5% tienda oficial',
    priorityWindow: '24 h previas',
  },
  {
    id: 'plata',
    name: 'Plata',
    minXp: 1500,
    multiplier: 1.25,
    guestPasses: 2,
    storeDiscount: '10% tienda oficial',
    priorityWindow: '48 h previas',
  },
  {
    id: 'oro',
    name: 'Oro',
    minXp: 3000,
    multiplier: 1.5,
    guestPasses: 3,
    storeDiscount: '15% tienda oficial',
    priorityWindow: '72 h previas',
  },
  {
    id: 'platino',
    name: 'Platino',
    minXp: 5000,
    multiplier: 1.75,
    guestPasses: 5,
    storeDiscount: '20% tienda y cantina',
    priorityWindow: '5 días previos',
  },
  {
    id: 'leyenda',
    name: 'Leyenda',
    minXp: 8000,
    multiplier: 2.0,
    guestPasses: 8,
    storeDiscount: '25% integral club',
    priorityWindow: 'Acceso preferencial',
  },
];

const REWARDS_CATALOG: RewardCatalogItem[] = [
  {
    id: 'rw_1',
    title: 'Pase Invitado VIP Gimnasio',
    category: 'Gimnasio & Pases',
    cost: 500,
    stock: 18,
    sector: 'Smart Gym & Musculación',
    targetModuleId: 'gimnasio',
    validityDays: 30,
    detail: 'Acceso diario completo para acompañante con evaluación inicial de sala.',
    featured: true,
  },
  {
    id: 'rw_2',
    title: 'Sesión Recuperación & Crioterapia',
    category: 'Salud & Recuperación',
    cost: 800,
    stock: 9,
    sector: 'Kinesiología & Salud',
    targetModuleId: 'kinesiologia_rtp',
    validityDays: 45,
    detail: 'Turno prioritario de 40 min con inmersión controlada y botas de presoterapia.',
    featured: true,
  },
  {
    id: 'rw_3',
    title: 'Camiseta Oficial Entrenamiento',
    category: 'Equipamiento',
    cost: 1200,
    stock: 14,
    sector: 'Ropero & Tienda Club',
    targetModuleId: 'tienda_oficial',
    validityDays: 60,
    detail: 'Prenda técnica oficial temporada vigente. Retiro con talle en ropero.',
    featured: true,
  },
  {
    id: 'rw_4',
    title: 'Pack Hidratación & Proteína Post-Entreno',
    category: 'Cantina & Nutrición',
    cost: 350,
    stock: 32,
    sector: 'Bufet & Cantina',
    targetModuleId: 'bufet_cantina',
    validityDays: 15,
    detail: 'Combo de recuperación isotónica + batido proteico personalizado en cantina.',
  },
  {
    id: 'rw_5',
    title: 'Evaluación Bioimpedancia & Antropometría',
    category: 'Salud & Recuperación',
    cost: 650,
    stock: 11,
    sector: 'Nutrición & Antropometría',
    targetModuleId: 'nutricion',
    validityDays: 45,
    detail: 'Escaneo corporal completo con informe comparativo y ajuste de plan nutricional.',
  },
  {
    id: 'rw_6',
    title: 'Reserva Prioritaria Cancha / Espacio 90 min',
    category: 'Gimnasio & Pases',
    cost: 700,
    stock: 7,
    sector: 'Reserva de Turnos',
    targetModuleId: 'turnos',
    validityDays: 30,
    detail: 'Bloqueo sin cargo de cancha auxiliar o box funcional en horario central.',
  },
  {
    id: 'rw_7',
    title: 'Clínica Individual VideoLab & Técnica',
    category: 'Experiencias Club',
    cost: 1500,
    stock: 5,
    sector: 'VideoLab & Análisis',
    targetModuleId: 'videolab',
    validityDays: 60,
    detail: 'Sesión de 45 minutos con analista del cuerpo técnico sobre clips propios.',
  },
  {
    id: 'rw_8',
    title: 'Alquiler Mensual Locker Exclusivo',
    category: 'Gimnasio & Pases',
    cost: 900,
    stock: 6,
    sector: 'Vestuarios & Infraestructura',
    targetModuleId: 'inventario',
    validityDays: 30,
    detail: 'Casillero personal con cerradura inteligente y carga USB durante 30 días.',
  },
  {
    id: 'rw_9',
    title: 'Palco / Platea Preferencial Día de Partido',
    category: 'Experiencias Club',
    cost: 1850,
    stock: 4,
    sector: 'Competencia & Eventos',
    targetModuleId: 'partidos',
    validityDays: 45,
    detail: 'Dos ubicaciones preferenciales para el próximo encuentro oficial de local.',
  },
  {
    id: 'rw_10',
    title: 'Kit Indumentaria Térmica & Medias Pro',
    category: 'Equipamiento',
    cost: 950,
    stock: 12,
    sector: 'Ropero & Equipaciones',
    targetModuleId: 'tienda_oficial',
    validityDays: 60,
    detail: 'Calza térmica compresiva + 2 pares de medias técnicas antideslizantes.',
  },
];

const DEFAULT_MISSIONS: MissionItem[] = [];

const INITIAL_LEDGER: LedgerEntry[] = [];

const INITIAL_VOUCHERS: RedeemedVoucher[] = [];

const PEER_MEMBERS: Array<{ name: string; sector: string; xp: number; streak: number }> = [];

const CATEGORIES: RewardCategory[] = [
  'Todos',
  'Salud & Recuperación',
  'Equipamiento',
  'Gimnasio & Pases',
  'Experiencias Club',
  'Cantina & Nutrición',
];

const WEEK_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function buildInitialState(): StoredRewardsState {
  return {
    points: 0,
    xp: 0,
    streakDays: 0,
    lastCheckInDate: null,
    weekDaysChecked: [],
    vouchers: INITIAL_VOUCHERS,
    missions: DEFAULT_MISSIONS,
    ledger: INITIAL_LEDGER,
    lastSpinDate: null,
    streakShields: 0,
    claimedBadgeIds: [],
    totalSpins: 0,
  };
}

export const RewardsModule: React.FC = () => {
  const {
    activeInstitution,
    user,
    navigateTo,
    createModuleItem,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const storageKey = `sportpro_rewards_v2_${activeInstitution.id}`;

  const [state, setState] = useState<StoredRewardsState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        return JSON.parse(raw) as StoredRewardsState;
      }
    } catch {
      // Ignore storage errors
    }
    return buildInitialState();
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        setState(JSON.parse(raw) as StoredRewardsState);
      } else {
        setState(buildInitialState());
      }
    } catch {
      setState(buildInitialState());
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, storageKey]);

  const [activeTab, setActiveTab] = useState<RewardsTab>('catalogo');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<RewardCategory>('Todos');
  const [sortOrder, setSortOrder] = useState<'destacados' | 'menor' | 'mayor' | 'accesibles'>('destacados');
  const [ledgerFilter, setLedgerFilter] = useState<'todos' | 'ingreso' | 'canje'>('todos');
  const [goalRewardId, setGoalRewardId] = useState<string>(REWARDS_CATALOG[2].id);

  // Modals & UI feedback
  const [activeVoucherModal, setActiveVoucherModal] = useState<RedeemedVoucher | null>(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferRecipient, setTransferRecipient] = useState(PEER_MEMBERS[0]?.name ?? '');
  const [transferAmount, setTransferAmount] = useState(150);
  const [transferNote, setTransferNote] = useState('');
  const [transferMedia, setTransferMedia] = useState<MediaAttachment[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Bonus wheel & mission builder state
  const [wheelRotation, setWheelRotation] = useState(0);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [lastWonSegment, setLastWonSegment] = useState<WheelSegment | null>(null);
  const [showMissionBuilder, setShowMissionBuilder] = useState(false);
  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [newMissionDesc, setNewMissionDesc] = useState('');
  const [newMissionCadence, setNewMissionCadence] = useState<'Diaria' | 'Semanal' | 'Mensual'>('Semanal');
  const [newMissionTarget, setNewMissionTarget] = useState(3);
  const [newMissionPts, setNewMissionPts] = useState(150);
  const [newMissionXp, setNewMissionXp] = useState(100);
  const [newMissionArea, setNewMissionArea] = useState('Entrenamiento');

  const todayKey = new Date().toISOString().slice(0, 10);
  const checkedInToday = state.lastCheckInDate === todayKey;
  const spunToday = state.lastSpinDate === todayKey;
  const streakShieldsCount = state.streakShields ?? 0;
  const claimedBadgeIds = state.claimedBadgeIds ?? [];

  const currentTier = useMemo(() => {
    let resolved = TIER_SPECS[0];
    for (const tier of TIER_SPECS) {
      if (state.xp >= tier.minXp) resolved = tier;
    }
    return resolved;
  }, [state.xp]);

  const nextTier = useMemo(() => {
    const idx = TIER_SPECS.findIndex((t) => t.id === currentTier.id);
    return idx >= 0 && idx < TIER_SPECS.length - 1 ? TIER_SPECS[idx + 1] : null;
  }, [currentTier]);

  const tierProgressPct = useMemo(() => {
    if (!nextTier) return 100;
    const span = nextTier.minXp - currentTier.minXp;
    const gained = state.xp - currentTier.minXp;
    return Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
  }, [state.xp, currentTier, nextTier]);

  const monthlyEarnedPts = useMemo(
    () => state.ledger.filter((e) => e.delta > 0).reduce((acc, e) => acc + e.delta, 0),
    [state.ledger]
  );

  const availableVouchersCount = useMemo(
    () => state.vouchers.filter((v) => v.status === 'disponible').length,
    [state.vouchers]
  );

  const claimableMissionsCount = useMemo(
    () => state.missions.filter((m) => !m.claimed && m.current >= m.target).length,
    [state.missions]
  );

  const showToast = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => {
      setFeedbackBanner((cur) => (cur === msg ? null : cur));
    }, 4500);
  };

  const formatNowLabel = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `Hoy · ${hh}:${mm}`;
  };

  const handleDailyCheckIn = () => {
    if (checkedInToday) return;
    const basePts = 50;
    const awardedPts = Math.round(basePts * currentTier.multiplier);
    const awardedXp = 75;
    const jsDay = new Date().getDay();
    const weekIdx = jsDay === 0 ? 6 : jsDay - 1;

    setState((prev) => {
      const nextBalance = prev.points + awardedPts;
      const nextDays = prev.weekDaysChecked.includes(weekIdx)
        ? prev.weekDaysChecked
        : [...prev.weekDaysChecked, weekIdx];
      return {
        ...prev,
        points: nextBalance,
        xp: prev.xp + awardedXp,
        streakDays: prev.streakDays + 1,
        lastCheckInDate: todayKey,
        weekDaysChecked: nextDays,
        ledger: [
          {
            id: `lg_${Date.now()}`,
            date: formatNowLabel(),
            concept: `Asistencia diaria verificada (${currentTier.multiplier}x ${currentTier.name})`,
            source: activeInstitution.name,
            type: 'ingreso',
            delta: awardedPts,
            balanceAfter: nextBalance,
          },
          ...prev.ledger,
        ],
      };
    });

    createModuleItem({
      moduleId: 'rewards',
      areaId: 'area_inicio',
      title: `Check-in diario Rewards (+${awardedPts} pts)`,
      subtitle: `${user?.displayName || 'Deportista'} · Racha ${state.streakDays + 1} días`,
      status: 'Completado',
      metricValue: `+${awardedPts} pts`,
    });

    showToast(`Asistencia registrada: +${awardedPts} pts y +${awardedXp} XP acreditados.`);
  };

  const handleRedeemReward = (item: RewardCatalogItem) => {
    if (state.points < item.cost) return;
    const codeNum = Math.floor(1000 + Math.random() * 9000);
    const code = `SP-RW-${codeNum}`;
    const now = new Date();
    const expires = new Date(now.getTime() + item.validityDays * 86400000);
    const dateFmt = (d: Date) =>
      d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });

    const newVoucher: RedeemedVoucher = {
      voucherId: `vc_${Date.now()}`,
      rewardId: item.id,
      title: item.title,
      category: item.category,
      sector: item.sector,
      targetModuleId: item.targetModuleId,
      code,
      cost: item.cost,
      redeemedAt: dateFmt(now),
      expiresAt: dateFmt(expires),
      status: 'disponible',
    };

    setState((prev) => {
      const nextBalance = prev.points - item.cost;
      return {
        ...prev,
        points: nextBalance,
        vouchers: [newVoucher, ...prev.vouchers],
        ledger: [
          {
            id: `lg_${Date.now()}`,
            date: formatNowLabel(),
            concept: `Canje · ${item.title} (${code})`,
            source: item.sector,
            type: 'canje',
            delta: -item.cost,
            balanceAfter: nextBalance,
          },
          ...prev.ledger,
        ],
      };
    });

    createModuleItem({
      moduleId: 'rewards',
      areaId: 'area_inicio',
      title: `Canje ${code} · ${item.title}`,
      subtitle: `${item.sector} · ${item.cost} pts`,
      status: 'Aprobado',
      metricValue: `-${item.cost} pts`,
    });

    setActiveVoucherModal(newVoucher);
    showToast(`Beneficio canjeado con código ${code}.`);
  };

  const handleAdvanceMission = (missionId: string) => {
    setState((prev) => ({
      ...prev,
      missions: prev.missions.map((m) =>
        m.id === missionId && !m.claimed && m.current < m.target
          ? { ...m, current: m.current + 1 }
          : m
      ),
    }));
  };

  const handleClaimMission = (mission: MissionItem) => {
    if (mission.claimed || mission.current < mission.target) return;
    setState((prev) => {
      const nextBalance = prev.points + mission.rewardPts;
      return {
        ...prev,
        points: nextBalance,
        xp: prev.xp + mission.xpBonus,
        missions: prev.missions.map((m) => (m.id === mission.id ? { ...m, claimed: true } : m)),
        ledger: [
          {
            id: `lg_${Date.now()}`,
            date: formatNowLabel(),
            concept: `Misión completada · ${mission.title}`,
            source: mission.areaLabel,
            type: 'ingreso',
            delta: mission.rewardPts,
            balanceAfter: nextBalance,
          },
          ...prev.ledger,
        ],
      };
    });

    createModuleItem({
      moduleId: 'rewards',
      areaId: 'area_inicio',
      title: `Misión reclamada · ${mission.title}`,
      subtitle: `${mission.areaLabel} · +${mission.rewardPts} pts`,
      status: 'Completado',
      metricValue: `+${mission.rewardPts} pts`,
    });

    showToast(`Recompensa de misión acreditada: +${mission.rewardPts} pts y +${mission.xpBonus} XP.`);
  };

  const handleToggleVoucherUsed = (voucherId: string) => {
    setState((prev) => ({
      ...prev,
      vouchers: prev.vouchers.map((v) =>
        v.voucherId === voucherId
          ? { ...v, status: v.status === 'disponible' ? 'utilizado' : 'disponible' }
          : v
      ),
    }));
  };

  const handleTransferPoints = (e: React.FormEvent) => {
    e.preventDefault();
    if (transferAmount <= 0 || transferAmount > state.points) return;

    setState((prev) => {
      const nextBalance = prev.points - transferAmount;
      return {
        ...prev,
        points: nextBalance,
        ledger: [
          {
            id: `lg_${Date.now()}`,
            date: formatNowLabel(),
            concept: `Transferencia a ${transferRecipient}${transferNote.trim() ? ` · ${transferNote.trim()}` : ''}`,
            source: 'Transferencia entre socios',
            type: 'transferencia',
            delta: -transferAmount,
            balanceAfter: nextBalance,
          },
          ...prev.ledger,
        ],
      };
    });

    createModuleItem({
      moduleId: 'rewards',
      areaId: 'area_inicio',
      title: `Transferencia Rewards a ${transferRecipient}`,
      subtitle: transferNote.trim() || 'Envío solidario de puntos institucionales',
      status: 'Enviado',
      metricValue: `-${transferAmount} pts`,
      mediaAttachments: transferMedia,
    });

    setTransferModalOpen(false);
    setTransferNote('');
    setTransferMedia([]);
    showToast(`Transferiste ${transferAmount} pts a ${transferRecipient}.`);
  };

  const handleCopyCode = (code: string) => {
    try {
      navigator.clipboard?.writeText(code);
    } catch {
      // Ignore clipboard permission errors
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleSpinDailyWheel = () => {
    if (wheelSpinning || spunToday) return;
    const winningIdx = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const segment = WHEEL_SEGMENTS[winningIdx];
    const segAngle = 360 / WHEEL_SEGMENTS.length;
    // Align selected segment center with top pointer (0 deg)
    const targetOffset = 360 - (winningIdx * segAngle + segAngle / 2);
    const spins = 5 * 360;
    setWheelSpinning(true);
    setWheelRotation((prev) => prev + spins + targetOffset - (prev % 360));

    window.setTimeout(() => {
      setWheelSpinning(false);
      setLastWonSegment(segment);
      setState((prev) => {
        const nextBalance = prev.points + segment.pts;
        const nextShields = (prev.streakShields ?? 0) + (segment.shield ? 1 : 0);
        return {
          ...prev,
          points: nextBalance,
          xp: prev.xp + segment.xp,
          streakShields: nextShields,
          lastSpinDate: todayKey,
          totalSpins: (prev.totalSpins ?? 0) + 1,
          ledger: [
            {
              id: `lg_spin_${Date.now()}`,
              date: formatNowLabel(),
              concept: segment.shield
                ? 'Ruleta diaria · +1 Escudo de racha'
                : `Ruleta diaria · ${segment.label}`,
              source: 'Bonus diario',
              type: 'ingreso',
              delta: segment.pts,
              balanceAfter: nextBalance,
            },
            ...prev.ledger,
          ],
        };
      });
      showToast(
        segment.shield
          ? `¡Ruleta diaria! Ganaste 1 Escudo de Racha y +${segment.xp} XP.`
          : `¡Ruleta diaria! Acreditaste ${segment.label} y +${segment.xp} XP.`
      );
    }, 3100);
  };

  const handleBuyStreakShield = () => {
    if (state.points < STREAK_SHIELD_COST) return;
    setState((prev) => {
      const nextBalance = prev.points - STREAK_SHIELD_COST;
      return {
        ...prev,
        points: nextBalance,
        streakShields: (prev.streakShields ?? 0) + 1,
        ledger: [
          {
            id: `lg_sh_${Date.now()}`,
            date: formatNowLabel(),
            concept: 'Compra · Escudo protector de racha',
            source: 'Protección de racha',
            type: 'canje',
            delta: -STREAK_SHIELD_COST,
            balanceAfter: nextBalance,
          },
          ...prev.ledger,
        ],
      };
    });
    showToast('Escudo de racha adquirido. Tu racha quedará protegida.');
  };

  const handleClaimBadge = (badge: BadgeSpec) => {
    const alreadyClaimed = (state.claimedBadgeIds ?? []).includes(badge.id);
    if (alreadyClaimed || !badge.check(state)) return;
    setState((prev) => {
      const nextBalance = prev.points + badge.rewardPts;
      return {
        ...prev,
        points: nextBalance,
        xp: prev.xp + 50,
        claimedBadgeIds: [...(prev.claimedBadgeIds ?? []), badge.id],
        ledger: [
          {
            id: `lg_bd_${Date.now()}`,
            date: formatNowLabel(),
            concept: `Insignia desbloqueada · ${badge.title}`,
            source: 'Logros del club',
            type: 'ingreso',
            delta: badge.rewardPts,
            balanceAfter: nextBalance,
          },
          ...prev.ledger,
        ],
      };
    });
    showToast(`Insignia "${badge.title}" reclamada: +${badge.rewardPts} pts y +50 XP.`);
  };

  const handleCreateMission = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newMissionTitle.trim();
    if (!cleanTitle) return;
    const mission: MissionItem = {
      id: `ms_${Date.now()}`,
      title: cleanTitle,
      description: newMissionDesc.trim() || `Completa ${newMissionTarget} registros en ${newMissionArea}.`,
      cadence: newMissionCadence,
      rewardPts: Math.max(25, newMissionPts),
      xpBonus: Math.max(20, newMissionXp),
      current: 0,
      target: Math.max(1, newMissionTarget),
      claimed: false,
      areaLabel: newMissionArea.trim() || 'Club',
    };
    setState((prev) => ({ ...prev, missions: [mission, ...prev.missions] }));
    setNewMissionTitle('');
    setNewMissionDesc('');
    setShowMissionBuilder(false);
    showToast(`Misión "${mission.title}" agregada.`);
  };

  const unlockedBadgesCount = useMemo(
    () => BADGE_SPECS.filter((b) => b.check(state)).length,
    [state]
  );

  const claimableBadgesCount = useMemo(
    () => BADGE_SPECS.filter((b) => b.check(state) && !(state.claimedBadgeIds ?? []).includes(b.id)).length,
    [state]
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = REWARDS_CATALOG.filter((item) => {
      if (selectedCategory !== 'Todos' && item.category !== selectedCategory) return false;
      if (sortOrder === 'accesibles' && item.cost > state.points) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.sector.toLowerCase().includes(q)
      );
    });
    if (sortOrder === 'menor') return [...list].sort((a, b) => a.cost - b.cost);
    if (sortOrder === 'mayor') return [...list].sort((a, b) => b.cost - a.cost);
    return list;
  }, [searchQuery, selectedCategory, sortOrder, state.points]);

  const filteredLedger = useMemo(() => {
    if (ledgerFilter === 'todos') return state.ledger;
    if (ledgerFilter === 'ingreso') return state.ledger.filter((e) => e.delta > 0);
    return state.ledger.filter((e) => e.delta < 0);
  }, [state.ledger, ledgerFilter]);

  const leaderboard = useMemo(() => {
    const selfRow = {
      name: user?.displayName || 'Mi Perfil',
      sector: activeInstitution.rubro || 'Institución',
      xp: state.xp,
      streak: state.streakDays,
      isSelf: true,
    };
    const combined = [
      ...PEER_MEMBERS.map((p) => ({ ...p, isSelf: false })),
      selfRow,
    ].sort((a, b) => b.xp - a.xp);
    return combined;
  }, [user?.displayName, activeInstitution.rubro, state.xp, state.streakDays]);

  const selectedGoalReward = useMemo(
    () => REWARDS_CATALOG.find((r) => r.id === goalRewardId) ?? REWARDS_CATALOG[0],
    [goalRewardId]
  );

  const goalGapPts = Math.max(0, selectedGoalReward.cost - state.points);
  const dailyAwardEstimate = Math.round(50 * currentTier.multiplier);
  const estimatedDaysToGoal = goalGapPts === 0 ? 0 : Math.ceil(goalGapPts / dailyAwardEstimate);

  const surfaceClass = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const modalCard = isDark
    ? 'bg-[#121722] border-white/[0.10] text-slate-100 shadow-[var(--sp-card-shadow)]'
    : 'bg-white border-slate-200/80 text-slate-900 shadow-[var(--sp-card-shadow)]';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const dividerClass = isDark ? 'divide-white/10' : 'divide-slate-200';

  const getCategoryIcon = (category: RewardCategory) => {
    switch (category) {
      case 'Salud & Recuperación':
        return <HeartPulse className="w-4 h-4 text-rose-500" />;
      case 'Equipamiento':
        return <ShoppingBag className="w-4 h-4 text-rose-500" />;
      case 'Gimnasio & Pases':
        return <Dumbbell className="w-4 h-4 text-rose-500" />;
      case 'Experiencias Club':
        return <Trophy className="w-4 h-4 text-rose-500" />;
      default:
        return <Gift className="w-4 h-4 text-rose-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <CrimsonSectionBanner
        title="SportPro Rewards"
        subtitle={`Fidelización y Cumplimiento · ${activeInstitution.name} · Nivel ${currentTier.name} (${currentTier.multiplier}x)`}
        icon={<Trophy className="w-5 h-5" />}
        helpId="rewards"
        rightSlot={
          <>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTransferModalOpen(true)}
                className="px-3.5 py-1.5 rounded-xl border border-white/20 bg-black/35 hover:bg-black/50 text-white text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Transferir puntos</span>
              </button>
              <HelpInfoButton helpId="rewards.btn_transferir" size="xs" />
            </div>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={checkedInToday}
                onClick={handleDailyCheckIn}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-sm ${
                  checkedInToday
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 cursor-default'
                    : 'bg-white text-[#820718] hover:bg-rose-50 cursor-pointer'
                }`}
              >
                {checkedInToday ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Asistencia de hoy registrada</span>
                  </>
                ) : (
                  <>
                    <CalendarCheck className="w-3.5 h-3.5" />
                    <span>Registrar asistencia (+{dailyAwardEstimate} pts)</span>
                  </>
                )}
              </button>
              <HelpInfoButton helpId="rewards.btn_asistencia" size="xs" />
            </div>
          </>
        }
      />

      {feedbackBanner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs ${
            isDark
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            aria-label="Cerrar notificación"
            className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column Neon KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <NeonKpiCard
          label="Puntos disponibles"
          value={`${state.points.toLocaleString('es-AR')} pts`}
          subtitle={`+${monthlyEarnedPts.toLocaleString('es-AR')} pts acumulados`}
          subtitleAccent
          accentColor="#C83246"
          visualKey="rewards puntos trofeo"
          indexSeed={0}
          helpId="rewards.kpi_puntos"
          icon={<Coins className="w-3.5 h-3.5" />}
        />

        <NeonKpiCard
          label="Racha de asistencia"
          value={`${state.streakDays} días`}
          subtitle={`Multiplicador activo ${currentTier.multiplier}x`}
          subtitleAccent
          accentColor="#C96846"
          visualKey="asistencia racha velocidad"
          indexSeed={1}
          helpId="rewards.kpi_racha"
          icon={<Flame className="w-3.5 h-3.5" />}
        />

        <NeonKpiCard
          label="Nivel institucional"
          value={currentTier.name}
          secondaryValue={`${tierProgressPct}%`}
          subtitle={
            nextTier
              ? `${state.xp.toLocaleString('es-AR')} / ${nextTier.minXp.toLocaleString('es-AR')} XP para ${nextTier.name}`
              : `${state.xp.toLocaleString('es-AR')} XP · Nivel máximo`
          }
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="campeón nivel copa"
          indexSeed={2}
          helpId="rewards.kpi_nivel"
          icon={<Award className="w-3.5 h-3.5" />}
        />

        <NeonKpiCard
          label="Mis vouchers activos"
          value={availableVouchersCount}
          subtitle={`${state.vouchers.length} canjes históricos`}
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="tienda voucher ticket"
          indexSeed={3}
          helpId="rewards.kpi_vouchers"
          icon={<Ticket className="w-3.5 h-3.5" />}
          onClick={() => setActiveTab('vouchers')}
          showArrowButton
        />
      </div>

      {/* Primary Segmented Navigation + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border text-xs ${
            isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
          }`}
        >
          {(
            [
              { id: 'catalogo', label: 'Catálogo de Beneficios', icon: Gift },
              {
                id: 'misiones',
                label:
                  claimableMissionsCount > 0
                    ? `Misiones (${claimableMissionsCount})`
                    : 'Misiones y Niveles',
                icon: Target,
              },
              {
                id: 'ruleta',
                label:
                  claimableBadgesCount > 0
                    ? `Ruleta e Insignias (${claimableBadgesCount})`
                    : 'Ruleta e Insignias',
                icon: Sparkles,
              },
              { id: 'vouchers', label: `Mis Vouchers (${availableVouchersCount})`, icon: QrCode },
              { id: 'historial', label: 'Ranking e Historial', icon: History },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? isDark
                        ? 'bg-[#182032] text-white'
                        : 'bg-white text-slate-900 shadow-xs'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
                <HelpInfoButton helpId={`rewards.tab_${tab.id}`} size="xs" />
              </div>
            );
          })}
        </div>

        {/* 7-day Streak Strip */}
        <div className="flex items-center gap-2 text-xs">
          <span className={mutedText}>Racha semanal:</span>
          <div className="flex items-center gap-1">
            {WEEK_LABELS.map((day, idx) => {
              const done = state.weekDaysChecked.includes(idx);
              return (
                <span
                  key={day}
                  title={`${day}: ${done ? 'Asistencia registrada' : 'Pendiente'}`}
                  className={`w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-mono border ${
                    done
                      ? isDark
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                      : isDark
                      ? 'bg-white/[0.03] border-white/10 text-slate-500'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  {done ? <Check className="w-3 h-3" /> : day[0]}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* TAB 1: CATÁLOGO DE BENEFICIOS */}
      {activeTab === 'catalogo' && (
        <div className="space-y-4">
          <div className={`p-4 ${surfaceClass} flex flex-col lg:flex-row lg:items-center justify-between gap-3`}>
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-rose-600 text-white'
                        : isDark
                        ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="relative">
                <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar beneficio o sector..."
                  className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs w-56 focus:border-rose-500 focus:outline-none transition-colors ${
                    isDark
                      ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100 placeholder:text-slate-500'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
                aria-label="Ordenar beneficios"
                className={`px-3 py-1.5 rounded-lg border text-xs ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <option value="destacados">Destacados</option>
                <option value="menor">Menor costo en pts</option>
                <option value="mayor">Mayor costo en pts</option>
                <option value="accesibles">Canjeables ahora</option>
              </select>
            </div>
          </div>

          {filteredCatalog.length === 0 ? (
            <div className={`p-10 text-center space-y-3 ${surfaceClass}`}>
              <Gift className={`w-8 h-8 mx-auto ${mutedText}`} />
              <p className="text-sm font-semibold">No hay beneficios que coincidan con el filtro actual</p>
              <p className={`text-xs ${mutedText}`}>
                Prueba quitando el filtro de categoría o ampliando la búsqueda.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Todos');
                  setSortOrder('destacados');
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
              >
                Restablecer filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredCatalog.map((item, idx) => {
                const canAfford = state.points >= item.cost;
                const deficit = item.cost - state.points;
                const progressPct = Math.min(100, Math.round((state.points / item.cost) * 100));
                const accentPool = ['#C83246', '#2E8B6D', '#3B7DDD', '#735EC2', '#C96846', '#C68A32'];

                return (
                  <div
                    key={item.id}
                    style={{ '--neon-accent': accentPool[idx % accentPool.length] } as React.CSSProperties}
                    className={`p-5 flex flex-col justify-between gap-4 ${surfaceClass}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs">
                          {getCategoryIcon(item.category)}
                          <span className={mutedText}>{item.category}</span>
                        </div>
                        <span className="text-sm font-mono font-bold tabular-nums text-rose-500 whitespace-nowrap">
                          {item.cost.toLocaleString('es-AR')} pts
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-semibold leading-snug">{item.title}</h3>
                        <p className={`text-xs mt-1 leading-relaxed ${mutedText}`}>{item.detail}</p>
                      </div>

                      <div className={`text-xs flex flex-wrap items-center gap-x-2 gap-y-1 ${mutedText}`}>
                        <span>{item.sector}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.stock} disponibles</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">Vigencia {item.validityDays} días</span>
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-slate-200/70 dark:border-white/10">
                      {!canAfford && (
                        <div className="space-y-1">
                          <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
                            <div
                              className="h-full bg-amber-500"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                          <p className={`text-[11px] font-mono tabular-nums ${mutedText}`}>
                            Faltan {deficit.toLocaleString('es-AR')} pts ({progressPct}% completado)
                          </p>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handleRedeemReward(item)}
                          className={`flex-1 py-2 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            canAfford
                              ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                              : isDark
                              ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {canAfford ? 'Canjear beneficio' : 'Puntos insuficientes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateTo(item.targetModuleId)}
                          title={`Ir a ${item.sector}`}
                          className={`p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                            isDark
                              ? 'border-white/10 hover:bg-white/5 text-slate-300'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                          }`}
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MISIONES Y NIVELES */}
      {activeTab === 'misiones' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Retos y Misiones Activas ({state.missions.length})</h2>
              <p className={`text-xs ${mutedText}`}>
                Crea objetivos diarios, semanales o mensuales y acredita puntos al completarlos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMissionBuilder((v) => !v)}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showMissionBuilder ? 'Cerrar creador' : 'Crear misión'}</span>
            </button>
          </div>

          {showMissionBuilder && (
            <form onSubmit={handleCreateMission} className={`p-5 grid grid-cols-1 md:grid-cols-6 gap-3 text-xs ${surfaceClass}`}>
              <label className="md:col-span-2 space-y-1">
                <span className={mutedText}>Título del reto</span>
                <input
                  type="text"
                  required
                  value={newMissionTitle}
                  onChange={(e) => setNewMissionTitle(e.target.value)}
                  placeholder="Ej. 3 sesiones de fuerza"
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.12] text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </label>
              <label className="md:col-span-2 space-y-1">
                <span className={mutedText}>Descripción</span>
                <input
                  type="text"
                  value={newMissionDesc}
                  onChange={(e) => setNewMissionDesc(e.target.value)}
                  placeholder="Detalle breve del objetivo"
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.12] text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </label>
              <label className="space-y-1">
                <span className={mutedText}>Frecuencia</span>
                <select
                  value={newMissionCadence}
                  onChange={(e) => setNewMissionCadence(e.target.value as 'Diaria' | 'Semanal' | 'Mensual')}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.12] text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  <option value="Diaria">Diaria</option>
                  <option value="Semanal">Semanal</option>
                  <option value="Mensual">Mensual</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className={mutedText}>Sector</span>
                <input
                  type="text"
                  value={newMissionArea}
                  onChange={(e) => setNewMissionArea(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.12] text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </label>
              <label className="space-y-1">
                <span className={mutedText}>Meta (pasos)</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={newMissionTarget}
                  onChange={(e) => setNewMissionTarget(Math.max(1, Number(e.target.value)))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.12] text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </label>
              <label className="space-y-1">
                <span className={mutedText}>Premio pts</span>
                <input
                  type="number"
                  min={25}
                  step={25}
                  value={newMissionPts}
                  onChange={(e) => setNewMissionPts(Math.max(25, Number(e.target.value)))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.12] text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </label>
              <label className="space-y-1">
                <span className={mutedText}>Bonus XP</span>
                <input
                  type="number"
                  min={20}
                  step={10}
                  value={newMissionXp}
                  onChange={(e) => setNewMissionXp(Math.max(20, Number(e.target.value)))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.12] text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </label>
              <div className="md:col-span-3 flex items-end justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowMissionBuilder(false)}
                  className={`px-4 py-2 rounded-lg border font-medium cursor-pointer ${
                    isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                >
                  Guardar misión
                </button>
              </div>
            </form>
          )}

          {state.missions.length === 0 ? (
            <div className={`p-8 text-center space-y-2 ${surfaceClass}`}>
              <Target className={`w-7 h-7 mx-auto ${mutedText}`} />
              <p className="text-sm font-semibold">Todavía no hay misiones cargadas</p>
              <p className={`text-xs ${mutedText}`}>
                Usa el botón "Crear misión" para activar retos semanales o metas personales de entrenamiento.
              </p>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {state.missions.map((mission, idx) => {
              const completed = mission.current >= mission.target;
              const pct = Math.min(100, Math.round((mission.current / mission.target) * 100));
              const mAccent = mission.claimed ? '#2E8B6D' : completed ? '#C83246' : ['#3B7DDD', '#735EC2', '#C96846'][idx % 3];

              return (
                <div
                  key={mission.id}
                  style={{ '--neon-accent': mAccent } as React.CSSProperties}
                  className={`p-5 flex flex-col justify-between gap-4 ${surfaceClass}`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={mutedText}>
                        {mission.cadence} · {mission.areaLabel}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-rose-500">
                        +{mission.rewardPts} pts
                      </span>
                    </div>

                    <h3 className="text-base font-semibold">{mission.title}</h3>
                    <p className={`text-xs leading-relaxed ${mutedText}`}>{mission.description}</p>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className={mutedText}>Progreso</span>
                        <span>
                          {mission.current} / {mission.target} ({pct}%)
                        </span>
                      </div>
                      <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-200'}`}>
                        <div
                          className={`h-full transition-all duration-300 ${
                            mission.claimed
                              ? 'bg-emerald-500'
                              : completed
                              ? 'bg-rose-500'
                              : 'bg-sky-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {mission.claimed ? (
                        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-500">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Recompensa acreditada (+{mission.xpBonus} XP)</span>
                        </div>
                      ) : completed ? (
                        <button
                          type="button"
                          onClick={() => handleClaimMission(mission)}
                          className="w-full py-2 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Reclamar +{mission.rewardPts} pts y +{mission.xpBonus} XP
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAdvanceMission(mission.id)}
                          className={`w-full py-2 px-4 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            isDark
                              ? 'border-white/15 hover:bg-white/5 text-slate-200'
                              : 'border-slate-300 hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Registrar avance ({mission.current + 1}/{mission.target})</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}

          {/* Tier Matrix */}
          <div className={`overflow-hidden ${surfaceClass}`}>
            <div className="p-5 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">Estructura de Niveles Institucionales</h2>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  Tu experiencia acumulada (XP) define el multiplicador de puntos en asistencias y beneficios de sede.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-rose-500">
                XP actual: {state.xp.toLocaleString('es-AR')} XP
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className={isDark ? 'bg-white/[0.03] text-slate-400' : 'bg-slate-50 text-slate-500'}>
                  <tr>
                    <th className="px-5 py-3 font-medium">Nivel</th>
                    <th className="px-5 py-3 font-medium text-right">Umbral XP</th>
                    <th className="px-5 py-3 font-medium text-right">Multiplicador</th>
                    <th className="px-5 py-3 font-medium text-right">Pases Invitado / Mes</th>
                    <th className="px-5 py-3 font-medium">Descuento Tienda</th>
                    <th className="px-5 py-3 font-medium">Ventana de Turnos</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${dividerClass}`}>
                  {TIER_SPECS.map((tier) => {
                    const isCurrent = tier.id === currentTier.id;
                    return (
                      <tr
                        key={tier.id}
                        className={
                          isCurrent
                            ? isDark
                              ? 'bg-rose-500/10'
                              : 'bg-rose-50/70'
                            : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                        }
                      >
                        <td className="px-5 py-3.5 font-semibold">
                          {tier.name} {isCurrent ? '· Nivel actual' : ''}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                          {tier.minXp.toLocaleString('es-AR')} XP
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-rose-500">
                          {tier.multiplier.toFixed(2)}x
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                          {tier.guestPasses}
                        </td>
                        <td className="px-5 py-3.5">{tier.storeDiscount}</td>
                        <td className={`px-5 py-3.5 ${mutedText}`}>{tier.priorityWindow}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: RULETA E INSIGNIAS */}
      {activeTab === 'ruleta' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Daily Wheel + Streak Shield */}
          <div className="xl:col-span-5 space-y-5">
            <div style={{ '--neon-accent': '#C83246' } as React.CSSProperties} className={`p-6 space-y-5 text-center ${surfaceClass}`}>
              <div>
                <h2 className="text-base font-semibold">Ruleta de Bonus Diario</h2>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  Una tirada gratuita por día con premios directos en puntos, XP o escudo de racha.
                </p>
              </div>

              <div className="relative mx-auto w-56 h-56 flex items-center justify-center">
                {/* Pointer */}
                <div
                  aria-hidden="true"
                  className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[9px] border-r-[9px] border-t-[15px] border-l-transparent border-r-transparent border-t-slate-900 dark:border-t-white"
                />
                <svg
                  viewBox="0 0 200 200"
                  className="w-56 h-56 drop-shadow-md"
                  style={{
                    transform: `rotate(${wheelRotation}deg)`,
                    transition: wheelSpinning ? 'transform 3s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
                  }}
                >
                  {WHEEL_SEGMENTS.map((seg, idx) => {
                    const angle = 360 / WHEEL_SEGMENTS.length;
                    const start = (idx * angle - 90) * (Math.PI / 180);
                    const end = ((idx + 1) * angle - 90) * (Math.PI / 180);
                    const x1 = 100 + 96 * Math.cos(start);
                    const y1 = 100 + 96 * Math.sin(start);
                    const x2 = 100 + 96 * Math.cos(end);
                    const y2 = 100 + 96 * Math.sin(end);
                    const mid = ((idx + 0.5) * angle - 90) * (Math.PI / 180);
                    const tx = 100 + 62 * Math.cos(mid);
                    const ty = 100 + 62 * Math.sin(mid);
                    const textRot = (idx + 0.5) * angle;
                    return (
                      <g key={seg.id}>
                        <path
                          d={`M100,100 L${x1},${y1} A96,96 0 0,1 ${x2},${y2} Z`}
                          fill={seg.color}
                          stroke={isDark ? '#0B0E14' : '#FFFFFF'}
                          strokeWidth="2"
                        />
                        <text
                          x={tx}
                          y={ty}
                          fill="#FFFFFF"
                          fontSize="11"
                          fontWeight="700"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${textRot} ${tx} ${ty})`}
                        >
                          {seg.label}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="100" cy="100" r="18" fill={isDark ? '#0F141E' : '#FFFFFF'} stroke="#94A3B8" strokeWidth="2" />
                </svg>
              </div>

              {lastWonSegment && !wheelSpinning && (
                <p className="text-xs font-medium text-emerald-500">
                  Último premio obtenido: {lastWonSegment.shield ? '1 Escudo de racha' : lastWonSegment.label} (+{lastWonSegment.xp} XP)
                </p>
              )}

              <button
                type="button"
                disabled={wheelSpinning || spunToday}
                onClick={handleSpinDailyWheel}
                className="w-full py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <RotateCw className={`w-4 h-4 ${wheelSpinning ? 'animate-spin' : ''}`} />
                <span>
                  {wheelSpinning
                    ? 'Girando ruleta...'
                    : spunToday
                    ? 'Tirada de hoy completada'
                    : 'Girar ruleta diaria'}
                </span>
              </button>
            </div>

            {/* Streak Shield Card */}
            <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`p-5 space-y-3 ${surfaceClass}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">Escudo Protector de Racha</h3>
                  <p className={`text-xs mt-0.5 ${mutedText}`}>
                    Resguarda tu racha de asistencia ante ausencias puntuales o feriados.
                  </p>
                </div>
                <Shield className="w-5 h-5 text-violet-500 shrink-0" />
              </div>

              <div className="flex items-baseline justify-between text-xs pt-2 border-t border-slate-200 dark:border-white/10">
                <span className={mutedText}>Escudos en inventario</span>
                <span className="text-lg font-mono font-bold tabular-nums">{streakShieldsCount}</span>
              </div>

              <button
                type="button"
                disabled={state.points < STREAK_SHIELD_COST}
                onClick={handleBuyStreakShield}
                className="w-full py-2 px-4 rounded-lg border border-violet-500/40 text-violet-600 dark:text-violet-300 hover:bg-violet-500/10 disabled:opacity-45 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                Adquirir escudo ({STREAK_SHIELD_COST} pts)
              </button>
            </div>
          </div>

          {/* Right: Unlockable Badges */}
          <div className="xl:col-span-7 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">Insignias y Logros del Club</h2>
                <p className={`text-xs ${mutedText}`}>
                  Se desbloquean automáticamente con tu actividad real y entregan recompensas en puntos.
                </p>
              </div>
              <span className={`text-xs font-mono tabular-nums ${mutedText}`}>
                {unlockedBadgesCount} / {BADGE_SPECS.length} desbloqueadas
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {BADGE_SPECS.map((badge) => {
                const unlocked = badge.check(state);
                const claimed = claimedBadgeIds.includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    style={{ '--neon-accent': claimed ? '#2E8B6D' : unlocked ? '#C83246' : '#64748B' } as React.CSSProperties}
                    className={`p-4 flex flex-col justify-between gap-3 ${surfaceClass}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className={claimed ? 'text-emerald-500 font-semibold' : unlocked ? 'text-rose-500 font-semibold' : mutedText}>
                          {claimed ? 'Reclamada' : unlocked ? 'Lista para reclamar' : 'Bloqueada'}
                        </span>
                        <span className="font-mono tabular-nums font-semibold">+{badge.rewardPts} pts</span>
                      </div>
                      <h3 className="text-sm font-semibold">{badge.title}</h3>
                      <p className={`text-xs ${mutedText}`}>{badge.description}</p>
                    </div>

                    {unlocked && !claimed && (
                      <button
                        type="button"
                        onClick={() => handleClaimBadge(badge)}
                        className="w-full py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                      >
                        Reclamar +{badge.rewardPts} pts
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MIS VOUCHERS */}
      {activeTab === 'vouchers' && (
        <div className="space-y-4">
          {state.vouchers.length === 0 ? (
            <div className={`p-10 text-center space-y-3 ${surfaceClass}`}>
              <Ticket className={`w-8 h-8 mx-auto ${mutedText}`} />
              <p className="text-sm font-semibold">Todavía no has canjeado beneficios</p>
              <p className={`text-xs ${mutedText}`}>
                Explora el catálogo para emitir tu primer voucher con código QR de retiro.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('catalogo')}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold cursor-pointer"
              >
                Ir al Catálogo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.vouchers.map((voucher) => {
                const isAvailable = voucher.status === 'disponible';
                return (
                  <div
                    key={voucher.voucherId}
                    style={{ '--neon-accent': isAvailable ? '#2E8B6D' : '#64748B' } as React.CSSProperties}
                    className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${surfaceClass}`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className={`text-xs flex items-center gap-2 ${mutedText}`}>
                        <span className={isAvailable ? 'text-emerald-500 font-semibold' : mutedText}>
                          {isAvailable ? 'Vigente para retiro' : 'Utilizado en sede'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{voucher.sector}</span>
                      </div>
                      <h3 className="text-base font-semibold truncate">{voucher.title}</h3>
                      <div className={`text-xs font-mono tabular-nums flex flex-wrap items-center gap-x-2 ${mutedText}`}>
                        <span className="font-semibold text-slate-900 dark:text-white">{voucher.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>Emitido {voucher.redeemedAt}</span>
                        <span aria-hidden="true">·</span>
                        <span>Vence {voucher.expiresAt}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveVoucherModal(voucher)}
                        className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Ver QR</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleVoucherUsed(voucher.voucherId)}
                        className={`px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                          isDark
                            ? 'border-white/15 hover:bg-white/5 text-slate-200'
                            : 'border-slate-300 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {isAvailable ? 'Marcar usado' : 'Reactivar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: RANKING E HISTORIAL */}
      {activeTab === 'historial' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Ledger Table */}
          <div className={`xl:col-span-2 overflow-hidden ${surfaceClass}`}>
            <div className="p-5 border-b border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">Historial de Puntos</h2>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  Registro cronológico de acreditaciones, misiones, canjes y transferencias.
                </p>
              </div>
              <div
                className={`inline-flex items-center gap-1 p-1 rounded-lg border text-xs ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
                }`}
              >
                {(
                  [
                    { id: 'todos', label: 'Todos' },
                    { id: 'ingreso', label: 'Ingresos' },
                    { id: 'canje', label: 'Canjes' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLedgerFilter(f.id)}
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      ledgerFilter === f.id
                        ? isDark
                          ? 'bg-[#182032] text-white'
                          : 'bg-white text-slate-900'
                        : mutedText
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className={isDark ? 'bg-white/[0.03] text-slate-400' : 'bg-slate-50 text-slate-500'}>
                  <tr>
                    <th className="px-5 py-3 font-medium">Fecha</th>
                    <th className="px-5 py-3 font-medium">Concepto</th>
                    <th className="px-5 py-3 font-medium">Sector</th>
                    <th className="px-5 py-3 font-medium text-right">Variación</th>
                    <th className="px-5 py-3 font-medium text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${dividerClass}`}>
                  {filteredLedger.map((entry) => (
                    <tr key={entry.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                      <td className={`px-5 py-3 font-mono tabular-nums whitespace-nowrap ${mutedText}`}>
                        {entry.date}
                      </td>
                      <td className="px-5 py-3 font-medium">{entry.concept}</td>
                      <td className={`px-5 py-3 ${mutedText}`}>{entry.source}</td>
                      <td
                        className={`px-5 py-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          entry.delta >= 0 ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        {entry.delta >= 0 ? `+${entry.delta}` : entry.delta} pts
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {entry.balanceAfter.toLocaleString('es-AR')} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Leaderboard + Goal Simulator */}
          <div className="space-y-5">
            <div style={{ '--neon-accent': '#735EC2' } as React.CSSProperties} className={`overflow-hidden ${surfaceClass}`}>
              <div className="p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold">Ranking Mensual de Sede</h2>
                  <p className={`text-xs mt-0.5 ${mutedText}`}>{activeInstitution.name}</p>
                </div>
                <Users className="w-4 h-4 text-rose-500" />
              </div>

              <div className={`divide-y ${dividerClass}`}>
                {leaderboard.map((row, index) => (
                  <div
                    key={row.name}
                    className={`px-5 py-3 flex items-center justify-between gap-3 text-xs ${
                      row.isSelf
                        ? isDark
                          ? 'bg-rose-500/10'
                          : 'bg-rose-50/70'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-5 font-mono tabular-nums font-bold text-slate-400">
                        #{index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold truncate">
                          {row.name} {row.isSelf ? '(Vos)' : ''}
                        </p>
                        <p className={`text-[11px] truncate ${mutedText}`}>
                          {row.sector} · Racha {row.streak} d
                        </p>
                      </div>
                    </div>
                    <span className="font-mono tabular-nums font-semibold shrink-0">
                      {row.xp.toLocaleString('es-AR')} XP
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Goal Simulator */}
            <div style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties} className={`p-5 space-y-3 ${surfaceClass}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Simulador de Meta</h3>
                <TrendingUp className="w-4 h-4 text-rose-500" />
              </div>
              <p className={`text-xs ${mutedText}`}>
                Calcula cuántas asistencias te faltan según tu multiplicador actual ({currentTier.multiplier}x).
              </p>

              <select
                value={goalRewardId}
                onChange={(e) => setGoalRewardId(e.target.value)}
                aria-label="Seleccionar beneficio objetivo"
                className={`w-full px-3 py-2 rounded-lg border text-xs ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                {REWARDS_CATALOG.map((rw) => (
                  <option key={rw.id} value={rw.id}>
                    {rw.title} ({rw.cost.toLocaleString('es-AR')} pts)
                  </option>
                ))}
              </select>

              <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1.5 text-xs">
                <div className="flex justify-between font-mono tabular-nums">
                  <span className={mutedText}>Costo objetivo</span>
                  <span>{selectedGoalReward.cost.toLocaleString('es-AR')} pts</span>
                </div>
                <div className="flex justify-between font-mono tabular-nums">
                  <span className={mutedText}>Diferencia restante</span>
                  <span>{goalGapPts.toLocaleString('es-AR')} pts</span>
                </div>
                <div className="flex justify-between font-mono tabular-nums font-semibold">
                  <span>Estimación de logro</span>
                  <span className="text-rose-500">
                    {estimatedDaysToGoal === 0
                      ? 'Disponible hoy'
                      : `${estimatedDaysToGoal} asistencias`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VOUCHER QR MODAL */}
      {activeVoucherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 space-y-5 ${modalCard}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={`text-xs ${mutedText}`}>{activeVoucherModal.sector}</p>
                <h3 className="text-lg font-display font-bold mt-0.5">{activeVoucherModal.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVoucherModal(null)}
                aria-label="Cerrar voucher"
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-white text-slate-900 border border-slate-200 space-y-3">
              <QRCodeSVG
                value={`SPORTPRO-REWARD|${activeVoucherModal.code}|${activeInstitution.id}|${activeVoucherModal.rewardId}`}
                size={168}
                level="M"
              />
              <div className="text-center">
                <p className="text-sm font-mono font-bold tracking-wider">{activeVoucherModal.code}</p>
                <p className="text-[11px] text-slate-500">
                  Presentar en recepción o sector correspondiente · Vence {activeVoucherModal.expiresAt}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyCode(activeVoucherModal.code)}
                className={`flex-1 py-2 px-4 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  isDark
                    ? 'border-white/15 hover:bg-white/5 text-slate-200'
                    : 'border-slate-300 hover:bg-slate-50 text-slate-800'
                }`}
              >
                {copiedCode === activeVoucherModal.code ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Código copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar código</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = activeVoucherModal.targetModuleId;
                  setActiveVoucherModal(null);
                  navigateTo(target);
                }}
                className="flex-1 py-2 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Ir a {activeVoucherModal.sector}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRANSFER POINTS MODAL */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <form
            onSubmit={handleTransferPoints}
            className={`w-full max-w-md rounded-2xl border p-6 space-y-4 ${modalCard}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-display font-bold">Transferir puntos a un compañero</h3>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  Saldo disponible: {state.points.toLocaleString('es-AR')} pts
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                aria-label="Cerrar modal"
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Destinatario</label>
                <select
                  value={transferRecipient}
                  onChange={(e) => setTransferRecipient(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  {PEER_MEMBERS.map((member) => (
                    <option key={member.name} value={member.name}>
                      {member.name} — {member.sector}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium mb-1">Cantidad de puntos</label>
                <input
                  type="number"
                  min={25}
                  max={state.points}
                  step={25}
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono tabular-nums focus:border-rose-500 focus:outline-none transition-colors ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block font-medium mb-1">Motivo (opcional)</label>
                <input
                  type="text"
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="Ej. Reconocimiento por entrenamiento"
                  className={`w-full px-3 py-2 rounded-lg border focus:border-rose-500 focus:outline-none transition-colors ${
                    isDark ? 'bg-[#0B0E14] border-white/[0.10] text-slate-100' : 'bg-white border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Adjuntar Foto, Video o GIF de dedicatoria"
                attachments={transferMedia}
                onChange={setTransferMedia}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className={`px-4 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                  isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-300 hover:bg-slate-50'
                }`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={transferAmount <= 0 || transferAmount > state.points}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 transition-colors disabled:bg-slate-600 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
              >
                Enviar {transferAmount} pts
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
