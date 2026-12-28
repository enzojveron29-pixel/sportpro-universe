import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Info,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Dumbbell,
  XCircle,
} from 'lucide-react';
import type {
  AIActionPreviewBlock,
  AIChartBlock,
  AIErrorNoticeBlock,
  AIGuidanceBlock,
  AIKpiGridBlock,
  AIResponseStatus,
  AIStructuredBlock,
  AITableBlock,
  AIVerifiableSourceBlock,
} from '../../lib/sportproAI/types';
import type {
  AIAdminActionResultBlock,
  AIAdminConfirmationBlock,
  AIAdminExercisesCreatedBlock,
  AIAdminHealthAuditBlock,
  AIAdminMissingFieldsBlock,
  AIAdminUsersListBlock,
  AIAdminUserCard,
} from '../../lib/sportproAI/adminActionTypes';

const DEFAULT_COLORS = ['#C83246', '#38BDF8', '#10B981', '#F59E0B', '#A78BFA', '#FB7185', '#14B8A6'];

/** Safe inline Markdown renderer (bold, italic, inline code) — ZERO dangerouslySetInnerHTML */
export const SafeRichText: React.FC<{ text: string; isDark: boolean }> = ({ text, isDark }) => {
  const paragraphs = useMemo(() => (text || '').split(/\n{2,}/), [text]);

  const renderInline = (line: string, keyPrefix: string) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`|(?<!\w)_[^_\n]+_(?!\w))/g);
    return tokens.map((tok, i) => {
      if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
        return (
          <strong key={`${keyPrefix}-${i}`} className={isDark ? 'font-semibold text-white' : 'font-semibold text-slate-900'}>
            {tok.slice(2, -2)}
          </strong>
        );
      }
      if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
        return (
          <code
            key={`${keyPrefix}-${i}`}
            className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
              isDark ? 'bg-white/[0.08] text-sky-300' : 'bg-slate-200/80 text-slate-800'
            }`}
          >
            {tok.slice(1, -1)}
          </code>
        );
      }
      if (tok.startsWith('_') && tok.endsWith('_') && tok.length > 2) {
        return (
          <em key={`${keyPrefix}-${i}`} className={isDark ? 'text-slate-400 text-[12px]' : 'text-slate-500 text-[12px]'}>
            {tok.slice(1, -1)}
          </em>
        );
      }
      return <React.Fragment key={`${keyPrefix}-${i}`}>{tok}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-2.5 text-[13.5px] leading-relaxed">
      {paragraphs.map((para, pIdx) => (
        <div key={pIdx} className="space-y-1">
          {para.split('\n').map((line, lIdx) => (
            <p key={`${pIdx}-${lIdx}`}>{renderInline(line, `${pIdx}-${lIdx}`)}</p>
          ))}
        </div>
      ))}
    </div>
  );
};

function statusLabel(status: AIResponseStatus): { label: string; colorClass: string } {
  switch (status) {
    case 'ok':
      return { label: 'Datos verificados', colorClass: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' };
    case 'zero_records':
      return { label: '0 registros', colorClass: 'text-slate-400 border-slate-500/30 bg-slate-500/10' };
    case 'not_found':
      return { label: 'No encontrado', colorClass: 'text-amber-400 border-amber-500/30 bg-amber-500/10' };
    case 'incomplete_data':
      return { label: 'Datos parciales', colorClass: 'text-amber-300 border-amber-500/30 bg-amber-500/10' };
    case 'permission_denied':
      return { label: 'Sin permisos', colorClass: 'text-rose-400 border-rose-500/30 bg-rose-500/10' };
    case 'policy_blocked':
      return { label: 'Protegido por privacidad', colorClass: 'text-violet-300 border-violet-500/30 bg-violet-500/10' };
    case 'rate_limited':
      return { label: 'Límite alcanzado', colorClass: 'text-amber-400 border-amber-500/30 bg-amber-500/10' };
    default:
      return { label: 'Error de conexión', colorClass: 'text-rose-400 border-rose-500/30 bg-rose-500/10' };
  }
}

function downloadTableCsv(block: AITableBlock): void {
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const header = block.columns.map((c) => esc(c.label)).join(',');
  const lines = block.rows.map((row) => block.columns.map((c) => esc(row[c.key] ?? '')).join(','));
  const csv = [header, ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${block.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40) || 'sportpro_reporte'}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const KpiGridView: React.FC<{ block: AIKpiGridBlock; isDark: boolean }> = ({ block, isDark }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
    {block.items.map((item, idx) => {
      const toneBorder =
        item.tone === 'emerald'
          ? 'border-emerald-500/25'
          : item.tone === 'sky'
          ? 'border-sky-500/25'
          : item.tone === 'amber'
          ? 'border-amber-500/25'
          : item.tone === 'rose'
          ? 'border-rose-500/25'
          : item.tone === 'violet'
          ? 'border-violet-500/25'
          : isDark
          ? 'border-white/[0.08]'
          : 'border-slate-200';
      return (
        <div
          key={idx}
          className={`rounded-xl border px-3.5 py-2.5 ${toneBorder} ${
            isDark ? 'bg-[#0E131D]' : 'bg-slate-50'
          }`}
        >
          <p className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.label}</p>
          <p className={`text-lg font-display font-bold font-mono tabular-nums mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {typeof item.value === 'number' ? item.value.toLocaleString('es-AR') : item.value}
          </p>
          {item.sublabel && (
            <p className={`text-[10.5px] mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{item.sublabel}</p>
          )}
        </div>
      );
    })}
  </div>
);

const TableView: React.FC<{ block: AITableBlock; isDark: boolean }> = ({ block, isDark }) => {
  const [filter, setFilter] = useState('');
  const filteredRows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return block.rows;
    return block.rows.filter((r) =>
      Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q))
    );
  }, [block.rows, filter]);

  return (
    <div
      className={`rounded-xl border overflow-hidden ${
        isDark ? 'border-white/[0.08] bg-[#0E131D]' : 'border-slate-200 bg-white'
      }`}
    >
      <div
        className={`px-3.5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
          isDark ? 'border-white/[0.07]' : 'border-slate-200'
        }`}
      >
        <span className={`text-xs font-display font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
          {block.title} ({filteredRows.length})
        </span>
        <div className="flex items-center gap-2">
          {block.rows.length > 4 && (
            <div className="relative">
              <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filtrar..."
                className={`pl-6 pr-2 py-1 rounded-lg text-[11px] border outline-none ${
                  isDark
                    ? 'bg-[#121722] border-white/[0.08] text-slate-200 placeholder:text-slate-500'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => downloadTableCsv(block)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
              isDark
                ? 'border-white/[0.1] text-slate-300 hover:bg-white/[0.06]'
                : 'border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Download className="w-3 h-3" />
            CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto max-h-72">
        <table className="w-full text-xs border-collapse">
          <thead className={isDark ? 'bg-white/[0.03] text-slate-400' : 'bg-slate-50 text-slate-500'}>
            <tr>
              {block.columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3.5 py-2 font-medium whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={`divide-y ${isDark ? 'divide-white/[0.05]' : 'divide-slate-100'}`}>
            {filteredRows.map((row, idx) => (
              <tr key={idx} className={isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50'}>
                {block.columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-3.5 py-2 whitespace-nowrap ${
                      col.align === 'right'
                        ? 'text-right font-mono tabular-nums'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                    } ${isDark ? 'text-slate-200' : 'text-slate-700'}`}
                  >
                    {typeof row[col.key] === 'number'
                      ? (row[col.key] as number).toLocaleString('es-AR')
                      : String(row[col.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan={block.columns.length} className="px-3.5 py-4 text-center text-slate-400">
                  Sin filas que coincidan con el filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {block.footnote && (
        <p className={`px-3.5 py-2 text-[10.5px] border-t ${isDark ? 'border-white/[0.06] text-slate-500' : 'border-slate-100 text-slate-500'}`}>
          {block.footnote}
        </p>
      )}
    </div>
  );
};

const ChartView: React.FC<{ block: AIChartBlock; isDark: boolean }> = ({ block, isDark }) => {
  const axisStroke = isDark ? '#94A3B8' : '#64748B';
  const gridStroke = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
  const tooltipStyle = {
    backgroundColor: isDark ? '#121722' : '#FFFFFF',
    border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(15,23,42,0.12)',
    borderRadius: '10px',
    color: isDark ? '#F1F5F9' : '#0F172A',
    fontSize: '12px',
  };

  return (
    <div
      className={`rounded-xl border p-3.5 ${
        isDark ? 'border-white/[0.08] bg-[#0E131D]' : 'border-slate-200 bg-white'
      }`}
    >
      <p className={`text-xs font-display font-semibold mb-3 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
        {block.title}
      </p>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {block.chartType === 'pie' ? (
            <PieChart>
              <Pie
                data={block.data}
                dataKey={block.series[0]?.key || 'valor'}
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={42}
                outerRadius={76}
                paddingAngle={2}
              >
                {block.data.map((_, idx) => (
                  <Cell key={idx} fill={DEFAULT_COLORS[idx % DEFAULT_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          ) : block.chartType === 'line' ? (
            <LineChart data={block.data}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="name" stroke={axisStroke} fontSize={11} />
              <YAxis stroke={axisStroke} fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              {block.series.map((s, idx) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                />
              ))}
            </LineChart>
          ) : (
            <BarChart data={block.data}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="name" stroke={axisStroke} fontSize={11} />
              <YAxis stroke={axisStroke} fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              {block.series.length > 1 && <Legend wrapperStyle={{ fontSize: '11px' }} />}
              {block.series.map((s, idx) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  fill={s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                  radius={[6, 6, 0, 0]}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const GuidanceView: React.FC<{
  block: AIGuidanceBlock;
  isDark: boolean;
  onNavigate?: (moduleId: string) => void;
}> = ({ block, isDark, onNavigate }) => (
  <div
    className={`rounded-xl border p-4 space-y-3 ${
      isDark ? 'border-sky-500/20 bg-sky-500/[0.04]' : 'border-sky-200 bg-sky-50/70'
    }`}
  >
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <p className={`text-[11px] font-medium ${isDark ? 'text-sky-300' : 'text-sky-700'}`}>
          Guía funcional real · {block.areaName}
        </p>
        <h4 className={`text-sm font-display font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
          {block.moduleTitle}
        </h4>
      </div>
      {block.canNavigate && onNavigate && (
        <button
          type="button"
          onClick={() => onNavigate(block.moduleId)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C83246] hover:bg-[#b02b3d] text-white text-xs font-semibold transition cursor-pointer"
        >
          Abrir módulo
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>

    <ol className={`space-y-1.5 text-xs list-decimal list-inside ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
      {block.steps.map((step, i) => (
        <li key={i}>{step}</li>
      ))}
    </ol>

    {block.indicators && block.indicators.length > 0 && (
      <div className={`pt-2 border-t space-y-1 ${isDark ? 'border-white/[0.08]' : 'border-sky-200/70'}`}>
        <p className={`text-[11px] font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Indicadores clave:</p>
        {block.indicators.map((ind, i) => (
          <p key={i} className={`text-[11.5px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            <span className={isDark ? 'text-slate-200 font-medium' : 'text-slate-800 font-medium'}>{ind.name}:</span>{' '}
            {ind.meaning}
          </p>
        ))}
      </div>
    )}
  </div>
);

const ActionPreviewView: React.FC<{ block: AIActionPreviewBlock; isDark: boolean }> = ({ block, isDark }) => (
  <div
    className={`rounded-xl border p-4 space-y-2.5 ${
      isDark ? 'border-amber-500/30 bg-amber-500/[0.06]' : 'border-amber-300 bg-amber-50'
    }`}
  >
    <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
      <Lock className="w-3.5 h-3.5" />
      <span>
        Vista previa controlada · Modo solo lectura
        {block.requiresDoubleConfirmation ? ' (Requiere doble confirmación)' : ''}
      </span>
    </div>
    <p className={`text-xs font-medium ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{block.summary}</p>
    <ul className={`space-y-1 text-[11.5px] list-disc list-inside ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
      {block.changesPreview.map((c, idx) => (
        <li key={idx}>{c}</li>
      ))}
    </ul>
  </div>
);

const ErrorNoticeView: React.FC<{ block: AIErrorNoticeBlock; isDark: boolean }> = ({ block, isDark }) => (
  <div
    className={`rounded-xl border p-3.5 flex gap-3 items-start ${
      block.code === 'policy_blocked'
        ? isDark
          ? 'border-violet-500/30 bg-violet-500/[0.08]'
          : 'border-violet-200 bg-violet-50'
        : isDark
        ? 'border-rose-500/30 bg-rose-500/[0.08]'
        : 'border-rose-200 bg-rose-50'
    }`}
  >
    {block.code === 'policy_blocked' ? (
      <ShieldAlert className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
    ) : (
      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
    )}
    <div className="space-y-1 text-xs">
      <p className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{block.title}</p>
      <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>{block.detail}</p>
      {block.nextStep && (
        <p className={isDark ? 'text-slate-400' : 'text-slate-600'}>{block.nextStep}</p>
      )}
    </div>
  </div>
);

const VerifiableSourceView: React.FC<{ block: AIVerifiableSourceBlock; isDark: boolean }> = ({ block, isDark }) => {
  const { meta } = block;
  const st = statusLabel(meta.status);
  const formattedTime = useMemo(() => {
    try {
      return new Date(meta.queriedAtISO).toLocaleString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return meta.queriedAtISO;
    }
  }, [meta.queriedAtISO]);

  return (
    <div
      className={`rounded-xl border px-3 py-2.5 text-[11px] space-y-1.5 ${
        isDark ? 'border-white/[0.07] bg-white/[0.02] text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-600'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-medium ${st.colorClass}`}>
          {meta.status === 'ok' ? <CheckCircle2 className="w-3 h-3" /> : <Info className="w-3 h-3" />}
          {st.label}
        </span>
        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
          <Database className="w-3 h-3" />
          {meta.recordCount.toLocaleString('es-AR')} reg.
        </span>
        <span>·</span>
        <span>{meta.institutionScope}</span>
        <span>·</span>
        <span>{meta.periodLabel}</span>
        <span>·</span>
        <span className="font-mono">{formattedTime}</span>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px]">
        <span className={isDark ? 'text-slate-500' : 'text-slate-500'}>Origen:</span>
        <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
          {meta.originModules.join(', ')}
        </span>
        {meta.filtersApplied.length > 0 && (
          <>
            <span>·</span>
            <span>Filtros: {meta.filtersApplied.join(' / ')}</span>
          </>
        )}
      </div>

      {meta.dataGaps && meta.dataGaps.length > 0 && (
        <p className="text-amber-400/90 text-[10.5px]">{meta.dataGaps.join(' ')}</p>
      )}
      {meta.privacyNotice && (
        <p className="text-emerald-400/80 text-[10.5px] flex items-center gap-1">
          <Lock className="w-3 h-3 shrink-0" />
          {meta.privacyNotice}
        </p>
      )}
    </div>
  );
};

/* ---- Additive Administrative Mode Interactive Blocks ---- */

const AdminUsersListView: React.FC<{
  block: AIAdminUsersListBlock;
  isDark: boolean;
  onSelectUser?: (user: AIAdminUserCard) => void;
}> = ({ block, isDark, onSelectUser }) => (
  <div className={`rounded-xl border overflow-hidden ${isDark ? 'border-white/[0.1] bg-[#0E131D]' : 'border-slate-200 bg-white'}`}>
    <div className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
      <span className={`text-xs font-display font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{block.title}</span>
      <span className="text-[10.5px] font-mono text-slate-400">{block.users.length} reg.</span>
    </div>
    <div className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-100'}`}>
      {block.users.map((u) => (
        <div key={u.id} className="px-3.5 py-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{u.fullName}</span>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isDark ? 'bg-white/[0.06] text-slate-300' : 'bg-slate-100 text-slate-700'}`}>
                {u.officialId}
              </span>
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                u.status === 'Aprobado'
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : u.status === 'Pendiente'
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'bg-rose-500/15 text-rose-400'
              }`}>
                {u.status}
              </span>
            </div>
            <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              DNI: <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>{u.dni || 'Sin cargar'}</strong> · Rol: {u.role} · Cat.: {u.category || 'Sin asignar'}
            </p>
            <p className={`text-[10.5px] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
              Nac.: {u.birthDateISO || 'Sin cargar'} · Email: {u.email || 'Sin cargar'} · Tel.: {u.phone || 'Sin cargar'}
            </p>
            {u.missingFields.length > 0 && (
              <p className="text-[10.5px] text-amber-400">
                Faltan datos: {u.missingFields.join(', ')}
              </p>
            )}
          </div>
          {block.selectable && onSelectUser && (
            <button
              type="button"
              onClick={() => onSelectUser(u)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#C83246] hover:bg-[#b02b3d] text-white text-[11px] font-semibold transition cursor-pointer shrink-0"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Seleccionar
            </button>
          )}
        </div>
      ))}
    </div>
    {block.hint && (
      <p className={`px-3.5 py-2 text-[10.5px] border-t ${isDark ? 'border-white/[0.06] text-slate-400' : 'border-slate-100 text-slate-600'}`}>
        {block.hint}
      </p>
    )}
  </div>
);

const AdminConfirmationView: React.FC<{
  block: AIAdminConfirmationBlock;
  isDark: boolean;
  onConfirmAction?: (actionId: string, confirmed: boolean) => Promise<void> | void;
}> = ({ block, isDark, onConfirmAction }) => {
  const [doubleChecked, setDoubleChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localStatus, setLocalStatus] = useState(block.status);

  const isDelete = block.riskLevel === 'delete' || block.requiresDoubleConfirmation;
  const resolved = localStatus !== 'pending';

  const handleDecision = async (confirmed: boolean) => {
    if (!onConfirmAction || busy || resolved) return;
    setBusy(true);
    try {
      await onConfirmAction(block.actionId, confirmed);
      setLocalStatus(confirmed ? 'executed' : 'cancelled');
    } catch {
      setLocalStatus('failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`rounded-xl border p-4 space-y-3 ${
        isDelete
          ? isDark
            ? 'border-rose-500/40 bg-rose-500/[0.07]'
            : 'border-rose-300 bg-rose-50'
          : isDark
          ? 'border-amber-500/35 bg-amber-500/[0.07]'
          : 'border-amber-300 bg-amber-50'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className={`w-4 h-4 ${isDelete ? 'text-rose-400' : 'text-amber-400'}`} />
          <span className={`text-xs font-display font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {block.title}
          </span>
        </div>
        <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
          localStatus === 'executed'
            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
            : localStatus === 'cancelled'
            ? 'border-slate-500/30 bg-slate-500/15 text-slate-400'
            : isDelete
            ? 'border-rose-500/30 bg-rose-500/15 text-rose-400'
            : 'border-amber-500/30 bg-amber-500/15 text-amber-400'
        }`}>
          {localStatus === 'executed'
            ? 'Confirmado'
            : localStatus === 'cancelled'
            ? 'Cancelado'
            : localStatus === 'failed'
            ? 'Error'
            : isDelete
            ? 'Eliminación · Confirmación doble'
            : 'Requiere confirmación'}
        </span>
      </div>

      <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{block.summary}</p>

      {block.diff && block.diff.length > 0 && (
        <div className={`rounded-lg border overflow-hidden ${isDark ? 'border-white/[0.08] bg-[#0B0E14]' : 'border-slate-200 bg-white'}`}>
          <table className="w-full text-[11px]">
            <thead className={isDark ? 'bg-white/[0.04] text-slate-400' : 'bg-slate-50 text-slate-500'}>
              <tr>
                <th className="px-3 py-1.5 text-left font-medium">Campo</th>
                <th className="px-3 py-1.5 text-left font-medium">Valor actual</th>
                <th className="px-3 py-1.5 text-left font-medium">Valor nuevo</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-100'}`}>
              {block.diff.map((d) => (
                <tr key={d.field}>
                  <td className="px-3 py-1.5 font-medium">{d.label}</td>
                  <td className="px-3 py-1.5 text-rose-400/90 line-through font-mono">{d.beforeValue}</td>
                  <td className="px-3 py-1.5 text-emerald-400 font-semibold font-mono">{d.afterValue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {block.affectedItems && block.affectedItems.length > 0 && (
        <ul className={`text-[11px] list-disc list-inside space-y-0.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
          {block.affectedItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      )}

      {!resolved && onConfirmAction && (
        <div className="space-y-2.5 pt-1">
          {isDelete && (
            <label className={`flex items-center gap-2 text-[11px] cursor-pointer ${isDark ? 'text-rose-200' : 'text-rose-800'}`}>
              <input
                type="checkbox"
                checked={doubleChecked}
                onChange={(e) => setDoubleChecked(e.target.checked)}
                className="accent-[#C83246]"
              />
              Entiendo que esta acción es permanente y confirmo ejecutarla.
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || (isDelete && !doubleChecked)}
              onClick={() => void handleDecision(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-white text-xs font-semibold transition cursor-pointer disabled:opacity-40 ${
                isDelete ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {busy ? 'Procesando...' : block.confirmLabel || 'Confirmar'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDecision(false)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer disabled:opacity-40 ${
                isDark
                  ? 'border-white/[0.15] text-slate-200 hover:bg-white/[0.08]'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <XCircle className="w-3.5 h-3.5" />
              {block.cancelLabel || 'Cancelar'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const AdminMissingFieldsView: React.FC<{
  block: AIAdminMissingFieldsBlock;
  isDark: boolean;
  onSubmitForm?: (actionId: string, values: Record<string, string>) => Promise<void> | void;
}> = ({ block, isDark, onSubmitForm }) => {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of block.fields) init[f.key] = f.value || '';
    return init;
  });
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(block.status !== 'pending');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitForm || busy || submitted) return;
    setBusy(true);
    try {
      await onSubmitForm(block.actionId, values);
      setSubmitted(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className={`rounded-xl border p-4 space-y-3 ${
        isDark ? 'border-sky-500/30 bg-sky-500/[0.05]' : 'border-sky-200 bg-sky-50'
      }`}
    >
      <div>
        <h4 className={`text-xs font-display font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{block.title}</h4>
        <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{block.description}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {block.fields.map((f) => (
          <label key={f.key} className="block space-y-1">
            <span className={`text-[10.5px] font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {f.label} {f.required ? <span className="text-rose-400">*</span> : null}
            </span>
            {f.type === 'select' && f.options ? (
              <select
                required={f.required}
                disabled={submitted || busy}
                value={values[f.key] || ''}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.12] text-white' : 'bg-white border-slate-300 text-slate-900'
                }`}
              >
                {f.options.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            ) : (
              <input
                type={f.type}
                required={f.required}
                disabled={submitted || busy}
                placeholder={f.placeholder}
                value={values[f.key] || ''}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
                  isDark ? 'bg-[#0B0E14] border-white/[0.12] text-white placeholder:text-slate-500' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            )}
          </label>
        ))}
      </div>
      {!submitted ? (
        <button
          type="submit"
          disabled={busy || !onSubmitForm}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#C83246] hover:bg-[#b02b3d] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-40"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {busy ? 'Guardando...' : 'Registrar usuario'}
        </button>
      ) : (
        <p className="text-[11px] text-emerald-400 font-medium">Formulario enviado para verificación y alta.</p>
      )}
    </form>
  );
};

const AdminExercisesCreatedView: React.FC<{
  block: AIAdminExercisesCreatedBlock;
  isDark: boolean;
  onNavigate?: (moduleId: string) => void;
}> = ({ block, isDark, onNavigate }) => (
  <div className={`rounded-xl border overflow-hidden ${isDark ? 'border-white/[0.1] bg-[#0E131D]' : 'border-slate-200 bg-white'}`}>
    <div className={`px-3.5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
      <span className={`inline-flex items-center gap-1.5 text-xs font-display font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
        <Dumbbell className="w-3.5 h-3.5 text-[#C83246]" />
        {block.title}
      </span>
      {block.moduleLinkId && onNavigate && (
        <button
          type="button"
          onClick={() => onNavigate(block.moduleLinkId!)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 hover:underline cursor-pointer"
        >
          Ir a Biblioteca
          <ArrowUpRight className="w-3 h-3" />
        </button>
      )}
    </div>
    <div className={`divide-y max-h-72 overflow-y-auto ${isDark ? 'divide-white/[0.05]' : 'divide-slate-100'}`}>
      {block.exercises.map((ex) => (
        <div key={ex.id} className="px-3.5 py-2.5 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono text-sky-400">{ex.code}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{ex.name}</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded ${isDark ? 'bg-white/[0.06] text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
              {ex.exerciseFormat && ex.exerciseFormat !== 'practico' ? ex.exerciseFormat.replace('_', ' ') : ex.difficulty || 'Básico'}
            </span>
          </div>
          <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {ex.discipline} · {ex.category || 'General'} — {ex.summary}
          </p>
        </div>
      ))}
    </div>
  </div>
);

const AdminActionResultView: React.FC<{ block: AIAdminActionResultBlock; isDark: boolean }> = ({ block, isDark }) => (
  <div
    className={`rounded-xl border px-3.5 py-2.5 text-xs space-y-1.5 ${
      block.ok
        ? isDark
          ? 'border-emerald-500/30 bg-emerald-500/[0.07] text-emerald-200'
          : 'border-emerald-200 bg-emerald-50 text-emerald-900'
        : isDark
        ? 'border-rose-500/30 bg-rose-500/[0.07] text-rose-200'
        : 'border-rose-200 bg-rose-50 text-rose-900'
    }`}
  >
    <div className="flex flex-wrap items-center gap-2">
      {block.ok ? <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
      <span className="font-semibold">{block.title}</span>
      {block.verifiedPersisted && (
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
          Persistencia verificada
        </span>
      )}
      {block.auditId && (
        <span className="text-[10px] font-mono opacity-75">Auditoría: {block.auditId}</span>
      )}
    </div>
    <p className="text-[11px] opacity-90">{block.summary}</p>
  </div>
);

const AdminHealthAuditView: React.FC<{
  block: AIAdminHealthAuditBlock;
  isDark: boolean;
  onRunPrompt?: (prompt: string) => void;
}> = ({ block, isDark, onRunPrompt }) => (
  <div className={`rounded-xl border overflow-hidden ${isDark ? 'border-white/[0.1] bg-[#0E131D]' : 'border-slate-200 bg-white'}`}>
    <div className={`px-3.5 py-2.5 border-b flex items-center justify-between ${isDark ? 'border-white/[0.08]' : 'border-slate-200'}`}>
      <span className={`text-xs font-display font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{block.title}</span>
      <span className="text-[10px] font-mono text-slate-400">Solo diagnóstico</span>
    </div>
    <div className={`divide-y ${isDark ? 'divide-white/[0.06]' : 'divide-slate-100'}`}>
      {block.findings.map((f, idx) => (
        <div key={idx} className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full shrink-0 ${
                f.severity === 'critical' ? 'bg-rose-500' : f.severity === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'
              }`} />
              <span className={`text-xs font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{f.title}</span>
              <span className="text-[10px] font-mono text-slate-400">({f.count})</span>
            </div>
            <p className={`text-[11px] pl-4 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{f.detail}</p>
          </div>
          {f.suggestedPrompt && onRunPrompt && (
            <button
              type="button"
              onClick={() => onRunPrompt(f.suggestedPrompt!)}
              className="text-[10.5px] font-semibold text-sky-400 hover:underline cursor-pointer shrink-0"
            >
              Revisar →
            </button>
          )}
        </div>
      ))}
    </div>
  </div>
);

export const AICentralBlocksRenderer: React.FC<{
  blocks: AIStructuredBlock[];
  isDark: boolean;
  onNavigate?: (moduleId: string) => void;
  onConfirmAdminAction?: (actionId: string, confirmed: boolean) => Promise<void> | void;
  onSubmitAdminForm?: (actionId: string, values: Record<string, string>) => Promise<void> | void;
  onSelectAdminUser?: (user: AIAdminUserCard) => void;
  onRunSuggestedPrompt?: (prompt: string) => void;
}> = ({
  blocks,
  isDark,
  onNavigate,
  onConfirmAdminAction,
  onSubmitAdminForm,
  onSelectAdminUser,
  onRunSuggestedPrompt,
}) => {
  if (!blocks || blocks.length === 0) return null;
  return (
    <div className="space-y-3 mt-3">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'kpi_grid':
            return <KpiGridView key={idx} block={block} isDark={isDark} />;
          case 'table':
            return <TableView key={idx} block={block} isDark={isDark} />;
          case 'chart':
            return <ChartView key={idx} block={block} isDark={isDark} />;
          case 'guidance':
            return <GuidanceView key={idx} block={block} isDark={isDark} onNavigate={onNavigate} />;
          case 'action_preview':
            return <ActionPreviewView key={idx} block={block} isDark={isDark} />;
          case 'error_notice':
            return <ErrorNoticeView key={idx} block={block} isDark={isDark} />;
          case 'verifiable_source':
            return <VerifiableSourceView key={idx} block={block} isDark={isDark} />;
          case 'admin_users_list':
            return <AdminUsersListView key={idx} block={block} isDark={isDark} onSelectUser={onSelectAdminUser} />;
          case 'admin_confirmation':
            return <AdminConfirmationView key={idx} block={block} isDark={isDark} onConfirmAction={onConfirmAdminAction} />;
          case 'admin_missing_fields':
            return <AdminMissingFieldsView key={idx} block={block} isDark={isDark} onSubmitForm={onSubmitAdminForm} />;
          case 'admin_exercises_created':
            return <AdminExercisesCreatedView key={idx} block={block} isDark={isDark} onNavigate={onNavigate} />;
          case 'admin_action_result':
            return <AdminActionResultView key={idx} block={block} isDark={isDark} />;
          case 'admin_health_audit':
            return <AdminHealthAuditView key={idx} block={block} isDark={isDark} onRunPrompt={onRunSuggestedPrompt} />;
          default:
            return null;
        }
      })}
    </div>
  );
};

export { ExternalLink };
