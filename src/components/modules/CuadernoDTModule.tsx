import { setCloudLocalItem } from '../../lib/cloudLocalWrite';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Filter,
  FolderKanban,
  Layers,
  ListChecks,
  Pin,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Send,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Star,
  Target,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { useUnifiedCategoryRegistry } from '../../lib/unifiedCategorySync';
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
  DTCategory,
  DTChecklistItem,
  DTMatchDayTag,
  DTMatchReview,
  DTNoteEntry,
  DTNotebookStoreState,
  DTPitchMarker,
  DTPlayerObservation,
  DTPriority,
  DTTaskItem,
  DTTaskStatus,
  DTVisibility,
  DT_DEFAULT_TAGS,
  DT_MD_TAGS,
  DT_NOTE_CATEGORIES,
  DT_TACTICAL_SYSTEMS,
  PlayerObsStatus,
  buildPitchPreset,
  buildSeedCuadernoDTStore,
  exportCuadernoCSV,
  exportCuadernoPDF,
} from '../../lib/dtWorkspaceUtils';
import { CrimsonSectionBanner, NeonKpiCard } from './shared/NeonArenaCard';
import { HelpInfoButton } from '../help/HelpInfoButton';
import { Stage3CapabilityWorkbench } from './shared/Stage3CapabilityWorkbench';

type CuadernoTab = 'bitacora' | 'plantel' | 'postpartido' | 'tareas' | 'pizarra' | 'ax03_workbench';

const ASSIGNEE_ROLES = [
  'DT Principal',
  'Ayudante de Campo',
  'Preparador Físico',
  'Videoanalista',
  'Entrenador de Arqueros',
  'Kinesiología / RTP',
];

const OBS_STATUSES: PlayerObsStatus[] = ['Óptimo', 'Aprobado', 'Atención', 'Plan Individual'];

interface MiniTacticalPitchProps {
  markers: DTPitchMarker[];
  editable?: boolean;
  activeTool?: DTPitchMarker['kind'];
  customLabel?: string;
  onAddMarker?: (x: number, y: number) => void;
  onRemoveMarker?: (id: string) => void;
  heightClass?: string;
}

const MiniTacticalPitch: React.FC<MiniTacticalPitchProps> = ({
  markers,
  editable = false,
  onAddMarker,
  onRemoveMarker,
  heightClass = 'h-56',
}) => {
  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!editable || !onAddMarker) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(4, Math.min(96, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(6, Math.min(94, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    onAddMarker(x, y);
  };

  return (
    <div className="relative rounded-xl overflow-hidden border border-emerald-500/25 bg-[#0b2a1c]">
      <svg
        viewBox="0 0 100 64"
        preserveAspectRatio="none"
        onClick={handleSvgClick}
        className={`w-full ${heightClass} block select-none ${editable ? 'cursor-crosshair' : ''}`}
      >
        {/* Grass stripes */}
        <rect x="0" y="0" width="100" height="64" fill="#0d3522" />
        <rect x="10" y="0" width="10" height="64" fill="#103d27" />
        <rect x="30" y="0" width="10" height="64" fill="#103d27" />
        <rect x="50" y="0" width="10" height="64" fill="#103d27" />
        <rect x="70" y="0" width="10" height="64" fill="#103d27" />
        <rect x="90" y="0" width="10" height="64" fill="#103d27" />

        {/* Pitch lines */}
        <rect x="3" y="3" width="94" height="58" fill="none" stroke="rgba(255,255,255,0.48)" strokeWidth="0.5" />
        <line x1="50" y1="3" x2="50" y2="61" stroke="rgba(255,255,255,0.45)" strokeWidth="0.45" />
        <circle cx="50" cy="32" r="8.5" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.45" />
        <circle cx="50" cy="32" r="0.7" fill="rgba(255,255,255,0.75)" />

        {/* Left Penalty Area */}
        <rect x="3" y="14" width="14" height="36" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.45" />
        <rect x="3" y="23" width="5.5" height="18" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.45" />

        {/* Right Penalty Area */}
        <rect x="83" y="14" width="14" height="36" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.45" />
        <rect x="91.5" y="23" width="5.5" height="18" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.45" />

        {/* Markers */}
        {markers.map((mk) => {
          const cy = (mk.y / 100) * 64;
          if (mk.kind === 'zone') {
            return (
              <g
                key={mk.id}
                onClick={(ev) => {
                  if (editable && onRemoveMarker) {
                    ev.stopPropagation();
                    onRemoveMarker(mk.id);
                  }
                }}
                className={editable ? 'cursor-pointer' : ''}
              >
                <ellipse
                  cx={mk.x}
                  cy={cy}
                  rx="8.5"
                  ry="5.5"
                  fill="rgba(198, 138, 50, 0.24)"
                  stroke="#C68A32"
                  strokeWidth="0.6"
                  strokeDasharray="1.5 1"
                />
                <text
                  x={mk.x}
                  y={cy + 1.2}
                  textAnchor="middle"
                  fill="#fde68a"
                  fontSize="2.8"
                  fontWeight="700"
                >
                  {mk.label}
                </text>
              </g>
            );
          }

          if (mk.kind === 'ball') {
            return (
              <g
                key={mk.id}
                onClick={(ev) => {
                  if (editable && onRemoveMarker) {
                    ev.stopPropagation();
                    onRemoveMarker(mk.id);
                  }
                }}
                className={editable ? 'cursor-pointer' : ''}
              >
                <circle cx={mk.x} cy={cy} r="2.2" fill="#ffffff" stroke="#0f172a" strokeWidth="0.6" />
                <circle cx={mk.x} cy={cy} r="0.8" fill="#0f172a" />
              </g>
            );
          }

          const fill = mk.kind === 'away' ? '#5A9BE2' : '#C83246';
          const stroke = '#ffffff';
          return (
            <g
              key={mk.id}
              onClick={(ev) => {
                if (editable && onRemoveMarker) {
                  ev.stopPropagation();
                  onRemoveMarker(mk.id);
                }
              }}
              className={editable ? 'cursor-pointer' : ''}
            >
              <circle cx={mk.x} cy={cy} r="3.1" fill={fill} stroke={stroke} strokeWidth="0.55" />
              <text
                x={mk.x}
                y={cy + 1.1}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="2.7"
                fontWeight="700"
              >
                {mk.label.slice(0, 4)}
              </text>
            </g>
          );
        })}
      </svg>
      {editable && (
        <div className="px-3 py-1.5 bg-slate-950/75 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-2 border-t border-white/10">
          <span>Tocá en el campo para ubicar ficha · Tocá una ficha existente para quitarla</span>
          <span className="font-mono text-slate-400 tabular-nums">{markers.length} elementos</span>
        </div>
      )}
    </div>
  );
};

export const CuadernoDTModule: React.FC = () => {
  const {
    user,
    theme,
    activeInstitution,
    moduleItems,
    createModuleItem,
    softDeleteModuleItem,
    logAudit,
    navigateTo,
    navigateWithContext,
    openSmartQR,
    requestDoubleConfirm,
  } = useSportPro();

  const isDark = theme === 'dark';
  const currentUserName = user?.displayName || 'Staff';
  const storageKey = `sportpro_cuaderno_dt_v2_${activeInstitution.id}`;

  const { categories: activeCategories, disciplines: activeDisciplines } = useUnifiedCategoryRegistry(activeInstitution.id);

  // Roster suggestions from Personas moduleItems
  const squadAthletes = useMemo(() => {
    return moduleItems
      .filter(
        (m) =>
          m.institutionId === activeInstitution.id &&
          !m.deleted &&
          (m.moduleId === 'personas' || m.areaId === 'area_personas')
      )
      .slice(0, 40);
  }, [moduleItems, activeInstitution.id]);

  const hydrateStore = (raw: string | null): DTNotebookStoreState => {
    const legacyNotes = moduleItems.filter(
      (m) => m.institutionId === activeInstitution.id && m.moduleId === 'cuaderno_dt' && !m.deleted
    );
    const seed = buildSeedCuadernoDTStore(activeInstitution.id, legacyNotes);
    if (!raw) return seed;
    try {
      const parsed = JSON.parse(raw) as Partial<DTNotebookStoreState>;
      if (parsed && Array.isArray(parsed.entries)) {
        const existingSyncedIds = new Set([
          ...(parsed.migratedLegacyItemIds || []),
          ...parsed.entries.map((e) => e.syncedModuleItemId).filter(Boolean),
        ]);
        const missingLegacy = legacyNotes
          .filter((m) => !existingSyncedIds.has(m.id))
          .map((m) => {
            const rawCat = (m.category || 'Táctica') as DTCategory;
            const validCat = DT_NOTE_CATEGORIES.includes(rawCat) ? rawCat : 'Táctica';
            return {
              id: `dt_legacy_${m.id}`,
              title: m.title.replace(/^\[[^\]]+\]\s*/, '').trim() || m.title,
              category: validCat,
              body: m.subtitle || 'Nota histórica de bitácora.',
              conclusion: 'Importada desde historial institucional.',
              priority: 'Normal' as DTPriority,
              visibility: 'Cuerpo Técnico' as DTVisibility,
              mdTag: 'General' as DTMatchDayTag,
              tacticalSystem: '4-3-3',
              tags: m.metricValue && m.metricValue.startsWith('#') ? [m.metricValue] : ['#DT'],
              checklist: [],
              pitchMarkers: [],
              pinned: false,
              favorite: false,
              archived: false,
              syncedModuleItemId: m.id,
              authorName: m.createdBy || 'Cuerpo Técnico',
              dateISO: (m.dateStr || m.createdAt || new Date().toISOString()).slice(0, 10),
              updatedAtISO: m.updatedAt || new Date().toISOString(),
            };
          });
        return {
          entries: [...missingLegacy, ...parsed.entries],
          playerObservations: Array.isArray(parsed.playerObservations)
            ? parsed.playerObservations
            : seed.playerObservations,
          matchReviews: Array.isArray(parsed.matchReviews) ? parsed.matchReviews : seed.matchReviews,
          tasks: Array.isArray(parsed.tasks) ? parsed.tasks : seed.tasks,
          migratedLegacyItemIds: Array.from(existingSyncedIds) as string[],
        };
      }
    } catch {
      // fallback
    }
    return seed;
  };

  const [store, setStore] = useState<DTNotebookStoreState>(() => {
    try {
      return hydrateStore(localStorage.getItem(storageKey));
    } catch {
      return buildSeedCuadernoDTStore(activeInstitution.id);
    }
  });

  useEffect(() => {
    try {
      setStore(hydrateStore(localStorage.getItem(storageKey)));
    } catch {
      setStore(buildSeedCuadernoDTStore(activeInstitution.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, activeInstitution.id]);

  useEffect(() => {
    try {
      setCloudLocalItem(storageKey, JSON.stringify(store));
    } catch {
      // ignore storage quota errors
    }
  }, [storageKey, store]);

  const [activeTab, setActiveTab] = useState<CuadernoTab>('bitacora');
  const [toastMsg, setToastMsg] = useState('');
  const notify = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3200);
  };

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'Todas' | DTCategory>('Todas');
  const [priorityFilter, setPriorityFilter] = useState<'Todas' | DTPriority>('Todas');
  const [mdFilter, setMdFilter] = useState<'Todos' | DTMatchDayTag>('Todos');
  const [showArchived, setShowArchived] = useState(false);
  const [onlyPinnedOrFav, setOnlyPinnedOrFav] = useState(false);

  const [selectedNoteId, setSelectedNoteId] = useState<string>(() => store.entries[0]?.id || '');

  // Filters & Selection
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...store.entries]
      .filter((entry) => {
        if (!showArchived && entry.archived) return false;
        if (showArchived && !entry.archived) return false;
        if (catFilter !== 'Todas' && entry.category !== catFilter) return false;
        if (priorityFilter !== 'Todas' && entry.priority !== priorityFilter) return false;
        if (mdFilter !== 'Todos' && entry.mdTag !== mdFilter) return false;
        if (onlyPinnedOrFav && !entry.pinned && !entry.favorite) return false;
        if (!q) return true;
        const hay = `${entry.title} ${entry.body} ${entry.conclusion} ${entry.categoryName || ''} ${entry.playerName || ''} ${entry.rivalName || ''} ${entry.tags.join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAtISO.localeCompare(a.updatedAtISO);
      });
  }, [store.entries, showArchived, catFilter, priorityFilter, mdFilter, onlyPinnedOrFav, searchQuery]);

  useEffect(() => {
    if (
      filteredEntries.length > 0 &&
      !filteredEntries.some((e) => e.id === selectedNoteId)
    ) {
      setSelectedNoteId(filteredEntries[0].id);
    }
  }, [filteredEntries, selectedNoteId]);

  const selectedNote = useMemo(
    () => store.entries.find((e) => e.id === selectedNoteId) || null,
    [store.entries, selectedNoteId]
  );

  // Note Editor Modal State
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCat, setDraftCat] = useState<DTCategory>('Táctica');
  const [draftBody, setDraftBody] = useState('');
  const [draftConclusion, setDraftConclusion] = useState('');
  const [draftPriority, setDraftPriority] = useState<DTPriority>('Normal');
  const [draftVisibility, setDraftVisibility] = useState<DTVisibility>('Cuerpo Técnico');
  const [draftMdTag, setDraftMdTag] = useState<DTMatchDayTag>('MD-3');
  const [draftSystem, setDraftSystem] = useState('4-3-3');
  const [draftCategoryId, setDraftCategoryId] = useState('');
  const [draftPlayerName, setDraftPlayerName] = useState('');
  const [draftRivalName, setDraftRivalName] = useState('');
  const [draftTags, setDraftTags] = useState<string[]>(['#PresiónAlta']);
  const [customTagInput, setCustomTagInput] = useState('');
  const [draftChecklist, setDraftChecklist] = useState<DTChecklistItem[]>([]);
  const [newCheckText, setNewCheckText] = useState('');
  const [draftMarkers, setDraftMarkers] = useState<DTPitchMarker[]>([]);
  const [draftMarkerTool, setDraftMarkerTool] = useState<DTPitchMarker['kind']>('home');
  const [draftMarkerLabel, setDraftMarkerLabel] = useState('10');
  const [draftMedia, setDraftMedia] = useState<MediaAttachment[]>([]);
  const [syncToFirestoreOnSave, setSyncToFirestoreOnSave] = useState(true);

  const openNewNoteModal = (preset?: Partial<DTNoteEntry>) => {
    setEditingNoteId(null);
    setDraftTitle(preset?.title || '');
    setDraftCat(preset?.category || 'Táctica');
    setDraftBody(preset?.body || '');
    setDraftConclusion(preset?.conclusion || '');
    setDraftPriority(preset?.priority || 'Normal');
    setDraftVisibility(preset?.visibility || 'Cuerpo Técnico');
    setDraftMdTag(preset?.mdTag || 'MD-3');
    setDraftSystem(preset?.tacticalSystem || '4-3-3');
    setDraftCategoryId(preset?.categoryId || activeCategories[0]?.id || '');
    setDraftPlayerName(preset?.playerName || '');
    setDraftRivalName(preset?.rivalName || '');
    setDraftTags(preset?.tags || ['#PresiónAlta']);
    setDraftChecklist(preset?.checklist || []);
    setDraftMarkers(preset?.pitchMarkers || []);
    setDraftMedia([]);
    setSyncToFirestoreOnSave(true);
    setNoteModalOpen(true);
  };

  const openEditNoteModal = (note: DTNoteEntry) => {
    setEditingNoteId(note.id);
    setDraftTitle(note.title);
    setDraftCat(note.category);
    setDraftBody(note.body);
    setDraftConclusion(note.conclusion);
    setDraftPriority(note.priority);
    setDraftVisibility(note.visibility);
    setDraftMdTag(note.mdTag);
    setDraftSystem(note.tacticalSystem);
    setDraftCategoryId(note.categoryId || '');
    setDraftPlayerName(note.playerName || '');
    setDraftRivalName(note.rivalName || '');
    setDraftTags(note.tags);
    setDraftChecklist(note.checklist);
    setDraftMarkers(note.pitchMarkers);
    setDraftMedia(getEntityMedia(`cuaderno_${note.id}`));
    setSyncToFirestoreOnSave(false);
    setNoteModalOpen(true);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    const nowISO = new Date().toISOString();
    const catObj = activeCategories.find((c) => c.id === draftCategoryId);
    const id = editingNoteId || `dt_note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    let syncedId = editingNoteId
      ? store.entries.find((x) => x.id === editingNoteId)?.syncedModuleItemId
      : undefined;

    if (syncToFirestoreOnSave) {
      syncedId = await createModuleItem({
        moduleId: 'cuaderno_dt',
        areaId: 'area_entrenamiento',
        title: `[${draftCat}] ${draftTitle.trim()}`.slice(0, 180),
        subtitle: `${(draftConclusion || draftBody || 'Nota técnica de campo').trim()} · ${draftMdTag} · ${draftTags.join(' ')}`.slice(0, 240),
        category: draftCat.slice(0, 80),
        status: draftPriority === 'Alta' ? 'Prioritario' : 'Activo',
        metricValue: (draftTags[0] || draftMdTag || '#DT').slice(0, 64),
        dateStr: nowISO.slice(0, 10),
        mediaAttachments: draftMedia,
      });
    }

    if (draftMedia.length > 0 || editingNoteId) {
      saveEntityMedia(`cuaderno_${id}`, draftMedia);
    }

    const nextEntry: DTNoteEntry = {
      id,
      title: draftTitle.trim(),
      category: draftCat,
      body: draftBody.trim(),
      conclusion: draftConclusion.trim(),
      priority: draftPriority,
      visibility: draftVisibility,
      mdTag: draftMdTag,
      tacticalSystem: draftSystem,
      sportId: catObj?.disciplineId || activeDisciplines[0]?.id,
      categoryId: catObj?.id,
      categoryName: catObj?.name || undefined,
      playerName: draftPlayerName.trim() || undefined,
      rivalName: draftRivalName.trim() || undefined,
      tags: draftTags,
      checklist: draftChecklist,
      pitchMarkers: draftMarkers,
      pinned: editingNoteId ? Boolean(store.entries.find((x) => x.id === editingNoteId)?.pinned) : false,
      favorite: editingNoteId ? Boolean(store.entries.find((x) => x.id === editingNoteId)?.favorite) : false,
      archived: editingNoteId ? Boolean(store.entries.find((x) => x.id === editingNoteId)?.archived) : false,
      syncedModuleItemId: syncedId,
      authorName: currentUserName,
      dateISO: editingNoteId
        ? store.entries.find((x) => x.id === editingNoteId)?.dateISO || nowISO.slice(0, 10)
        : nowISO.slice(0, 10),
      updatedAtISO: nowISO,
    };

    setStore((prev) => ({
      ...prev,
      entries: editingNoteId
        ? prev.entries.map((x) => (x.id === editingNoteId ? nextEntry : x))
        : [nextEntry, ...prev.entries],
    }));
    setSelectedNoteId(id);
    setNoteModalOpen(false);
    logAudit(editingNoteId ? 'CUADERNO_DT_EDITADO' : 'CUADERNO_DT_CREADO', 'cuaderno_dt', nextEntry.title);
    notify(editingNoteId ? 'Nota técnica actualizada.' : 'Nueva nota técnica guardada en Cuaderno DT.');
  };

  const toggleNoteChecklistItem = (noteId: string, chkId: string) => {
    setStore((prev) => ({
      ...prev,
      entries: prev.entries.map((n) =>
        n.id === noteId
          ? {
              ...n,
              checklist: n.checklist.map((c) => (c.id === chkId ? { ...c, done: !c.done } : c)),
              updatedAtISO: new Date().toISOString(),
            }
          : n
      ),
    }));
  };

  const toggleNotePin = (noteId: string) => {
    setStore((prev) => ({
      ...prev,
      entries: prev.entries.map((n) => (n.id === noteId ? { ...n, pinned: !n.pinned } : n)),
    }));
  };

  const toggleNoteFav = (noteId: string) => {
    setStore((prev) => ({
      ...prev,
      entries: prev.entries.map((n) => (n.id === noteId ? { ...n, favorite: !n.favorite } : n)),
    }));
  };

  const toggleNoteArchive = (noteId: string) => {
    setStore((prev) => ({
      ...prev,
      entries: prev.entries.map((n) => (n.id === noteId ? { ...n, archived: !n.archived } : n)),
    }));
    notify('Estado de archivo actualizado.');
  };

  const handleDuplicateNote = (note: DTNoteEntry) => {
    const nowISO = new Date().toISOString();
    const cloned: DTNoteEntry = {
      ...note,
      id: `dt_note_${Date.now()}_copy`,
      title: `${note.title} (Copia)`,
      pinned: false,
      syncedModuleItemId: undefined,
      dateISO: nowISO.slice(0, 10),
      updatedAtISO: nowISO,
    };
    setStore((prev) => ({ ...prev, entries: [cloned, ...prev.entries] }));
    setSelectedNoteId(cloned.id);
    notify('Nota duplicada para edición.');
  };

  const handleDeleteNote = (note: DTNoteEntry) => {
    requestDoubleConfirm({
      title: 'Eliminar nota del Cuaderno DT',
      description: `Se eliminará "${note.title}". Esta acción removerá la nota y su checklist técnico asociado.`,
      confirmLabel: 'Confirmar eliminación',
      onConfirm: () => {
        setStore((prev) => ({
          ...prev,
          entries: prev.entries.filter((n) => n.id !== note.id),
        }));
        if (note.syncedModuleItemId) {
          void softDeleteModuleItem(note.syncedModuleItemId);
        }
        notify('Nota eliminada del cuaderno.');
      },
    });
  };

  const handleSendNoteToTraining = (note: DTNoteEntry, target: 'entrenamientos' | 'planificaciones') => {
    const firstCatId = note.categoryId || activeCategories[0]?.id || '';
    navigateWithContext({
      targetModuleId: target,
      sportId: note.sportId || activeDisciplines[0]?.id,
      categoryId: firstCatId,
      action: target === 'entrenamientos' ? 'create_workout_from_session' : 'create_plan',
      workoutPrefillFromSession: {
        sessionId: note.id,
        title: note.title,
        dateISO: note.dateISO,
        timeRange: '17:30 - 19:00',
        venue: 'Campo Principal',
        objective: note.conclusion || note.body,
        sportId: note.sportId,
        categoryId: firstCatId,
      },
    });
  };

  // ============================================================================
  // TAB 2: SEGUIMIENTO INDIVIDUAL PLANTEL
  // ============================================================================
  const [obsSearch, setObsSearch] = useState('');
  const [obsStatusFilter, setObsStatusFilter] = useState<'Todos' | PlayerObsStatus>('Todos');
  const [obsFormOpen, setObsFormOpen] = useState(false);
  const [newObsName, setNewObsName] = useState('');
  const [newObsPos, setNewObsPos] = useState('Mediocampista');
  const [newObsCat, setNewObsCat] = useState('Primera División');
  const [newObsStatus, setNewObsStatus] = useState<PlayerObsStatus>('Óptimo');
  const [newObsStrengths, setNewObsStrengths] = useState('');
  const [newObsFocus, setNewObsFocus] = useState('');
  const [newObsTalk, setNewObsTalk] = useState('');

  const filteredObservations = useMemo(() => {
    const q = obsSearch.trim().toLowerCase();
    return store.playerObservations.filter((o) => {
      if (obsStatusFilter !== 'Todos' && o.status !== obsStatusFilter) return false;
      if (!q) return true;
      return `${o.playerName} ${o.position} ${o.categoryName} ${o.strengths} ${o.improvementFocus}`
        .toLowerCase()
        .includes(q);
    });
  }, [store.playerObservations, obsSearch, obsStatusFilter]);

  const handleAddObservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newObsName.trim()) return;
    const item: DTPlayerObservation = {
      id: `obs_${Date.now()}`,
      playerName: newObsName.trim(),
      position: newObsPos.trim() || 'Jugador/a',
      categoryName: newObsCat || activeCategories[0]?.name || 'Primera División',
      status: newObsStatus,
      readinessScore: 8,
      tacticalScore: 8,
      attitudeScore: 9,
      strengths: newObsStrengths.trim() || 'Buena predisposición táctica en sesión.',
      improvementFocus: newObsFocus.trim() || 'Perfilamiento orientado y toma de decisiones.',
      nextTalkTopic: newObsTalk.trim() || 'Revisión de clips individuales post-sesión.',
      targetDateISO: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      updatedAtISO: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      playerObservations: [item, ...prev.playerObservations],
    }));
    setNewObsName('');
    setNewObsStrengths('');
    setNewObsFocus('');
    setNewObsTalk('');
    setObsFormOpen(false);
    notify(`Seguimiento agregado para ${item.playerName}.`);
  };

  const adjustObsScore = (
    obsId: string,
    field: 'readinessScore' | 'tacticalScore' | 'attitudeScore',
    delta: number
  ) => {
    setStore((prev) => ({
      ...prev,
      playerObservations: prev.playerObservations.map((o) =>
        o.id === obsId
          ? {
              ...o,
              [field]: Math.max(1, Math.min(10, o[field] + delta)),
              updatedAtISO: new Date().toISOString(),
            }
          : o
      ),
    }));
  };

  // ============================================================================
  // TAB 3: EVALUACIÓN POST-PARTIDO / SESIÓN
  // ============================================================================
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [revTitle, setRevTitle] = useState('');
  const [revRival, setRevRival] = useState('');
  const [revScore, setRevScore] = useState('');
  const [revSystem, setRevSystem] = useState('4-3-3');
  const [revWorked, setRevWorked] = useState('');
  const [revCorrect, setRevCorrect] = useState('');
  const [revAdjust, setRevAdjust] = useState('');
  const [revTakeaway, setRevTakeaway] = useState('');

  const handleAddMatchReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTitle.trim()) return;
    const review: DTMatchReview = {
      id: `rev_${Date.now()}`,
      title: revTitle.trim(),
      rival: revRival.trim() || 'Rival Oficial',
      dateISO: new Date().toISOString().slice(0, 10),
      scoreline: revScore.trim() || '0 - 0',
      systemUsed: revSystem,
      mdContext: 'Post-Partido MD+1',
      categoryName: activeCategories[0]?.name || 'Primera División',
      workedWell: revWorked.trim() || 'Orden estructural sostenido en bloque medio.',
      toCorrect: revCorrect.trim() || 'Mayor fluidez en último tercio.',
      nextMicrocycleAdjustment: revAdjust.trim() || 'Bloque de superioridades en MD-3.',
      phaseRatings: { offensive: 8, defTransition: 8, defensive: 7, setPieces: 8 },
      keyTakeaway: revTakeaway.trim() || 'Conclusiones cargadas por el DT.',
      updatedAtISO: new Date().toISOString(),
    };
    setStore((prev) => ({ ...prev, matchReviews: [review, ...prev.matchReviews] }));
    setRevTitle('');
    setRevRival('');
    setRevScore('');
    setRevWorked('');
    setRevCorrect('');
    setRevAdjust('');
    setRevTakeaway('');
    setReviewFormOpen(false);
    notify('Evaluación táctica post-partido registrada.');
  };

  // ============================================================================
  // TAB 4: ACUERDOS & TAREAS CUERPO TÉCNICO
  // ============================================================================
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState(ASSIGNEE_ROLES[1]);
  const [taskMd, setTaskMd] = useState<DTMatchDayTag>('MD-3');
  const [taskPriority, setTaskPriority] = useState<DTPriority>('Normal');

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const item: DTTaskItem = {
      id: `tsk_${Date.now()}`,
      title: taskTitle.trim(),
      assigneeRole: taskAssignee,
      dueDateISO: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      mdTag: taskMd,
      priority: taskPriority,
      status: 'Pendiente',
      createdAtISO: new Date().toISOString(),
    };
    setStore((prev) => ({ ...prev, tasks: [item, ...prev.tasks] }));
    setTaskTitle('');
    notify('Acuerdo asignado al cuerpo técnico.');
  };

  const cycleTaskStatus = (taskId: string) => {
    const order: DTTaskStatus[] = ['Pendiente', 'En Curso', 'Resuelto'];
    setStore((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, status: order[(order.indexOf(t.status) + 1) % order.length] }
          : t
      ),
    }));
  };

  // ============================================================================
  // TAB 5: PIZARRA RÁPIDA STANDALONE
  // ============================================================================
  const [boardMarkers, setBoardMarkers] = useState<DTPitchMarker[]>([]);
  const [boardTool, setBoardTool] = useState<DTPitchMarker['kind']>('home');
  const [boardLabel, setBoardLabel] = useState('10');
  const [boardSketchTitle, setBoardSketchTitle] = useState('');

  // Styling tokens
  const cardCls = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const subPanelCls = isDark
    ? 'rounded-xl border border-white/[0.10] bg-[#0B0E14]'
    : 'rounded-xl border border-slate-200/90 bg-slate-50/90';
  const inputCls = isDark
    ? 'px-3 py-2 rounded-xl bg-[#0B0E14] border border-white/[0.10] text-slate-100 placeholder:text-slate-500 text-xs focus:outline-none focus:border-rose-500'
    : 'px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs focus:outline-none focus:border-rose-500';
  const btnSecondaryCls = isDark
    ? 'px-3 py-2 rounded-xl border border-white/[0.10] bg-[#182032] text-slate-200 hover:border-white/25 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors'
    : 'px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-slate-400 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors';

  // KPI summary
  const activeNotesCount = store.entries.filter((e) => !e.archived).length;
  const pinnedNotesCount = store.entries.filter((e) => !e.archived && e.pinned).length;
  const openTasksCount = store.tasks.filter((t) => t.status !== 'Resuelto').length;

  return (
    <div className="space-y-5">
      <CrimsonSectionBanner
        title="Cuaderno del Director Técnico"
        subtitle={`Área 5 · Dirección Técnica · ${activeInstitution.name} · ${currentUserName}`}
        icon={<BookOpen className="w-5 h-5" />}
        helpId="cuaderno_dt"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => openNewNoteModal()}
                className="px-3.5 py-2 rounded-xl bg-black/40 border border-white/25 hover:bg-black/60 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-rose-300" />
                <span>Nueva Nota Técnica</span>
              </button>
              <HelpInfoButton helpId="cuaderno_dt.btn_nueva" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportCuadernoPDF(activeInstitution.name, store)}
                className="px-3 py-2 rounded-xl border border-white/20 bg-black/30 text-white hover:bg-black/50 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-rose-200" />
                <span>PDF</span>
              </button>
              <HelpInfoButton helpId="cuaderno_dt.btn_pdf" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => exportCuadernoCSV(activeInstitution.name, store)}
                className="px-3 py-2 rounded-xl border border-white/20 bg-black/30 text-white hover:bg-black/50 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>CSV</span>
              </button>
              <HelpInfoButton helpId="cuaderno_dt.btn_csv" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  openSmartQR({
                    code: `CUADERNO_DT_${activeInstitution.code}`,
                    type: 'public_card',
                    institutionId: activeInstitution.id,
                    targetId: 'cuaderno_dt',
                    title: `Bitácora DT · ${activeInstitution.name}`,
                    subtitle: `${activeNotesCount} notas activas · ${openTasksCount} tareas abiertas`,
                    metadata: {
                      responsable: currentUserName,
                      notasActivas: String(activeNotesCount),
                      seguimientos: String(store.playerObservations.length),
                    },
                  })
                }
                className="px-3 py-2 rounded-xl border border-white/20 bg-black/30 text-white hover:bg-black/50 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 text-sky-300" />
                <span>QR Staff</span>
              </button>
              <HelpInfoButton helpId="cuaderno_dt.btn_qr" size="xs" />
            </div>
          </div>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {[
          { helpId: 'cuaderno_dt.kpi_notas', label: 'Notas Activas', value: activeNotesCount, sub: `${pinnedNotesCount} fijadas`, accent: '#C83246', vkey: 'notas cuaderno', icon: <BookOpen className="w-4 h-4" /> },
          { helpId: 'cuaderno_dt.kpi_seguimientos', label: 'Seguimientos', value: store.playerObservations.length, sub: 'Atletas monitoreados', accent: '#3B7DDD', vkey: 'seguimiento plantel', icon: <Users className="w-4 h-4" /> },
          { helpId: 'cuaderno_dt.kpi_postpartido', label: 'Post-Partido', value: store.matchReviews.length, sub: 'Evaluaciones guardadas', accent: '#2E8B6D', vkey: 'partido', icon: <ClipboardList className="w-4 h-4" /> },
          { helpId: 'cuaderno_dt.kpi_tareas', label: 'Tareas Staff', value: openTasksCount, sub: 'Acuerdos pendientes', accent: '#C96846', vkey: 'tareas', icon: <ListChecks className="w-4 h-4" /> },
          {
            helpId: 'cuaderno_dt.kpi_bocetos',
            label: 'Con Boceto Táctico',
            value: store.entries.filter((e) => e.pitchMarkers.length > 0).length,
            sub: 'Pizarras vinculadas',
            accent: '#735EC2',
            vkey: 'tactica pizarra',
            icon: <Target className="w-4 h-4" />,
          },
        ].map((kpi, idx) => (
          <NeonKpiCard
            key={kpi.label}
            label={kpi.label}
            value={kpi.value}
            subtitle={kpi.sub}
            accentColor={kpi.accent}
            visualKey={kpi.vkey}
            indexSeed={idx}
            helpId={kpi.helpId}
            icon={kpi.icon}
          />
        ))}
      </div>

      {/* Sub-navigation Tabs */}
      <div
        className={`${cardCls} p-3 flex flex-wrap items-center gap-1.5`}
        style={{ '--neon-accent': '#C83246' } as React.CSSProperties}
      >
        {(
          [
            { id: 'bitacora', label: 'Bitácora & Notas', icon: BookOpen, count: activeNotesCount },
            { id: 'plantel', label: 'Seguimiento Plantel', icon: Users, count: store.playerObservations.length },
            { id: 'postpartido', label: 'Post-Partido & Sesiones', icon: ClipboardList, count: store.matchReviews.length },
            { id: 'tareas', label: 'Acuerdos Staff', icon: ListChecks, count: openTasksCount },
            { id: 'pizarra', label: 'Pizarra Rápida', icon: Target },
            { id: 'ax03_workbench', label: 'Centro Técnico', icon: Sparkles },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <div key={tab.id} className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-rose-600 text-white'
                    : isDark
                    ? 'text-slate-300 hover:bg-white/5'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {'count' in tab && (
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded tabular-nums ${
                      active ? 'bg-black/25 text-white' : 'bg-slate-500/15 text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
              <HelpInfoButton helpId={`cuaderno_dt.tab_${tab.id}`} size="xs" />
            </div>
          );
        })}

        <div className="ml-auto flex items-center gap-1.5">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigateTo('centro_dt')}
              className={btnSecondaryCls}
            >
              <Layers className="w-3.5 h-3.5 text-rose-500" />
              <span>Ir a Centro Metodológico</span>
            </button>
            <HelpInfoButton helpId="centro_dt" size="xs" />
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button type="button" onClick={() => setToastMsg('')} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: BITÁCORA & NOTAS TÁCTICAS                                      */}
      {/* ===================================================================== */}
      {activeTab === 'bitacora' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className={`${cardCls} p-3.5 flex flex-wrap items-center gap-2.5`}>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por título, jugador, rival, #tag o conclusión..."
                className={`${inputCls} w-full pl-8`}
              />
            </div>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as 'Todas' | DTCategory)}
              className={inputCls}
            >
              <option value="Todas">Todas las categorías</option>
              {DT_NOTE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={mdFilter}
              onChange={(e) => setMdFilter(e.target.value as 'Todos' | DTMatchDayTag)}
              className={inputCls}
            >
              <option value="Todos">Todos los días MD</option>
              {DT_MD_TAGS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'Todas' | DTPriority)}
              className={inputCls}
            >
              <option value="Todas">Cualquier prioridad</option>
              <option value="Alta">Prioridad Alta</option>
              <option value="Normal">Prioridad Normal</option>
              <option value="Seguimiento">Seguimiento</option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyPinnedOrFav((v) => !v)}
              className={`px-2.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                onlyPinnedOrFav
                  ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                  : isDark
                  ? 'border-white/15 text-slate-300'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
              <span>Fijadas / Fav</span>
            </button>

            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className={`px-2.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                showArchived
                  ? 'border-amber-500 bg-amber-500/15 text-amber-400'
                  : isDark
                  ? 'border-white/15 text-slate-300'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{showArchived ? 'Viendo Archivo' : 'Archivo'}</span>
            </button>
          </div>

          {/* Master-Detail Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Master List */}
            <div className="lg:col-span-5 space-y-2.5">
              {filteredEntries.length === 0 ? (
                <div className={`${cardCls} p-8 text-center space-y-2 text-xs text-slate-400`}>
                  <p className="font-semibold text-slate-200">No hay notas para este filtro.</p>
                  <p>Creá una nueva nota técnica o limpiá los filtros activos.</p>
                </div>
              ) : (
                filteredEntries.map((entry, entryIdx) => {
                  const isSelected = entry.id === selectedNote?.id;
                  const doneCount = entry.checklist.filter((c) => c.done).length;
                  const noteAccents = ['#C83246', '#3B7DDD', '#2E8B6D', '#735EC2', '#C96846'];
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedNoteId(entry.id)}
                      style={{ '--neon-accent': noteAccents[entryIdx % noteAccents.length] } as React.CSSProperties}
                      className={`w-full text-left p-4 sp-neon-card cursor-pointer space-y-2 ${
                        isSelected ? 'ring-2 ring-rose-500/80' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-[11px] font-mono text-slate-400 flex flex-wrap items-center gap-1.5">
                          <span className="text-rose-500 font-semibold uppercase">{entry.category}</span>
                          <span>·</span>
                          <span className="tabular-nums">{entry.dateISO}</span>
                          <span>·</span>
                          <span>{entry.mdTag}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {entry.pinned && <Pin className="w-3.5 h-3.5 text-rose-500" />}
                          {entry.favorite && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                        </div>
                      </div>

                      <h3 className="text-sm font-semibold leading-snug">{entry.title}</h3>

                      {entry.body && (
                        <p className="text-xs text-slate-400 leading-relaxed">{entry.body}</p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400 font-mono">
                        <span>
                          {entry.tags.slice(0, 3).join(' ')}
                          {entry.categoryName ? ` · ${entry.categoryName}` : ''}
                        </span>
                        <span className="tabular-nums">
                          {entry.priority}
                          {entry.checklist.length > 0 ? ` · ${doneCount}/${entry.checklist.length} tareas` : ''}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Detail Inspector */}
            <div className="lg:col-span-7">
              {selectedNote ? (
                <div className={`${cardCls} p-5 space-y-4`}>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                        <span className="text-rose-500 font-semibold uppercase">
                          {selectedNote.category}
                        </span>
                        <span>·</span>
                        <span>{selectedNote.mdTag}</span>
                        <span>·</span>
                        <span>Sistema {selectedNote.tacticalSystem}</span>
                        <span>·</span>
                        <span>{selectedNote.visibility}</span>
                        <span>·</span>
                        <span className="tabular-nums">{selectedNote.dateISO}</span>
                      </div>
                      <h2 className="font-display text-lg font-bold leading-snug">
                        {selectedNote.title}
                      </h2>
                      {(selectedNote.categoryName || selectedNote.playerName || selectedNote.rivalName) && (
                        <p className="text-xs text-slate-400">
                          {[
                            selectedNote.categoryName && `División: ${selectedNote.categoryName}`,
                            selectedNote.playerName && `Jugador: ${selectedNote.playerName}`,
                            selectedNote.rivalName && `Rival: ${selectedNote.rivalName}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleNotePin(selectedNote.id)}
                        title="Fijar arriba"
                        className={btnSecondaryCls}
                      >
                        <Pin className={`w-3.5 h-3.5 ${selectedNote.pinned ? 'text-rose-500' : ''}`} />
                        <span>{selectedNote.pinned ? 'Fijada' : 'Fijar'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleNoteFav(selectedNote.id)}
                        title="Marcar favorita"
                        className={btnSecondaryCls}
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            selectedNote.favorite ? 'text-amber-400 fill-amber-400' : ''
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditNoteModal(selectedNote)}
                        className={btnSecondaryCls}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateNote(selectedNote)}
                        className={btnSecondaryCls}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleNoteArchive(selectedNote.id)}
                        className={btnSecondaryCls}
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(selectedNote)}
                        className="px-2.5 py-2 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Body & Conclusion */}
                  <div className="space-y-3 text-xs">
                    <div className={`${subPanelCls} p-4 space-y-1.5`}>
                      <p className="font-mono uppercase text-[10px] tracking-wider text-slate-400">
                        Desarrollo & Observación Técnica
                      </p>
                      <p className="text-sm leading-relaxed whitespace-pre-line">
                        {selectedNote.body || 'Sin descripción ampliada.'}
                      </p>
                    </div>

                    {selectedNote.conclusion && (
                      <div className={`${subPanelCls} p-3.5 space-y-1 border-emerald-500/25`}>
                        <p className="font-mono uppercase text-[10px] tracking-wider text-emerald-400">
                          Conclusión / Consigna Accionable
                        </p>
                        <p className="font-medium leading-relaxed">{selectedNote.conclusion}</p>
                      </div>
                    )}

                    {/* Tags */}
                    {selectedNote.tags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-400">
                        {selectedNote.tags.map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded bg-slate-500/10 border border-slate-500/20"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Interactive Checklist */}
                  {selectedNote.checklist.length > 0 && (
                    <div className={`${subPanelCls} p-4 space-y-2.5 text-xs`}>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold flex items-center gap-1.5">
                          <CheckSquare className="w-3.5 h-3.5 text-rose-500" />
                          <span>Checklist de Ejecución</span>
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {selectedNote.checklist.filter((c) => c.done).length}/{selectedNote.checklist.length} completadas
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {selectedNote.checklist.map((chk) => (
                          <button
                            key={chk.id}
                            type="button"
                            onClick={() => toggleNoteChecklistItem(selectedNote.id, chk.id)}
                            className="w-full text-left flex items-center gap-2.5 py-1 hover:opacity-85 cursor-pointer"
                          >
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                chk.done
                                  ? 'bg-emerald-500 border-emerald-500 text-white'
                                  : 'border-slate-500/40'
                              }`}
                            >
                              {chk.done ? '✓' : ''}
                            </span>
                            <span className={chk.done ? 'line-through text-slate-400' : ''}>
                              {chk.text}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Embedded Tactical Mini Pitch */}
                  {selectedNote.pitchMarkers.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                        Esquema Táctico Adjunto ({selectedNote.tacticalSystem})
                      </p>
                      <MiniTacticalPitch markers={selectedNote.pitchMarkers} heightClass="h-48" />
                    </div>
                  )}

                  {/* Media Attachments */}
                  <MediaAttachmentGallery entityId={`cuaderno_${selectedNote.id}`} />

                  {/* Cross-Module Handoff Bar */}
                  <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">
                      Convertir observación en acción operativa:
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSendNoteToTraining(selectedNote, 'entrenamientos')}
                        className={btnSecondaryCls}
                      >
                        <Send className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Crear Sesión en Entrenamientos</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendNoteToTraining(selectedNote, 'planificaciones')}
                        className={btnSecondaryCls}
                      >
                        <Calendar className="w-3.5 h-3.5 text-sky-400" />
                        <span>Enviar a Planificaciones</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo('tactica')}
                        className={btnSecondaryCls}
                      >
                        <Target className="w-3.5 h-3.5 text-rose-500" />
                        <span>Abrir Pizarra 2D</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`${cardCls} p-10 text-center text-xs text-slate-400`}>
                  Seleccioná una nota de la lista izquierda para inspeccionar su detalle, checklist y esquema táctico.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: SEGUIMIENTO INDIVIDUAL DEL PLANTEL                             */}
      {/* ===================================================================== */}
      {activeTab === 'plantel' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-wrap items-center justify-between gap-3`}>
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={obsSearch}
                  onChange={(e) => setObsSearch(e.target.value)}
                  placeholder="Buscar jugador, puesto, división o foco de mejora..."
                  className={`${inputCls} w-full pl-8`}
                />
              </div>
              <select
                value={obsStatusFilter}
                onChange={(e) => setObsStatusFilter(e.target.value as 'Todos' | PlayerObsStatus)}
                className={inputCls}
              >
                <option value="Todos">Todos los estados</option>
                {OBS_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setObsFormOpen((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Seguimiento</span>
            </button>
          </div>

          {obsFormOpen && (
            <form onSubmit={handleAddObservation} className={`${cardCls} p-4 space-y-3 text-xs`}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Registrar Seguimiento Individual de Jugador</h3>
                <button type="button" onClick={() => setObsFormOpen(false)} className="cursor-pointer">
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  required
                  list="dt-squad-list"
                  value={newObsName}
                  onChange={(e) => setNewObsName(e.target.value)}
                  placeholder="Nombre del deportista..."
                  className={inputCls}
                />
                <datalist id="dt-squad-list">
                  {squadAthletes.map((a) => (
                    <option key={a.id} value={a.title} />
                  ))}
                </datalist>
                <input
                  type="text"
                  value={newObsPos}
                  onChange={(e) => setNewObsPos(e.target.value)}
                  placeholder="Puesto / Rol (ej. Volante 8)"
                  className={inputCls}
                />
                <select
                  value={newObsCat}
                  onChange={(e) => setNewObsCat(e.target.value)}
                  className={inputCls}
                >
                  {activeCategories.length > 0 ? (
                    activeCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option>Primera División</option>
                      <option>Sub-20 / Reserva</option>
                      <option>Sub-18</option>
                    </>
                  )}
                </select>
                <select
                  value={newObsStatus}
                  onChange={(e) => setNewObsStatus(e.target.value as PlayerObsStatus)}
                  className={inputCls}
                >
                  {OBS_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={newObsStrengths}
                  onChange={(e) => setNewObsStrengths(e.target.value)}
                  placeholder="Fortalezas observadas..."
                  className={inputCls}
                />
                <input
                  type="text"
                  value={newObsFocus}
                  onChange={(e) => setNewObsFocus(e.target.value)}
                  placeholder="Foco de mejora / corrección..."
                  className={inputCls}
                />
                <input
                  type="text"
                  value={newObsTalk}
                  onChange={(e) => setNewObsTalk(e.target.value)}
                  placeholder="Tema próxima charla individual..."
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                >
                  Guardar Seguimiento
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredObservations.map((obs) => (
              <div key={obs.id} className={`${cardCls} p-4 space-y-3 text-xs flex flex-col justify-between`}>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-mono text-slate-400">
                        {obs.categoryName} · {obs.position}
                      </p>
                      <h3 className="text-sm font-bold font-display mt-0.5">{obs.playerName}</h3>
                    </div>
                    <select
                      value={obs.status}
                      onChange={(e) => {
                        const nextStatus = e.target.value as PlayerObsStatus;
                        setStore((prev) => ({
                          ...prev,
                          playerObservations: prev.playerObservations.map((o) =>
                            o.id === obs.id ? { ...o, status: nextStatus } : o
                          ),
                        }));
                      }}
                      className={`${inputCls} py-1 px-2 text-[11px] font-semibold`}
                    >
                      {OBS_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Interactive 3-axis score steppers */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: 'readinessScore' as const, label: 'Estado Físico' },
                      { key: 'tacticalScore' as const, label: 'Lectura Tác.' },
                      { key: 'attitudeScore' as const, label: 'Actitud' },
                    ].map((axis) => (
                      <div key={axis.key} className={`${subPanelCls} p-2 text-center space-y-1`}>
                        <p className="text-[10px] text-slate-400">{axis.label}</p>
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustObsScore(obs.id, axis.key, -1)}
                            className="w-5 h-5 rounded border border-slate-500/30 hover:border-white/40 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-mono font-bold text-sm tabular-nums text-rose-500">
                            {obs[axis.key]}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustObsScore(obs.id, axis.key, 1)}
                            className="w-5 h-5 rounded border border-slate-500/30 hover:border-white/40 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 leading-relaxed">
                    <div>
                      <span className="font-semibold text-emerald-400">Fortalezas: </span>
                      <span className="text-slate-300">{obs.strengths}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-amber-400">Foco de mejora: </span>
                      <span className="text-slate-300">{obs.improvementFocus}</span>
                    </div>
                    <div className={`${subPanelCls} p-2.5`}>
                      <span className="text-[10px] font-mono uppercase text-slate-400 block">
                        Próxima Charla Individual ({obs.targetDateISO})
                      </span>
                      <p className="font-medium mt-0.5">{obs.nextTalkTopic}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('bitacora');
                      openNewNoteModal({
                        title: `Feedback individual: ${obs.playerName}`,
                        category: 'Observación Individual',
                        playerName: obs.playerName,
                        body: `Fortalezas: ${obs.strengths}\nFoco de mejora: ${obs.improvementFocus}`,
                        conclusion: `Próxima charla: ${obs.nextTalkTopic}`,
                        tags: ['#Seguimiento', '#Individual'],
                      });
                    }}
                    className={btnSecondaryCls}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-rose-500" />
                    <span>Crear Nota</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      requestDoubleConfirm({
                        title: 'Quitar seguimiento individual',
                        description: `Se eliminará la ficha de seguimiento de ${obs.playerName}.`,
                        confirmLabel: 'Eliminar',
                        onConfirm: () =>
                          setStore((prev) => ({
                            ...prev,
                            playerObservations: prev.playerObservations.filter((o) => o.id !== obs.id),
                          })),
                      })
                    }
                    className="p-2 rounded-lg text-slate-400 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: EVALUACIÓN POST-PARTIDO & SESIONES                             */}
      {/* ===================================================================== */}
      {activeTab === 'postpartido' && (
        <div className="space-y-4">
          <div className={`${cardCls} p-4 flex flex-wrap items-center justify-between gap-3`}>
            <div>
              <h2 className="text-sm font-bold font-display">Debriefing Táctico Post-Partido & Sesiones Clave</h2>
              <p className="text-xs text-slate-400">
                Matriz estructurada de 3 columnas: qué consolidar, qué corregir y cómo impacta en el próximo microciclo.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReviewFormOpen((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva Evaluación</span>
            </button>
          </div>

          {reviewFormOpen && (
            <form onSubmit={handleAddMatchReview} className={`${cardCls} p-4 space-y-3 text-xs`}>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  required
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Título (ej. Fecha 15 vs Norte Unido)"
                  className={`${inputCls} sm:col-span-2`}
                />
                <input
                  type="text"
                  value={revRival}
                  onChange={(e) => setRevRival(e.target.value)}
                  placeholder="Rival"
                  className={inputCls}
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={revScore}
                    onChange={(e) => setRevScore(e.target.value)}
                    placeholder="Resultado (2-0)"
                    className={`${inputCls} w-1/2`}
                  />
                  <select
                    value={revSystem}
                    onChange={(e) => setRevSystem(e.target.value)}
                    className={`${inputCls} w-1/2`}
                  >
                    {DT_TACTICAL_SYSTEMS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <textarea
                  rows={3}
                  value={revWorked}
                  onChange={(e) => setRevWorked(e.target.value)}
                  placeholder="Qué funcionó (A sostener)..."
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  value={revCorrect}
                  onChange={(e) => setRevCorrect(e.target.value)}
                  placeholder="Qué falló / A corregir..."
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  value={revAdjust}
                  onChange={(e) => setRevAdjust(e.target.value)}
                  placeholder="Ajuste concreto en próximo microciclo..."
                  className={inputCls}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={revTakeaway}
                  onChange={(e) => setRevTakeaway(e.target.value)}
                  placeholder="Resumen métrico / KPI clave (ej. 58% posesión · 0.65 xGA)"
                  className={`${inputCls} flex-1 min-w-[240px]`}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                >
                  Guardar Debriefing
                </button>
              </div>
            </form>
          )}

          <div className="space-y-4">
            {store.matchReviews.map((rev) => (
              <div key={rev.id} className={`${cardCls} p-5 space-y-4 text-xs`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                      <span className="text-rose-500 font-semibold">{rev.scoreline}</span>
                      <span>·</span>
                      <span>Sistema {rev.systemUsed}</span>
                      <span>·</span>
                      <span>{rev.categoryName}</span>
                      <span>·</span>
                      <span className="tabular-nums">{rev.dateISO}</span>
                    </div>
                    <h3 className="text-base font-bold font-display mt-0.5">{rev.title}</h3>
                    <p className="text-slate-400 mt-0.5">{rev.keyTakeaway}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigateWithContext({
                          targetModuleId: 'planificaciones',
                          categoryId: activeCategories[0]?.id,
                          action: 'create_plan',
                          workoutPrefillFromSession: {
                            sessionId: rev.id,
                            title: `Ajuste Post-Partido: ${rev.title}`,
                            dateISO: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
                            timeRange: '17:00 - 18:30',
                            venue: 'Cancha Principal',
                            objective: rev.nextMicrocycleAdjustment,
                            categoryId: activeCategories[0]?.id || '',
                          },
                        })
                      }
                      className={btnSecondaryCls}
                    >
                      <Send className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Planificar Ajuste</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        requestDoubleConfirm({
                          title: 'Eliminar evaluación post-partido',
                          description: `Se eliminará el análisis de "${rev.title}".`,
                          confirmLabel: 'Eliminar',
                          onConfirm: () =>
                            setStore((prev) => ({
                              ...prev,
                              matchReviews: prev.matchReviews.filter((r) => r.id !== rev.id),
                            })),
                        })
                      }
                      className="p-2 rounded-lg border border-red-500/25 text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* 3-Column Reflection */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className={`${subPanelCls} p-3.5 space-y-1.5 border-emerald-500/25`}>
                    <p className="font-mono uppercase text-[10px] tracking-wider text-emerald-400">
                      Lo que Funcionó (Consolidar)
                    </p>
                    <p className="leading-relaxed">{rev.workedWell}</p>
                  </div>
                  <div className={`${subPanelCls} p-3.5 space-y-1.5 border-amber-500/25`}>
                    <p className="font-mono uppercase text-[10px] tracking-wider text-amber-400">
                      A Corregir (Desajustes)
                    </p>
                    <p className="leading-relaxed">{rev.toCorrect}</p>
                  </div>
                  <div className={`${subPanelCls} p-3.5 space-y-1.5 border-rose-500/30`}>
                    <p className="font-mono uppercase text-[10px] tracking-wider text-rose-500">
                      Ajuste Próximo Microciclo
                    </p>
                    <p className="leading-relaxed font-medium">{rev.nextMicrocycleAdjustment}</p>
                  </div>
                </div>

                {/* Phase Ratings */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Fase Ofensiva', val: rev.phaseRatings.offensive },
                    { label: 'Trans. Defensiva', val: rev.phaseRatings.defTransition },
                    { label: 'Fase Defensiva', val: rev.phaseRatings.defensive },
                    { label: 'Balón Parado ABP', val: rev.phaseRatings.setPieces },
                  ].map((r) => (
                    <div key={r.label} className={`${subPanelCls} px-3 py-2 flex items-center justify-between`}>
                      <span className="text-slate-400">{r.label}</span>
                      <span className="font-mono font-bold tabular-nums text-sm">{r.val}/10</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: ACUERDOS & TAREAS DEL CUERPO TÉCNICO                           */}
      {/* ===================================================================== */}
      {activeTab === 'tareas' && (
        <div className="space-y-4">
          <form onSubmit={handleAddTask} className={`${cardCls} p-4 space-y-3 text-xs`}>
            <h3 className="text-sm font-bold font-display">Nuevo Acuerdo / Pendiente del Cuerpo Técnico</h3>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Acción concreta (ej. Preparar compacto de clips de pelota parada rival)..."
                className={`${inputCls} sm:col-span-5`}
              />
              <select
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
                className={`${inputCls} sm:col-span-3`}
              >
                {ASSIGNEE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <select
                value={taskMd}
                onChange={(e) => setTaskMd(e.target.value as DTMatchDayTag)}
                className={`${inputCls} sm:col-span-2`}
              >
                {DT_MD_TAGS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer whitespace-nowrap"
              >
                Asignar
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['Pendiente', 'En Curso', 'Resuelto'] as DTTaskStatus[]).map((status) => {
              const items = store.tasks.filter((t) => t.status === status);
              return (
                <div key={status} className={`${cardCls} p-4 space-y-3 text-xs`}>
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2">
                    <span className="font-bold font-display text-sm">{status}</span>
                    <span className="font-mono text-slate-400 tabular-nums">{items.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {items.length === 0 ? (
                      <p className="text-slate-400 py-4 text-center">Sin tareas en esta columna.</p>
                    ) : (
                      items.map((t) => (
                        <div key={t.id} className={`${subPanelCls} p-3 space-y-2`}>
                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                            <span className="text-rose-500 font-semibold">{t.assigneeRole}</span>
                            <span>
                              {t.mdTag} · {t.dueDateISO}
                            </span>
                          </div>
                          <p className="font-medium leading-snug">{t.title}</p>
                          {t.linkedNoteTitle && (
                            <p className="text-[11px] text-slate-400">
                              Nota: {t.linkedNoteTitle}
                            </p>
                          )}
                          <div className="flex items-center justify-between pt-1">
                            <button
                              type="button"
                              onClick={() => cycleTaskStatus(t.id)}
                              className="px-2.5 py-1 rounded border border-slate-500/30 hover:border-rose-500 text-[11px] font-semibold cursor-pointer"
                            >
                              Avanzar estado
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setStore((prev) => ({
                                  ...prev,
                                  tasks: prev.tasks.filter((x) => x.id !== t.id),
                                }))
                              }
                              className="text-slate-400 hover:text-red-400 cursor-pointer p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: PIZARRA RÁPIDA & ARCHIVO MULTIMEDIA                            */}
      {/* ===================================================================== */}
      {activeTab === 'pizarra' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`${cardCls} lg:col-span-8 p-5 space-y-4 text-xs`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold font-display">Bocetador Táctico Rápido de Notas</h3>
                <p className="text-slate-400">
                  Colocá fichas en el campo y guardá el esquema directamente como nota en tu Cuaderno DT.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['4-3-3', '4-2-3-1', '3-5-2'] as const).map((sys) => (
                  <button
                    key={sys}
                    type="button"
                    onClick={() => setBoardMarkers(buildPitchPreset(sys))}
                    className={btnSecondaryCls}
                  >
                    <span>Preset {sys}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setBoardMarkers([])}
                  className={btnSecondaryCls}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Limpiar</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { kind: 'home', label: 'Equipo Propio' },
                  { kind: 'away', label: 'Rival' },
                  { kind: 'ball', label: 'Balón' },
                  { kind: 'zone', label: 'Zona Clave' },
                ] as const
              ).map((tool) => (
                <button
                  key={tool.kind}
                  type="button"
                  onClick={() => {
                    setBoardTool(tool.kind);
                    setBoardLabel(
                      tool.kind === 'home'
                        ? '10'
                        : tool.kind === 'away'
                        ? 'R9'
                        : tool.kind === 'zone'
                        ? 'Zona'
                        : 'Balón'
                    );
                  }}
                  className={`px-3 py-1.5 rounded-xl border font-semibold cursor-pointer ${
                    boardTool === tool.kind
                      ? 'bg-rose-600 border-rose-500 text-white'
                      : isDark
                      ? 'border-white/15 text-slate-300'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  {tool.label}
                </button>
              ))}
              {boardTool !== 'ball' && (
                <input
                  type="text"
                  value={boardLabel}
                  onChange={(e) => setBoardLabel(e.target.value)}
                  placeholder="Etiqueta / Dorsal"
                  className={`${inputCls} w-28`}
                />
              )}
            </div>

            <MiniTacticalPitch
              markers={boardMarkers}
              editable
              activeTool={boardTool}
              customLabel={boardLabel}
              heightClass="h-72 sm:h-80"
              onAddMarker={(x, y) => {
                setBoardMarkers((prev) => [
                  ...prev,
                  {
                    id: `mk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                    x,
                    y,
                    kind: boardTool,
                    label: boardLabel.trim() || (boardTool === 'away' ? 'R' : '10'),
                  },
                ]);
              }}
              onRemoveMarker={(id) =>
                setBoardMarkers((prev) => prev.filter((m) => m.id !== id))
              }
            />

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="text"
                value={boardSketchTitle}
                onChange={(e) => setBoardSketchTitle(e.target.value)}
                placeholder="Título del esquema (ej. Salida 3+2 ante presión de 2 puntas)..."
                className={`${inputCls} flex-1 min-w-[220px]`}
              />
              <button
                type="button"
                onClick={() => {
                  openNewNoteModal({
                    title: boardSketchTitle.trim() || 'Esquema Táctico de Pizarra Rápida',
                    category: 'Táctica',
                    pitchMarkers: boardMarkers,
                    tags: ['#Táctica', '#Pizarra'],
                  });
                  setActiveTab('bitacora');
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer whitespace-nowrap"
              >
                Guardar Boceto en Bitácora
              </button>
            </div>
          </div>

          <div className={`${cardCls} lg:col-span-4 p-5 space-y-3 text-xs`}>
            <h3 className="text-sm font-bold font-display">Accesos Directos Tácticos</h3>
            <p className="text-slate-400">
              Conectá tus anotaciones con las herramientas de campo y análisis del club.
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => navigateTo('tactica')}
                className={`${subPanelCls} w-full p-3 text-left flex items-center justify-between hover:border-rose-500 cursor-pointer`}
              >
                <div>
                  <p className="font-semibold">Pizarra Táctica Completa</p>
                  <p className="text-[11px] text-slate-400">Animación por frames, líneas y jugadas</p>
                </div>
                <ArrowRight className="w-4 h-4 text-rose-500" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('abp_balon_parado')}
                className={`${subPanelCls} w-full p-3 text-left flex items-center justify-between hover:border-rose-500 cursor-pointer`}
              >
                <div>
                  <p className="font-semibold">Laboratorio ABP / Balón Parado</p>
                  <p className="text-[11px] text-slate-400">Córners, faltas laterales y bloqueos</p>
                </div>
                <ArrowRight className="w-4 h-4 text-rose-500" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('videolab')}
                className={`${subPanelCls} w-full p-3 text-left flex items-center justify-between hover:border-rose-500 cursor-pointer`}
              >
                <div>
                  <p className="font-semibold">VideoLab & Cortes</p>
                  <p className="text-[11px] text-slate-400">Etiquetado de clips para charla técnica</p>
                </div>
                <ArrowRight className="w-4 h-4 text-rose-500" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('centro_dt')}
                className={`${subPanelCls} w-full p-3 text-left flex items-center justify-between hover:border-rose-500 cursor-pointer`}
              >
                <div>
                  <p className="font-semibold">Centro Metodológico DT</p>
                  <p className="text-[11px] text-slate-400">Modelo de Juego, currícula y microciclos</p>
                </div>
                <ArrowRight className="w-4 h-4 text-rose-500" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 6: CENTRO TÉCNICO OPERATIVO & AUDITORÍA 100 AX-03                 */}
      {/* ===================================================================== */}
      {activeTab === 'ax03_workbench' && (
        <Stage3CapabilityWorkbench
          showAuditMatrix={true}
          title="Centro Técnico — Capacidades Operativas del Entrenador"
          subtitle="Agenda semanal, seguimiento individual, gestión táctica, observación, edades/niveles, comunicación interna, evaluación de entrenamiento, gestión de partidos, coordinación interdisciplinaria y desarrollo docente."
        />
      )}

      {/* ===================================================================== */}
      {/* MODAL EDITOR DE NOTA TÉCNICA                                          */}
      {/* ===================================================================== */}
      {noteModalOpen && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => setNoteModalOpen(false)}
        >
          <form
            onSubmit={handleSaveNote}
            onClick={(e) => e.stopPropagation()}
            className={`${cardCls} w-full max-w-3xl max-h-[92vh] overflow-y-auto p-5 space-y-4 text-xs shadow-2xl`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h3 className="font-display text-base font-bold">
                {editingNoteId ? 'Editar Nota Técnica' : 'Nueva Nota en Cuaderno del DT'}
              </h3>
              <button type="button" onClick={() => setNoteModalOpen(false)} className="cursor-pointer p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="text-[11px] text-slate-400 block mb-1">Título de la nota *</label>
                <input
                  type="text"
                  required
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Ej. Ajuste presión alta contra salida de 3..."
                  className={`${inputCls} w-full`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Categoría</label>
                <select
                  value={draftCat}
                  onChange={(e) => setDraftCat(e.target.value as DTCategory)}
                  className={`${inputCls} w-full`}
                >
                  {DT_NOTE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Contexto MD</label>
                <select
                  value={draftMdTag}
                  onChange={(e) => setDraftMdTag(e.target.value as DTMatchDayTag)}
                  className={`${inputCls} w-full`}
                >
                  {DT_MD_TAGS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Sistema Base</label>
                <select
                  value={draftSystem}
                  onChange={(e) => setDraftSystem(e.target.value)}
                  className={`${inputCls} w-full`}
                >
                  {DT_TACTICAL_SYSTEMS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Prioridad</label>
                <select
                  value={draftPriority}
                  onChange={(e) => setDraftPriority(e.target.value as DTPriority)}
                  className={`${inputCls} w-full`}
                >
                  <option value="Alta">Alta</option>
                  <option value="Normal">Normal</option>
                  <option value="Seguimiento">Seguimiento</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Visibilidad</label>
                <select
                  value={draftVisibility}
                  onChange={(e) => setDraftVisibility(e.target.value as DTVisibility)}
                  className={`${inputCls} w-full`}
                >
                  <option value="Cuerpo Técnico">Cuerpo Técnico</option>
                  <option value="Privada DT">Privada DT</option>
                  <option value="Institucional">Institucional</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">División / Categoría</label>
                <select
                  value={draftCategoryId}
                  onChange={(e) => setDraftCategoryId(e.target.value)}
                  className={`${inputCls} w-full`}
                >
                  <option value="">General / Todas</option>
                  {activeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Jugador vinculado (opcional)</label>
                <input
                  type="text"
                  list="dt-squad-list-modal"
                  value={draftPlayerName}
                  onChange={(e) => setDraftPlayerName(e.target.value)}
                  placeholder="Nombre del deportista"
                  className={`${inputCls} w-full`}
                />
                <datalist id="dt-squad-list-modal">
                  {squadAthletes.map((a) => (
                    <option key={a.id} value={a.title} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Rival vinculado (opcional)</label>
                <input
                  type="text"
                  value={draftRivalName}
                  onChange={(e) => setDraftRivalName(e.target.value)}
                  placeholder="Ej. Atlético Norte"
                  className={`${inputCls} w-full`}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Desarrollo y Observación de Campo</label>
                <textarea
                  rows={3}
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  placeholder="Detalles tácticos, comportamientos por sector, ajustes de alturas y coberturas..."
                  className={`${inputCls} w-full`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Conclusión / Consigna Clave</label>
                <input
                  type="text"
                  value={draftConclusion}
                  onChange={(e) => setDraftConclusion(e.target.value)}
                  placeholder="¿Qué decisión o ejercicio sale de esta nota?"
                  className={`${inputCls} w-full`}
                />
              </div>
            </div>

            {/* Tags selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] text-slate-400 block">Etiquetas tácticas</label>
              <div className="flex flex-wrap items-center gap-1.5">
                {DT_DEFAULT_TAGS.map((tag) => {
                  const active = draftTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setDraftTags((prev) =>
                          active ? prev.filter((t) => t !== tag) : [...prev, tag]
                        )
                      }
                      className={`px-2 py-1 rounded border font-mono text-[11px] cursor-pointer ${
                        active
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : isDark
                          ? 'border-white/10 text-slate-400'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    placeholder="#OtroTag"
                    className={`${inputCls} w-24 py-1`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = customTagInput.trim();
                      if (!clean) return;
                      const formatted = clean.startsWith('#') ? clean : `#${clean}`;
                      if (!draftTags.includes(formatted)) setDraftTags((prev) => [...prev, formatted]);
                      setCustomTagInput('');
                    }}
                    className="px-2 py-1 rounded border border-slate-500/30 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Checklist editor */}
            <div className={`${subPanelCls} p-3 space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="font-semibold">Checklist de Tareas Vinculadas</span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {draftChecklist.length} ítems
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCheckText}
                  onChange={(e) => setNewCheckText(e.target.value)}
                  placeholder="Agregar ítem de seguimiento..."
                  className={`${inputCls} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newCheckText.trim()) return;
                    setDraftChecklist((prev) => [
                      ...prev,
                      { id: `chk_${Date.now()}`, text: newCheckText.trim(), done: false },
                    ]);
                    setNewCheckText('');
                  }}
                  className={btnSecondaryCls}
                >
                  Agregar
                </button>
              </div>
              {draftChecklist.length > 0 && (
                <div className="space-y-1">
                  {draftChecklist.map((chk) => (
                    <div key={chk.id} className="flex items-center justify-between gap-2 text-xs">
                      <span>· {chk.text}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftChecklist((prev) => prev.filter((c) => c.id !== chk.id))
                        }
                        className="text-slate-400 hover:text-red-400 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Optional Mini Pitch Sketch inside Note */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">Esquema Táctico en Cancha (Opcional)</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['home', 'away', 'ball', 'zone'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setDraftMarkerTool(k);
                        setDraftMarkerLabel(
                          k === 'home' ? '10' : k === 'away' ? 'R9' : k === 'zone' ? 'Zona' : 'Balón'
                        );
                      }}
                      className={`px-2 py-1 rounded border text-[11px] cursor-pointer ${
                        draftMarkerTool === k
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : 'border-slate-500/25 text-slate-400'
                      }`}
                    >
                      {k === 'home' ? 'Propio' : k === 'away' ? 'Rival' : k === 'ball' ? 'Balón' : 'Zona'}
                    </button>
                  ))}
                  {draftMarkerTool !== 'ball' && (
                    <input
                      type="text"
                      value={draftMarkerLabel}
                      onChange={(e) => setDraftMarkerLabel(e.target.value)}
                      className={`${inputCls} w-20 py-1`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setDraftMarkers(buildPitchPreset(draftSystem))}
                    className={btnSecondaryCls}
                  >
                    Cargar {draftSystem}
                  </button>
                  {draftMarkers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDraftMarkers([])}
                      className={btnSecondaryCls}
                    >
                      Vaciar
                    </button>
                  )}
                </div>
              </div>
              <MiniTacticalPitch
                markers={draftMarkers}
                editable
                activeTool={draftMarkerTool}
                customLabel={draftMarkerLabel}
                heightClass="h-44"
                onAddMarker={(x, y) =>
                  setDraftMarkers((prev) => [
                    ...prev,
                    {
                      id: `mk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                      x,
                      y,
                      kind: draftMarkerTool,
                      label: draftMarkerLabel.trim() || '10',
                    },
                  ])
                }
                onRemoveMarker={(id) =>
                  setDraftMarkers((prev) => prev.filter((m) => m.id !== id))
                }
              />
            </div>

            <MediaAttachmentUploader
              attachments={draftMedia}
              onChange={setDraftMedia}
              isDark={isDark}
              label="Adjuntar lámina, foto de pizarra o clip de video"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
              <label className="flex items-center gap-2 cursor-pointer text-slate-400">
                <input
                  type="checkbox"
                  checked={syncToFirestoreOnSave}
                  onChange={(e) => setSyncToFirestoreOnSave(e.target.checked)}
                />
                <span>Sincronizar registro resumido con el historial institucional</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNoteModalOpen(false)}
                  className={btnSecondaryCls}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 transition-colors text-white font-semibold cursor-pointer"
                >
                  {editingNoteId ? 'Guardar Cambios' : 'Guardar Nota'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
