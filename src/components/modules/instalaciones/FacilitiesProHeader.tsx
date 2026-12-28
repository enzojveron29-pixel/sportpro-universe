import React from 'react';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Filter,
  Globe2,
  Layers,
  Maximize2,
  Minimize2,
  Search,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Users,
  Wrench,
} from 'lucide-react';
import { FacilityProDiscipline, FacilityProStatus } from '../../../types/facilitiesPro';

export type FacilitiesProMode = '2d' | '3d';

interface FacilitiesProHeaderProps {
  institutionName: string;
  institutionCode?: string;
  mode: FacilitiesProMode;
  onChangeMode: (mode: FacilitiesProMode) => void;
  stats: {
    total: number;
    available: number;
    occupied: number;
    todayReservations: number;
    pendingMaintenance: number;
    upcomingActivities: number;
  };
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  disciplineFilter: 'Todas' | FacilityProDiscipline;
  onChangeDiscipline: (d: 'Todas' | FacilityProDiscipline) => void;
  statusFilter: 'Todos' | FacilityProStatus;
  onChangeStatus: (s: 'Todos' | FacilityProStatus) => void;
  canEdit: boolean;
  editorOpen: boolean;
  onToggleEditor: () => void;
  onOpenCalendar: () => void;
  onOpenMaintenance: () => void;
  onOpenSettings: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

const DISCIPLINES: Array<'Todas' | FacilityProDiscipline> = [
  'Todas',
  'Fútbol',
  'Futsal',
  'Básquet',
  'Vóley',
  'Hockey',
  'Sóftbol / Béisbol',
  'Natación',
  'Gimnasio / Fuerza',
  'Atletismo',
  'Servicios & Edificios',
  'Recreación',
];

const STATUSES: Array<'Todos' | FacilityProStatus> = [
  'Todos',
  'Disponible',
  'Ocupado',
  'Reservado',
  'Mantenimiento',
  'Fuera de servicio',
];

export const FacilitiesProHeader: React.FC<FacilitiesProHeaderProps> = ({
  institutionName,
  institutionCode,
  mode,
  onChangeMode,
  stats,
  searchQuery,
  onChangeSearch,
  disciplineFilter,
  onChangeDiscipline,
  statusFilter,
  onChangeStatus,
  canEdit,
  editorOpen,
  onToggleEditor,
  onOpenCalendar,
  onOpenMaintenance,
  onOpenSettings,
  isFullscreen,
  onToggleFullscreen,
}) => {
  return (
    <div className="rounded-2xl border border-white/[0.1] bg-[#0B0E14] text-slate-100 shadow-2xl overflow-hidden">
      {/* Top Neon Crimson Accent Bar & Title */}
      <div className="relative px-4 py-3.5 sm:px-5 bg-gradient-to-r from-[#12070b] via-[#151822] to-[#0B0E14] border-b border-white/[0.08]">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-600 via-red-500 to-rose-700" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-red-700 flex items-center justify-center shadow-lg shadow-rose-600/30 shrink-0">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black tracking-tight uppercase text-white">
                  INSTALACIONES Y ESPACIOS <span className="text-rose-500">PRO</span>
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-white/[0.07] border border-white/[0.1] text-[10px] font-mono text-slate-300 truncate max-w-[220px]">
                  {institutionName}
                  {institutionCode ? ` · ${institutionCode}` : ''}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Plataforma arquitectónica 2D + Complejo deportivo virtual 3D fotorealista
              </p>
            </div>
          </div>

          {/* Animated Mode Switcher [ MODO 2D ] [ MODO 3D ] */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative inline-flex p-1 rounded-xl bg-black/60 border border-white/[0.12] shadow-inner">
              <button
                type="button"
                onClick={() => onChangeMode('2d')}
                className={`relative z-10 px-3.5 py-1.5 rounded-lg text-xs font-extrabold tracking-wide flex items-center gap-1.5 transition-all cursor-pointer ${
                  mode === '2d'
                    ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-md shadow-rose-600/35'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>MODO 2D</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('3d')}
                className={`relative z-10 px-3.5 py-1.5 rounded-lg text-xs font-extrabold tracking-wide flex items-center gap-1.5 transition-all cursor-pointer ${
                  mode === '3d'
                    ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-md shadow-rose-600/35'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" />
                <span>MODO 3D</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-200 transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 6 Live Complex KPIs */}
        <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-2.5">
            <Building2 className="w-4 h-4 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-black tabular-nums text-white leading-none">{stats.total}</div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">Instalaciones</div>
            </div>
          </div>

          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-black tabular-nums text-emerald-400 leading-none">
                {stats.available}
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">Disponibles</div>
            </div>
          </div>

          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-2.5">
            <Users className="w-4 h-4 text-rose-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-black tabular-nums text-rose-400 leading-none">
                {stats.occupied}
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">Ocupadas</div>
            </div>
          </div>

          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-2.5">
            <CalendarDays className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-black tabular-nums text-amber-300 leading-none">
                {stats.todayReservations}
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">Reservas del día</div>
            </div>
          </div>

          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-orange-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-black tabular-nums text-orange-300 leading-none">
                {stats.pendingMaintenance}
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">Mantenimientos</div>
            </div>
          </div>

          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-black tabular-nums text-indigo-300 leading-none">
                {stats.upcomingActivities}
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">Próx. actividades</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Operations Action Bar */}
      <div className="px-4 py-2.5 bg-[#0F131C] flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Buscar instalación, código o sector..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#090C11] border border-white/[0.1] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <select
              value={disciplineFilter}
              onChange={(e) =>
                onChangeDiscipline(e.target.value as 'Todas' | FacilityProDiscipline)
              }
              className="px-2.5 py-1.5 rounded-lg bg-[#090C11] border border-white/[0.1] text-slate-200 focus:outline-none focus:border-rose-500"
            >
              {DISCIPLINES.map((d) => (
                <option key={d} value={d}>
                  {d === 'Todas' ? 'Disciplina: Todas' : d}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => onChangeStatus(e.target.value as 'Todos' | FacilityProStatus)}
              className="px-2.5 py-1.5 rounded-lg bg-[#090C11] border border-white/[0.1] text-slate-200 focus:outline-none focus:border-rose-500"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === 'Todos' ? 'Estado: Todos' : s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenCalendar}
            className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-100 font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <CalendarDays className="w-3.5 h-3.5 text-amber-400" />
            <span>Calendario & Reservas</span>
          </button>

          <button
            type="button"
            onClick={onOpenMaintenance}
            className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-100 font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5 text-orange-400" />
            <span>Mantenimiento</span>
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={onToggleEditor}
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                editorOpen
                  ? 'bg-rose-600 border-rose-500 text-white'
                  : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.1] text-slate-100'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{editorOpen ? 'Cerrar Editor' : 'Administración / Editor'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
            title="Configuración gráfica, horario y avatar"
          >
            <Settings className="w-3.5 h-3.5 text-slate-300" />
            <span className="hidden sm:inline">Config</span>
          </button>
        </div>
      </div>
    </div>
  );
};
