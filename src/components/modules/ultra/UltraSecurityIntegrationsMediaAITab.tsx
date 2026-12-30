import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  CheckCircle2,
  Image as ImageIcon,
  Link2,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ALL_ROLES, SYSTEM_MODULES } from '../../../data/catalog';
import { useSportPro } from '../../../context/SportProContext';
import { useUltraEditor } from '../../../context/UltraEditorContext';
import {
  UltraAIProposal,
  UltraCustomRoleDef,
  UltraIntegrationConfig,
  UltraTemporaryPermission,
} from '../../../types/ultraEditor';
import { SportProRole } from '../../../types/sportpro';
import { uploadSharedMediaFile } from '../../../lib/cloudFiles';

export const UltraSecurityIntegrationsMediaAITab: React.FC = () => {
  const { institutions, activeInstitution, theme, auditLogs, user } = useSportPro();
  const {
    draftBundle,
    updateDraft,
    mediaLibrary,
    addMediaAsset,
    deleteMediaAsset,
    replaceMediaUrlEverywhere,
    runtimeErrors,
    resolveRuntimeError,
    diagnosticReports,
    runDiagnosticsNow,
    runAIEditorCommand,
    applyAIProposalToDraft,
    sendQuickToast,
  } = useUltraEditor();
  const isDark = theme === 'dark';

  const [subTab, setSubTab] = useState<
    'security' | 'integrations' | 'media' | 'diagnostics' | 'ai_assistant'
  >('security');

  // Security states
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleBase, setNewRoleBase] = useState<SportProRole>('Administrador');
  const [tempUserId, setTempUserId] = useState('USR-1020');
  const [tempReason, setTempReason] = useState('Cobertura temporal de evento');
  const [tempHours, setTempHours] = useState(24);
  const [targetSuspendUid, setTargetSuspendUid] = useState('');
  const [targetSuspendReason, setTargetSuspendReason] = useState('Revisión de seguridad administrativa');

  // Integration ping state
  const [testingIntId, setTestingIntId] = useState<string | null>(null);

  // Media replace state
  const [replaceOldUrl, setReplaceOldUrl] = useState('');
  const [replaceNewUrl, setReplaceNewUrl] = useState('');
  const [uploadFolder, setUploadFolder] = useState('Institucional');

  // Diagnostics state
  const [runningDiag, setRunningDiag] = useState(false);

  // AI Command state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiProposal, setAiProposal] = useState<UltraAIProposal | null>(null);

  const cardSurface = isDark
    ? 'bg-[#0E131D] border-white/[0.08] text-slate-100'
    : 'bg-white border-slate-200/90 text-slate-900 shadow-xs';
  const inputCls = isDark
    ? 'bg-[#090C12] border-white/[0.1] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const analyticsData = useMemo(
    () =>
      institutions.map((inst) => ({
        sede: inst.code,
        contactos: draftBundle.contacts.filter(
          (c) => c.institutionIds.includes('*') || c.institutionIds.includes(inst.id)
        ).length,
        botones: draftBundle.buttons.filter(
          (b) => b.institutionIds.includes('*') || b.institutionIds.includes(inst.id)
        ).length,
        modulos: draftBundle.customModules.filter(
          (m) =>
            !m.deleted &&
            (m.institutionIds.includes('*') || m.institutionIds.includes(inst.id))
        ).length,
      })),
    [institutions, draftBundle.contacts, draftBundle.buttons, draftBundle.customModules]
  );

  const addCustomRole = () => {
    if (!newRoleName.trim()) return;
    const roleDef: UltraCustomRoleDef = {
      id: `crole_${Date.now()}`,
      name: newRoleName.trim(),
      baseRole: newRoleBase,
      description: `Rol personalizado basado en ${newRoleBase}`,
      moduleIds: ['dashboard', 'calendario', 'chat'],
      operations: ['read', 'create'],
      institutionIds: [activeInstitution.id],
      active: true,
    };
    updateDraft((prev) => ({
      ...prev,
      customRoles: [roleDef, ...prev.customRoles],
    }));
    setNewRoleName('');
    sendQuickToast(`Rol "${roleDef.name}" agregado al borrador.`);
  };

  const addTemporaryPermission = () => {
    if (!tempUserId.trim()) return;
    const perm: UltraTemporaryPermission = {
      id: `tperm_${Date.now()}`,
      userId: tempUserId.trim(),
      userLabel: tempUserId.trim(),
      institutionId: activeInstitution.id,
      moduleIds: ['torneos_fixture', 'asistencia', 'emergencias'],
      operations: ['read', 'create', 'edit'],
      expiresAtISO: new Date(Date.now() + tempHours * 3600000).toISOString(),
      grantedBy: user?.displayName ?? 'Superadmin',
      reason: tempReason.trim() || 'Permiso temporal',
      active: true,
    };
    updateDraft((prev) => ({
      ...prev,
      temporaryPermissions: [perm, ...prev.temporaryPermissions],
    }));
    sendQuickToast(`Permiso temporal otorgado por ${tempHours}h.`);
  };

  const toggleUserSuspend = () => {
    const uid = targetSuspendUid.trim();
    if (!uid) return;
    updateDraft((prev) => {
      const existing = prev.userSecurityStates[uid];
      const nextSuspended = !existing?.suspended;
      return {
        ...prev,
        userSecurityStates: {
          ...prev.userSecurityStates,
          [uid]: {
            uid,
            suspended: nextSuspended,
            reason: targetSuspendReason.trim(),
            sessionRevokedAfterISO: new Date().toISOString(),
          },
        },
      };
    });
    setTargetSuspendUid('');
    sendQuickToast('Estado de seguridad de usuario actualizado en borrador.');
  };

  const patchIntegration = (id: string, patch: Partial<UltraIntegrationConfig>) => {
    updateDraft((prev) => ({
      ...prev,
      integrations: prev.integrations.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }));
  };

  const testIntegrationServer = async (item: UltraIntegrationConfig) => {
    setTestingIntId(item.id);
    try {
      const res = await fetch('/api/ultra/integration-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: item.key, endpointOrValue: item.endpointOrValue }),
      });
      const data = (await res.json()) as { ok?: boolean; status?: string; message?: string };
      patchIntegration(item.id, {
        lastTestedAtISO: new Date().toISOString(),
        lastStatus: data.ok ? 'ok' : 'warning',
        lastMessage: data.message ?? 'Verificado desde servidor.',
      });
      sendQuickToast(data.message ?? 'Integración verificada.');
    } catch {
      patchIntegration(item.id, {
        lastTestedAtISO: new Date().toISOString(),
        lastStatus: 'warning',
        lastMessage: 'Endpoint no verificable desde red local.',
      });
    } finally {
      setTestingIntId(null);
    }
  };

  // Free 100% client-side image upload + Canvas resize optimization
  const handleLocalImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    try {
      const img = new Image();
      const imageReady = new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      });
      img.src = previewUrl;
      await imageReady;
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('No se pudo preparar la imagen.');
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressedBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('No se pudo convertir la imagen.')), 'image/webp', 0.84);
        });
        const assetFile = new File([compressedBlob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' });
        const url = await uploadSharedMediaFile({ institutionId: activeInstitution.id, route: 'asset', file: assetFile });
        addMediaAsset({
          folder: uploadFolder,
          name: assetFile.name,
          url,
          mimeType: 'image/webp',
          width: targetW,
          height: targetH,
          sizeBytes: compressedBlob.size,
          usedIn: [],
          institutionId: activeInstitution.id,
        });
        sendQuickToast(`Imagen optimizada (${targetW}×${targetH}px) guardada en Biblioteca.`);
    } catch (error) {
      sendQuickToast(error instanceof Error ? error.message : 'No se pudo guardar la imagen en la nube.');
    } finally {
      URL.revokeObjectURL(previewUrl);
    }
    e.target.value = '';
  };

  const handleRunAI = async (promptText?: string) => {
    const q = (promptText ?? aiPrompt).trim();
    if (!q) return;
    setAiLoading(true);
    try {
      const prop = await runAIEditorCommand(q);
      setAiProposal(prop);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center gap-2 ${cardSurface}`}>
        <button
          type="button"
          onClick={() => setSubTab('security')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'security'
              ? 'bg-emerald-600 text-white'
              : isDark
              ? 'bg-white/[0.04] text-slate-300'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Seguridad & Roles Ultra</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('integrations')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'integrations'
              ? 'bg-emerald-600 text-white'
              : isDark
              ? 'bg-white/[0.04] text-slate-300'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Link2 className="w-4 h-4" />
          <span>Integraciones & APIs ({draftBundle.integrations.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('media')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'media'
              ? 'bg-emerald-600 text-white'
              : isDark
              ? 'bg-white/[0.04] text-slate-300'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          <span>Biblioteca Multimedia ({mediaLibrary.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('diagnostics')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'diagnostics'
              ? 'bg-emerald-600 text-white'
              : isDark
              ? 'bg-white/[0.04] text-slate-300'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Diagnóstico, Errores & Analítica</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('ai_assistant')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'ai_assistant'
              ? 'bg-rose-600 text-white'
              : isDark
              ? 'bg-white/[0.04] text-slate-300'
              : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>Asistente IA Editor (100% Gratis)</span>
        </button>
      </div>

      {/* SECURITY ULTRA */}
      {subTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Custom Roles */}
          <div className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
            <h3 className="text-sm font-bold inline-flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-500" />
              <span>Roles Personalizados & Permisos Granulares</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="Nombre del nuevo rol (ej. Prensa Sede)"
                className={`flex-1 min-w-[160px] px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
              <select
                value={newRoleBase}
                onChange={(e) => setNewRoleBase(e.target.value as SportProRole)}
                className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    Base: {r}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addCustomRole}
                className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Crear Rol</span>
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {draftBundle.customRoles.map((cr) => (
                <div
                  key={cr.id}
                  className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                    isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="font-semibold">{cr.name}</p>
                    <p className="text-[11px] text-slate-400">
                      Base: {cr.baseRole} · Operaciones: {cr.operations.join(', ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        customRoles: prev.customRoles.filter((x) => x.id !== cr.id),
                      }))
                    }
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {draftBundle.customRoles.length === 0 && (
                <p className="text-xs text-slate-500">
                  Los 14 roles base de SportPro siguen activos. Puedes crear roles personalizados arriba.
                </p>
              )}
            </div>
          </div>

          {/* Temporary Permissions & Session Revocation */}
          <div className={`rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
            <div>
              <h3 className="text-sm font-bold">Permisos Temporales con Vencimiento</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
                <input
                  type="text"
                  value={tempUserId}
                  onChange={(e) => setTempUserId(e.target.value)}
                  placeholder="ID Usuario"
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={tempHours}
                  onChange={(e) => setTempHours(Number(e.target.value) || 24)}
                  placeholder="Horas"
                  className={`px-3 py-2 rounded-xl border text-xs tabular-nums ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={addTemporaryPermission}
                  className="px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Otorgar Temporal
                </button>
              </div>
              <input
                type="text"
                value={tempReason}
                onChange={(e) => setTempReason(e.target.value)}
                placeholder="Motivo auditable"
                className={`w-full mt-2 px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
              <div className="space-y-1.5 mt-2 max-h-28 overflow-y-auto">
                {draftBundle.temporaryPermissions.map((tp) => (
                  <div key={tp.id} className="text-[11px] flex items-center justify-between text-slate-400">
                    <span>
                      {tp.userId} · Vence {new Date(tp.expiresAtISO).toLocaleString('es-AR')}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          temporaryPermissions: prev.temporaryPermissions.filter((x) => x.id !== tp.id),
                        }))
                      }
                      className="text-rose-400 hover:underline cursor-pointer"
                    >
                      Revocar
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-white/[0.08] pt-3">
              <h3 className="text-sm font-bold">Suspender Cuenta / Cerrar Sesión Remota</h3>
              <div className="flex flex-wrap gap-2 mt-2">
                <input
                  type="text"
                  value={targetSuspendUid}
                  onChange={(e) => setTargetSuspendUid(e.target.value)}
                  placeholder="UID del usuario a suspender/reactivar"
                  className={`flex-1 min-w-[160px] px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={toggleUserSuspend}
                  className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Alternar Suspensión
                </button>
              </div>
              <input
                type="text"
                value={targetSuspendReason}
                onChange={(e) => setTargetSuspendReason(e.target.value)}
                className={`w-full mt-2 px-3 py-2 rounded-xl border text-xs ${inputCls}`}
              />
              <div className="mt-2 space-y-1 text-[11px]">
                {Object.values(draftBundle.userSecurityStates).map((st) => (
                  <p key={st.uid} className={st.suspended ? 'text-rose-400' : 'text-emerald-500'}>
                    • {st.uid}: {st.suspended ? 'SUSPENDIDO' : 'Activo'} ({st.reason})
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INTEGRATIONS */}
      {subTab === 'integrations' && (
        <div className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
          <h3 className="text-sm font-bold">Integraciones Externas & Verificación SSRF-Segura</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {draftBundle.integrations.map((intItem) => (
              <div
                key={intItem.id}
                className={`p-3.5 rounded-xl border space-y-2.5 ${
                  isDark ? 'border-white/[0.07] bg-white/[0.02]' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{intItem.name}</span>
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={intItem.enabled}
                      onChange={(e) => patchIntegration(intItem.id, { enabled: e.target.checked })}
                    />
                    <span>Habilitada</span>
                  </label>
                </div>

                <input
                  type="text"
                  value={intItem.endpointOrValue}
                  onChange={(e) => patchIntegration(intItem.id, { endpointOrValue: e.target.value })}
                  placeholder="URL HTTPS / canal / webhook público..."
                  className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono ${inputCls}`}
                />

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={
                      intItem.lastStatus === 'ok'
                        ? 'text-emerald-500'
                        : intItem.lastStatus === 'warning'
                        ? 'text-amber-400'
                        : 'text-slate-400'
                    }
                  >
                    {intItem.lastMessage || intItem.lastStatus}
                  </span>
                  <button
                    type="button"
                    onClick={() => void testIntegrationServer(intItem)}
                    disabled={testingIntId === intItem.id}
                    className="px-2.5 py-1 rounded-lg border border-sky-500/40 text-sky-400 font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {testingIntId === intItem.id ? 'Probando...' : 'Probar Conexión'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MEDIA LIBRARY */}
      {subTab === 'media' && (
        <div className="space-y-4">
          <div className={`rounded-2xl border p-4 flex flex-wrap items-end justify-between gap-3 ${cardSurface}`}>
            <div className="flex flex-wrap items-end gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Carpeta de destino
                </label>
                <select
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}
                >
                  <option value="Institucional">Institucional</option>
                  <option value="Logos">Logos</option>
                  <option value="Fondos">Fondos</option>
                  <option value="Módulos">Módulos</option>
                </select>
              </div>
              <label className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>Subir y Optimizar Imagen (Canvas WebP)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLocalImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={replaceOldUrl}
                onChange={(e) => setReplaceOldUrl(e.target.value)}
                placeholder="URL anterior"
                className={`w-40 px-2.5 py-1.5 rounded-xl border text-xs ${inputCls}`}
              />
              <input
                type="text"
                value={replaceNewUrl}
                onChange={(e) => setReplaceNewUrl(e.target.value)}
                placeholder="Nueva URL"
                className={`w-40 px-2.5 py-1.5 rounded-xl border text-xs ${inputCls}`}
              />
              <button
                type="button"
                onClick={() => {
                  const n = replaceMediaUrlEverywhere(replaceOldUrl, replaceNewUrl);
                  sendQuickToast(`Reemplazada en ${n} ubicación(es) del borrador.`);
                }}
                className="px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Reemplazar Globalmente
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {mediaLibrary.map((asset) => (
              <div key={asset.id} className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
                <div className="h-36 bg-slate-900/50 flex items-center justify-center overflow-hidden">
                  <img
                    src={asset.url}
                    alt={asset.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold truncate">{asset.name}</span>
                    <button
                      type="button"
                      onClick={() => deleteMediaAsset(asset.id)}
                      className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    {asset.folder} · {asset.width ?? 0}×{asset.height ?? 0}px ·{' '}
                    {Math.round(asset.sizeBytes / 1024)} KB
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        updateDraft((prev) => ({
                          ...prev,
                          globalVisual: { ...prev.globalVisual, logoUrl: asset.url },
                        }));
                        sendQuickToast('Logo global actualizado en borrador.');
                      }}
                      className="px-2 py-1 rounded-lg bg-emerald-600/20 text-emerald-400 text-[11px] font-semibold cursor-pointer"
                    >
                      Usar como Logo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateDraft((prev) => ({
                          ...prev,
                          globalVisual: { ...prev.globalVisual, bannerImageUrl: asset.url },
                        }));
                        sendQuickToast('Fondo/Banner global actualizado en borrador.');
                      }}
                      className="px-2 py-1 rounded-lg bg-sky-600/20 text-sky-400 text-[11px] font-semibold cursor-pointer"
                    >
                      Usar como Banner
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DIAGNOSTICS & ANALYTICS */}
      {subTab === 'diagnostics' && (
        <div className="space-y-4">
          <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardSurface}`}>
            <div>
              <h3 className="text-sm font-bold inline-flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-500" />
                <span>Analítica Multi-Sede & Diagnóstico Integral</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Audita enlaces rotos, WebSockets, Firestore, botones huérfanos, errores de runtime y cobertura por sede.
              </p>
            </div>
            <button
              type="button"
              disabled={runningDiag}
              onClick={async () => {
                setRunningDiag(true);
                try {
                  const rep = await runDiagnosticsNow();
                  sendQuickToast(`Diagnóstico completado: ${rep.overallStatus}`);
                } finally {
                  setRunningDiag(false);
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${runningDiag ? 'animate-spin' : ''}`} />
              <span>{runningDiag ? 'Auditando...' : 'Ejecutar Diagnóstico Completo'}</span>
            </button>
          </div>

          {/* Recharts Multi-Institution Chart */}
          <div className={`rounded-2xl border p-4 ${cardSurface}`}>
            <h4 className="text-xs font-bold mb-3">
              Cobertura Configurable por Institución (Contactos, Botones y Módulos No-Code)
            </h4>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsData}>
                  <XAxis dataKey="sede" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="contactos" name="Contactos" fill="#2E8B6D" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="botones" name="Botones" fill="#3B7DDD" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="modulos" name="Módulos" fill="#C68A32" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
              <h4 className="text-xs font-bold">Último Reporte de Diagnóstico</h4>
              {diagnosticReports[0] ? (
                <div className="space-y-2">
                  {diagnosticReports[0].checks.map((chk) => (
                    <div
                      key={chk.id}
                      className={`p-2.5 rounded-xl border text-xs ${
                        chk.status === 'error'
                          ? 'border-rose-500/40 bg-rose-500/10'
                          : chk.status === 'warning'
                          ? 'border-amber-500/40 bg-amber-500/10'
                          : 'border-emerald-500/30 bg-emerald-500/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold">
                        <span>{chk.area}</span>
                        <span className="uppercase font-mono text-[10px]">{chk.status}</span>
                      </div>
                      <p className="text-[11px] opacity-90 mt-1">{chk.summary}</p>
                      {chk.recommendation && (
                        <p className="text-[10px] opacity-75 mt-1">Sugerencia: {chk.recommendation}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Pulsa &quot;Ejecutar Diagnóstico Completo&quot; para generar el reporte de integridad.
                </p>
              )}
            </div>

            <div className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
              <h4 className="text-xs font-bold">
                Monitor de Errores en Tiempo Real ({runtimeErrors.filter((e) => !e.resolved).length} activos)
              </h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {runtimeErrors.length === 0 ? (
                  <p className="text-xs text-emerald-500 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Sin incidencias de JavaScript, enlaces rotos ni botones vacíos.
                  </p>
                ) : (
                  runtimeErrors.map((err) => (
                    <div
                      key={err.id}
                      className={`p-2.5 rounded-xl border text-xs flex items-start justify-between gap-2 ${
                        err.resolved
                          ? 'opacity-50 border-white/[0.04]'
                          : 'border-rose-500/40 bg-rose-500/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{err.message}</p>
                        <p className="text-[10px] text-slate-400">
                          {err.kind} · {err.source} · {new Date(err.timestampISO).toLocaleTimeString('es-AR')}
                        </p>
                      </div>
                      {!err.resolved && (
                        <button
                          type="button"
                          onClick={() => resolveRuntimeError(err.id)}
                          className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer shrink-0"
                        >
                          Resolver
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-white/[0.08] text-[11px] text-slate-400">
                Últimos eventos auditados del sistema: {auditLogs.length} · Módulos base:{' '}
                {SYSTEM_MODULES.length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FREE AI COMMAND ASSISTANT */}
      {subTab === 'ai_assistant' && (
        <div className={`rounded-2xl border p-4 space-y-4 ${cardSurface}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-rose-500" />
                <span>Asistente Inteligente del Editor Ultra (Motor Local Gratuito)</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Analiza tu instrucción, construye una vista previa antes/después y espera tu confirmación explícita. Nunca modifica ni publica sin tu aprobación.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              'Cambiar color primario a azul',
              'Revisar enlaces rotos y duplicados',
              'Crear módulo de Torneos Juveniles',
              'Cambiar título de encabezado a "Club Central 2026"',
              'Ocultar módulo Tienda Oficial',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setAiPrompt(sample);
                  void handleRunAI(sample);
                }}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] cursor-pointer ${
                  isDark
                    ? 'border-white/[0.08] bg-white/[0.03] hover:border-rose-500/40'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                }`}
              >
                {sample}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleRunAI();
              }}
              placeholder='Ej: "Cambiar color primario a azul" o "Cambiar teléfono de emergencias a 911"'
              className={`flex-1 min-w-[240px] px-3.5 py-2.5 rounded-xl border text-xs ${inputCls}`}
            />
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void handleRunAI()}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              {aiLoading ? 'Analizando...' : 'Generar Propuesta'}
            </button>
          </div>

          {aiProposal && (
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                aiProposal.riskLevel === 'high'
                  ? 'border-amber-500/50 bg-amber-500/10'
                  : 'border-emerald-500/40 bg-emerald-500/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold">{aiProposal.summary}</p>
                <span className="font-mono text-[10px] uppercase">
                  Riesgo: {aiProposal.riskLevel}
                </span>
              </div>
              <div className="text-xs space-y-1">
                <p className="text-slate-400">Antes: {aiProposal.beforeSummary}</p>
                <p className="text-emerald-400 font-medium">Después: {aiProposal.afterSummary}</p>
              </div>
              {aiProposal.operations.length > 0 && (
                <ul className="space-y-1 text-xs">
                  {aiProposal.operations.map((op, i) => (
                    <li key={i}>• {op.description}</li>
                  ))}
                </ul>
              )}
              {aiProposal.warnings.map((w, i) => (
                <p key={i} className="text-xs text-amber-300">
                  ⚠ {w}
                </p>
              ))}
              {aiProposal.operations.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      applyAIProposalToDraft(aiProposal);
                      setAiProposal(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Aprobar y Aplicar al Borrador
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiProposal(null)}
                    className="px-3.5 py-2 rounded-xl border border-white/15 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Descartar Propuesta
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
