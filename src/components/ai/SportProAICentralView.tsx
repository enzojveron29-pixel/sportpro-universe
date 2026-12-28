import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Building2,
  Check,
  Copy,
  Gauge,
  Globe,
  LogOut,
  Maximize2,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  RefreshCw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { auth, getAuthBearerToken } from '../../lib/firebase';
import { collectInstitutionalContextSnapshot } from '../../lib/sportproAI/clientContextCollector';
import { deleteExerciseFromFirestore, syncExerciseToFirestore } from '../../lib/exerciseLibraryUtils';
import type { ExerciseCatalogItem } from '../../lib/planningUtils';
import type {
  AIQueryMode,
  AIStructuredBlock,
  AIUserQuotaSnapshot,
  SportProAIConversation,
  SportProAIMessage,
} from '../../lib/sportproAI/types';
import type {
  AIAdminClientSyncPayload,
  AIAdminMode,
  AIAdminUserCard,
} from '../../lib/sportproAI/adminActionTypes';
import { AICentralBlocksRenderer, SafeRichText } from './AICentralBlocksRenderer';
import { AICentralAdminPanel } from './AICentralAdminPanel';
import { AIActionHistorySection } from './AIActionHistorySection';

interface ConversationListItem {
  id: string;
  title: string;
  institutionId: string;
  institutionName: string;
  mode: AIQueryMode;
  messageCount: number;
  lastMessagePreview: string;
  updatedAtISO: string;
}

interface AIStatusResponse {
  connected: boolean;
  service: string;
  activeProvider: string;
  activeModel: string;
  readOnlyActionsMode: boolean;
  geminiPolicyApproved: boolean;
  geminiPolicyNote: string;
  toolsCount: number;
}

export interface SportProAICentralViewProps {
  mode?: 'full' | 'drawer';
  onClose?: () => void;
  onExpandFull?: () => void;
}

export const SportProAICentralView: React.FC<SportProAICentralViewProps> = ({
  mode = 'full',
  onClose,
  onExpandFull,
}) => {
  const {
    user,
    activeInstitution,
    effectiveRole,
    moduleItems,
    auditLogs,
    navigateTo,
    theme,
    logout,
  } = useSportPro();

  const isDark = theme === 'dark';
  const isSuperadmin = user?.role === 'Superadmin';
  const isDrawer = mode === 'drawer';

  const [activeTab, setActiveTab] = useState<'chat' | 'admin' | 'history'>('chat');
  const [sidebarOpen, setSidebarOpen] = useState(!isDrawer);
  const [status, setStatus] = useState<AIStatusResponse | null>(null);
  const [quota, setQuota] = useState<AIUserQuotaSnapshot | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [scopeMode, setScopeMode] = useState<AIQueryMode>(isSuperadmin ? 'global_superadmin' : 'institution');
  const [canUseAdminMode, setCanUseAdminMode] = useState(false);
  const [aiMode, setAiMode] = useState<AIAdminMode>('assistant');
  const [selectedAdminUser, setSelectedAdminUser] = useState<AIAdminUserCard | null>(null);

  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SportProAIMessage[]>([]);
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamStep, setStreamStep] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [scopeResetNotice, setScopeResetNotice] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const endOfChatRef = useRef<HTMLDivElement | null>(null);
  const prevInstIdRef = useRef<string>(activeInstitution.id);

  // Sync scope reset when active institution changes
  useEffect(() => {
    if (prevInstIdRef.current && prevInstIdRef.current !== activeInstitution.id) {
      prevInstIdRef.current = activeInstitution.id;
      if (scopeMode === 'institution') {
        setScopeResetNotice(
          `Contexto reiniciado automáticamente al cambiar a "${activeInstitution.name}" para aislar los datos.`
        );
        setTimeout(() => setScopeResetNotice(null), 5000);
      }
    }
  }, [activeInstitution.id, activeInstitution.name, scopeMode]);

  useEffect(() => {
    if (!isSuperadmin && scopeMode === 'global_superadmin') {
      setScopeMode('institution');
    }
  }, [isSuperadmin, scopeMode]);

  useEffect(() => {
    endOfChatRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamStep]);

  const fetchWithAuth = useCallback(async (url: string, init?: RequestInit): Promise<Response> => {
    const token = await getAuthBearerToken();
    const baseHeaders = (init?.headers as Record<string, string> | undefined) || {};
    const makeHeaders = (bearer: string | null): Record<string, string> => ({
      ...baseHeaders,
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
    });

    let res = await fetch(url, {
      ...init,
      credentials: 'include',
      headers: makeHeaders(token),
    });

    if (res.status === 401 && auth.currentUser) {
      try {
        const refreshed = await auth.currentUser.getIdToken(true);
        if (refreshed) {
          res = await fetch(url, {
            ...init,
            credentials: 'include',
            headers: makeHeaders(refreshed),
          });
        }
      } catch {
        // Keep original 401 response
      }
    }

    if (res.status === 401) {
      setSessionExpired(true);
    } else if (res.ok) {
      setSessionExpired(false);
    }
    return res;
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/ai-central/status', { credentials: 'include' });
      if (res.ok) setStatus((await res.json()) as AIStatusResponse);
    } catch {
      setStatus(null);
    }
  }, []);

  const loadLimits = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set('mode', isSuperadmin ? scopeMode : 'institution');
      if (scopeMode === 'institution' && activeInstitution.id) {
        params.set('scopeInstitutionId', activeInstitution.id);
      }
      const res = await fetchWithAuth(`/api/ai-central/limits?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as { quota?: AIUserQuotaSnapshot };
        if (data.quota) setQuota(data.quota);
      }
    } catch {
      // ignore offline
    }
  }, [fetchWithAuth, isSuperadmin, scopeMode, activeInstitution.id]);

  const loadConversations = useCallback(async (q = '') => {
    try {
      const url = q.trim()
        ? `/api/ai-central/conversations?q=${encodeURIComponent(q.trim())}`
        : '/api/ai-central/conversations';
      const res = await fetchWithAuth(url);
      if (res.ok) {
        const data = (await res.json()) as { conversations: ConversationListItem[] };
        setConversations(data.conversations || []);
      }
    } catch {
      // ignore offline
    }
  }, [fetchWithAuth]);

  const searchMountedRef = useRef(false);

  const loadCapabilities = useCallback(async () => {
    try {
      const res = await fetchWithAuth('/api/ai-central/admin-actions/capabilities');
      if (res.ok) {
        const data = (await res.json()) as { canUseAdminMode?: boolean };
        const allowed = Boolean(data.canUseAdminMode);
        setCanUseAdminMode(allowed);
        if (!allowed) setAiMode('assistant');
      }
    } catch {
      setCanUseAdminMode(false);
    }
  }, [fetchWithAuth]);

  const applyClientSync = useCallback(async (blocks?: AIStructuredBlock[]) => {
    if (!blocks || blocks.length === 0) return;
    for (const b of blocks) {
      if (b.type === 'admin_action_result' && b.clientSync) {
        const sync = b.clientSync as AIAdminClientSyncPayload;
        try {
          if ((sync.kind === 'exercises_created' || sync.kind === 'exercise_updated') && sync.exercises?.length) {
            for (const ex of sync.exercises) {
              await syncExerciseToFirestore(sync.institutionId, ex as unknown as ExerciseCatalogItem).catch(() => undefined);
            }
            window.dispatchEvent(new CustomEvent('sportpro-ai-exercises-updated', { detail: sync }));
          } else if (sync.kind === 'exercise_deleted' && sync.deletedExerciseId) {
            await deleteExerciseFromFirestore(
              sync.institutionId,
              { id: sync.deletedExerciseId, scope: 'institutional' } as unknown as ExerciseCatalogItem
            ).catch(() => undefined);
            window.dispatchEvent(new CustomEvent('sportpro-ai-exercises-updated', { detail: sync }));
          } else if (sync.kind === 'category_changed') {
            window.dispatchEvent(new CustomEvent('sportpro-ai-categories-updated', { detail: sync }));
          }
        } catch {
          // Non-fatal: server persistence already succeeded and was verified
        }
      }
    }
  }, []);

  useEffect(() => {
    void loadStatus();
    void loadConversations();
    void loadCapabilities();
  }, [loadStatus, loadConversations, loadCapabilities]);

  useEffect(() => {
    if (activeTab === 'chat') {
      void loadLimits();
    }
  }, [loadLimits, activeTab]);

  useEffect(() => {
    if (!searchMountedRef.current) {
      searchMountedRef.current = true;
      return;
    }
    const t = setTimeout(() => {
      void loadConversations(searchQuery);
    }, 260);
    return () => clearTimeout(t);
  }, [searchQuery, loadConversations]);

  const handleSelectConversation = async (id: string) => {
    try {
      const res = await fetchWithAuth(`/api/ai-central/conversations/${encodeURIComponent(id)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { conversation: SportProAIConversation };
      setActiveConvId(data.conversation.id);
      setMessages(data.conversation.messages || []);
      setActiveTab('chat');
      if (isDrawer) setSidebarOpen(false);
    } catch {
      // ignore
    }
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setStreamStep('');
    setActiveConvId(null);
    setMessages([]);
    setActiveTab('chat');
  };

  const handleRenameSubmit = async (id: string) => {
    const title = editingTitle.trim();
    setEditingConvId(null);
    if (!title) return;
    try {
      const res = await fetchWithAuth(`/api/ai-central/conversations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (res.ok) void loadConversations(searchQuery);
    } catch {
      // ignore
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      const res = await fetchWithAuth(`/api/ai-central/conversations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        if (activeConvId === id) handleNewChat();
        void loadConversations(searchQuery);
      }
    } catch {
      // ignore
    }
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setStreamStep('');
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard denied
    }
  };

  const sendMessage = useCallback(
    async (rawText: string, opts?: { regenerate?: boolean; continueFromMessageId?: string }) => {
      const text = rawText.trim();
      if (!text || streaming) return;

      if (!opts?.regenerate) {
        setInput('');
        setMessages((prev) => [
          ...prev,
          {
            id: `usr_${Date.now()}`,
            role: 'user',
            content: text,
            createdAtISO: new Date().toISOString(),
          },
        ]);
      }

      const tempAssistantId = `ast_stream_${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: tempAssistantId,
          role: 'assistant',
          content: '',
          createdAtISO: new Date().toISOString(),
          blocks: [],
        },
      ]);

      setStreaming(true);
      setStreamStep('Recolectando contexto autorizado...');
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const snapshot =
          scopeMode === 'institution' && activeInstitution.id
            ? await collectInstitutionalContextSnapshot({
                activeInstitution,
                moduleItems,
                auditLogsCount: auditLogs.length,
                allowFirestore: true,
              })
            : null;

        const res = await fetchWithAuth('/api/ai-central/stream', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: text,
            conversationId: activeConvId || undefined,
            mode: isSuperadmin ? scopeMode : 'institution',
            scopeInstitutionId: scopeMode === 'institution' ? activeInstitution.id : undefined,
            snapshot,
            regenerate: Boolean(opts?.regenerate),
            continueFromMessageId: opts?.continueFromMessageId,
            aiMode: canUseAdminMode ? aiMode : 'assistant',
            selectedUserId: selectedAdminUser?.id,
          }),
        });

        if (!res.ok || !res.body) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.error || `Error de conexión (HTTP ${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let currentEvent = 'message';
        let accumulatedText = '';
        let accumulatedBlocks: AIStructuredBlock[] = [];

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue;
            if (line.startsWith('event:')) {
              currentEvent = line.slice(6).trim();
              continue;
            }
            if (!line.startsWith('data:')) continue;
            const payloadStr = line.slice(5).trim();
            if (!payloadStr) continue;
            let payload: unknown;
            try {
              payload = JSON.parse(payloadStr);
            } catch {
              continue;
            }

            if (currentEvent === 'status' && payload && typeof payload === 'object') {
              setStreamStep(String((payload as { step?: string }).step || 'Procesando...'));
            } else if (currentEvent === 'tool_start' && payload && typeof payload === 'object') {
              setStreamStep(`Consultando ${String((payload as { toolName?: string }).toolName || 'datos')}...`);
            } else if (currentEvent === 'delta' && typeof payload === 'string') {
              accumulatedText += payload;
              setMessages((prev) =>
                prev.map((m) => (m.id === tempAssistantId ? { ...m, content: accumulatedText } : m))
              );
            } else if (currentEvent === 'blocks' && Array.isArray(payload)) {
              accumulatedBlocks = payload as AIStructuredBlock[];
              setMessages((prev) =>
                prev.map((m) => (m.id === tempAssistantId ? { ...m, blocks: accumulatedBlocks } : m))
              );
            } else if (currentEvent === 'meta' && payload && typeof payload === 'object') {
              const meta = payload as {
                conversationId?: string;
                message?: SportProAIMessage;
                quota?: AIUserQuotaSnapshot;
              };
              if (meta.conversationId) setActiveConvId(meta.conversationId);
              if (meta.quota) setQuota(meta.quota);
              if (meta.message) {
                setMessages((prev) => prev.map((m) => (m.id === tempAssistantId ? meta.message! : m)));
                void applyClientSync(meta.message.blocks);
              }
            } else if (currentEvent === 'error' && payload && typeof payload === 'object') {
              const errMsg = payload as SportProAIMessage & { quota?: AIUserQuotaSnapshot };
              if (errMsg.quota) setQuota(errMsg.quota);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAssistantId
                    ? { ...errMsg, id: errMsg.id || tempAssistantId, role: 'error' }
                    : m
                )
              );
            }
          }
        }
        void loadConversations(searchQuery);
      } catch (err) {
        if ((err as { name?: string }).name === 'AbortError') {
          setMessages((prev) =>
            prev.map((m) => (m.id === tempAssistantId ? { ...m, truncated: true } : m))
          );
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempAssistantId
                ? {
                    ...m,
                    role: 'error',
                    content:
                      err instanceof Error
                        ? `No se pudo completar la consulta: ${err.message}`
                        : 'Error de conexión con SPORTPRO AI CENTRAL.',
                  }
                : m
            )
          );
        }
      } finally {
        setStreaming(false);
        setStreamStep('');
        abortRef.current = null;
      }
    },
    [
      streaming,
      scopeMode,
      activeInstitution,
      moduleItems,
      auditLogs.length,
      activeConvId,
      isSuperadmin,
      canUseAdminMode,
      aiMode,
      selectedAdminUser?.id,
      applyClientSync,
      fetchWithAuth,
      loadConversations,
      searchQuery,
    ]
  );

  const handleConfirmAdminAction = useCallback(
    async (actionId: string, confirmed: boolean) => {
      const res = await fetchWithAuth('/api/ai-central/admin-actions/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionId,
          confirmed,
          mode: isSuperadmin ? scopeMode : 'institution',
          scopeInstitutionId: scopeMode === 'institution' ? activeInstitution.id : undefined,
        }),
      });
      const outcome = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        text?: string;
        blocks?: AIStructuredBlock[];
        error?: string;
      };
      if (outcome.blocks) void applyClientSync(outcome.blocks);
      setMessages((prev) => [
        ...prev,
        {
          id: `adm_conf_${Date.now()}`,
          role: res.ok && outcome.ok !== false ? 'assistant' : 'error',
          content: outcome.text || outcome.error || (confirmed ? 'Acción procesada.' : 'Acción cancelada.'),
          createdAtISO: new Date().toISOString(),
          blocks: outcome.blocks || [],
        },
      ]);
    },
    [fetchWithAuth, isSuperadmin, scopeMode, activeInstitution.id, applyClientSync]
  );

  const handleSubmitAdminForm = useCallback(
    async (actionId: string, values: Record<string, string>) => {
      const res = await fetchWithAuth('/api/ai-central/admin-actions/submit-form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionId,
          values,
          mode: isSuperadmin ? scopeMode : 'institution',
          scopeInstitutionId: scopeMode === 'institution' ? activeInstitution.id : undefined,
        }),
      });
      const outcome = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        text?: string;
        blocks?: AIStructuredBlock[];
        error?: string;
      };
      if (outcome.blocks) void applyClientSync(outcome.blocks);
      setMessages((prev) => [
        ...prev,
        {
          id: `adm_form_${Date.now()}`,
          role: res.ok && outcome.ok !== false ? 'assistant' : 'error',
          content: outcome.text || outcome.error || 'Formulario procesado.',
          createdAtISO: new Date().toISOString(),
          blocks: outcome.blocks || [],
        },
      ]);
    },
    [fetchWithAuth, isSuperadmin, scopeMode, activeInstitution.id, applyClientSync]
  );

  const handleSelectAdminUser = useCallback((u: AIAdminUserCard) => {
    setSelectedAdminUser(u);
    setAiMode('admin');
    setMessages((prev) => [
      ...prev,
      {
        id: `adm_sel_${Date.now()}`,
        role: 'assistant',
        content: `Seleccionaste a **${u.fullName}** (DNI: ${u.dni || 'sin cargar'}, ID: \`${u.officialId}\`). ¿Qué operación querés realizar?`,
        createdAtISO: new Date().toISOString(),
        followUpSuggestions: [
          'Cambiale la fecha de nacimiento',
          'Cambiale el correo electrónico',
          'Cambiale el teléfono',
          u.status === 'Aprobado' ? 'Desactivá este usuario' : 'Activá este usuario',
          'Eliminá este usuario',
        ],
      },
    ]);
  }, []);

  const quickPrompts = useMemo(() => {
    if (canUseAdminMode && aiMode === 'admin') {
      return [
        'Creame 10 ejercicios de fútbol para Sub-15',
        'Creame 5 ejercicios de opción múltiple sobre entrenamiento de fuerza',
        'Ejecutá una auditoría de calidad de la plataforma',
        'Detectá usuarios duplicados',
        'Generame un informe administrativo general',
        'Revisá ejercicios incompletos',
      ];
    }
    if (isSuperadmin && scopeMode === 'global_superadmin') {
      return [
        '¿Cuántas instituciones reales hay registradas y de qué tipo son?',
        '¿Cuántos usuarios hay en total separados por rol?',
        '¿Qué institución tiene más actividad registrada?',
        'Generame un gráfico comparativo de usuarios por rol',
        '¿Cómo funciona el módulo de Planificaciones?',
        'Mostrame el estado general de la plataforma',
      ];
    }
    return [
      'Dame un resumen general de mi institución',
      '¿Cuántos usuarios tiene mi institución por rol?',
      '¿Cuántos deportistas hay por categoría?',
      '¿Cuántos entrenamientos y evaluaciones se registraron?',
      'Generame un gráfico de deportistas por categoría',
      '¿Cómo funciona el módulo de Asistencia QR?',
    ];
  }, [isSuperadmin, scopeMode, canUseAdminMode, aiMode]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const lastUserPrompt = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') return messages[i].content;
    }
    return '';
  }, [messages]);

  return (
    <div
      className={`flex overflow-hidden ${
        isDrawer
          ? 'h-full w-full'
          : `h-[calc(100vh-118px)] min-h-[580px] rounded-2xl border ${
              isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-white'
            }`
      }`}
    >
      {/* Conversation History Sidebar */}
      {sidebarOpen && activeTab === 'chat' && (
        <aside
          className={`flex flex-col shrink-0 border-r ${
            isDrawer ? 'w-60' : 'w-72 hidden md:flex'
          } ${isDark ? 'bg-[#0F141E] border-white/[0.07]' : 'bg-slate-50 border-slate-200'}`}
        >
          <div className="p-3 space-y-2.5">
            <button
              type="button"
              onClick={handleNewChat}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#C83246] hover:bg-[#b02b3d] text-white text-xs font-semibold transition cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              Nueva conversación
            </button>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar en mi historial..."
                className={`w-full pl-8 pr-2.5 py-1.5 rounded-lg border text-xs outline-none ${
                  isDark
                    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-200 placeholder:text-slate-500'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1">
            {conversations.map((c) => {
              const active = c.id === activeConvId;
              return (
                <div
                  key={c.id}
                  className={`group rounded-xl px-2.5 py-2 transition cursor-pointer ${
                    active
                      ? isDark
                        ? 'bg-white/[0.09] text-white'
                        : 'bg-white border border-slate-200 text-slate-900 shadow-xs'
                      : isDark
                      ? 'text-slate-300 hover:bg-white/[0.04]'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                  onClick={() => void handleSelectConversation(c.id)}
                >
                  {editingConvId === c.id ? (
                    <input
                      autoFocus
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={() => void handleRenameSubmit(c.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleRenameSubmit(c.id);
                        if (e.key === 'Escape') setEditingConvId(null);
                      }}
                      className={`w-full px-1.5 py-0.5 rounded text-xs border outline-none ${
                        isDark ? 'bg-[#0B0E14] border-white/[0.2] text-white' : 'bg-white border-slate-300'
                      }`}
                    />
                  ) : (
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate">{c.title}</p>
                        <p className={`text-[10px] truncate mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                          {c.mode === 'global_superadmin' ? 'Global' : c.institutionName} · {c.messageCount} msg
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                        <button
                          type="button"
                          title="Renombrar"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingConvId(c.id);
                            setEditingTitle(c.title);
                          }}
                          className="p-1 rounded hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Eliminar"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteConversation(c.id);
                          }}
                          className="p-1 rounded hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {conversations.length === 0 && (
              <p className={`text-[11px] text-center py-6 px-3 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                Tu historial es privado y exclusivo de tu usuario.
              </p>
            )}
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header
          className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
            isDark ? 'border-white/[0.07] bg-[#121722]' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              title={sidebarOpen ? 'Ocultar historial' : 'Mostrar historial'}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                isDark ? 'border-white/[0.08] text-slate-300 hover:bg-white/[0.06]' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#C83246] to-[#7c1b29] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className={`text-sm font-display font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                SPORTPRO AI CENTRAL
              </h2>
              <p className={`text-[10.5px] font-mono truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {status?.connected
                  ? `${status.activeProvider === 'local_deterministic' ? 'Motor Central Local' : status.activeModel} · ${status.toolsCount} herramientas`
                  : 'Conectando...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Scope switcher (Superadmin can toggle Global vs Active Institution) */}
            {isSuperadmin && (
              <div
                className={`inline-flex rounded-lg p-0.5 border text-[11px] ${
                  isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setScopeMode('global_superadmin')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                    scopeMode === 'global_superadmin'
                      ? 'bg-[#C83246] text-white'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600'
                  }`}
                >
                  <Globe className="w-3 h-3" /> Global
                </button>
                <button
                  type="button"
                  onClick={() => setScopeMode('institution')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                    scopeMode === 'institution'
                      ? 'bg-[#C83246] text-white'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600'
                  }`}
                >
                  <Building2 className="w-3 h-3" /> Inst.
                </button>
              </div>
            )}

            {/* Mode toggle (Assistant vs Administrator — strictly restricted to authorized admins) */}
            {canUseAdminMode && (
              <div
                className={`inline-flex rounded-lg p-0.5 border text-[11px] ${
                  isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-slate-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setAiMode('assistant');
                    setSelectedAdminUser(null);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                    aiMode === 'assistant'
                      ? 'bg-sky-600 text-white'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600'
                  }`}
                >
                  <Bot className="w-3 h-3" /> Asistente
                </button>
                <button
                  type="button"
                  onClick={() => setAiMode('admin')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                    aiMode === 'admin'
                      ? 'bg-amber-600 text-white'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" /> Admin
                </button>
              </div>
            )}

            {canUseAdminMode && !isSuperadmin && !isDrawer && (
              <button
                type="button"
                onClick={() => setActiveTab((t) => (t === 'history' ? 'chat' : 'history'))}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                  activeTab === 'history'
                    ? 'border-[#C83246] bg-[#C83246]/15 text-[#C83246]'
                    : isDark
                    ? 'border-white/[0.1] text-slate-300 hover:bg-white/[0.06]'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {activeTab === 'history' ? 'Volver al chat' : 'Historial IA'}
              </button>
            )}

            {isSuperadmin && !isDrawer && (
              <button
                type="button"
                onClick={() => setActiveTab((t) => (t === 'chat' ? 'admin' : 'chat'))}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                  activeTab === 'admin'
                    ? 'border-[#C83246] bg-[#C83246]/15 text-[#C83246]'
                    : isDark
                    ? 'border-white/[0.1] text-slate-300 hover:bg-white/[0.06]'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
                {activeTab === 'admin' ? 'Volver al chat' : 'Admin IA'}
              </button>
            )}

            {isDrawer && onExpandFull && (
              <button
                type="button"
                onClick={onExpandFull}
                title="Expandir a pantalla completa"
                className={`p-1.5 rounded-lg border transition cursor-pointer ${
                  isDark ? 'border-white/[0.08] text-slate-300 hover:bg-white/[0.06]' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Cerrar"
                className={`p-1.5 rounded-lg border transition cursor-pointer ${
                  isDark ? 'border-white/[0.08] text-slate-300 hover:bg-white/[0.06]' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Live quota & limits bar */}
        {activeTab === 'chat' && quota && (() => {
          const pct = quota.userLimitPerDay > 0
            ? Math.min(100, Math.round((quota.userUsedToday / quota.userLimitPerDay) * 100))
            : 0;
          const barColor =
            pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';
          const textColor =
            pct >= 90 ? 'text-rose-400' : pct >= 70 ? 'text-amber-400' : 'text-emerald-400';
          const engineLabel =
            quota.activeProvider === 'gemini_api'
              ? `Gemini (${quota.activeModel})`
              : quota.activeProvider === 'ollama_local'
              ? `Ollama (${quota.activeModel})`
              : 'Motor Local';

          return (
            <div
              className={`px-4 py-2 border-b flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11px] ${
                isDark
                  ? 'border-white/[0.06] bg-[#0F141E] text-slate-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Gauge className={`w-3.5 h-3.5 shrink-0 ${textColor}`} />
                  <span className="font-medium">Hoy:</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {quota.userUsedToday}/{quota.userLimitPerDay}
                  </span>
                  <div
                    className={`w-16 h-1.5 rounded-full overflow-hidden ${
                      isDark ? 'bg-white/10' : 'bg-slate-200'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className={`font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    (quedan {quota.userRemainingToday})
                  </span>
                </div>
                <span className={isDark ? 'text-slate-600' : 'text-slate-300'}>·</span>
                <span>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Min:</span>{' '}
                  <strong className="font-mono tabular-nums">
                    {quota.userUsedLastMinute}/{quota.userLimitPerMinute}
                  </strong>
                </span>
                <span className={isDark ? 'text-slate-600' : 'text-slate-300'}>·</span>
                <span>
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Inst./h:</span>{' '}
                  <strong className="font-mono tabular-nums">
                    {quota.institutionUsedLastHour}/{quota.institutionLimitPerHour}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`font-mono text-[10.5px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Motor: <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>{engineLabel}</strong>
                </span>
                {isSuperadmin && !isDrawer && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('admin')}
                    className="text-[10.5px] text-[#C83246] hover:underline font-medium cursor-pointer"
                  >
                    Ajustar
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {sessionExpired && (
          <div
            className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${
              isDark
                ? 'bg-rose-500/10 border-rose-500/25 text-rose-200'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>
                Tu sesión venció o necesitás volver a iniciar sesión para usar SPORTPRO AI CENTRAL.
              </span>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#C83246] hover:bg-[#b02b3d] text-white text-[11px] font-semibold transition cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Volver a iniciar sesión
            </button>
          </div>
        )}

        {scopeResetNotice && (
          <div className="px-4 py-2 text-[11px] bg-amber-500/10 border-b border-amber-500/20 text-amber-300">
            {scopeResetNotice}
          </div>
        )}

        {/* Body */}
        {activeTab === 'admin' && isSuperadmin ? (
          <div className="flex-1 overflow-y-auto p-4 lg:p-6">
            <AICentralAdminPanel isDark={isDark} />
          </div>
        ) : activeTab === 'history' && canUseAdminMode ? (
          <div className="flex-1 overflow-y-auto p-4 lg:p-6">
            <AIActionHistorySection isDark={isDark} />
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-5 lg:px-6">
              {messages.length === 0 ? (
                <div className="max-w-3xl mx-auto py-6 sm:py-10 space-y-6">
                  <div className="text-center space-y-2">
                    <div className="w-12 h-12 rounded-2xl mx-auto bg-gradient-to-br from-[#C83246] to-[#7c1b29] flex items-center justify-center shadow-lg">
                      <Bot className="w-6 h-6 text-white" />
                    </div>
                    <h3 className={`text-xl font-display font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      ¿Qué querés analizar en SportPro?
                    </h3>
                    <p className={`text-xs max-w-xl mx-auto ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      Alcance activo:{' '}
                      <strong>
                        {scopeMode === 'global_superadmin' && isSuperadmin
                          ? 'Todas las instituciones (Superadmin Global)'
                          : activeInstitution.name}
                      </strong>{' '}
                      · Rol: {effectiveRole}. Consultas reales, verificables, solo lectura y protegidas para menores.
                    </p>
                  </div>

                  <div className={`grid gap-2.5 ${isDrawer ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
                    {quickPrompts.map((qp) => (
                      <button
                        key={qp}
                        type="button"
                        onClick={() => void sendMessage(qp)}
                        className={`text-left rounded-xl border px-3.5 py-3 text-xs transition cursor-pointer ${
                          isDark
                            ? 'bg-[#121722] border-white/[0.08] text-slate-200 hover:border-[#C83246]/60 hover:bg-[#161B26]'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-[#C83246]/50 hover:bg-white'
                        }`}
                      >
                        {qp}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="max-w-4xl mx-auto space-y-6">
                  {messages.map((m, idx) => {
                    const isUser = m.role === 'user';
                    const isError = m.role === 'error';
                    const isLast = idx === messages.length - 1;

                    return (
                      <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`${
                            isUser
                              ? 'max-w-[85%] sm:max-w-[70%] rounded-2xl rounded-tr-sm px-4 py-2.5 bg-[#C83246] text-white'
                              : 'w-full max-w-full space-y-1.5'
                          }`}
                        >
                          {!isUser && (
                            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
                              <Sparkles className="w-3.5 h-3.5 text-[#C83246]" />
                              <span>SPORTPRO AI CENTRAL</span>
                              {m.latencyMs ? <span className="font-mono">· {m.latencyMs}ms</span> : null}
                            </div>
                          )}

                          <div
                            className={
                              isUser
                                ? 'text-[13.5px] leading-relaxed whitespace-pre-wrap'
                                : isError
                                ? `rounded-2xl border p-4 ${
                                    isDark
                                      ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                                      : 'border-rose-200 bg-rose-50 text-rose-800'
                                  }`
                                : `rounded-2xl border p-4 ${
                                    isDark
                                      ? 'border-white/[0.08] bg-[#121722] text-slate-200'
                                      : 'border-slate-200 bg-slate-50 text-slate-800'
                                  }`
                            }
                          >
                            {isUser ? (
                              m.content
                            ) : m.content ? (
                              <SafeRichText text={m.content} isDark={isDark} />
                            ) : streaming && isLast ? (
                              <p className="text-xs text-slate-400 font-mono animate-pulse">
                                {streamStep || 'Procesando...'}
                              </p>
                            ) : null}

                            {!isUser && m.blocks && m.blocks.length > 0 && (
                              <AICentralBlocksRenderer
                                blocks={m.blocks}
                                isDark={isDark}
                                onNavigate={(modId) => {
                                  navigateTo(modId);
                                  onClose?.();
                                }}
                                onConfirmAdminAction={handleConfirmAdminAction}
                                onSubmitAdminForm={handleSubmitAdminForm}
                                onSelectAdminUser={handleSelectAdminUser}
                                onRunSuggestedPrompt={(p) => void sendMessage(p)}
                              />
                            )}
                          </div>

                          {/* Assistant message actions */}
                          {!isUser && m.content && (!streaming || !isLast) && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => void handleCopy(m.id, m.content)}
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] transition cursor-pointer ${
                                  isDark ? 'text-slate-400 hover:bg-white/[0.06] hover:text-white' : 'text-slate-500 hover:bg-slate-200'
                                }`}
                              >
                                {copiedId === m.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                {copiedId === m.id ? 'Copiado' : 'Copiar'}
                              </button>
                              {isLast && lastUserPrompt && (
                                <button
                                  type="button"
                                  onClick={() => void sendMessage(lastUserPrompt, { regenerate: true })}
                                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] transition cursor-pointer ${
                                    isDark ? 'text-slate-400 hover:bg-white/[0.06] hover:text-white' : 'text-slate-500 hover:bg-slate-200'
                                  }`}
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  {isError ? 'Reintentar' : 'Regenerar'}
                                </button>
                              )}
                              {m.truncated && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void sendMessage(`Continuá la respuesta anterior sobre: ${lastUserPrompt}`, {
                                      continueFromMessageId: m.id,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-sky-400 hover:bg-sky-500/10 cursor-pointer"
                                >
                                  Continuar
                                </button>
                              )}
                            </div>
                          )}

                          {/* Contextual follow-up chips */}
                          {!isUser && isLast && !streaming && m.followUpSuggestions && m.followUpSuggestions.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-2">
                              {m.followUpSuggestions.map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => void sendMessage(s)}
                                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                                    isDark
                                      ? 'border-white/[0.1] bg-white/[0.03] text-slate-300 hover:border-[#C83246]/60'
                                      : 'border-slate-200 bg-white text-slate-700 hover:border-[#C83246]/60'
                                  }`}
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={endOfChatRef} />
                </div>
              )}
            </div>

            {/* Input composer */}
            <form
              onSubmit={handleFormSubmit}
              className={`p-3 lg:px-6 border-t ${
                isDark ? 'border-white/[0.07] bg-[#121722]' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="max-w-4xl mx-auto flex items-end gap-2">
                <textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    scopeMode === 'global_superadmin' && isSuperadmin
                      ? 'Preguntá sobre instituciones, usuarios, actividad, gráficos o módulos...'
                      : `Preguntá sobre ${activeInstitution.name}, deportistas, entrenamientos o guías...`
                  }
                  className={`flex-1 resize-none max-h-32 px-3.5 py-2.5 rounded-xl border text-sm outline-none transition ${
                    isDark
                      ? 'bg-[#0B0E14] border-white/[0.1] text-white placeholder:text-slate-500 focus:border-[#C83246]'
                      : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-[#C83246]'
                  }`}
                />
                {streaming ? (
                  <button
                    type="button"
                    onClick={handleStopStream}
                    title="Detener respuesta"
                    className="p-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold transition cursor-pointer shrink-0"
                  >
                    <Square className="w-4 h-4 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    title="Enviar consulta"
                    className="p-2.5 rounded-xl bg-[#C83246] hover:bg-[#b02b3d] text-white font-semibold transition cursor-pointer disabled:opacity-40 shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className={`max-w-4xl mx-auto text-[10.5px] mt-1.5 text-center ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                {canUseAdminMode && aiMode === 'admin'
                  ? `Modo Administrador activo${selectedAdminUser ? ` · Usuario seleccionado: ${selectedAdminUser.fullName}` : ''} · Confirmación obligatoria en cambios sensibles y eliminaciones · Todo queda auditado.`
                  : 'Modo Asistente (solo lectura verificada) · Cero invención de datos · Protección de menores y privacidad clínica activa.'}
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
