import React from 'react';
import {
  AttendanceCellRecord,
  AttendanceMark,
  AttendancePlayer,
  ResolvedSession,
  SPANISH_MONTHS,
  computePlayerMonthlyStats,
} from '../../lib/attendanceCalendar';
import crestEmblemImg from '../../assets/images/sportpro_crest_emblem_1796738274937.jpg';

export interface AttendanceSheetDocumentProps {
  institutionName: string;
  institutionInitials: string;
  institutionPrimaryColor: string;
  institutionLogoUrl?: string;
  month: number;
  year: number;
  categoryLabel: string;
  professorName: string;
  teamOrActivity?: string;
  includeStatsColumns?: boolean;
  players: AttendancePlayer[];
  sessions: ResolvedSession[];
  monthMatrix: Record<string, Record<string, AttendanceCellRecord>>;
  referenceTodayISO?: string;
  compact?: boolean;
}

function getPrintCellStyle(mark: AttendanceMark, isHoliday: boolean): { bg: string; color: string } {
  if (isHoliday) return { bg: '#f1f5f9', color: '#64748b' };
  switch (mark) {
    case 'P':
      return { bg: '#d1fae5', color: '#15803d' };
    case 'A':
      return { bg: '#fecaca', color: '#b91c1c' };
    case 'T':
      return { bg: '#fef3c7', color: '#b45309' };
    case 'J':
      return { bg: '#dbeafe', color: '#1d4ed8' };
    default:
      return { bg: '#ffffff', color: '#0f172a' };
  }
}

export const AttendanceSheetDocument: React.FC<AttendanceSheetDocumentProps> = ({
  institutionName,
  institutionInitials,
  institutionPrimaryColor,
  institutionLogoUrl,
  month,
  year,
  categoryLabel,
  professorName,
  teamOrActivity,
  includeStatsColumns = false,
  players,
  sessions,
  monthMatrix,
  referenceTodayISO,
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  const monthName = SPANISH_MONTHS[month - 1]?.toUpperCase() || '';
  const crestSrc = institutionLogoUrl || crestEmblemImg;

  return (
    <div
      className="bg-white text-[#0f172a] w-full rounded-sm"
      style={{
        fontFamily: "'Plus Jakarta Sans', 'Outfit', Arial, sans-serif",
        padding: compact ? '14px' : '22px',
      }}
    >
      {/* Institutional Document Header */}
      <div className="grid grid-cols-12 items-end gap-3 pb-2.5 border-b-2 border-[#0f172a]">
        <div className="col-span-4 space-y-1.5">
          <div className="flex items-center gap-2.5">
            {!imgFailed ? (
              <img
                src={crestSrc}
                alt={`Escudo ${institutionName}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-9 h-9 object-contain rounded-sm shrink-0 bg-white"
              />
            ) : (
              <div
                className="w-9 h-9 rounded-sm flex items-center justify-center text-white font-bold text-xs shrink-0"
                style={{ backgroundColor: institutionPrimaryColor || '#C83246' }}
              >
                {institutionInitials}
              </div>
            )}
            <span className="text-xs sm:text-sm font-semibold tracking-wide text-[#334155] uppercase leading-tight">
              {institutionName}
            </span>
          </div>
          <p className="text-xs font-bold text-[#0f172a]">
            Categoría: <span className="font-semibold">{categoryLabel}</span>
          </p>
        </div>

        <div className="col-span-4 text-center space-y-0.5">
          <h2 className="text-base sm:text-xl font-extrabold tracking-tight text-[#0f172a] uppercase leading-none">
            PLANILLA DE ASISTENCIA
          </h2>
          <p className="text-xs sm:text-sm font-bold text-[#0f172a] uppercase tracking-wide">
            {monthName} {year}
          </p>
          {teamOrActivity && (
            <p className="text-[11px] text-[#475569] font-medium">{teamOrActivity}</p>
          )}
        </div>

        <div className="col-span-4 text-right">
          <p className="text-xs font-bold text-[#0f172a]">
            Profesor: <span className="font-semibold">{professorName}</span>
          </p>
        </div>
      </div>

      {/* Main Attendance Matrix Table */}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="bg-[#111827] text-white">
              <th
                className="border border-[#334155] py-2 px-1.5 text-center font-bold w-9"
                style={{ backgroundColor: '#111827', color: '#ffffff' }}
              >
                N°
              </th>
              <th
                className="border border-[#334155] py-2 px-2.5 text-left font-bold min-w-[180px]"
                style={{ backgroundColor: '#111827', color: '#ffffff' }}
              >
                APELLIDOS Y NOMBRES
              </th>
              {sessions.map((ses, sIdx) => (
                <th
                  key={`${ses.id}_${sIdx}`}
                  className="border border-[#334155] py-1.5 px-1 text-center font-bold min-w-[42px] leading-tight"
                  style={{ backgroundColor: '#111827', color: '#ffffff' }}
                >
                  <div>{ses.shortDay}</div>
                  <div className="font-mono tabular-nums text-[10px] font-semibold">{ses.ddmm}</div>
                </th>
              ))}
              {includeStatsColumns && (
                <>
                  <th className="border border-[#334155] py-1.5 px-1 text-center font-bold w-8" style={{ backgroundColor: '#111827', color: '#ffffff' }}>P</th>
                  <th className="border border-[#334155] py-1.5 px-1 text-center font-bold w-8" style={{ backgroundColor: '#111827', color: '#ffffff' }}>A</th>
                  <th className="border border-[#334155] py-1.5 px-1 text-center font-bold w-8" style={{ backgroundColor: '#111827', color: '#ffffff' }}>T</th>
                  <th className="border border-[#334155] py-1.5 px-1 text-center font-bold w-8" style={{ backgroundColor: '#111827', color: '#ffffff' }}>J</th>
                  <th className="border border-[#334155] py-1.5 px-1 text-center font-bold w-10" style={{ backgroundColor: '#111827', color: '#ffffff' }}>%</th>
                </>
              )}
            </tr>
          </thead>

          <tbody>
            {players.length === 0 ? (
              <tr>
                <td
                  colSpan={2 + sessions.length + (includeStatsColumns ? 5 : 0)}
                  className="border border-[#94a3b8] py-6 text-center text-xs text-slate-500"
                >
                  No hay jugadores asignados a la selección actual.
                </td>
              </tr>
            ) : (
              players.map((player, idx) => {
                const stats = includeStatsColumns
                  ? computePlayerMonthlyStats(player.id, sessions, monthMatrix, referenceTodayISO)
                  : null;
                return (
                  <tr key={`${player.id}_${idx}`}>
                    <td className="border border-[#94a3b8] py-1.5 px-1.5 text-center font-mono tabular-nums text-[#0f172a] bg-white">
                      {idx + 1}
                    </td>
                    <td className="border border-[#94a3b8] py-1.5 px-2.5 text-left font-medium text-[#0f172a] bg-white uppercase whitespace-nowrap">
                      {player.fullName}
                    </td>
                    {sessions.map((ses, sIdx2) => {
                      const mark = ses.isHoliday ? '' : monthMatrix[ses.id]?.[player.id]?.mark || '';
                      const style = getPrintCellStyle(mark, ses.isHoliday);
                      return (
                        <td
                          key={`${ses.id}_${player.id}_${sIdx2}`}
                          className="border border-[#94a3b8] py-1.5 px-1 text-center font-bold font-mono tabular-nums"
                          style={{ backgroundColor: style.bg, color: style.color }}
                        >
                          {ses.isHoliday ? '—' : mark}
                        </td>
                      );
                    })}
                    {includeStatsColumns && stats && (
                      <>
                        <td className="border border-[#94a3b8] py-1.5 px-1 text-center font-mono tabular-nums font-semibold bg-white text-[#15803d]">
                          {stats.present}
                        </td>
                        <td className="border border-[#94a3b8] py-1.5 px-1 text-center font-mono tabular-nums font-semibold bg-white text-[#b91c1c]">
                          {stats.absent}
                        </td>
                        <td className="border border-[#94a3b8] py-1.5 px-1 text-center font-mono tabular-nums font-semibold bg-white text-[#b45309]">
                          {stats.late}
                        </td>
                        <td className="border border-[#94a3b8] py-1.5 px-1 text-center font-mono tabular-nums font-semibold bg-white text-[#1d4ed8]">
                          {stats.justified}
                        </td>
                        <td className="border border-[#94a3b8] py-1.5 px-1 text-center font-mono tabular-nums font-bold bg-white text-[#0f172a]">
                          {stats.ratePct}%
                        </td>
                      </>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Document Footer Legend */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#475569]">
        <span>
          Referencias: P = Presente (verde) · A = Ausente (rojo) · T = Tarde (amarillo) · J = Ausencia justificada (azul) · — = Feriado / Sin actividad
        </span>
        <span className="font-mono">
          {players.length} participantes · {sessions.filter((s) => !s.isHoliday).length} sesiones programadas
        </span>
      </div>
    </div>
  );
};
