import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import { BulkImportButton } from '../bulkImport/BulkImportButton';
import { resolveBulkImportModuleForAppModule } from '../../lib/bulkImport/moduleSchemas';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Heart,
  Image,
  KeyRound,
  Mail,
  MapPin,
  MessageSquare,
  Mic2,
  Newspaper,
  Package,
  Palette,
  Pin,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Shirt,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  Wrench,
  X,
  XCircle,
  Zap,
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
import { SYSTEM_AREAS, SYSTEM_MODULES } from '../../data/catalog';
import { useSportPro } from '../../context/SportProContext';
import { PWAInstallButton } from '../PWAInstallBanner';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { CrimsonSectionBanner, NeonArenaCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage6CapabilityWorkbench } from './shared/Stage6CapabilityWorkbench';
import { Stage7CapabilityWorkbench } from './shared/Stage7CapabilityWorkbench';
import { Stage13CapabilityWorkbench } from './shared/Stage13CapabilityWorkbench';
import { Stage14CapabilityWorkbench } from './shared/Stage14CapabilityWorkbench';
import { Stage15CapabilityWorkbench } from './shared/Stage15CapabilityWorkbench';
import { Stage17CapabilityWorkbench } from './shared/Stage17CapabilityWorkbench';
import { Stage20CapabilityWorkbench } from './shared/Stage20CapabilityWorkbench';
import arenaBgImg from '../../assets/images/sportpro_arena_bg_1796738276731.jpg';
import gymHeroImg from '../../assets/images/sportpro_gym_hero_1796765380599.jpg';
import trainingFieldImg from '../../assets/images/sportpro_training_field_1796765379589.jpg';

const ANALYTICS_DATA = [
  { name: 'Sub-16', rendimiento: 78, asistencia: 91 },
  { name: 'Sub-18', rendimiento: 84, asistencia: 94 },
  { name: 'Sub-20', rendimiento: 89, asistencia: 96 },
  { name: 'Primera', rendimiento: 92, asistencia: 98 },
  { name: 'Femenino', rendimiento: 88, asistencia: 95 },
];

function readScopedStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeScopedStorage<T>(key: string, value: T): void {
  try {
    setCloudLocalItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota error
  }
}

interface PendingReg {
  id: string;
  name: string;
  dni: string;
  role: string;
  note: string;
  status: 'Pendiente' | 'Aprobado' | 'Rechazado';
}

interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  active: boolean;
  runs: number;
}

interface CustomFieldItem {
  id: string;
  entity: string;
  label: string;
  type: string;
}

interface PollState {
  question: string;
  options: Array<{ id: string; label: string; votes: number }>;
}

interface LockerItem {
  id: string;
  holder: string;
  status: 'Libre' | 'Ocupado' | 'Mantenimiento';
}

interface FacilitySpace {
  id: string;
  name: string;
  capacity: number;
  occupied: number;
  status: 'Operativa' | 'Reservada' | 'Mantenimiento';
}

interface FixtureMatch {
  id: string;
  round: number;
  home: string;
  away: string;
  homeScore: string;
  awayScore: string;
}

interface InventoryRow {
  id: string;
  name: string;
  category: string;
  qty: number;
  holder: string;
  status: 'Disponible' | 'Prestado' | 'Mantenimiento';
}

interface KitItem {
  id: string;
  player: string;
  size: 'S' | 'M' | 'L' | 'XL' | 'XXL';
  dorsal: string;
  kitName: string;
  status: 'Entregado' | 'Pendiente' | 'Devuelto';
}

interface CourseItem {
  id: string;
  title: string;
  progress: number;
  cert: string;
}

const DEFAULT_PENDING_REGS: PendingReg[] = [];

const DEFAULT_AUTOMATIONS: AutomationRule[] = [];

const DEFAULT_CUSTOM_FIELDS: CustomFieldItem[] = [];

const DEFAULT_POLL: PollState | null = null;

const DEFAULT_LOCKERS: LockerItem[] = [];

const DEFAULT_FACILITIES: FacilitySpace[] = [];

const DEFAULT_INVENTORY: InventoryRow[] = [];

const DEFAULT_KITS: KitItem[] = [];

const DEFAULT_COURSES: CourseItem[] = [];

export const OperationalModuleRenderer: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const {
    activeInstitution,
    updateActiveInstitution,
    moduleItems,
    createModuleItem,
    updateModuleItemStatus,
    updateModuleItem,
    softDeleteModuleItem,
    restoreModuleItem,
    permanentlyDeleteModuleItem,
    purgeRetentionData,
    requestDoubleConfirm,
    auditLogs,
    setLightEditorOpen,
    setUserPermissionsModalOpen,
    setBackupOfflineModalOpen,
    getModuleDisplayTitle,
    logAudit,
    openSmartQR,
    navigateTo,
    theme,
    user,
    canEditContent,
  } = useSportPro();

  const isDark = theme === 'dark';
  const instKey = activeInstitution.id;
  const modInfo = SYSTEM_MODULES.find((m) => m.id === moduleId) ?? SYSTEM_MODULES[0];
  const areaInfo = SYSTEM_AREAS.find((a) => a.id === modInfo.areaId);

  const [search, setSearch] = useState('');
  const [titleIn, setTitleIn] = useState('');
  const [subtitleIn, setSubtitleIn] = useState('');
  const [metricIn, setMetricIn] = useState('');
  const [statusIn] = useState('Activo');
  const [quickMedia, setQuickMedia] = useState<MediaAttachment[]>([]);
  const [editPersonMedia, setEditPersonMedia] = useState<MediaAttachment[]>([]);
  const [tplMedia, setTplMedia] = useState<MediaAttachment[]>([]);
  const [inscMedia, setInscMedia] = useState<MediaAttachment[]>([]);
  const [socialMedia, setSocialMedia] = useState<MediaAttachment[]>([]);
  const [galleryMedia, setGalleryMedia] = useState<MediaAttachment[]>([]);

  // --- Ajustes Generales (`configuracion`) & Diseñador Universo (`personalizacion`) ---
  const [instNameEdit, setInstNameEdit] = useState(activeInstitution.name);
  const [instRubroEdit, setInstRubroEdit] = useState(activeInstitution.rubro);
  const [instAddressEdit, setInstAddressEdit] = useState(activeInstitution.address || '');
  const [instCurrencyEdit, setInstCurrencyEdit] = useState(activeInstitution.currency || 'ARS$');
  const [openHours, setOpenHours] = useState(() => readScopedStorage(`sp_cfg_open_${instKey}`, '07:00'));
  const [closeHours, setCloseHours] = useState(() => readScopedStorage(`sp_cfg_close_${instKey}`, '23:00'));
  const [graceDays, setGraceDays] = useState(() => readScopedStorage(`sp_cfg_grace_${instKey}`, 5));
  const [retentionDays, setRetentionDays] = useState(30);
  const [cfgFeedback, setCfgFeedback] = useState<string | null>(null);

  const [primaryPick, setPrimaryPick] = useState(activeInstitution.primaryColor);
  const [secondaryPick, setSecondaryPick] = useState(activeInstitution.secondaryColor);
  const [initialsPick, setInitialsPick] = useState(activeInstitution.crestInitials);
  const [logoUrlPick, setLogoUrlPick] = useState(activeInstitution.logoUrl || '');
  const [cardStylePick, setCardStylePick] = useState<'glass' | 'neon' | 'solid'>(() =>
    readScopedStorage(`sp_card_style_${instKey}`, 'neon')
  );

  // --- Persisted Scoped States ---
  const [pendingRegistrations, setPendingRegistrations] = useState<PendingReg[]>(() =>
    readScopedStorage(`sp_pending_regs_${instKey}`, DEFAULT_PENDING_REGS)
  );
  const [automationRules, setAutomationRules] = useState<AutomationRule[]>(() =>
    readScopedStorage(`sp_automations_${instKey}`, DEFAULT_AUTOMATIONS)
  );
  const [newAutoName, setNewAutoName] = useState('');
  const [newAutoTrigger, setNewAutoTrigger] = useState('Vencimiento Cuota');

  const [customFields, setCustomFields] = useState<CustomFieldItem[]>(() =>
    readScopedStorage(`sp_custom_fields_${instKey}`, DEFAULT_CUSTOM_FIELDS)
  );
  const [cfLabel, setCfLabel] = useState('');
  const [cfEntity, setCfEntity] = useState('Personas / Plantel');
  const [cfType, setCfType] = useState('Texto');

  const [pollState, setPollState] = useState<PollState | null>(() =>
    readScopedStorage<PollState | null>(`sp_poll_state_${instKey}`, DEFAULT_POLL)
  );
  const [newPollQuestion, setNewPollQuestion] = useState('');
  const [newPollOptions, setNewPollOptions] = useState('');

  const [lockers, setLockers] = useState<LockerItem[]>(() =>
    readScopedStorage(`sp_lockers_${instKey}`, DEFAULT_LOCKERS)
  );
  const [lockerHolderInput, setLockerHolderInput] = useState<Record<string, string>>({});
  const [facilities, setFacilities] = useState<FacilitySpace[]>(() =>
    readScopedStorage(`sp_facilities_${instKey}`, DEFAULT_FACILITIES)
  );

  // Área 8: Inventario, Equipaciones Kit, Objetos Perdidos
  const [inventory, setInventory] = useState<InventoryRow[]>(() =>
    readScopedStorage(`sp_inventory_${instKey}`, DEFAULT_INVENTORY)
  );
  const [invCatFilter, setInvCatFilter] = useState('Todos');
  const [newInvName, setNewInvName] = useState('');
  const [newInvCat, setNewInvCat] = useState('Campo');
  const [newInvQty, setNewInvQty] = useState(10);

  const [kits, setKits] = useState<KitItem[]>(() =>
    readScopedStorage(`sp_kits_${instKey}`, DEFAULT_KITS)
  );
  const [kitPlayer, setKitPlayer] = useState('');
  const [kitSize, setKitSize] = useState<KitItem['size']>('L');
  const [kitDorsal, setKitDorsal] = useState('11');
  const [kitDesc, setKitDesc] = useState('Conjunto Titular Oficial');

  const [lostDesc, setLostDesc] = useState('');
  const [lostSector, setLostSector] = useState('Vestuario Norte');
  const [claimPerson, setClaimPerson] = useState<Record<string, string>>({});

  // Área 10: Noticias, Muro Contenidos, Tablón Tareas, Email Oficial, Prensa, Cursos
  const [newsSegment, setNewsSegment] = useState('Todo el Club');
  const [newsTitle, setNewsTitle] = useState('');
  const [newsBody, setNewsBody] = useState('');
  const [newsReads, setNewsReads] = useState<Record<string, number>>(() =>
    readScopedStorage(`sp_news_reads_${instKey}`, {})
  );

  const [postText, setPostText] = useState('');
  const [postLikes, setPostLikes] = useState<Record<string, number>>(() =>
    readScopedStorage(`sp_post_likes_${instKey}`, {})
  );
  const [postComments, setPostComments] = useState<Record<string, string[]>>(() =>
    readScopedStorage(`sp_post_comments_${instKey}`, {})
  );
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({});

  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('Coordinación');
  const [taskPriority, setTaskPriority] = useState<'Alta' | 'Media' | 'Baja'>('Media');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() =>
    readScopedStorage(`sp_pinned_tasks_${instKey}`, [])
  );

  const [emailSegment, setEmailSegment] = useState('Socios Activos');
  const [emailTemplate, setEmailTemplate] = useState('Personalizado');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  const [pressMediaName, setPressMediaName] = useState('');
  const [pressJournalist, setPressJournalist] = useState('');
  const [pressZone, setPressZone] = useState('Cabina + Zona Mixta');

  const [courses, setCourses] = useState<CourseItem[]>(() =>
    readScopedStorage(`sp_courses_${instKey}`, DEFAULT_COURSES)
  );

  // Área 11 Analytics mode
  const [analyticsView, setAnalyticsView] = useState<'rendimiento' | 'areas'>('rendimiento');

  // Plantillas & Inscripción local state (legacy compat)
  const [tplName, setTplName] = useState('Microciclo Fuerza & Velocidad');
  const [tplWeeks, setTplWeeks] = useState(4);
  const [inscName, setInscName] = useState('');
  const [inscDni, setInscDni] = useState('');
  const [inscTutor, setInscTutor] = useState('');
  const [inscFee, setInscFee] = useState('32000');
  const [inscMedApt, setInscMedApt] = useState('Apto Médico Vigente 2027');

  // Personas Ficha 360° & Filters
  const [personasFilter, setPersonasFilter] = useState<string>('Todos');
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    subtitle: '',
    category: '',
    metricValue: '',
    status: 'Habilitado',
  });

  // Multimedia Filter & Upload form
  const [mediaFilter, setMediaFilter] = useState<'Todos' | 'Partidos' | 'Entrenamiento' | 'Campus'>('Todos');
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryTag, setGalleryTag] = useState<'Partidos' | 'Entrenamiento' | 'Campus'>('Partidos');

  // Reload institution-scoped states when institution changes
  useEffect(() => {
    setInstNameEdit(activeInstitution.name);
    setInstRubroEdit(activeInstitution.rubro);
    setInstAddressEdit(activeInstitution.address || '');
    setInstCurrencyEdit(activeInstitution.currency || 'ARS$');
    setPrimaryPick(activeInstitution.primaryColor);
    setSecondaryPick(activeInstitution.secondaryColor);
    setInitialsPick(activeInstitution.crestInitials);
    setLogoUrlPick(activeInstitution.logoUrl || '');
    setOpenHours(readScopedStorage(`sp_cfg_open_${instKey}`, '07:00'));
    setCloseHours(readScopedStorage(`sp_cfg_close_${instKey}`, '23:00'));
    setGraceDays(readScopedStorage(`sp_cfg_grace_${instKey}`, 5));
    setCardStylePick(readScopedStorage(`sp_card_style_${instKey}`, 'neon'));
    setPendingRegistrations(readScopedStorage(`sp_pending_regs_${instKey}`, DEFAULT_PENDING_REGS));
    setAutomationRules(readScopedStorage(`sp_automations_${instKey}`, DEFAULT_AUTOMATIONS));
    setCustomFields(readScopedStorage(`sp_custom_fields_${instKey}`, DEFAULT_CUSTOM_FIELDS));
    setPollState(readScopedStorage(`sp_poll_state_${instKey}`, DEFAULT_POLL));
    setLockers(readScopedStorage(`sp_lockers_${instKey}`, DEFAULT_LOCKERS));
    setFacilities(readScopedStorage(`sp_facilities_${instKey}`, DEFAULT_FACILITIES));
    setInventory(readScopedStorage(`sp_inventory_${instKey}`, DEFAULT_INVENTORY));
    setKits(readScopedStorage(`sp_kits_${instKey}`, DEFAULT_KITS));
    setNewsReads(readScopedStorage(`sp_news_reads_${instKey}`, {}));
    setPostLikes(readScopedStorage(`sp_post_likes_${instKey}`, {}));
    setPostComments(readScopedStorage(`sp_post_comments_${instKey}`, {}));
    setPinnedIds(readScopedStorage(`sp_pinned_tasks_${instKey}`, []));
    setCourses(readScopedStorage(`sp_courses_${instKey}`, DEFAULT_COURSES));
  }, [activeInstitution, instKey]);

  // Persist scoped states
  useEffect(() => writeScopedStorage(`sp_pending_regs_${instKey}`, pendingRegistrations), [instKey, pendingRegistrations]);
  useEffect(() => writeScopedStorage(`sp_automations_${instKey}`, automationRules), [instKey, automationRules]);
  useEffect(() => writeScopedStorage(`sp_custom_fields_${instKey}`, customFields), [instKey, customFields]);
  useEffect(() => writeScopedStorage(`sp_poll_state_${instKey}`, pollState), [instKey, pollState]);
  useEffect(() => writeScopedStorage(`sp_lockers_${instKey}`, lockers), [instKey, lockers]);
  useEffect(() => writeScopedStorage(`sp_facilities_${instKey}`, facilities), [instKey, facilities]);
  useEffect(() => writeScopedStorage(`sp_inventory_${instKey}`, inventory), [instKey, inventory]);
  useEffect(() => writeScopedStorage(`sp_kits_${instKey}`, kits), [instKey, kits]);
  useEffect(() => writeScopedStorage(`sp_news_reads_${instKey}`, newsReads), [instKey, newsReads]);
  useEffect(() => writeScopedStorage(`sp_post_likes_${instKey}`, postLikes), [instKey, postLikes]);
  useEffect(() => writeScopedStorage(`sp_post_comments_${instKey}`, postComments), [instKey, postComments]);
  useEffect(() => writeScopedStorage(`sp_pinned_tasks_${instKey}`, pinnedIds), [instKey, pinnedIds]);
  useEffect(() => writeScopedStorage(`sp_courses_${instKey}`, courses), [instKey, courses]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = moduleItems.filter((item) => {
      if (item.institutionId !== activeInstitution.id) return false;
      if (moduleId === 'papelera') return item.deleted;
      if (item.deleted) return false;
      const matchesModule = item.moduleId === moduleId || (moduleId === 'personas' && item.areaId === 'area_personas');
      if (!matchesModule) return false;
      if (moduleId === 'personas' && personasFilter !== 'Todos') {
        const hay = `${item.status} ${item.category || ''} ${item.subtitle || ''}`.toLowerCase();
        if (!hay.includes(personasFilter.toLowerCase())) return false;
      }
      if (moduleId === 'noticias_internas' && newsSegment !== 'Todo el Club') {
        const hay = `${item.category || ''} ${item.subtitle || ''}`.toLowerCase();
        if (!hay.includes(newsSegment.toLowerCase())) return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.subtitle || '').toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q)
      );
    });
    if (moduleId === 'tareas_comunicados_tablon') {
      return [...list].sort((a, b) => Number(pinnedIds.includes(b.id)) - Number(pinnedIds.includes(a.id)));
    }
    return list;
  }, [moduleItems, activeInstitution.id, moduleId, search, personasFilter, newsSegment, pinnedIds]);

  // Live area distribution analytics
  const areaChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    moduleItems
      .filter((i) => i.institutionId === activeInstitution.id && !i.deleted)
      .forEach((i) => {
        counts[i.areaId] = (counts[i.areaId] || 0) + 1;
      });
    return SYSTEM_AREAS.filter((a) => !a.superadminOnly)
      .slice(0, 8)
      .map((a) => ({
        name: a.shortName,
        registros: counts[a.id] || 0,
      }));
  }, [moduleItems, activeInstitution.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditContent || !titleIn.trim()) return;
    await createModuleItem({
      moduleId,
      areaId: modInfo.areaId,
      title: titleIn.trim(),
      subtitle: subtitleIn.trim() || `${activeInstitution.name} · ${modInfo.shortTitle}`,
      status: statusIn,
      metricValue: metricIn.trim() || undefined,
      mediaAttachments: quickMedia,
    });
    setTitleIn('');
    setSubtitleIn('');
    setMetricIn('');
    setQuickMedia([]);
  };

  const exportCsv = () => {
    const rows = [
      ['ID', 'Módulo', 'Título', 'Detalle', 'Estado', 'Métrica', 'Fecha'],
      ...visibleItems.map((i) => [
        i.id,
        modInfo.title,
        i.title.replace(/,/g, ' '),
        (i.subtitle || '').replace(/,/g, ' '),
        i.status,
        i.metricValue || '',
        i.dateStr || '',
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sportpro_${moduleId}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- DEDICATED FULL-SCREEN SYSTEM MODULES ---

  if (moduleId === 'auditoria' || moduleId === 'gobernanza_historial_config') {
    const q = search.trim().toLowerCase();
    const filteredLogs = auditLogs.filter(
      (log) =>
        !q ||
        log.action.toLowerCase().includes(q) ||
        log.moduleId.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q)
    );
    return (
      <div className="space-y-5">
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">{getModuleDisplayTitle(modInfo.id)}</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Trazabilidad inmutable · {filteredLogs.length} de {auditLogs.length} eventos registrados
              </p>
            </div>
          </div>
          <div className="relative w-full sm:w-72 text-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar por acción, módulo o usuario..."
              className={`w-full pl-9 pr-3 py-2 rounded-xl border ${
                isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
          </div>
        </div>

        <div
          className={`rounded-2xl border divide-y text-xs ${
            isDark
              ? 'bg-slate-900/90 border-slate-800 divide-slate-800 text-slate-100'
              : 'bg-white border-slate-200 divide-slate-200 text-slate-900 shadow-sm'
          }`}
        >
          {filteredLogs.map((log) => (
            <div key={log.id} className="p-4 flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{log.action}</span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500 font-mono text-[10px] font-bold">
                    {log.moduleId}
                  </span>
                </div>
                <p className="text-slate-500">
                  {log.details} — Responsable: <strong className={isDark ? 'text-slate-300' : 'text-slate-700'}>{log.actorName}</strong>
                </p>
              </div>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                {log.createdAt.slice(0, 19).replace('T', ' ')}
              </span>
            </div>
          ))}
        </div>
        <Stage6CapabilityWorkbench
          lockedCapabilityCodes={['AX-06-090', 'AX-06-097', 'AX-06-100']}
          showAuditMatrix={false}
          compactMode={true}
          title="Auditoría de Accesos, Bloqueo de Historia Cerrada y Retención Nutricional"
          subtitle="Trazabilidad de interconsultas nutricionales, inmutabilidad de notas cerradas, enmiendas aditivas y plazos de retención."
        />
        <Stage7CapabilityWorkbench
          lockedCapabilityCodes={[
            'AX-07-091',
            'AX-07-092',
            'AX-07-093',
            'AX-07-094',
            'AX-07-095',
            'AX-07-096',
            'AX-07-098',
          ]}
          showAuditMatrix={true}
          compactMode={true}
          title="Auditoría Alimentaria HACCP, Cadena de Frío, Contaminación Cruzada y Retiro de Lotes"
          subtitle="Control documental de recepción, trazabilidad de cadena de frío, protocolos de alérgenos por zona y retiros preventivos."
        />
      </div>
    );
  }

  if (moduleId === 'configuracion') {
    return (
      <div className="space-y-6">
        <CrimsonSectionBanner
          title={getModuleDisplayTitle(modInfo.id)}
          subtitle="CONFIGURACIÓN Y SISTEMA · Parámetros institucionales, moneda, horarios y accesos"
          icon={<Settings className="w-5 h-5" />}
          helpId="configuracion"
          rightSlot={
            <div className="flex flex-wrap gap-2">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigateTo('personalizacion')}
                  className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Palette className="w-4 h-4 text-rose-300" />
                  <span>Diseñador Universo</span>
                </button>
                <HelpInfoButton helpId="personalizacion" label="Diseñador Universo" size="xs" />
              </div>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setUserPermissionsModalOpen(true)}
                  className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>Matriz Permisos</span>
                </button>
                <HelpInfoButton helpId="superadmin_rbac" label="Matriz Permisos" size="xs" />
              </div>
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setBackupOfflineModalOpen(true)}
                  className="px-3 py-2 rounded-xl bg-white text-rose-800 hover:bg-rose-50 font-extrabold text-xs cursor-pointer"
                >
                  Respaldo & Cola Offline
                </button>
                <HelpInfoButton helpId="configuracion.btn_offline" label="Respaldo & Cola Offline" size="xs" />
              </div>
              <BulkImportButton
                moduleId={resolveBulkImportModuleForAppModule(moduleId)}
                operationalSubmoduleId={moduleId}
                variant="banner"
              />
            </div>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div
            style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
            className="p-5 sp-neon-card space-y-4"
          >
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Building2 className="w-4 h-4 text-rose-500" />
              <span>Datos Institucionales & Operación</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-slate-400 mb-1">Nombre Oficial</label>
                <input
                  type="text"
                  value={instNameEdit}
                  onChange={(e) => setInstNameEdit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Rubro / Disciplina</label>
                <input
                  type="text"
                  value={instRubroEdit}
                  onChange={(e) => setInstRubroEdit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Moneda Base</label>
                <select
                  value={instCurrencyEdit}
                  onChange={(e) => setInstCurrencyEdit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono"
                >
                  <option value="ARS$">ARS$ — Peso Argentino</option>
                  <option value="USD">USD — Dólar Estadounidense</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="UYU$">UYU$ — Peso Uruguayo</option>
                  <option value="CLP$">CLP$ — Peso Chileno</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-400 mb-1">Dirección de Sede</label>
                <input
                  type="text"
                  value={instAddressEdit}
                  onChange={(e) => setInstAddressEdit(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Horario Apertura</label>
                <input
                  type="time"
                  value={openHours}
                  onChange={(e) => setOpenHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Horario Cierre</label>
                <input
                  type="time"
                  value={closeHours}
                  onChange={(e) => setCloseHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Días de Gracia Cuota</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={graceDays}
                  onChange={(e) => setGraceDays(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Código Institucional</label>
                <input
                  type="text"
                  readOnly
                  value={activeInstitution.code}
                  className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B0E14]/60 border border-slate-200/80 dark:border-white/[0.08] font-mono text-slate-400"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                updateActiveInstitution({
                  name: instNameEdit.trim() || activeInstitution.name,
                  rubro: instRubroEdit.trim() || activeInstitution.rubro,
                  address: instAddressEdit.trim() || undefined,
                  currency: instCurrencyEdit,
                });
                writeScopedStorage(`sp_cfg_open_${instKey}`, openHours);
                writeScopedStorage(`sp_cfg_close_${instKey}`, closeHours);
                writeScopedStorage(`sp_cfg_grace_${instKey}`, graceDays);
                logAudit('Ajustes Generales', 'configuracion', `Parámetros guardados (${instCurrencyEdit}, ${openHours}-${closeHours}, gracia ${graceDays}d).`);
                setCfgFeedback('Ajustes institucionales guardados y sincronizados.');
              }}
              className="px-4 py-2.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer"
            >
              Guardar Ajustes Generales
            </button>
          </div>

          <div
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
            className="p-5 sp-neon-card space-y-4"
          >
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-rose-500" />
              <span>Política de Retención & Gobernanza</span>
            </h3>
            <p className="text-slate-400">
              Depura elementos antiguos enviados a Papelera y registros históricos de auditoría fuera de ventana para optimizar el almacenamiento local.
            </p>
            <div className="flex items-center gap-3">
              <select
                value={retentionDays}
                onChange={(e) => setRetentionDays(Number(e.target.value))}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono"
              >
                <option value={7}>Retención &gt; 7 días</option>
                <option value={30}>Retención &gt; 30 días</option>
                <option value={90}>Retención &gt; 90 días</option>
                <option value={180}>Retención &gt; 180 días</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  requestDoubleConfirm({
                    title: `Ejecutar depuración > ${retentionDays} días`,
                    description: 'Se eliminarán definitivamente registros vencidos en papelera y logs antiguos.',
                    confirmLabel: 'Ejecutar Depuración',
                    onConfirm: () => {
                      const res = purgeRetentionData(retentionDays);
                      setCfgFeedback(`Depuración completada: ${res.deletedItemsRemoved} ítems de papelera y ${res.auditLogsRemoved} logs removidos.`);
                    },
                  })
                }
                className="px-4 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-500 font-semibold cursor-pointer"
              >
                Purgar Registros Antiguos
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLightEditorOpen(true)}
                className="p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] text-left hover:border-rose-500/50 cursor-pointer"
              >
                <p className="font-semibold">Editor Apariencia Claro</p>
                <p className="text-slate-400 mt-0.5">Contraste, bordes y tono diurno.</p>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('campos_personalizados')}
                className="p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] text-left hover:border-rose-500/50 cursor-pointer"
              >
                <p className="font-semibold">Campos Dinámicos</p>
                <p className="text-slate-400 mt-0.5">{customFields.length} campos configurados.</p>
              </button>
            </div>
            {cfgFeedback && (
              <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-medium">
                {cfgFeedback}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'personalizacion') {
    return (
      <div className="space-y-6">
        <CrimsonSectionBanner
          title={getModuleDisplayTitle(modInfo.id)}
          subtitle="CONFIGURACIÓN Y SISTEMA · Diseñador Universo & Identidad"
          icon={<Palette className="w-5 h-5" />}
          helpId="personalizacion"
          rightSlot={
            <div className="flex flex-wrap gap-2">
              <div className="inline-flex items-center gap-1">
                <button type="button" onClick={() => setLightEditorOpen(true)} className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold cursor-pointer">
                  Editor Apariencia Claro
                </button>
                <HelpInfoButton helpId="personalizacion.btn_claro" label="Editor Apariencia Claro" size="xs" />
              </div>
              <div className="inline-flex items-center gap-1">
                <button type="button" onClick={() => setUserPermissionsModalOpen(true)} className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>Matriz Permisos</span>
                </button>
                <HelpInfoButton helpId="superadmin_rbac" label="Matriz Permisos" size="xs" />
              </div>
              <div className="inline-flex items-center gap-1">
                <button type="button" onClick={() => setBackupOfflineModalOpen(true)} className="px-3 py-2 rounded-xl bg-white text-rose-800 hover:bg-rose-50 font-extrabold text-xs cursor-pointer">
                  Respaldo & Cola Offline
                </button>
                <HelpInfoButton helpId="configuracion.btn_offline" label="Respaldo & Cola Offline" size="xs" />
              </div>
              <BulkImportButton
                moduleId={resolveBulkImportModuleForAppModule(moduleId)}
                operationalSubmoduleId={moduleId}
                variant="banner"
              />
            </div>
          }
        />

        <div
          style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-4 max-w-2xl text-xs"
        >
          <h3 className="text-sm font-semibold">Diseñador Universo — Identidad de {activeInstitution.name}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Color Primario</label>
              <input type="color" value={primaryPick} onChange={(e) => setPrimaryPick(e.target.value)} className="w-full h-10 rounded cursor-pointer" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Color Secundario</label>
              <input type="color" value={secondaryPick} onChange={(e) => setSecondaryPick(e.target.value)} className="w-full h-10 rounded cursor-pointer" />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Siglas Escudo</label>
              <input type="text" maxLength={4} value={initialsPick} onChange={(e) => setInitialsPick(e.target.value.toUpperCase())} className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">URL Escudo / Logo Institucional (Opcional)</label>
              <input
                type="url"
                value={logoUrlPick}
                onChange={(e) => setLogoUrlPick(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Estilo Visual de Tarjetas</label>
              <select
                value={cardStylePick}
                onChange={(e) => setCardStylePick(e.target.value as typeof cardStylePick)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
              >
                <option value="neon">Futurista Red Neon Glass</option>
                <option value="glass">Cristal Translúcido</option>
                <option value="solid">Sólido Grafito</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              updateActiveInstitution({
                primaryColor: primaryPick,
                secondaryColor: secondaryPick,
                crestInitials: initialsPick,
                logoUrl: logoUrlPick.trim() || undefined,
              });
              writeScopedStorage(`sp_card_style_${instKey}`, cardStylePick);
              logAudit('Diseñador Universo', 'personalizacion', `Identidad actualizada (${initialsPick}, estilo ${cardStylePick}).`);
              setCfgFeedback(`Identidad aplicada (${initialsPick} · ${cardStylePick}).`);
            }}
            className="px-4 py-2.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer"
          >
            Aplicar Identidad Institucional
          </button>
          {cfgFeedback && <p className="text-emerald-400 font-medium">{cfgFeedback}</p>}
        </div>
      </div>
    );
  }

  if (moduleId === 'android_hub') {
    return (
      <div className="space-y-5">
        <div
          className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5">
                <h2 className="font-display text-lg font-bold">Android Hub & PWA Instalable</h2>
                <HelpInfoButton helpId="android_hub" label="Android Hub & PWA Instalable" size="xs" />
              </div>
              <p className="text-xs text-slate-500">
                Instalación nativa en dispositivos Android/iOS, caché offline y escáner QR de campo
              </p>
            </div>
          </div>
          <PWAInstallButton />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className={`rounded-2xl border border-t-4 border-t-emerald-500 p-4 space-y-2 ${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
            <p className="font-display text-sm font-bold">Manifiesto & Modo Standalone</p>
            <p className="text-slate-500">
              Iconos adaptativos de 192px y 512px con zona segura Android y barra de estado integrada.
            </p>
            <span className="inline-block font-mono text-[11px] text-emerald-500 font-bold">✓ Manifest PWA Listo</span>
          </div>
          <div className={`rounded-2xl border border-t-4 border-t-sky-500 p-4 space-y-2 ${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
            <p className="font-display text-sm font-bold">Escáner QR & Cámara Trasera</p>
            <p className="text-slate-500">
              Acceso directo desde el botón central de la barra inferior móvil para carnets y máquinas Smart Gym.
            </p>
            <span className="inline-block font-mono text-[11px] text-sky-500 font-bold">Lector Integrado Activo</span>
          </div>
          <div className={`rounded-2xl border border-t-4 border-t-rose-500 p-4 space-y-2 ${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
            <p className="font-display text-sm font-bold">Cola Offline Sincronizable</p>
            <p className="text-slate-500">
              Las asistencias y registros en campo sin señal se encolan y sincronizan automáticamente al reconectar.
            </p>
            <button
              type="button"
              onClick={() => setBackupOfflineModalOpen(true)}
              className="mt-1 px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 font-semibold cursor-pointer"
            >
              Abrir Cola Offline
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- OPERATIONAL MODULE SHELL + SPECIALIZED INTERACTIVE PANELS ---
  const hideGenericCrud =
    moduleId === 'automatizaciones' || moduleId === 'almacenamiento' || moduleId === 'campos_personalizados';

  return (
    <div className="space-y-6">
      {/* Header */}
      {moduleId === 'papelera' ? (
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5">
                <h2 className="font-display text-lg font-bold">Bóveda de Recuperación (Papelera)</h2>
                <HelpInfoButton helpId="papelera" label="Bóveda de Recuperación (Papelera)" size="xs" />
              </div>
              <p className="text-xs text-slate-500 tabular-nums">
                {visibleItems.length} elemento(s) eliminados recientemente en {activeInstitution.name} · Restaurables en 1 clic
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                requestDoubleConfirm({
                  title: 'Purgar papelera vencida (> 30 días)',
                  description: 'Se eliminarán definitivamente registros con más de 30 días en papelera.',
                  confirmLabel: 'Purgar Vencidos',
                  onConfirm: () => purgeRetentionData(30),
                })
              }
              className="px-3.5 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-500 text-xs font-bold cursor-pointer"
            >
              Purgar Vencidos (&gt;30d)
            </button>
            <HelpInfoButton helpId="papelera.btn_purgar" label="Purgar Vencidos" size="xs" />
          </div>
        </div>
      ) : (
        <CrimsonSectionBanner
          title={getModuleDisplayTitle(modInfo.id)}
          subtitle={`${areaInfo?.name.toUpperCase()} · ${modInfo.description}`}
          helpId={modInfo.id}
          rightSlot={
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1">
                <button type="button" onClick={exportCsv} className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar CSV</span>
                </button>
                <HelpInfoButton helpId="operacion.exportar_csv" label="Exportar CSV" size="xs" />
              </div>
              <div className="inline-flex items-center gap-1">
                <button type="button" onClick={() => window.print()} className="px-3 py-2 rounded-xl border border-white/25 bg-black/30 hover:bg-black/45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir</span>
                </button>
                <HelpInfoButton helpId="operacion.imprimir" label="Imprimir" size="xs" />
              </div>
              <BulkImportButton
                moduleId={resolveBulkImportModuleForAppModule(moduleId)}
                operationalSubmoduleId={moduleId}
                variant="banner"
              />
            </div>
          }
        />
      )}

      {/* ÁREA 3: Plantillas y Recurrencia */}
      {moduleId === 'plantillas_recurrencia' && (
        <div
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Copy className="w-4 h-4 text-rose-500" />
            <span>Duplicación Automática de Rutinas, Sesiones y Clases</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
            />
            <input
              type="number"
              min={1}
              max={12}
              value={tplWeeks}
              onChange={(e) => setTplWeeks(Number(e.target.value))}
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono"
            />
            <button
              type="button"
              onClick={() => {
                for (let w = 1; w <= Math.min(8, Math.max(1, tplWeeks)); w++) {
                  void createModuleItem({
                    moduleId: 'plantillas_recurrencia',
                    areaId: 'area_operacion',
                    title: `${tplName} — Semana ${w}`,
                    subtitle: `Duplicado automático (${tplWeeks} sem.)`,
                    status: 'Programado',
                    metricValue: `S${w}`,
                    mediaAttachments: tplMedia,
                  });
                }
                setTplMedia([]);
              }}
              className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer"
            >
              Duplicar {tplWeeks} Semanas
            </button>
          </div>
          <MediaAttachmentUploader
            compact
            isDark={isDark}
            label="Adjuntar Foto, Video o GIF a las semanas generadas"
            attachments={tplMedia}
            onChange={setTplMedia}
          />
        </div>
      )}

      {/* ÁREA 4: Inscripción Integral & Aprobación de Usuarios */}
      {moduleId === 'inscripcion_integral' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!inscName.trim() || !inscDni.trim()) return;
            void createModuleItem({
              moduleId: 'personas',
              areaId: 'area_personas',
              title: `${inscName.trim()} — Inscripción Integral`,
              subtitle: `DNI ${inscDni} · Tutor: ${inscTutor || 'Titular'} · ${inscMedApt}`,
              status: 'Habilitado',
              metricValue: `ARS$ ${inscFee}`,
              mediaAttachments: inscMedia,
            });
            setInscName('');
            setInscDni('');
            setInscTutor('');
            setInscMedia([]);
          }}
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-rose-500" />
            <span>Alta Unificada (Datos + Ficha Médica + Tutor + Cuota)</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input type="text" required value={inscName} onChange={(e) => setInscName(e.target.value)} placeholder="Nombre completo" className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <input type="text" required value={inscDni} onChange={(e) => setInscDni(e.target.value)} placeholder="DNI" className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono" />
            <input type="text" value={inscTutor} onChange={(e) => setInscTutor(e.target.value)} placeholder="Tutor / Responsable (opcional)" className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <input type="text" value={inscMedApt} onChange={(e) => setInscMedApt(e.target.value)} placeholder="Apto médico" className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <input type="text" value={inscFee} onChange={(e) => setInscFee(e.target.value)} placeholder="Cuota mensual ARS$" className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer">
              Completar Alta en Padrón
            </button>
          </div>
          <MediaAttachmentUploader compact isDark={isDark} label="Foto, Video o GIF del inscripto" attachments={inscMedia} onChange={setInscMedia} />
          <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.08]">
            <Stage20CapabilityWorkbench
              lockedCapabilityCodes={['AX-20-001', 'AX-20-005', 'AX-20-008']}
              showAuditMatrix={false}
              compactMode={true}
              title="Inscripción de Colonia/Campamento: Ficha por Turno, Preferencias y Documentación"
              subtitle="Control previo de ficha de aptitud/deslinde, preferencias de acompañamiento y asignación por turno."
            />
          </div>
        </form>
      )}

      {moduleId === 'aprobacion_usuarios' && (
        <div
          style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Bandeja de Solicitudes de Registro</h3>
            <span className="font-mono text-amber-400">
              {pendingRegistrations.filter((r) => r.status === 'Pendiente').length} pendientes
            </span>
          </div>
          <div className="space-y-2">
            {pendingRegistrations.map((req) => (
              <div key={req.id} className="p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {req.name} · <span className="font-mono text-rose-500">DNI {req.dni}</span>
                  </p>
                  <p className="text-slate-400">
                    {req.role} — {req.note}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`font-mono font-semibold ${req.status === 'Aprobado' ? 'text-emerald-500' : req.status === 'Rechazado' ? 'text-rose-500' : 'text-amber-400'}`}>
                    {req.status}
                  </span>
                  {req.status === 'Pendiente' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setPendingRegistrations((prev) => prev.map((r) => (r.id === req.id ? { ...r, status: 'Aprobado' } : r)));
                          void createModuleItem({
                            moduleId: 'personas',
                            areaId: 'area_personas',
                            title: `${req.name} (${req.role})`,
                            subtitle: `DNI ${req.dni} · Aprobado en bandeja`,
                            status: 'Habilitado',
                          });
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-500 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Aprobar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingRegistrations((prev) => prev.map((r) => (r.id === req.id ? { ...r, status: 'Rechazado' } : r)))}
                        className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-500 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Rechazar</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ÁREA 8: Smart Gym, Instalaciones, Lockers, Inventario, Equipaciones, Objetos Perdidos */}
      {(moduleId === 'smart_gym' || moduleId === 'gimnasio') && (
        <div
          style={{ '--neon-accent': '#C96846' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">
              {moduleId === 'smart_gym' ? 'Máquinas Conectadas & QR por Aparato' : 'Control de Sala, Membresías e Ingresos'}
            </h3>
            <span className="font-mono text-emerald-500 font-bold">14/16 equipos activos</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { code: 'QR-MAC-01', name: 'Rack Potencia Olímpica + Encoder', zone: 'Zona Fuerza', guide: '4x6 @ 80% 1RM · Descanso 150s' },
              { code: 'QR-MAC-02', name: 'Prensa Inclinada 45° Smart', zone: 'Tren Inferior', guide: '3x10 tempo 3-1-1 · Guía postural' },
              { code: 'QR-MAC-03', name: 'SkiErg & Remo Concept2', zone: 'Metabólico HIIT', guide: 'Intervalos 40s/20s · Z4 FC' },
            ].map((mac) => (
              <div key={mac.code} className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-rose-500 font-bold">{mac.code}</span>
                  <span className="text-[11px] text-emerald-400">En línea</span>
                </div>
                <p className="font-semibold">{mac.name}</p>
                <p className="text-slate-400">{mac.zone} · {mac.guide}</p>
                <button
                  type="button"
                  onClick={() =>
                    openSmartQR({
                      code: mac.code,
                      type: 'machine',
                      institutionId: activeInstitution.id,
                      targetId: mac.code,
                      title: mac.name,
                      subtitle: `${activeInstitution.name} · Guía Técnica Smart Gym`,
                      metadata: { Zona: mac.zone, Protocolo: mac.guide, Estado: 'Operativa' },
                    })
                  }
                  className="w-full py-1.5 rounded-lg bg-rose-500/15 text-rose-500 font-semibold cursor-pointer"
                >
                  Abrir Guía SmartQR
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {moduleId === 'instalaciones' && (
        <div
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <MapPin className="w-4 h-4 text-rose-500" />
            <span>Mapa Operativo de Espacios & Aforo en Vivo</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {facilities.map((sp) => (
              <div key={sp.id} className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold truncate">{sp.name}</span>
                  <span className={`font-mono text-[10px] ${sp.status === 'Operativa' ? 'text-emerald-400' : sp.status === 'Reservada' ? 'text-amber-400' : 'text-rose-500'}`}>
                    {sp.status}
                  </span>
                </div>
                <p className="font-mono text-slate-400">Aforo: {sp.occupied} / {sp.capacity}</p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setFacilities((prev) =>
                        prev.map((x) => (x.id === sp.id ? { ...x, occupied: Math.min(x.capacity, x.occupied + 1) } : x))
                      )
                    }
                    className="flex-1 py-1 rounded border border-slate-200 dark:border-white/15 cursor-pointer"
                  >
                    +1 Ingreso
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFacilities((prev) =>
                        prev.map((x) =>
                          x.id === sp.id
                            ? {
                                ...x,
                                status: x.status === 'Operativa' ? 'Reservada' : x.status === 'Reservada' ? 'Mantenimiento' : 'Operativa',
                              }
                            : x
                        )
                      )
                    }
                    className="flex-1 py-1 rounded bg-rose-500/15 text-rose-500 font-semibold cursor-pointer"
                  >
                    Estado
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {moduleId === 'lockers_accesos' && (
        <div
          style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-rose-500" />
              <span>Lockers Asignados & Control de Casilleros</span>
            </h3>
            <button
              type="button"
              onClick={() =>
                setLockers((prev) => [
                  ...prev,
                  { id: `LK-${String(prev.length + 1).padStart(2, '0')}`, holder: 'Disponible', status: 'Libre' },
                ])
              }
              className="px-3 py-1 rounded-lg border border-slate-300 dark:border-white/15 font-semibold cursor-pointer"
            >
              + Nuevo Locker
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {lockers.map((lk) => (
              <div key={lk.id} className="p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] space-y-2">
                <div className="flex justify-between font-mono">
                  <span className="font-bold text-rose-500">{lk.id}</span>
                  <span className={lk.status === 'Libre' ? 'text-emerald-400' : lk.status === 'Ocupado' ? 'text-amber-400' : 'text-rose-500'}>
                    {lk.status}
                  </span>
                </div>
                <p className="font-medium truncate">{lk.holder}</p>
                {lk.status === 'Libre' && (
                  <input
                    type="text"
                    value={lockerHolderInput[lk.id] || ''}
                    onChange={(e) => setLockerHolderInput((p) => ({ ...p, [lk.id]: e.target.value }))}
                    placeholder="Nombre del socio / atleta..."
                    className="w-full px-2.5 py-1 rounded bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
                  />
                )}
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setLockers((prev) =>
                        prev.map((x) =>
                          x.id === lk.id
                            ? x.status === 'Libre'
                              ? { ...x, status: 'Ocupado', holder: (lockerHolderInput[lk.id] || '').trim() || 'Asignado Turno Actual' }
                              : { ...x, status: 'Libre', holder: 'Disponible' }
                            : x
                        )
                      )
                    }
                    className="flex-1 py-1 rounded border border-slate-200 dark:border-white/15 cursor-pointer"
                  >
                    {lk.status === 'Libre' ? 'Asignar' : 'Liberar'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLockers((prev) =>
                        prev.map((x) =>
                          x.id === lk.id ? { ...x, status: x.status === 'Mantenimiento' ? 'Libre' : 'Mantenimiento', holder: x.status === 'Mantenimiento' ? 'Disponible' : 'Mantenimiento Técnico' } : x
                        )
                      )
                    }
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/15 text-slate-400 cursor-pointer"
                    title="Alternar Mantenimiento"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {moduleId === 'inventario' && (
        <div
          style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Package className="w-4 h-4 text-rose-500" />
              <span>Control de Stock, Préstamos & Mantenimiento</span>
            </h3>
            <div className="flex gap-1.5">
              {['Todos', 'Campo', 'Tecnología', 'Físico', 'Gimnasio'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setInvCatFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                    invCatFilter === cat ? 'bg-rose-500 border-rose-500 text-white font-semibold' : 'border-slate-200/80 dark:border-white/[0.08] text-slate-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input type="text" value={newInvName} onChange={(e) => setNewInvName(e.target.value)} placeholder="Nuevo elemento de inventario..." className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <select value={newInvCat} onChange={(e) => setNewInvCat(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
              <option>Campo</option>
              <option>Tecnología</option>
              <option>Físico</option>
              <option>Gimnasio</option>
            </select>
            <div className="flex gap-2">
              <input type="number" min={1} value={newInvQty} onChange={(e) => setNewInvQty(Number(e.target.value))} className="w-16 px-2 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono" />
              <button
                type="button"
                onClick={() => {
                  if (!newInvName.trim()) return;
                  const item: InventoryRow = {
                    id: `inv_${Date.now()}`,
                    name: newInvName.trim(),
                    category: newInvCat,
                    qty: newInvQty,
                    holder: 'Depósito Central',
                    status: 'Disponible',
                  };
                  setInventory((prev) => [item, ...prev]);
                  void createModuleItem({
                    moduleId: 'inventario',
                    areaId: 'area_instalaciones',
                    title: item.name,
                    subtitle: `${item.category} · ${item.holder}`,
                    status: item.status,
                    metricValue: `${item.qty} u.`,
                  });
                  setNewInvName('');
                }}
                className="flex-1 px-3 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer"
              >
                Alta Stock
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {inventory
              .filter((r) => invCatFilter === 'Todos' || r.category === invCatFilter)
              .map((row) => (
                <div key={row.id} className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{row.name}</p>
                    <p className="text-slate-400">{row.category} · {row.holder}</p>
                    <span className={`font-mono text-[10px] ${row.status === 'Disponible' ? 'text-emerald-400' : row.status === 'Prestado' ? 'text-amber-400' : 'text-rose-500'}`}>
                      {row.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setInventory((prev) => prev.map((x) => (x.id === row.id ? { ...x, qty: Math.max(0, x.qty - 1) } : x)))}
                      className="w-6 h-6 rounded border border-slate-300 dark:border-white/15 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold px-1.5">{row.qty}</span>
                    <button
                      type="button"
                      onClick={() => setInventory((prev) => prev.map((x) => (x.id === row.id ? { ...x, qty: x.qty + 1 } : x)))}
                      className="w-6 h-6 rounded border border-slate-300 dark:border-white/15 cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setInventory((prev) =>
                          prev.map((x) =>
                            x.id === row.id
                              ? { ...x, status: x.status === 'Disponible' ? 'Prestado' : x.status === 'Prestado' ? 'Mantenimiento' : 'Disponible' }
                              : x
                          )
                        )
                      }
                      className="px-2 py-1 rounded bg-rose-500/15 text-rose-500 font-semibold cursor-pointer"
                    >
                      Rotar
                    </button>
                  </div>
                </div>
              ))}
          </div>
          <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.08]">
            <Stage13CapabilityWorkbench
              lockedCapabilityCodes={['AX-13-017', 'AX-13-018', 'AX-13-038', 'AX-13-045', 'AX-13-049']}
              showAuditMatrix={false}
              compactMode={true}
              title="Préstamo de Instrumentos, Utilería Escénica y Consumibles de Taller Visual"
              subtitle="Asignación con código institucional, control de vencimientos de devolución, reposición de materiales y entrega de obras."
            />
          </div>
        </div>
      )}

      {moduleId === 'equipaciones_kit' && (
        <div
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-4 text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Shirt className="w-4 h-4 text-rose-500" />
            <span>Ropero Oficial, Talles (S–XXL) & Dorsales</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <input type="text" value={kitPlayer} onChange={(e) => setKitPlayer(e.target.value)} placeholder="Jugador / Socio" className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <select value={kitSize} onChange={(e) => setKitSize(e.target.value as KitItem['size'])} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono">
              {(['S', 'M', 'L', 'XL', 'XXL'] as const).map((sz) => (
                <option key={sz} value={sz}>Talle {sz}</option>
              ))}
            </select>
            <input type="text" value={kitDorsal} onChange={(e) => setKitDorsal(e.target.value)} placeholder="Dorsal #" className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono" />
            <button
              type="button"
              onClick={() => {
                if (!kitPlayer.trim()) return;
                const entry: KitItem = {
                  id: `kit_${Date.now()}`,
                  player: kitPlayer.trim(),
                  size: kitSize,
                  dorsal: kitDorsal,
                  kitName: kitDesc,
                  status: 'Entregado',
                };
                setKits((prev) => [entry, ...prev]);
                void createModuleItem({
                  moduleId: 'equipaciones_kit',
                  areaId: 'area_instalaciones',
                  title: `${entry.player} — Dorsal #${entry.dorsal}`,
                  subtitle: `${entry.kitName} · Talle ${entry.size}`,
                  status: 'Entregado',
                  metricValue: `Talle ${entry.size}`,
                });
                setKitPlayer('');
              }}
              className="px-3 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer"
            >
              Entregar Kit
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {kits.map((k) => (
              <div key={k.id} className="p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{k.player} · <span className="font-mono text-rose-500">#{k.dorsal}</span></p>
                  <p className="text-slate-400">Talle {k.size} · {k.kitName}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setKits((prev) =>
                      prev.map((x) =>
                        x.id === k.id
                          ? { ...x, status: x.status === 'Entregado' ? 'Devuelto' : x.status === 'Devuelto' ? 'Pendiente' : 'Entregado' }
                          : x
                      )
                    )
                  }
                  className={`px-2.5 py-1 rounded font-mono font-semibold cursor-pointer ${
                    k.status === 'Entregado' ? 'bg-emerald-500/15 text-emerald-500' : k.status === 'Devuelto' ? 'bg-sky-500/15 text-sky-400' : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  {k.status}
                </button>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.08]">
            <Stage13CapabilityWorkbench
              defaultCategoryIds={['13.8']}
              showAuditMatrix={false}
              compactMode={true}
              title="Vestuario Escénico, Medidas Privadas Restringidas y Presupuesto ARS$"
              subtitle="Medidas corporales privadas, asignación por personaje, lavandería/reparaciones, maquillaje artístico y control presupuestario."
            />
          </div>
        </div>
      )}

      {moduleId === 'objetos_perdidos' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!lostDesc.trim()) return;
            void createModuleItem({
              moduleId: 'objetos_perdidos',
              areaId: 'area_instalaciones',
              title: lostDesc.trim(),
              subtitle: `Hallado en: ${lostSector} · Sin reclamar`,
              status: 'En Custodia',
              metricValue: lostSector,
            });
            setLostDesc('');
          }}
          style={{ '--neon-accent': '#C96846' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-rose-500" />
            <span>Registro de Hallazgos & Actas de Devolución</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input type="text" required value={lostDesc} onChange={(e) => setLostDesc(e.target.value)} placeholder="Descripción del objeto hallado (ej. Botines Nike T42)" className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <select value={lostSector} onChange={(e) => setLostSector(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
              <option>Vestuario Norte</option>
              <option>Gimnasio Smart</option>
              <option>Cancha 1</option>
              <option>Bufet / Cantina</option>
              <option>Estacionamiento</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer">
              Registrar Hallazgo
            </button>
          </div>
          {visibleItems.filter((i) => i.status !== 'Completado').length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-slate-400 font-semibold">Entregar con Acta a Propietario:</p>
              {visibleItems
                .filter((i) => i.status !== 'Completado')
                .map((i) => (
                  <div key={i.id} className="p-2.5 rounded-lg border border-slate-200/80 dark:border-white/[0.08] flex flex-wrap items-center gap-2">
                    <span className="font-semibold flex-1">{i.title}</span>
                    <input
                      type="text"
                      value={claimPerson[i.id] || ''}
                      onChange={(e) => setClaimPerson((p) => ({ ...p, [i.id]: e.target.value }))}
                      placeholder="Nombre y DNI quien retira..."
                      className="px-2.5 py-1 rounded bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const receiver = (claimPerson[i.id] || '').trim() || 'Propietario verificado';
                        void updateModuleItem(i.id, {
                          status: 'Completado',
                          subtitle: `${i.subtitle || ''} · Entregado con Acta a ${receiver}`,
                        });
                        logAudit('Acta Devolución', 'objetos_perdidos', `Entregado "${i.title}" a ${receiver}`);
                      }}
                      className="px-3 py-1 rounded bg-emerald-500/15 text-emerald-500 font-semibold cursor-pointer"
                    >
                      Entregado con Acta
                    </button>
                  </div>
                ))}
            </div>
          )}
        </form>
      )}

      {/* ÁREA 10: Noticias, Muro Social, Tablón Tareas, Email Oficial, Prensa, Encuestas, Cursos */}
      {moduleId === 'noticias_internas' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newsTitle.trim()) return;
            void createModuleItem({
              moduleId: 'noticias_internas',
              areaId: 'area_comunidad',
              title: newsTitle.trim(),
              subtitle: `${newsSegment} · ${newsBody.trim() || 'Comunicado oficial publicado'}`,
              category: newsSegment,
              status: 'Publicado',
              metricValue: newsSegment,
            });
            setNewsTitle('');
            setNewsBody('');
          }}
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-rose-500" />
              <span>Boletines Oficiales & Segmentación de Audiencia</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {['Todo el Club', 'Staff Técnico', 'Deportistas', 'Familias y Tutores'].map((seg) => (
                <button
                  key={seg}
                  type="button"
                  onClick={() => setNewsSegment(seg)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                    newsSegment === seg ? 'bg-rose-500 border-rose-500 text-white font-semibold' : 'border-slate-200/80 dark:border-white/[0.08] text-slate-400'
                  }`}
                >
                  {seg}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input type="text" required value={newsTitle} onChange={(e) => setNewsTitle(e.target.value)} placeholder="Titular del comunicado..." className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <input type="text" value={newsBody} onChange={(e) => setNewsBody(e.target.value)} placeholder="Síntesis o bajada..." className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer">
              Publicar Comunicado
            </button>
          </div>
          <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.08]">
            <Stage20CapabilityWorkbench
              lockedCapabilityCodes={['AX-20-081', 'AX-20-082', 'AX-20-089']}
              showAuditMatrix={false}
              compactMode={true}
              title="Boletines Diarios de Campamento, Avisos Climáticos y Encuestas Familiares"
              subtitle="Parte diario a familias, alertas de cambio por clima e intercambio de encuestas al finalizar turno."
            />
          </div>
        </form>
      )}

      {moduleId === 'contenidos' && (
        <div
          style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-4 text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-rose-500" />
            <span>Muro Social del Club — Publicaciones, Likes y Comentarios</span>
          </h3>
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="Compartí una novedad, foto de entrenamiento o triunfo del club..."
                className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!postText.trim()) return;
                  void createModuleItem({
                    moduleId: 'contenidos',
                    areaId: 'area_comunidad',
                    title: postText.trim(),
                    subtitle: `Publicado por ${user?.displayName || 'Staff'} · ${activeInstitution.crestInitials}`,
                    status: 'Publicado',
                    mediaAttachments: socialMedia,
                  });
                  setPostText('');
                  setSocialMedia([]);
                }}
                className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer"
              >
                Publicar en Muro
              </button>
            </div>
            <MediaAttachmentUploader compact isDark={isDark} label="Adjuntar imagen/video al post" attachments={socialMedia} onChange={setSocialMedia} />
          </div>
          {visibleItems.length > 0 && (
            <div className="space-y-3 pt-2">
              {visibleItems.map((post) => {
                const likes = postLikes[post.id] || 0;
                const comments = postComments[post.id] || [];
                return (
                  <div key={post.id} className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-[#0B0E14] space-y-2">
                    <p className="font-semibold text-sm">{post.title}</p>
                    <p className="text-slate-400">{post.subtitle}</p>
                    <MediaAttachmentGallery entityId={post.id} compact />
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setPostLikes((p) => ({ ...p, [post.id]: (p[post.id] || 0) + 1 }))}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/15 text-rose-500 font-semibold cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>{likes} Me gusta</span>
                      </button>
                      <span className="flex items-center gap-1 text-slate-400">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{comments.length} comentarios</span>
                      </span>
                    </div>
                    {comments.length > 0 && (
                      <div className="space-y-1 px-3 py-2 rounded-lg bg-slate-100/70 dark:bg-[#121722]/90">
                        {comments.map((c, idx) => (
                          <p key={idx} className="text-slate-600 dark:text-slate-300">{c}</p>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={commentDraft[post.id] || ''}
                        onChange={(e) => setCommentDraft((p) => ({ ...p, [post.id]: e.target.value }))}
                        placeholder="Escribir comentario..."
                        className="flex-1 px-2.5 py-1 rounded bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const txt = (commentDraft[post.id] || '').trim();
                          if (!txt) return;
                          setPostComments((p) => ({
                            ...p,
                            [post.id]: [...(p[post.id] || []), `${user?.displayName || 'Miembro'}: ${txt}`],
                          }));
                          setCommentDraft((p) => ({ ...p, [post.id]: '' }));
                        }}
                        className="px-3 py-1 rounded border border-slate-300 dark:border-white/15 cursor-pointer"
                      >
                        Comentar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {moduleId === 'tareas_comunicados_tablon' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!taskTitle.trim()) return;
            void createModuleItem({
              moduleId: 'tareas_comunicados_tablon',
              areaId: 'area_comunidad',
              title: taskTitle.trim(),
              subtitle: `Responsable: ${taskAssignee} · Prioridad ${taskPriority}`,
              category: taskPriority,
              status: 'Pendiente',
              metricValue: taskPriority,
            });
            setTaskTitle('');
          }}
          style={{ '--neon-accent': '#C68A32' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Pin className="w-4 h-4 text-rose-500" />
            <span>Tablón de Tareas, Prioridades & Pines</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input type="text" required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Tarea o comunicado fijado..." className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <input type="text" value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)} placeholder="Asignado a..." className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value as typeof taskPriority)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
              <option value="Alta">Prioridad Alta</option>
              <option value="Media">Prioridad Media</option>
              <option value="Baja">Prioridad Baja</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer">
              Publicar en Tablón
            </button>
          </div>
        </form>
      )}

      {moduleId === 'email_oficial' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!emailSubject.trim()) return;
            void createModuleItem({
              moduleId: 'email_oficial',
              areaId: 'area_comunidad',
              title: `[${emailSegment}] ${emailSubject.trim()}`,
              subtitle: emailBody.trim() || `Plantilla: ${emailTemplate}`,
              status: 'Enviado',
              metricValue: emailTemplate,
            });
            logAudit('Email Oficial', 'email_oficial', `Correo "${emailSubject.trim()}" enviado a ${emailSegment}.`);
            setEmailSubject('');
            setEmailBody('');
          }}
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Mail className="w-4 h-4 text-rose-500" />
            <span>Despacho de Correo Institucional Segmentado</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select value={emailSegment} onChange={(e) => setEmailSegment(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
              <option>Socios Activos</option>
              <option>Deudores / Cuotas Vencidas</option>
              <option>Cuerpo Técnico & Staff</option>
              <option>Familias Sub-14/18</option>
            </select>
            <select
              value={emailTemplate}
              onChange={(e) => {
                const val = e.target.value;
                setEmailTemplate(val);
                if (val === 'Aviso de Cuota') {
                  setEmailSubject(`Recordatorio de cuota mensual — ${activeInstitution.name}`);
                  setEmailBody('Recordamos regularizar la cuota social vigente mediante transferencia o ventanilla.');
                } else if (val === 'Convocatoria Oficial') {
                  setEmailSubject('Citación oficial para jornada competitiva');
                  setEmailBody('Presentarse 60 minutos antes con carnet físico/QR y doble juego de indumentaria.');
                } else if (val === 'Suspensión por Lluvia') {
                  setEmailSubject('Reprogramación climática de actividades al aire libre');
                  setEmailBody('Las prácticas en canchas descubiertas pasan a horario cubierto o se reprograman.');
                }
              }}
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
            >
              <option value="Personalizado">Plantilla: Personalizado</option>
              <option value="Aviso de Cuota">Plantilla: Aviso de Cuota</option>
              <option value="Convocatoria Oficial">Plantilla: Convocatoria Oficial</option>
              <option value="Suspensión por Lluvia">Plantilla: Suspensión por Lluvia</option>
            </select>
            <input type="text" required value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} placeholder="Asunto del correo..." className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
          </div>
          <textarea rows={2} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} placeholder="Cuerpo del mensaje institucional..." className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer">
            Registrar & Despachar Email Oficial
          </button>
        </form>
      )}

      {moduleId === 'prensa_medios' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!pressMediaName.trim() || !pressJournalist.trim()) return;
            void createModuleItem({
              moduleId: 'prensa_medios',
              areaId: 'area_comunidad',
              title: `${pressJournalist.trim()} (${pressMediaName.trim()})`,
              subtitle: `Acreditación asignada: ${pressZone}`,
              status: 'Acreditado',
              metricValue: pressZone,
            });
            setPressMediaName('');
            setPressJournalist('');
          }}
          style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Mic2 className="w-4 h-4 text-rose-500" />
            <span>Acreditaciones de Prensa, Gacetillas & Zona Mixta</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input type="text" required value={pressJournalist} onChange={(e) => setPressJournalist(e.target.value)} placeholder="Periodista / Fotógrafo" className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <input type="text" required value={pressMediaName} onChange={(e) => setPressMediaName(e.target.value)} placeholder="Medio / Radio / Canal" className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            <select value={pressZone} onChange={(e) => setPressZone(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
              <option>Cabina + Zona Mixta</option>
              <option>Campo de Juego (Foto/TV)</option>
              <option>Conferencia Post-Partido</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer">
              Acreditar Prensa
            </button>
          </div>
        </form>
      )}

      {moduleId === 'encuestas' && (
        <div
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-4 text-xs"
        >
          {pollState ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Votación Institucional en Vivo — Encuestas Radar</h3>
                  <p className="text-slate-400">{pollState.question}</p>
                </div>
                <span className="font-mono text-rose-500 font-bold">
                  {pollState.options.reduce((a, b) => a + b.votes, 0)} votos
                </span>
              </div>
              <div className="space-y-2.5">
                {pollState.options.map((pv) => {
                  const total = pollState.options.reduce((acc, x) => acc + x.votes, 0);
                  const pct = Math.round((pv.votes / Math.max(1, total)) * 100);
                  return (
                    <button
                      key={pv.id}
                      type="button"
                      disabled={!canEditContent}
                      onClick={() =>
                        canEditContent &&
                        setPollState((prev) =>
                          prev
                            ? {
                                ...prev,
                                options: prev.options.map((x) => (x.id === pv.id ? { ...x, votes: x.votes + 1 } : x)),
                              }
                            : prev
                        )
                      }
                      className={`w-full text-left p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] space-y-1.5 ${
                        canEditContent ? 'cursor-pointer hover:border-rose-500/50' : 'cursor-default opacity-85'
                      }`}
                    >
                      <div className="flex justify-between">
                        <span className="font-semibold">{pv.label}</span>
                        <span className="font-mono text-rose-500 font-bold">
                          {pct}% ({pv.votes})
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-rose-500" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="py-4 text-center text-slate-400">
              {canEditContent
                ? 'No hay votaciones activas. Creá una encuesta abajo para iniciar una consulta.'
                : 'No hay votaciones activas en este momento.'}
            </div>
          )}
          {canEditContent && (
            <div className="pt-2 border-t border-slate-200/80 dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input type="text" value={newPollQuestion} onChange={(e) => setNewPollQuestion(e.target.value)} placeholder="Nueva pregunta de encuesta..." className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
              <input type="text" value={newPollOptions} onChange={(e) => setNewPollOptions(e.target.value)} placeholder="Opciones separadas por coma..." className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
              <button
                type="button"
                onClick={() => {
                  const opts = newPollOptions.split(',').map((s) => s.trim()).filter(Boolean);
                  if (!newPollQuestion.trim() || opts.length < 2) return;
                  setPollState({
                    question: newPollQuestion.trim(),
                    options: opts.map((label, idx) => ({ id: `pv_${Date.now()}_${idx}`, label, votes: 0 })),
                  });
                  void createModuleItem({
                    moduleId: 'encuestas',
                    areaId: 'area_comunidad',
                    title: newPollQuestion.trim(),
                    subtitle: `${opts.length} opciones activas en Encuestas Radar`,
                    status: 'Activa',
                  });
                  setNewPollQuestion('');
                  setNewPollOptions('');
                }}
                className="px-3 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer"
              >
                Lanzar Encuesta
              </button>
            </div>
          )}
          <Stage14CapabilityWorkbench
            lockedCapabilityCodes={['AX-14-088']}
            showAuditMatrix={false}
            compactMode={true}
            title="Encuesta de Satisfacción, Temperatura Percibida y Adaptación al Natatorio"
            subtitle="Medición de experiencia familiar, percepción del agua e higiene de vestuarios."
          />
          <Stage15CapabilityWorkbench
            lockedCapabilityCodes={['AX-15-099']}
            showAuditMatrix={false}
            compactMode={true}
            title="Encuesta de Pertenencia, Respeto y Clima de Grupo en el Dojo"
            subtitle="Medición anónima del sentido de comunidad marcial, respeto mutuo y convivencia entre practicantes."
          />
          <Stage17CapabilityWorkbench
            lockedCapabilityCodes={['AX-17-021', 'AX-17-022', 'AX-17-029', 'AX-17-080', 'AX-17-089', 'AX-17-095']}
            showAuditMatrix={false}
            compactMode={true}
            title="Encuestas de Confort Post-Sesión, Satisfacción, Paquetes, Reclamos y Sugerencias"
            subtitle="Evaluación de presión y ambiente de cabina, satisfacción por modalidad, experiencia de equipos y reclamos privados."
          />
          <Stage20CapabilityWorkbench
            lockedCapabilityCodes={['AX-20-089', 'AX-20-092']}
            showAuditMatrix={false}
            compactMode={true}
            title="Encuestas de Satisfacción de Familias y Participantes de Colonia"
            subtitle="Valoración integral al término de cada turno de colonia o campamento."
          />
        </div>
      )}

      {moduleId === 'cursos' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {courses.map((c, idx) => (
            <div
              key={c.id}
              style={{ '--neon-accent': idx === 0 ? '#3B7DDD' : idx === 1 ? '#2E8B6D' : '#735EC2' } as React.CSSProperties}
              className="p-4 sp-neon-card space-y-2.5"
            >
              <p className="font-semibold text-sm">{c.title}</p>
              <p className="text-slate-400">{c.cert}</p>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${c.progress}%` }} />
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-emerald-400">{c.progress}%</span>
                <button
                  type="button"
                  onClick={() =>
                    setCourses((prev) =>
                      prev.map((x) =>
                        x.id === c.id
                          ? {
                              ...x,
                              progress: Math.min(100, x.progress + 20),
                              cert: Math.min(100, x.progress + 20) >= 100 ? 'Aprobado · Certificado' : x.cert,
                            }
                          : x
                      )
                    )
                  }
                  className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-500 font-semibold cursor-pointer"
                >
                  {c.progress >= 100 ? 'Completado ✓' : 'Avanzar +20%'}
                </button>
              </div>
            </div>
          ))}
          <div className="md:col-span-3 pt-2 space-y-4">
            <Stage13CapabilityWorkbench
              defaultCategoryIds={['13.5']}
              showAuditMatrix={false}
              compactMode={true}
              title="Talleres de Artes Visuales, Cerámica, Escultura, Portfolio y Seguridad"
              subtitle="Proyectos artísticos por alumno, registro de obras en proceso, portfolio creativo, seguridad con herramientas y rúbrica de taller."
            />
            <Stage15CapabilityWorkbench
              lockedCapabilityCodes={['AX-15-086', 'AX-15-087', 'AX-15-088']}
              showAuditMatrix={false}
              compactMode={true}
              title="Capacitación del Staff del Dojo: Primeros Auxilios, Didáctica Infantil y Reglamento"
              subtitle="Cursos de primeros auxilios vigentes, enseñanza marcial para niños y actualización reglamentaria de arbitraje."
            />
            <Stage17CapabilityWorkbench
              lockedCapabilityCodes={['AX-17-066', 'AX-17-086']}
              showAuditMatrix={false}
              compactMode={true}
              title="Capacitación en Protocolos de Cabina y Talleres de Automasaje Seguro"
              subtitle="Formación interna de operadores en higiene/crioterapia/trato y talleres educativos grupales con foam roller y pelota."
            />
            <Stage20CapabilityWorkbench
              defaultCategoryIds={['20.8']}
              lockedCapabilityCodes={['AX-20-071', 'AX-20-072', 'AX-20-073', 'AX-20-074', 'AX-20-075', 'AX-20-078', 'AX-20-079', 'AX-20-080']}
              showAuditMatrix={false}
              compactMode={true}
              title="Educación Ambiental, Especies SIN Geodatos Sensibles, Bitácora y No Rastro"
              subtitle="Observación de flora/fauna sin coordenadas GPS exactas, aprendizaje por sendero, brújula y portafolio de temporada."
            />
          </div>
        </div>
      )}

      {/* ÁREA 11: Analytics & Reportes */}
      {modInfo.areaId === 'area_analitica' && (
        <div
          style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-rose-500" />
              <span>
                {analyticsView === 'rendimiento'
                  ? 'Comparativa de Rendimiento y Presentismo por Categoría'
                  : 'Registros Activos por Área Operativa'}
              </span>
            </h3>
            <div className="flex gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setAnalyticsView('rendimiento')}
                className={`px-2.5 py-1 rounded-lg border cursor-pointer ${analyticsView === 'rendimiento' ? 'bg-rose-500 border-rose-500 text-white font-semibold' : 'border-slate-200/80 dark:border-white/[0.08] text-slate-400'}`}
              >
                Rendimiento & Asistencia
              </button>
              <button
                type="button"
                onClick={() => setAnalyticsView('areas')}
                className={`px-2.5 py-1 rounded-lg border cursor-pointer ${analyticsView === 'areas' ? 'bg-rose-500 border-rose-500 text-white font-semibold' : 'border-slate-200/80 dark:border-white/[0.08] text-slate-400'}`}
              >
                Actividad por Área
              </button>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              {analyticsView === 'rendimiento' ? (
                <BarChart data={ANALYTICS_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip contentStyle={{ backgroundColor: isDark ? '#121722' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0', borderRadius: '12px', fontSize: '12px', color: isDark ? '#f1f5f9' : '#0f172a' }} />
                  <Bar dataKey="rendimiento" fill="#C83246" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="asistencia" fill="#3B7DDD" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart data={areaChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: isDark ? '#121722' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0', borderRadius: '12px', fontSize: '12px', color: isDark ? '#f1f5f9' : '#0f172a' }} />
                  <Bar dataKey="registros" fill="#2E8B6D" radius={[6, 6, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {moduleId === 'reportes' && (
        <div
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-rose-500" />
                <span>Centro de Impresión y Exportación Ejecutiva</span>
              </h3>
              <p className="text-slate-400">Consolidado institucional listo para directorio, auditoría o PDF/CSV.</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={exportCsv} className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer">
                Descargar CSV
              </button>
              <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 font-semibold cursor-pointer">
                Vista de Impresión
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
              <p className="text-slate-400">Registros Activos</p>
              <p className="text-xl font-mono font-bold text-emerald-500">
                {moduleItems.filter((i) => i.institutionId === activeInstitution.id && !i.deleted).length}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
              <p className="text-slate-400">En Papelera</p>
              <p className="text-xl font-mono font-bold text-amber-400">
                {moduleItems.filter((i) => i.institutionId === activeInstitution.id && i.deleted).length}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
              <p className="text-slate-400">Eventos Auditoría</p>
              <p className="text-xl font-mono font-bold text-sky-400">{auditLogs.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
              <p className="text-slate-400">Moneda / Plan</p>
              <p className="text-sm font-mono font-bold text-rose-500 mt-1">
                {activeInstitution.currency} · {activeInstitution.plan}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ÁREA 12: Automatizaciones, Multimedia, Almacenamiento */}
      {moduleId === 'automatizaciones' && (
        <div className="space-y-4 text-xs">
          <div className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end ${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
            <div className="sm:col-span-5">
              <label className="block text-slate-400 font-semibold mb-1">Acción Automatizada</label>
              <input type="text" value={newAutoName} onChange={(e) => setNewAutoName(e.target.value)} placeholder="Ej: Enviar recordatorio WhatsApp..." className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-slate-400 font-semibold mb-1">Disparador (Cuando)</label>
              <select value={newAutoTrigger} onChange={(e) => setNewAutoTrigger(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
                <option>Vencimiento Cuota</option>
                <option>Ficha Médica &lt; 15d</option>
                <option>Asistencia</option>
                <option>Alerta ACWR &gt; 1.5</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={() => {
                  if (!newAutoName.trim()) return;
                  setAutomationRules((prev) => [{ id: `aut_${Date.now()}`, name: newAutoName.trim(), trigger: newAutoTrigger, active: true, runs: 0 }, ...prev]);
                  setNewAutoName('');
                }}
                className="w-full py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
              >
                + Conectar Flujo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {automationRules.map((rule) => (
              <div
                key={rule.id}
                className={`rounded-2xl border border-t-4 p-4 space-y-3 ${
                  rule.active ? 'border-t-emerald-500' : 'border-t-slate-500'
                } ${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 font-mono text-[10px] font-bold">
                    CUANDO: {rule.trigger}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAutomationRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, active: !r.active } : r)))}
                    className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold cursor-pointer ${
                      rule.active ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/20 text-slate-400'
                    }`}
                  >
                    {rule.active ? 'ACTIVA' : 'PAUSADA'}
                  </button>
                </div>
                <p className="font-display text-sm font-bold leading-snug">{rule.name}</p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">{rule.runs} ejecuciones</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAutomationRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, runs: r.runs + 1 } : r)));
                      logAudit('Automatización Ejecutada', 'automatizaciones', `Disparada regla "${rule.name}".`);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-600/15 text-amber-500 font-semibold cursor-pointer hover:bg-amber-600/25"
                  >
                    Probar Flujo
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {moduleId === 'multimedia' && (
        <div
          style={{ '--neon-accent': '#735EC2' } as React.CSSProperties}
          className="p-5 sp-neon-card space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Image className="w-4 h-4 text-rose-500" />
              <span>Galería Multimedia Institucional & Archivo HD</span>
            </h3>
            <div className="flex gap-1.5">
              {(['Todos', 'Partidos', 'Entrenamiento', 'Campus'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMediaFilter(tab)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                    mediaFilter === tab ? 'bg-rose-500 border-rose-500 text-white font-semibold' : 'border-slate-200/80 dark:border-white/[0.08] text-slate-400'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {[
              { tag: 'Partidos', title: 'Estadio Nocturno · Fecha 14', img: arenaBgImg, count: '42 fotos · 2 clips 4K', color: '#C83246' },
              { tag: 'Entrenamiento', title: 'Sesión Fuerza & Smart Gym', img: gymHeroImg, count: '28 fotos · Guía técnica', color: '#C96846' },
              { tag: 'Campus', title: 'Campus Juvenil & Evaluaciones', img: trainingFieldImg, count: '65 fotos · Álbum oficial', color: '#2E8B6D' },
            ]
              .filter((m) => mediaFilter === 'Todos' || m.tag === mediaFilter)
              .map((m) => (
                <NeonArenaCard
                  key={m.title}
                  compact
                  eyebrow={m.tag}
                  title={m.title}
                  subtitle={m.count}
                  imageUrl={m.img}
                  accentColor={m.color}
                  showArrowButton={false}
                />
              ))}
          </div>
          <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.08] space-y-2.5">
            <p className="font-semibold text-slate-300">Subir Nuevo Álbum o Clip al Archivo Multimedia</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input type="text" value={galleryTitle} onChange={(e) => setGalleryTitle(e.target.value)} placeholder="Título del álbum o pieza..." className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
              <select value={galleryTag} onChange={(e) => setGalleryTag(e.target.value as typeof galleryTag)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
                <option value="Partidos">Partidos</option>
                <option value="Entrenamiento">Entrenamiento</option>
                <option value="Campus">Campus</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!galleryTitle.trim()) return;
                  void createModuleItem({
                    moduleId: 'multimedia',
                    areaId: 'area_herramientas',
                    title: galleryTitle.trim(),
                    subtitle: `Categoría: ${galleryTag} · Archivo HD`,
                    category: galleryTag,
                    status: 'Publicado',
                    metricValue: `${galleryMedia.length} adj.`,
                    mediaAttachments: galleryMedia,
                  });
                  setGalleryTitle('');
                  setGalleryMedia([]);
                }}
                className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold cursor-pointer"
              >
                Agregar a Galería
              </button>
            </div>
            <MediaAttachmentUploader compact isDark={isDark} label="Importar fotos, clips MP4 o GIFs" attachments={galleryMedia} onChange={setGalleryMedia} />
          </div>
          <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.08] space-y-4">
            <Stage13CapabilityWorkbench
              lockedCapabilityCodes={['AX-13-043', 'AX-13-060', 'AX-13-083', 'AX-13-089']}
              showAuditMatrix={false}
              compactMode={true}
              title="Archivo Fotográfico/Audiovisual Autorizado y Portfolio Creativo"
              subtitle="Publicación restringida por verificación de consentimiento de imagen en menores de edad y descarga de programa oficial."
            />
            <Stage20CapabilityWorkbench
              lockedCapabilityCodes={['AX-20-084']}
              showAuditMatrix={false}
              compactMode={true}
              title="Galería de Colonia y Campamento con Consentimiento de Imagen Verificado"
              subtitle="Publicación de fotos y recuerdos de salidas exclusivamente para participantes con autorización familiar vigente."
            />
          </div>
        </div>
      )}

      {moduleId === 'almacenamiento' && (
        <div className="space-y-4 text-xs">
          <div className={`rounded-2xl border p-5 space-y-3 ${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold">Cuota de Almacenamiento Institucional</h3>
              <span className="font-mono text-rose-500 font-extrabold tabular-nums">14.2 GB / 50 GB (28%)</span>
            </div>
            <div className="h-3 rounded-full bg-slate-500/20 overflow-hidden flex">
              <div className="bg-rose-500" style={{ width: '16%' }} title="VideoLab 8.0 GB" />
              <div className="bg-sky-500" style={{ width: '7%' }} title="Documentos & Actas 3.6 GB" />
              <div className="bg-emerald-500" style={{ width: '5%' }} title="Multimedia & Fotos 2.6 GB" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              {[
                { label: 'VideoLab & Táctica', used: '8.0 GB', pct: '16%', color: 'text-rose-500', desc: 'Clips MP4 y cortes de partido' },
                { label: 'Documentos & Actas', used: '3.6 GB', pct: '7%', color: 'text-sky-500', desc: 'Aptos médicos, contratos y PDFs' },
                { label: 'Galería Multimedia', used: '2.6 GB', pct: '5%', color: 'text-emerald-500', desc: 'Álbumes fotográficos e imagen institucional' },
              ].map((b) => (
                <div key={b.label} className={`rounded-xl border p-3.5 space-y-1 ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex justify-between items-baseline">
                    <span className="font-bold">{b.label}</span>
                    <span className={`font-mono font-extrabold tabular-nums ${b.color}`}>{b.used}</span>
                  </div>
                  <p className="text-slate-500">{b.desc}</p>
                  <p className="font-mono text-[10px] text-slate-400">{b.pct} de cuota total</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ÁREA 13: Campos Personalizados (Split Schema Builder + Live Preview) */}
      {moduleId === 'campos_personalizados' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <div className={`lg:col-span-7 rounded-2xl border p-5 space-y-4 ${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
            <h3 className="font-display text-sm font-bold flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-500" />
              <span>Constructor de Campos Dinámicos</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input type="text" value={cfLabel} onChange={(e) => setCfLabel(e.target.value)} placeholder="Nombre del campo..." className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]" />
              <select value={cfEntity} onChange={(e) => setCfEntity(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
                <option>Personas / Plantel</option>
                <option>Ficha Médico-Deportiva</option>
                <option>Inventario y Equipamiento</option>
              </select>
              <select value={cfType} onChange={(e) => setCfType(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]">
                <option>Texto</option>
                <option>Número</option>
                <option>Fecha</option>
                <option>Selector</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!cfLabel.trim()) return;
                  setCustomFields((prev) => [{ id: `cf_${Date.now()}`, entity: cfEntity, label: cfLabel.trim(), type: cfType }, ...prev]);
                  setCfLabel('');
                }}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
              >
                + Campo
              </button>
            </div>
            <div className="space-y-2">
              {customFields.map((f) => (
                <div key={f.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div>
                    <p className="font-bold">{f.label}</p>
                    <p className="text-slate-400">{f.entity}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-500 font-mono text-[10px] font-bold">{f.type}</span>
                    <button
                      type="button"
                      onClick={() => setCustomFields((prev) => prev.filter((x) => x.id !== f.id))}
                      className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                      title="Quitar campo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-3 ${isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
            <p className="font-mono text-[10px] font-bold uppercase text-sky-500">Vista Previa del Formulario</p>
            <h4 className="font-display text-sm font-bold">Esquema Activo ({customFields.length} campos)</h4>
            <div className="space-y-2.5 pt-1">
              {customFields.map((f) => (
                <div key={`prev_${f.id}`} className="space-y-1">
                  <label className="block font-semibold text-slate-400">{f.label} ({f.entity})</label>
                  <input
                    disabled
                    type={f.type === 'Número' ? 'number' : f.type === 'Fecha' ? 'date' : 'text'}
                    placeholder={`Campo tipo ${f.type}...`}
                    className={`w-full px-3 py-2 rounded-xl border opacity-75 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Personas Ficha 360° Filter Strip (Legacy Compatibility) */}
      {moduleId === 'personas' && (
        <div
          style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
          className="p-4 sp-neon-card space-y-3 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-rose-500" />
              <span>Padrón 360° — Filtros Rápidos de Plantel y Socios</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {['Todos', 'Habilitado', 'Activo', 'Lesionado', 'Sub-20', 'Primera'].map((pill) => (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setPersonasFilter(pill)}
                  className={`px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                    personasFilter === pill
                      ? 'bg-rose-500 border-rose-500 text-white font-semibold'
                      : 'border-slate-200/80 dark:border-white/[0.08] text-slate-400 hover:text-white'
                  }`}
                >
                  {pill}
                </button>
              ))}
            </div>
          </div>

          {canEditContent && editingPersonId && (
            <div className="p-4 rounded-xl border border-rose-500/40 bg-slate-50 dark:bg-[#0B0E14] space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-display font-bold text-sm text-rose-500">Ficha 360° & Edición Rápida</p>
                <button type="button" onClick={() => setEditingPersonId(null)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <input type="text" value={editForm.title} onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))} placeholder="Nombre y Apellido" className="px-3 py-2 rounded-lg bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08]" />
                <input type="text" value={editForm.subtitle} onChange={(e) => setEditForm((p) => ({ ...p, subtitle: e.target.value }))} placeholder="Rol / Categoría / Notas" className="px-3 py-2 rounded-lg bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08]" />
                <input type="text" value={editForm.category} onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))} placeholder="Plantel / Disciplina" className="px-3 py-2 rounded-lg bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08]" />
                <input type="text" value={editForm.metricValue} onChange={(e) => setEditForm((p) => ({ ...p, metricValue: e.target.value }))} placeholder="Métrica / Dorsal / Cuota" className="px-3 py-2 rounded-lg bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08] font-mono" />
                <select value={editForm.status} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))} className="px-3 py-2 rounded-lg bg-white dark:bg-[#121722] border border-slate-200/80 dark:border-white/[0.08]">
                  <option value="Habilitado">Habilitado</option>
                  <option value="Activo">Activo</option>
                  <option value="Lesionado">Lesionado / RTP</option>
                  <option value="Suspendido">Suspendido</option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    await updateModuleItem(editingPersonId, editForm);
                    if (editPersonMedia.length > 0) {
                      saveEntityMedia(editingPersonId, editPersonMedia);
                    }
                    setEditPersonMedia([]);
                    setEditingPersonId(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
                >
                  Guardar Ficha 360°
                </button>
              </div>
              <MediaAttachmentUploader compact isDark={isDark} label="Fotos, Videos o GIF de Ficha 360°" attachments={editPersonMedia} onChange={setEditPersonMedia} />
            </div>
          )}
        </div>
      )}

      {/* Quick Create Form (hidden for dedicated non-CRUD system consoles or read-only users) */}
      {canEditContent && !hideGenericCrud && moduleId !== 'papelera' && (
        <form
          onSubmit={handleCreate}
          style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
          className="p-4 sp-neon-card space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            <input
              type="text"
              value={titleIn}
              onChange={(e) => setTitleIn(e.target.value)}
              placeholder={`Nuevo registro en ${modInfo.shortTitle}...`}
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
            />
            <input
              type="text"
              value={subtitleIn}
              onChange={(e) => setSubtitleIn(e.target.value)}
              placeholder="Detalle / Responsable"
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08]"
            />
            <input
              type="text"
              value={metricIn}
              onChange={(e) => setMetricIn(e.target.value)}
              placeholder="Valor / Hora / ARS$"
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] font-mono"
            />
            <button type="submit" className="py-2 px-3 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
              <Plus className="w-4 h-4" />
              <span>Agregar</span>
            </button>
          </div>
          <MediaAttachmentUploader
            compact
            isDark={isDark}
            label={`Importar Foto, Video o GIF en ${modInfo.shortTitle}`}
            attachments={quickMedia}
            onChange={setQuickMedia}
          />
        </form>
      )}

      {/* Search & Records Table (hidden for dedicated non-CRUD system consoles) */}
      {!hideGenericCrud && (
      <div
        style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
        className="sp-neon-card overflow-hidden"
      >
        <div className="p-3 border-b border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar registros..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200/80 dark:border-white/[0.08] text-xs"
            />
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">{visibleItems.length} registros</span>
        </div>

        {visibleItems.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400 space-y-2">
            <p>
              {moduleId === 'papelera'
                ? 'La papelera está vacía para esta sede.'
                : `Aún no hay registros específicos en ${modInfo.title} para ${activeInstitution.name}.`}
            </p>
            {canEditContent && moduleId !== 'papelera' && (
              <button
                type="button"
                onClick={() =>
                  void createModuleItem({
                    moduleId,
                    areaId: modInfo.areaId,
                    title: `Registro Inicial — ${modInfo.shortTitle}`,
                    subtitle: `Configurado para ${activeInstitution.name}`,
                    status: 'Activo',
                    metricValue: '100%',
                  })
                }
                className="px-3.5 py-2 rounded-lg bg-rose-500/15 text-rose-500 font-semibold cursor-pointer"
              >
                Crear Primer Registro
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-white/5">
            {visibleItems.map((item) => {
              const isPinned = pinnedIds.includes(item.id);
              const reads = newsReads[item.id] || 0;
              return (
                <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-slate-50 dark:hover:bg-[#182032]/50">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      {isPinned && <Pin className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                      <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                    </div>
                    <p className="text-slate-500 mt-0.5">{item.subtitle}</p>
                    <MediaAttachmentGallery entityId={item.id} compact />
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {moduleId === 'noticias_internas' && (
                      <button
                        type="button"
                        onClick={() => setNewsReads((p) => ({ ...p, [item.id]: (p[item.id] || 0) + 1 }))}
                        className="px-2 py-1 rounded border border-slate-200 dark:border-white/15 font-mono text-[11px] text-sky-400 cursor-pointer"
                      >
                        <FileText className="w-3 h-3 inline mr-1" />
                        {reads} lecturas
                      </button>
                    )}

                    {canEditContent && moduleId === 'tareas_comunicados_tablon' && (
                      <button
                        type="button"
                        onClick={() =>
                          setPinnedIds((prev) => (isPinned ? prev.filter((id) => id !== item.id) : [...prev, item.id]))
                        }
                        title={isPinned ? 'Desfijar' : 'Fijar arriba'}
                        className={`p-1.5 rounded border cursor-pointer ${
                          isPinned ? 'border-rose-500 bg-rose-500/15 text-rose-500' : 'border-slate-200 dark:border-white/15 text-slate-400'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {item.metricValue && <span className="font-mono font-semibold text-rose-500 tabular-nums">{item.metricValue}</span>}
                    <span className="font-mono text-[11px] text-slate-400">{item.status}</span>

                    {canEditContent && (
                      moduleId === 'papelera' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void restoreModuleItem(item.id)}
                            className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-500 font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restaurar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              requestDoubleConfirm({
                                title: `Eliminar definitivamente "${item.title}"`,
                                description: 'Este registro se eliminará tanto del almacenamiento local como de la nube de forma irreversible.',
                                confirmLabel: 'Eliminar Definitivamente',
                                onConfirm: () => void permanentlyDeleteModuleItem(item.id),
                              })
                            }
                            className="px-2.5 py-1 rounded bg-red-600 text-white font-semibold cursor-pointer"
                          >
                            Borrar Definitivo
                          </button>
                        </>
                      ) : (
                        <>
                          {moduleId === 'personas' && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPersonId(item.id);
                                setEditPersonMedia(getEntityMedia(item.id));
                                setEditForm({
                                  title: item.title,
                                  subtitle: item.subtitle || '',
                                  category: item.category || '',
                                  metricValue: item.metricValue || '',
                                  status: item.status || 'Habilitado',
                                });
                              }}
                              title="Abrir Ficha 360° y Editar"
                              className="px-2.5 py-1 rounded border border-rose-500/40 bg-rose-500/10 text-rose-500 font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Ficha 360°</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              void updateModuleItemStatus(
                                item.id,
                                item.status === 'Pendiente'
                                  ? 'En Curso'
                                  : item.status === 'En Curso'
                                  ? 'Completado'
                                  : item.status === 'Completado'
                                  ? 'Activo'
                                  : 'Completado'
                              )
                            }
                            title="Avanzar / alternar estado"
                            className="p-1.5 rounded border border-slate-200 dark:border-white/15 text-emerald-500 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void softDeleteModuleItem(item.id)}
                            title="Mover a Papelera"
                            className="p-1.5 rounded border border-slate-200 dark:border-white/15 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}
    </div>
  );
};
