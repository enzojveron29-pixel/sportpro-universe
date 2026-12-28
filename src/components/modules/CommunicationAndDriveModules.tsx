import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  FileText,
  HardDrive,
  PenTool,
  Printer,
  QrCode,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { MediaAttachment, saveEntityMedia } from '../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../MediaAttachmentUploader';
import { ChatInstitucionalModule } from './ChatInstitucionalModule';
import { CrimsonSectionBanner } from './shared/NeonArenaCard';
import { Stage12CapabilityWorkbench } from './shared/Stage12CapabilityWorkbench';
import { HelpInfoButton } from '../help/HelpInfoButton';

interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export const CommunicationAndDriveModules: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const {
    activeInstitution,
    driveConnected,
    driveAccessToken,
    connectGoogleDrive,
    disconnectGoogleDrive,
    openSmartQR,
    setSignaturePadOpen,
    lastSignatureDataUrl,
    theme,
  } = useSportPro();

  const isDark = theme === 'dark';
  const cardSurface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'rounded-xl border border-slate-200/80 bg-white text-slate-900 shadow-[var(--sp-card-shadow)]';
  const modalCard = isDark
    ? 'rounded-2xl bg-[#121722] border border-white/[0.10] text-slate-100 shadow-2xl'
    : 'rounded-2xl bg-white border border-slate-200 text-slate-900 shadow-2xl';

  // Drive state
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [newFileTitle, setNewFileTitle] = useState('Informe_Rendimiento_SportPro.txt');
  const [newFileBody, setNewFileBody] = useState('Resumen operativo generado desde SPORTPRO UNIVERSE.');
  const [driveMedia, setDriveMedia] = useState<MediaAttachment[]>([]);
  const [pendingDeleteFile, setPendingDeleteFile] = useState<DriveFileItem | null>(null);

  // QR Hub state
  const [qrType, setQrType] = useState<'athlete' | 'machine' | 'attendance' | 'public_card'>('athlete');
  const [qrCodeVal, setQrCodeVal] = useState('');
  const [qrTitle, setQrTitle] = useState('');

  // Document template state
  const [docTemplate, setDocTemplate] = useState<'deslinde' | 'autorizacion' | 'certificado' | 'nota'>('deslinde');

  const fetchDriveFiles = async () => {
    if (!driveAccessToken) return;
    setDriveLoading(true);
    setDriveError(null);
    try {
      const res = await fetch(
        'https://www.googleapis.com/drive/v3/files?pageSize=15&fields=files(id,name,mimeType,modifiedTime,webViewLink)',
        { headers: { Authorization: `Bearer ${driveAccessToken}` } }
      );
      if (!res.ok) throw new Error('No se pudo listar archivos de Google Drive.');
      const data = await res.json();
      setDriveFiles(data.files || []);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Error al conectar con Google Drive.');
    } finally {
      setDriveLoading(false);
    }
  };

  useEffect(() => {
    if (moduleId === 'mi_google_drive' && driveConnected && driveAccessToken) {
      void fetchDriveFiles();
    }
  }, [moduleId, driveConnected, driveAccessToken]);

  const handleUploadDriveFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driveAccessToken || !newFileTitle.trim()) return;
    setDriveLoading(true);
    setDriveError(null);
    try {
      const metadata = { name: newFileTitle.trim(), mimeType: 'text/plain' };
      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', new Blob([newFileBody], { type: 'text/plain' }));
      const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { Authorization: `Bearer ${driveAccessToken}` },
        body: form,
      });
      if (!res.ok) throw new Error('No se pudo crear el archivo en Google Drive.');
      const createdJson = (await res.json()) as { id?: string };
      if (createdJson?.id && driveMedia.length > 0) {
        saveEntityMedia(createdJson.id, driveMedia);
      }
      setDriveMedia([]);
      await fetchDriveFiles();
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Error al subir a Google Drive.');
    } finally {
      setDriveLoading(false);
    }
  };

  const confirmDeleteDriveFile = async () => {
    if (!pendingDeleteFile || !driveAccessToken) return;
    setDriveLoading(true);
    try {
      await fetch(`https://www.googleapis.com/drive/v3/files/${pendingDeleteFile.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${driveAccessToken}` },
      });
      setPendingDeleteFile(null);
      await fetchDriveFiles();
    } catch {
      setDriveError('No se pudo eliminar el archivo de Drive.');
    } finally {
      setDriveLoading(false);
    }
  };

  if (moduleId === 'chat') {
    return <ChatInstitucionalModule />;
  }

  if (moduleId === 'mi_google_drive') {
    return (
      <div className="space-y-5">
        <CrimsonSectionBanner
          title="Mi Google Drive"
          subtitle="Integración Google Workspace · Archivos, reportes y respaldos institucionales"
          icon={<HardDrive className="w-5 h-5" />}
          helpId="mi_google_drive"
          rightSlot={
            driveConnected ? (
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void fetchDriveFiles()}
                    className="px-3 py-1.5 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Actualizar</span>
                  </button>
                  <HelpInfoButton helpId="mi_google_drive.btn_actualizar" label="Actualizar Drive" size="xs" />
                </div>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={disconnectGoogleDrive}
                    className="px-3 py-1.5 rounded-xl border border-white/30 bg-black/35 hover:bg-black/50 text-rose-100 text-xs font-semibold cursor-pointer"
                  >
                    Desconectar
                  </button>
                  <HelpInfoButton helpId="mi_google_drive.btn_desconectar" label="Desconectar Drive" size="xs" />
                </div>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void connectGoogleDrive()}
                  className="px-4 py-2 rounded-xl bg-white text-slate-900 font-semibold text-xs flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <span>Sign in with Google para Conectar Drive</span>
                </button>
                <HelpInfoButton helpId="mi_google_drive.btn_conectar" label="Conectar Google Drive" size="xs" />
              </div>
            )
          }
        />

        {driveError && (
          <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-xs text-red-400">{driveError}</div>
        )}

        {!driveConnected ? (
          <div
            style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
            className={`p-8 text-center space-y-3 ${cardSurface}`}
          >
            <HardDrive className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="text-base font-semibold">Conecta tu cuenta de Google Drive</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Explora archivos, sube reportes deportivos y vincula carpetas directamente a tu institución con autorización OAuth por usuario.
            </p>
            <button
              type="button"
              onClick={() => void connectGoogleDrive()}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs cursor-pointer"
            >
              Conectar Google Drive Ahora
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div
              style={{ '--neon-accent': '#2E8B6D' } as React.CSSProperties}
              className={`lg:col-span-2 p-5 space-y-3 ${cardSurface}`}
            >
              <h3 className="text-sm font-semibold">Archivos Recientes en Drive</h3>
              {driveLoading && <p className="text-xs text-slate-400">Sincronizando con Drive...</p>}
              <div className="space-y-2 text-xs">
                {driveFiles.map((f) => (
                  <div key={f.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{f.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">{f.mimeType}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {f.webViewLink && (
                          <a href={f.webViewLink} target="_blank" rel="noreferrer" className="text-emerald-500 hover:underline">
                            Abrir
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setPendingDeleteFile(f)}
                          className="p-1.5 text-red-400 hover:bg-red-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <MediaAttachmentGallery entityId={f.id} compact />
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleUploadDriveFile}
              style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
              className={`p-5 space-y-3 text-xs ${cardSurface}`}
            >
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-500" />
                <span>Subir Documento a Drive</span>
              </h3>
              <input
                type="text"
                value={newFileTitle}
                onChange={(e) => setNewFileTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
              <textarea
                rows={4}
                value={newFileBody}
                onChange={(e) => setNewFileBody(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
              <MediaAttachmentUploader
                compact
                isDark={isDark}
                label="Foto, Video o GIF adjunto"
                attachments={driveMedia}
                onChange={setDriveMedia}
              />
              <button type="submit" disabled={driveLoading} className="w-full py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer">
                Guardar en Google Drive
              </button>
            </form>
          </div>
        )}

        {/* Explicit Confirmation Dialog for Drive Deletion */}
        {pendingDeleteFile && (
          <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
            <div className={`w-full max-w-md p-6 space-y-4 text-xs ${modalCard}`}>
              <h4 className="text-base font-display font-bold">¿Eliminar archivo de Google Drive?</h4>
              <p className="text-slate-500">
                Se eliminará permanentemente <strong className="text-slate-900 dark:text-white">{pendingDeleteFile.name}</strong> de tu Google Drive. Esta acción no se puede deshacer.
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setPendingDeleteFile(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">Cancelar</button>
                <button type="button" onClick={() => void confirmDeleteDriveFile()} className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold cursor-pointer">Eliminar Archivo</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (moduleId === 'qr_hub') {
    const qrUrl = `${window.location.origin}/?qr=${encodeURIComponent(qrCodeVal)}`;
    return (
      <div className="space-y-5">
        <CrimsonSectionBanner
          title="Hub QR Inteligente"
          subtitle="Credenciales & Accesos Inteligentes · Emisión e impresión SmartQR"
          icon={<QrCode className="w-5 h-5" />}
          helpId="qr_hub"
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div
            style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}
            className={`p-5 space-y-3 text-xs ${cardSurface}`}
          >
            <label className="block text-slate-400">Tipo de QR</label>
            <select
              value={qrType}
              onChange={(e) => setQrType(e.target.value as typeof qrType)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            >
              <option value="athlete">Carnet de Deportista / Socio</option>
              <option value="machine">Máquina Smart Gym</option>
              <option value="attendance">Tótem de Asistencia</option>
              <option value="public_card">Ficha Pública Institucional</option>
            </select>
            <input
              type="text"
              value={qrCodeVal}
              onChange={(e) => setQrCodeVal(e.target.value.toUpperCase())}
              placeholder="Código QR"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono"
            />
            <input
              type="text"
              value={qrTitle}
              onChange={(e) => setQrTitle(e.target.value)}
              placeholder="Título impreso"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            />
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Credencial</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  openSmartQR({
                    code: qrCodeVal,
                    type: qrType,
                    institutionId: activeInstitution.id,
                    targetId: qrCodeVal,
                    title: qrTitle,
                    subtitle: `${activeInstitution.name} · SmartQR Contextual`,
                    metadata: { Sede: activeInstitution.name, Tipo: qrType, Código: qrCodeVal },
                  })
                }
                className="flex-1 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold cursor-pointer"
              >
                Probar Vista SmartQR
              </button>
            </div>
          </div>

          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white text-slate-950 flex flex-col items-center justify-center space-y-3">
            <p className="text-xs font-mono text-slate-500">{activeInstitution.name}</p>
            <QRCodeSVG value={qrUrl} size={180} />
            <p className="text-sm font-bold">{qrTitle}</p>
            <p className="text-xs font-mono text-emerald-700">{qrCodeVal}</p>
          </div>
        </div>

        <Stage12CapabilityWorkbench
          lockedCapabilityCodes={['AX-12-062', 'AX-12-065', 'AX-12-069']}
          showAuditMatrix={false}
          compactMode={true}
          title="Verificación SmartQR de Credenciales, Control Anti-Duplicación y Reválida"
          subtitle="Consulta pública/interna de validez de certificados, revocación y renovación periódica."
        />
      </div>
    );
  }

  // Generador de Documentos & Firma Digital
  return (
    <div className="space-y-5">
      <CrimsonSectionBanner
        title="Generador de Documentos"
        subtitle="Plantillas Oficiales & Firma Digital"
        icon={<FileText className="w-5 h-5" />}
        helpId="documentos_generador"
        rightSlot={
          <div className="flex gap-2">
            <div className="inline-flex items-center gap-1">
              <button type="button" onClick={() => setSignaturePadOpen(true)} className="px-3.5 py-1.5 rounded-xl bg-white text-slate-900 font-semibold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm">
                <PenTool className="w-4 h-4" />
                <span>Firmar Documento</span>
              </button>
              <HelpInfoButton helpId="documentos_generador.btn_firmar" label="Firmar Documento" size="xs" />
            </div>
            <div className="inline-flex items-center gap-1">
              <button type="button" onClick={() => window.print()} className="px-3.5 py-1.5 rounded-xl border border-white/25 bg-black/25 hover:bg-black/40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                <Printer className="w-4 h-4" />
                <span>Imprimir / PDF</span>
              </button>
              <HelpInfoButton helpId="documentos_generador.btn_imprimir" label="Imprimir / PDF" size="xs" />
            </div>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { id: 'deslinde' as const, label: 'Deslinde Médico' },
          { id: 'autorizacion' as const, label: 'Autorización de Viaje / Gira' },
          { id: 'certificado' as const, label: 'Certificado de Asistencia' },
          { id: 'nota' as const, label: 'Nota Oficial de Sede' },
        ].map((t) => (
          <div key={t.id} className="inline-flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setDocTemplate(t.id)}
              className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                docTemplate === t.id
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 font-semibold'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              {t.label}
            </button>
            <HelpInfoButton helpId={`documentos_generador.tpl_${t.id}`} label={t.label} size="xs" />
          </div>
        ))}
      </div>

      <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 space-y-4 max-w-2xl">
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
        <p className="text-xs leading-relaxed text-slate-700">
          {docTemplate === 'deslinde'
            ? `Por la presente certifico que los datos personales y antecedentes médico-deportivos declarados en la plataforma SPORTPRO UNIVERSE son verídicos y autorizo la participación en entrenamientos, evaluaciones físicas y competencias oficiales organizadas por ${activeInstitution.name}.`
            : docTemplate === 'autorizacion'
            ? `En carácter de padre, madre o tutor legal, autorizo expresamente el traslado, alojamiento y participación deportiva junto a la delegación oficial de ${activeInstitution.name} conforme al cronograma de giras y protocolos de seguridad vigentes.`
            : docTemplate === 'certificado'
            ? `${activeInstitution.name} deja constancia de que el miembro registrado en SPORTPRO UNIVERSE cumple con la asistencia regular y los requisitos administrativos vigentes al día de la fecha para su presentación ante entidades educativas o laborales.`
            : `Por medio de la presente, la Dirección de ${activeInstitution.name} comunica las disposiciones operativas y reglamentarias vigentes para el período en curso, registradas con trazabilidad oficial.`}
        </p>
        <div className="pt-4">
          <p className="text-[11px] text-slate-500 mb-1">Firma Digital Verificada:</p>
          {lastSignatureDataUrl ? (
            <img src={lastSignatureDataUrl} alt="Firma" className="h-16 border border-slate-300 rounded p-1 bg-slate-950" />
          ) : (
            <div className="h-16 border border-dashed border-slate-300 rounded flex items-center justify-center text-xs text-slate-400">
              Pendiente de firma táctil
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
