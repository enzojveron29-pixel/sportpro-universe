import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Plus,
  Printer,
  Search,
  X,
} from 'lucide-react';
import {
  LOST_ITEM_CATEGORIES,
  LostItemCategory,
  LostItemRecord,
  LostItemStatus,
} from '../../../lib/instalacionesUtils';
import { MediaAttachment, getEntityMedia, saveEntityMedia } from '../../../lib/mediaUtils';
import { MediaAttachmentGallery, MediaAttachmentUploader } from '../../MediaAttachmentUploader';
import { useSportPro } from '../../../context/SportProContext';
import { NeonKpiCard } from '../shared/NeonArenaCard';

interface ObjetosPerdidosTabProps {
  items: LostItemRecord[];
  onChangeItems: (next: LostItemRecord[]) => void;
  onSyncItem: (
    title: string,
    subtitle: string,
    status: string,
    metricValue?: string,
    attachments?: MediaAttachment[]
  ) => void;
  onAudit: (action: string, details: string) => void;
  onToast: (msg: string) => void;
  isDark: boolean;
}

const LOST_SECTORS = [
  'Vestuario Norte',
  'Vestuario Sur',
  'Gimnasio Smart',
  'Cancha 1',
  'Piscina Climatizada',
  'Bufet / Cantina',
  'Estacionamiento',
];

export const ObjetosPerdidosTab: React.FC<ObjetosPerdidosTabProps> = ({
  items,
  onChangeItems,
  onSyncItem,
  onAudit,
  onToast,
  isDark,
}) => {
  const { activeInstitution } = useSportPro();

  const [statusFilter, setStatusFilter] = useState<'Todos' | LostItemStatus>('Todos');
  const [search, setSearch] = useState('');

  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState<LostItemCategory>('Accesorios / Botellas');
  const [sector, setSector] = useState('Vestuario Norte');
  const [foundBy, setFoundBy] = useState('Personal de Sede');
  const [notes, setNotes] = useState('');
  const [draftMedia, setDraftMedia] = useState<MediaAttachment[]>([]);

  const [claimName, setClaimName] = useState<Record<string, string>>({});
  const [claimDni, setClaimDni] = useState<Record<string, string>>({});
  const [printActa, setPrintActa] = useState<LostItemRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (statusFilter !== 'Todos' && i.status !== statusFilter) return false;
      if (q && !`${i.description} ${i.code} ${i.sector} ${i.claimedBy || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, statusFilter, search]);

  const kpis = useMemo(() => {
    const custody = items.filter((i) => i.status === 'En Custodia').length;
    const review = items.filter((i) => i.status === 'Reclamado / En Revisión').length;
    const returned = items.filter((i) => i.status === 'Entregado con Acta').length;
    return { total: items.length, custody, review, returned };
  }, [items]);

  const surface = isDark
    ? 'sp-neon-card text-slate-100'
    : 'sp-neon-card text-slate-900';
  const inputCls = isDark
    ? 'bg-[#0B0E14] border-white/[0.08] text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const handleRegisterFound = (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim()) return;
    const id = `lost_${Date.now()}`;
    const code = `PER-${410 + items.length}`;
    const rec: LostItemRecord = {
      id,
      code,
      description: desc.trim(),
      category,
      sector,
      foundDateISO: new Date().toISOString().slice(0, 10),
      foundBy: foundBy.trim() || 'Recepción',
      status: 'En Custodia',
      notes: notes.trim() || 'Resguardado en caja de objetos perdidos',
    };
    if (draftMedia.length > 0) {
      saveEntityMedia(id, draftMedia);
    }
    onChangeItems([rec, ...items]);
    onSyncItem(rec.description, `${rec.code} · Hallado en ${rec.sector}`, 'En Custodia', rec.sector, draftMedia);
    onAudit('Hallazgo Objeto Perdido', `${rec.code} · ${rec.description} (${rec.sector})`);
    setDesc('');
    setNotes('');
    setDraftMedia([]);
    onToast(`Hallazgo ${rec.code} registrado en custodia.`);
  };

  const handleDeliverWithActa = (item: LostItemRecord) => {
    const person = (claimName[item.id] || '').trim();
    const dni = (claimDni[item.id] || '').trim();
    if (!person) {
      onToast('Ingresá nombre y apellido de quien retira el objeto.');
      return;
    }
    const updated: LostItemRecord = {
      ...item,
      status: 'Entregado con Acta',
      claimedBy: person,
      claimedDni: dni || 'Verificado en recepción',
      claimedDateISO: new Date().toISOString().slice(0, 10),
    };
    onChangeItems(items.map((x) => (x.id === item.id ? updated : x)));
    onSyncItem(
      `Devuelto: ${item.description}`,
      `${item.code} · Entregado a ${person} (DNI ${updated.claimedDni})`,
      'Entregado con Acta',
      item.sector
    );
    onAudit('Acta Devolución', `${item.code} entregado a ${person} (DNI ${updated.claimedDni})`);
    setPrintActa(updated);
    onToast(`Devolución registrada con acta para ${person}.`);
  };

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <NeonKpiCard
          label="Total Hallazgos"
          value={kpis.total}
          subtitle="Histórico en custodia"
          subtitleAccent
          accentColor="#C83246"
          visualKey="sede campus"
          indexSeed={0}
          helpId="objetos_perdidos.kpi_total"
          icon={<Briefcase className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Sin Reclamar"
          value={kpis.custody}
          subtitle="En depósito recepción"
          subtitleAccent
          accentColor="#C96846"
          visualKey="alerta custodia"
          indexSeed={1}
          helpId="objetos_perdidos.kpi_custodia"
          icon={<Search className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="En Revisión"
          value={kpis.review}
          subtitle="Validando titularidad"
          subtitleAccent
          accentColor="#3B7DDD"
          visualKey="prensa reporte"
          indexSeed={2}
          helpId="objetos_perdidos.kpi_revision"
          icon={<Printer className="w-3.5 h-3.5" />}
        />
        <NeonKpiCard
          label="Devueltos con Acta"
          value={kpis.returned}
          subtitle="Con firma y DNI"
          subtitleAccent
          accentColor="#2E8B6D"
          visualKey="cumplimiento entrega"
          indexSeed={3}
          helpId="objetos_perdidos.kpi_devueltos"
          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
        />
      </div>

      {/* Formulario de Registro */}
      <form onSubmit={handleRegisterFound} className={`p-5 ${surface} space-y-3 text-xs`} style={{ '--neon-accent': '#C83246' } as React.CSSProperties}>
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-rose-500" />
          <span>Registrar Hallazgo & Evidencia Fotográfica</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="text"
            required
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Descripción detallada del objeto hallado *"
            className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as LostItemCategory)}
            className={`px-3 py-2 rounded-lg border ${inputCls}`}
          >
            {LOST_ITEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className={`px-3 py-2 rounded-lg border ${inputCls}`}
          >
            {LOST_SECTORS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            type="text"
            value={foundBy}
            onChange={(e) => setFoundBy(e.target.value)}
            placeholder="Encontrado por..."
            className={`px-3 py-2 rounded-lg border ${inputCls}`}
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Observaciones (señas particulares)"
            className={`sm:col-span-2 px-3 py-2 rounded-lg border ${inputCls}`}
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-rose-500 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Registrar Hallazgo</span>
          </button>
        </div>

        <MediaAttachmentUploader
          attachments={draftMedia}
          onChange={setDraftMedia}
          label="Foto del objeto hallado (opcional)"
          compact
          maxItems={3}
          isDark={isDark}
        />
      </form>

      {/* Listado & Actas */}
      <div className={`p-5 ${surface} space-y-4`} style={{ '--neon-accent': '#3B7DDD' } as React.CSSProperties}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(['Todos', 'En Custodia', 'Reclamado / En Revisión', 'Entregado con Acta', 'Donado / Baja'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  statusFilter === st
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar objeto, código o sector..."
              className={`pl-8 pr-3 py-1.5 rounded-lg border text-xs ${inputCls}`}
            />
          </div>
        </div>

        <div className="space-y-3 text-xs">
          {filtered.map((item) => {
            const attached = getEntityMedia(item.id);
            const canDeliver = item.status !== 'Entregado con Acta' && item.status !== 'Donado / Baja';
            return (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-white/10 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-mono font-bold text-rose-500">{item.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.sector}</span>
                      <span aria-hidden="true">·</span>
                      <span>Hallado: {item.foundDateISO}</span>
                    </div>
                    <h4 className="text-sm font-bold mt-0.5">{item.description}</h4>
                    <p className="text-slate-500 mt-0.5">
                      {item.notes} · Reportó: {item.foundBy}
                    </p>
                  </div>

                  <span
                    className={`font-semibold text-[11px] ${
                      item.status === 'Entregado con Acta'
                        ? 'text-emerald-500'
                        : item.status === 'Reclamado / En Revisión'
                        ? 'text-sky-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                {attached.length > 0 && <MediaAttachmentGallery attachments={attached} compact />}

                {canDeliver ? (
                  <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={claimName[item.id] || ''}
                      onChange={(e) => setClaimName((p) => ({ ...p, [item.id]: e.target.value }))}
                      placeholder="Nombre y Apellido quien retira *"
                      className={`flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border ${inputCls}`}
                    />
                    <input
                      type="text"
                      value={claimDni[item.id] || ''}
                      onChange={(e) => setClaimDni((p) => ({ ...p, [item.id]: e.target.value }))}
                      placeholder="DNI / Socio"
                      className={`w-36 px-3 py-1.5 rounded-lg border font-mono ${inputCls}`}
                    />
                    <button
                      type="button"
                      onClick={() => handleDeliverWithActa(item)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Entregar con Acta</span>
                    </button>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-emerald-500">
                    <span>
                      Retirado por <strong>{item.claimedBy}</strong> (DNI {item.claimedDni}) el {item.claimedDateISO}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPrintActa(item)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Ver Acta</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Acta Oficial de Devolución */}
      {printActa && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white text-slate-900 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] font-mono uppercase text-slate-500">
                  {activeInstitution.name} · Recepción & Custodia
                </p>
                <h3 className="text-lg font-bold mt-0.5">Acta de Devolución de Objeto Hallado</h3>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Acta</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintActa(null)}
                  className="p-1.5 rounded-lg border border-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <p className="text-slate-500">Código Hallazgo</p>
                <p className="font-mono font-bold">{printActa.code}</p>
              </div>
              <div>
                <p className="text-slate-500">Sector / Fecha Hallazgo</p>
                <p className="font-semibold">{printActa.sector} · {printActa.foundDateISO}</p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-500">Objeto Restituido</p>
                <p className="font-bold">{printActa.description}</p>
              </div>
              <div>
                <p className="text-slate-500">Titular / Reclamante</p>
                <p className="font-bold">{printActa.claimedBy}</p>
              </div>
              <div>
                <p className="text-slate-500">DNI & Fecha Entrega</p>
                <p className="font-mono font-bold">{printActa.claimedDni} · {printActa.claimedDateISO}</p>
              </div>
            </div>

            <p className="text-[11px] text-slate-500">
              El firmante declara recibir el elemento descripto en las condiciones en que fue hallado y resguardado por la institución, sin reclamos posteriores.
            </p>

            <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-6 text-[11px] text-slate-500">
              <div className="border-t border-slate-300 pt-1 text-center">Responsable Recepción / Sede</div>
              <div className="border-t border-slate-300 pt-1 text-center">Firma Receptor ({printActa.claimedBy})</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
