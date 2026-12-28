import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ClipboardCheck, Copy, Download, FileWarning, Search, ShieldCheck } from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { SYSTEM_MODULES } from '../../data/catalog';
import { csvCell, inspectRecordQuality, type QualityIssueKind } from '../../lib/dataQuality';

const labels: Record<QualityIssueKind, string> = {
  incompleto: 'Datos incompletos', fecha: 'Fechas', duplicado: 'Posibles duplicados',
};
const icons = { incompleto: FileWarning, fecha: ClipboardCheck, duplicado: Copy };

export function DataQualityModule() {
  const { activeInstitution, moduleItems, isModuleAllowed, navigateTo, getModuleDisplayTitle } = useSportPro();
  const [kind, setKind] = useState<'todos' | QualityIssueKind>('todos');
  const [search, setSearch] = useState('');
  const records = useMemo(() => moduleItems.filter(item =>
    !!activeInstitution.id && item.institutionId === activeInstitution.id && !item.deleted &&
    item.moduleId !== 'calidad_registros' && isModuleAllowed(item.moduleId)
  ), [moduleItems, activeInstitution.id, isModuleAllowed]);
  const issues = useMemo(() => inspectRecordQuality(records), [records]);
  const moduleName = (id: string) => SYSTEM_MODULES.some(m => m.id === id) ? getModuleDisplayTitle(id) : id;
  const visible = issues.filter(issue => (kind === 'todos' || issue.kind === kind) &&
    `${issue.item.title} ${moduleName(issue.item.moduleId)} ${issue.description}`.toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()));
  const affected = new Set(issues.map(issue => issue.item.id)).size;
  const exportCsv = () => {
    const rows = [
      ['Módulo', 'Registro', 'Tipo', 'Detalle'],
      ...visible.map(issue => [moduleName(issue.item.moduleId), issue.item.title || 'Sin título', labels[issue.kind], issue.description]),
    ];
    const blob = new Blob(['\uFEFF', rows.map(row => row.map(csvCell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'calidad-registros.csv'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <section className="space-y-5 p-3 md:p-6">
      <div className="sp-card p-5 space-y-2">
        <div className="flex items-center gap-2 text-emerald-500"><ShieldCheck size={20} /><span className="text-xs font-semibold">Sistema</span></div>
        <h1 className="text-2xl font-bold">Centro de Calidad de Registros</h1>
        <p className="text-sm opacity-75">{activeInstitution.name} · Revisión de registros operativos de los módulos que tenés habilitados.</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button className="sp-card p-4 text-left" onClick={() => setKind('todos')}>
          <div className="text-xs opacity-70">Registros revisados</div><div className="text-2xl font-bold">{records.length}</div>
          <div className="text-xs opacity-70">{affected} con observaciones</div>
        </button>
        {(Object.keys(labels) as QualityIssueKind[]).map(k => {
          const Icon = icons[k];
          return <button key={k} className={`sp-card p-4 text-left ${kind === k ? 'ring-2 ring-emerald-500' : ''}`} onClick={() => setKind(k)}>
            <Icon size={18} className="text-amber-500" /><div className="text-2xl font-bold">{issues.filter(i => i.kind === k).length}</div>
            <div className="text-xs opacity-75">{labels[k]}</div>
          </button>;
        })}
      </div>
      <div className="sp-card p-4 space-y-4">
        <div className="flex flex-wrap gap-3 items-center">
          <label className="flex items-center gap-2 border border-slate-400/40 rounded-lg px-3 py-2 flex-1 min-w-40">
            <Search size={16} /><input className="bg-transparent outline-none w-full text-sm" placeholder="Buscar registro o módulo" value={search} onChange={e => setSearch(e.target.value)} />
          </label>
          <select aria-label="Filtrar observaciones" className="border border-slate-400/40 rounded-lg p-2 bg-transparent text-sm" value={kind} onChange={e => setKind(e.target.value as typeof kind)}>
            <option value="todos">Todos los tipos</option>
            {(Object.keys(labels) as QualityIssueKind[]).map(k => <option key={k} value={k}>{labels[k]}</option>)}
          </select>
          <button disabled={!visible.length} onClick={exportCsv} className="flex items-center gap-2 border border-slate-400/40 rounded-lg px-3 py-2 text-sm disabled:opacity-40"><Download size={16} /> Exportar CSV</button>
        </div>
        {visible.length === 0 ? <p className="text-sm opacity-70 py-6">No hay observaciones para esta selección.</p> :
          <div className="space-y-2">
            {visible.map(issue => <article key={issue.id} className="border border-slate-400/25 rounded-xl p-3 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-40">
                <div className="text-xs text-amber-500 font-semibold">{labels[issue.kind]} · {moduleName(issue.item.moduleId)}</div>
                <h2 className="font-semibold">{issue.item.title || 'Sin título'}</h2>
                <p className="text-sm opacity-75">{issue.description}</p>
              </div>
              <button onClick={() => navigateTo(issue.item.moduleId)} className="flex items-center gap-1 text-sm border border-slate-400/40 rounded-lg px-3 py-2">Abrir módulo <ArrowUpRight size={15} /></button>
            </article>)}
          </div>}
        <p className="text-xs opacity-60">Las coincidencias requieren revisión manual. Esta vista no modifica ni elimina registros y solo analiza los registros operativos disponibles en la plataforma.</p>
      </div>
    </section>
  );
}
