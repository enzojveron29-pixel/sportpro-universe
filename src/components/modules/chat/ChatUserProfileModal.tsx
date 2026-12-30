import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Camera,
  Check,
  LogOut,
  Moon,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import {
  ChatAvailability,
  ChatUserPrefs,
  UserProfile,
} from '../../../types/sportpro';
import { uploadChatFileWithProgress } from '../../../lib/chatService';
import { ChatAvatar } from './ChatAvatar';

interface ChatUserProfileModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  effectiveRole: string;
  institutionId: string;
  institutionName: string;
  prefs: ChatUserPrefs;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSaveProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'username' | 'phone' | 'avatarUrl'>>) => Promise<void>;
  onUpdatePrefs: (patch: Partial<ChatUserPrefs>) => void;
  onLogout: () => Promise<void>;
}

const AVAILABILITY_OPTIONS: Array<{ value: ChatAvailability; desc: string; dot: string }> = [
  { value: 'Disponible', desc: 'Listo para mensajes y llamadas', dot: 'bg-emerald-500' },
  { value: 'En entrenamiento', desc: 'En campo o sesión activa', dot: 'bg-amber-500' },
  { value: 'Ocupado', desc: 'En reunión o consultorio', dot: 'bg-rose-500' },
  { value: 'Solo urgencias', desc: 'Recibir solo alertas críticas', dot: 'bg-purple-500' },
];

export const ChatUserProfileModal: React.FC<ChatUserProfileModalProps> = ({
  open,
  onClose,
  user,
  effectiveRole,
  institutionId,
  institutionName,
  prefs,
  theme,
  onToggleTheme,
  onSaveProfile,
  onUpdatePrefs,
  onLogout,
}) => {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setDisplayName(user.displayName);
    setUsername(user.username ?? '');
    setPhone(user.phone ?? '');
    setAvatarUrl(user.avatarUrl ?? '');
  }, [open, user.displayName, user.username, user.phone, user.avatarUrl]);

  if (!open) return null;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploadPct(5);
    try {
      const ctrl = uploadChatFileWithProgress(institutionId, 'avatars', file, setUploadPct);
      const uploaded = await ctrl.promise;
      setAvatarUrl(uploaded.url);
      await onSaveProfile({ avatarUrl: uploaded.url });
      setFeedback('Foto de perfil actualizada.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo subir la foto.');
    } finally {
      setUploadPct(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setErrorMsg('El nombre no puede estar vacío.');
      return;
    }
    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,30}$/.test(cleanUsername)) {
      setErrorMsg('El usuario debe tener entre 3 y 30 caracteres: letras, números, punto, guion o guion bajo.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSaveProfile({
        displayName: displayName.trim(),
        username: cleanUsername,
        phone: phone.trim(),
        avatarUrl,
      });
      setFeedback('Perfil institucional actualizado.');
      window.setTimeout(() => setFeedback(null), 2500);
    } catch {
      setErrorMsg('Error al guardar cambios.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 bg-emerald-700 dark:bg-slate-950 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">Perfil y Opciones de Chat</h3>
            <p className="text-xs text-emerald-100/80 dark:text-slate-400">{institutionName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-sm">
          {/* Avatar & Institutional Role Header */}
          <div className="flex items-center gap-4">
            <div className="relative">
              <ChatAvatar
                name={displayName || user.displayName}
                avatarUrl={avatarUrl || user.avatarUrl}
                size="xl"
                online
                availability={prefs.availability}
                showOnlineDot
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Cambiar foto de perfil"
                className="absolute bottom-0 right-0 p-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {user.displayName}
              </p>
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                <Shield className="w-3.5 h-3.5" /> {effectiveRole}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {user.email} · {user.officialId}
              </p>
              {uploadPct !== null && (
                <p className="text-[11px] text-emerald-600 mt-1">Subiendo foto: {uploadPct}%</p>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}
          {feedback && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
              <Check className="w-4 h-4" /> {feedback}
            </div>
          )}

          {/* Availability */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
              Estado de disponibilidad
            </p>
            <div className="grid grid-cols-2 gap-2">
              {AVAILABILITY_OPTIONS.map((opt) => {
                const selected = prefs.availability === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdatePrefs({ availability: opt.value })}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${opt.dot}`} />
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {opt.value}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editable personal info */}
          <form onSubmit={handleSaveInfo} className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Información personal permitida
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Nombre de usuario para iniciar sesión
                </label>
                <input
                  type="text"
                  value={username}
                  minLength={3}
                  maxLength={30}
                  autoComplete="username"
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ''))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
                />
                <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">También podés ingresar con tu correo o DNI.</p>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Nombre y apellido
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Teléfono de contacto
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Guardando...' : 'Guardar datos'}
              </button>
            </div>
          </form>

          {/* Notifications & Appearance */}
          <div className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5" /> Notificaciones y apariencia
            </p>

            {[
              { key: 'notifSound', label: 'Sonido al recibir nuevos mensajes' },
              { key: 'notifDesktop', label: 'Alertas emergentes del navegador' },
              { key: 'notifDirectOnly', label: 'Solo notificar chats individuales (1:1)' },
              { key: 'notifMentionsOnly', label: 'Solo notificar @menciones o respuestas' },
            ].map((item) => {
              const checked = Boolean(prefs[item.key as keyof ChatUserPrefs]);
              return (
                <label
                  key={item.key}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 cursor-pointer"
                >
                  <span className="text-xs text-slate-700 dark:text-slate-200">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      onUpdatePrefs({ [item.key]: e.target.checked } as Partial<ChatUserPrefs>)
                    }
                    className="w-4 h-4 accent-emerald-600"
                  />
                </label>
              );
            })}

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <span className="text-xs text-slate-700 dark:text-slate-200">
                Tema visual del chat e institución
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center gap-1.5 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400" /> Cambiar a Claro
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-indigo-500" /> Cambiar a Oscuro
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Logout */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">Sesión sincronizada en tiempo real</span>
            <button
              type="button"
              onClick={async () => {
                onClose();
                await onLogout();
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
