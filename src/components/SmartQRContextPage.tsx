import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, QrCode, ShieldCheck, UserCheck } from 'lucide-react';
import { useSportPro } from '../context/SportProContext';

export const SmartQRContextPage: React.FC = () => {
  const { activeSmartQR, closeSmartQR, user, loginWithCredential, navigateTo, logAudit } = useSportPro();
  const [checkedIn, setCheckedIn] = useState(false);

  if (!activeSmartQR) return null;

  const handleConfirmTrace = () => {
    setCheckedIn(true);
    logAudit('Escaneo SmartQR', 'qr_hub', `Trazabilidad confirmada: ${activeSmartQR.code} (${activeSmartQR.title})`);
  };

  const handleEnterSystem = () => {
    if (!user) {
      loginWithCredential('USR-1042', 'Atleta/Deportista');
    }
    closeSmartQR();
    navigateTo('qr_hub');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs font-mono text-emerald-400">SMART QR CONTEXT · {activeSmartQR.code}</p>
              <h2 className="text-lg font-display font-semibold text-white">{activeSmartQR.title}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={closeSmartQR}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver</span>
          </button>
        </div>

        <p className="text-sm text-slate-300">{activeSmartQR.subtitle}</p>

        <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          {Object.entries(activeSmartQR.metadata).map(([k, v]) => (
            <div key={k}>
              <p className="text-slate-400">{k}</p>
              <p className="font-medium text-white mt-0.5">{v}</p>
            </div>
          ))}
          <div>
            <p className="text-slate-400">Identificador</p>
            <p className="font-mono text-emerald-400 mt-0.5">{activeSmartQR.targetId}</p>
          </div>
          <div>
            <p className="text-slate-400">Sede Conectada</p>
            <p className="font-mono text-sky-400 mt-0.5">{activeSmartQR.institutionId}</p>
          </div>
        </div>

        {activeSmartQR.metadata.Privacidad && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Credencial verificada con ocultamiento de datos personales de menor de edad.</span>
          </div>
        )}

        {checkedIn && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Lectura registrada con trazabilidad horaria y sello de sede ({activeSmartQR.institutionId}).</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleConfirmTrace}
            className="flex-1 py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            <span>Registrar Asistencia / Uso</span>
          </button>
          <button
            type="button"
            onClick={handleEnterSystem}
            className="flex-1 py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span>Abrir en SPORTPRO UNIVERSE</span>
          </button>
        </div>
      </div>
    </div>
  );
};
