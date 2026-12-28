import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, X } from 'lucide-react';

interface ClockTimeInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  isDark: boolean;
  label?: string;
  inputClassName?: string;
}

function parseHHMM(raw: string): { hour: number; minute: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec((raw || '').trim());
  if (!m) return { hour: 16, minute: 0 };
  const h = Math.max(0, Math.min(23, Number(m[1]) || 0));
  const min = Math.max(0, Math.min(59, Number(m[2]) || 0));
  return { hour: h, minute: min };
}

function formatHHMM(hour: number, minute: number): string {
  const h = ((hour % 24) + 24) % 24;
  const m = ((minute % 60) + 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const OUTER_HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const INNER_HOURS = [0, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
const MINUTE_TICKS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const QUICK_PRESETS = ['09:00', '14:30', '15:10', '16:00', '16:30', '19:00', '20:30'];

export const ClockTimeInput: React.FC<ClockTimeInputProps> = ({
  value,
  onChange,
  disabled = false,
  isDark,
  label = 'Seleccionar hora',
  inputClassName = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<'hours' | 'minutes'>('hours');
  const parsed = parseHHMM(value);
  const [draftHour, setDraftHour] = useState(parsed.hour);
  const [draftMinute, setDraftMinute] = useState(parsed.minute);

  useEffect(() => {
    if (isOpen) {
      const next = parseHHMM(value);
      setDraftHour(next.hour);
      setDraftMinute(next.minute);
      setMode('hours');
    }
  }, [isOpen, value]);

  const applyTime = (h: number, m: number, closeAfter = false) => {
    const formatted = formatHHMM(h, m);
    onChange(formatted);
    if (closeAfter) {
      setIsOpen(false);
    }
  };

  // Compute hand angle and radius for the 224x224 clock face (center = 112, 112)
  const isInnerHour = draftHour === 0 || draftHour >= 13;
  const handAngleDeg =
    mode === 'hours' ? (draftHour % 12) * 30 - 90 : draftMinute * 6 - 90;
  const handLength = mode === 'hours' ? (isInnerHour ? 56 : 86) : 84;
  const handRad = (handAngleDeg * Math.PI) / 180;
  const handTipX = 112 + Math.cos(handRad) * handLength;
  const handTipY = 112 + Math.sin(handRad) * handLength;

  return (
    <>
      <div className="relative flex items-center">
        <input
          type="time"
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ colorScheme: isDark ? 'dark' : 'light' }}
          className={`${inputClassName} pr-9 tabular-nums [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:pointer-events-none [&::-webkit-calendar-picker-indicator]:w-0`}
        />
        <button
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setIsOpen(true)}
          title={`Abrir reloj (${label})`}
          aria-label={`Abrir reloj para ${label}`}
          className={`absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            isDark
              ? 'text-rose-400 hover:bg-rose-500/20 hover:text-rose-300'
              : 'text-rose-600 hover:bg-rose-50 hover:text-rose-700'
          }`}
        >
          <Clock className="h-4 w-4" />
        </button>
      </div>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-[330px] rounded-2xl border p-4 shadow-2xl space-y-4 ${
                isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-100'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-rose-500" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    {label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Cerrar reloj"
                  className={`rounded-lg p-1 cursor-pointer ${
                    isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Digital Display Toggle (Hours : Minutes) */}
              <div className="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMode('hours')}
                  className={`rounded-xl px-4 py-2 text-2xl font-display font-extrabold tabular-nums cursor-pointer transition ${
                    mode === 'hours'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : isDark
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {String(draftHour).padStart(2, '0')}
                </button>
                <span className="text-2xl font-extrabold text-slate-400">:</span>
                <button
                  type="button"
                  onClick={() => setMode('minutes')}
                  className={`rounded-xl px-4 py-2 text-2xl font-display font-extrabold tabular-nums cursor-pointer transition ${
                    mode === 'minutes'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : isDark
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {String(draftMinute).padStart(2, '0')}
                </button>
                <span className="ml-1 text-xs font-bold text-slate-400">hs</span>
              </div>

              <p className="text-center text-[11px] text-slate-400">
                {mode === 'hours'
                  ? 'Tocá la hora en el reloj (exterior 01–12 · interior 13–00)'
                  : 'Tocá los minutos en el reloj o ajustá minuto exacto'}
              </p>

              {/* Analog Circular Clock Face */}
              <div className="flex justify-center">
                <div
                  className={`relative h-[224px] w-[224px] rounded-full border select-none ${
                    isDark
                      ? 'bg-slate-950 border-slate-800'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  {/* Clock Hand SVG */}
                  <svg
                    width="224"
                    height="224"
                    viewBox="0 0 224 224"
                    className="pointer-events-none absolute inset-0"
                  >
                    <line
                      x1="112"
                      y1="112"
                      x2={handTipX}
                      y2={handTipY}
                      stroke="#e11d48"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <circle cx="112" cy="112" r="4" fill="#e11d48" />
                    <circle cx={handTipX} cy={handTipY} r="15" fill="#e11d48" fillOpacity="0.22" />
                  </svg>

                  {mode === 'hours' ? (
                    <>
                      {/* Outer 1..12 */}
                      {OUTER_HOURS.map((hr, idx) => {
                        const angle = ((idx * 30 - 90) * Math.PI) / 180;
                        const x = 112 + Math.cos(angle) * 86;
                        const y = 112 + Math.sin(angle) * 86;
                        const active = draftHour === hr;
                        return (
                          <button
                            key={hr}
                            type="button"
                            onClick={() => {
                              setDraftHour(hr);
                              applyTime(hr, draftMinute, false);
                              setMode('minutes');
                            }}
                            style={{ left: `${x}px`, top: `${y}px` }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 h-8 w-8 rounded-full text-xs font-bold tabular-nums flex items-center justify-center cursor-pointer transition ${
                              active
                                ? 'bg-rose-600 text-white'
                                : isDark
                                ? 'text-slate-100 hover:bg-slate-800'
                                : 'text-slate-800 hover:bg-slate-200'
                            }`}
                          >
                            {String(hr).padStart(2, '0')}
                          </button>
                        );
                      })}
                      {/* Inner 00, 13..23 */}
                      {INNER_HOURS.map((hr, idx) => {
                        const angle = ((idx * 30 - 90) * Math.PI) / 180;
                        const x = 112 + Math.cos(angle) * 56;
                        const y = 112 + Math.sin(angle) * 56;
                        const active = draftHour === hr;
                        return (
                          <button
                            key={hr}
                            type="button"
                            onClick={() => {
                              setDraftHour(hr);
                              applyTime(hr, draftMinute, false);
                              setMode('minutes');
                            }}
                            style={{ left: `${x}px`, top: `${y}px` }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 h-7 w-7 rounded-full text-[11px] font-semibold tabular-nums flex items-center justify-center cursor-pointer transition ${
                              active
                                ? 'bg-rose-600 text-white font-bold'
                                : isDark
                                ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                                : 'text-slate-500 hover:bg-slate-200 hover:text-slate-900'
                            }`}
                          >
                            {String(hr).padStart(2, '0')}
                          </button>
                        );
                      })}
                    </>
                  ) : (
                    <>
                      {MINUTE_TICKS.map((min, idx) => {
                        const angle = ((idx * 30 - 90) * Math.PI) / 180;
                        const x = 112 + Math.cos(angle) * 84;
                        const y = 112 + Math.sin(angle) * 84;
                        const active = draftMinute === min;
                        return (
                          <button
                            key={min}
                            type="button"
                            onClick={() => {
                              setDraftMinute(min);
                              applyTime(draftHour, min, false);
                            }}
                            style={{ left: `${x}px`, top: `${y}px` }}
                            className={`absolute -translate-x-1/2 -translate-y-1/2 h-8 w-8 rounded-full text-xs font-bold tabular-nums flex items-center justify-center cursor-pointer transition ${
                              active
                                ? 'bg-rose-600 text-white'
                                : isDark
                                ? 'text-slate-100 hover:bg-slate-800'
                                : 'text-slate-800 hover:bg-slate-200'
                            }`}
                          >
                            {String(min).padStart(2, '0')}
                          </button>
                        );
                      })}
                    </>
                  )}
                </div>
              </div>

              {/* Fine minute adjuster */}
              {mode === 'minutes' && (
                <div className="flex items-center justify-center gap-1.5">
                  {[-5, -1, 1, 5].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => {
                        const nextMin = ((draftMinute + delta) % 60 + 60) % 60;
                        setDraftMinute(nextMin);
                        applyTime(draftHour, nextMin, false);
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold tabular-nums cursor-pointer ${
                        isDark
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {delta > 0 ? `+${delta}m` : `${delta}m`}
                    </button>
                  ))}
                </div>
              )}

              {/* Quick presets */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {QUICK_PRESETS.map((preset) => {
                  const active = formatHHMM(draftHour, draftMinute) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        const p = parseHHMM(preset);
                        setDraftHour(p.hour);
                        setDraftMinute(p.minute);
                        applyTime(p.hour, p.minute, false);
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold tabular-nums cursor-pointer ${
                        active
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : isDark
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    const h = now.getHours();
                    const m = now.getMinutes();
                    setDraftHour(h);
                    setDraftMinute(m);
                    applyTime(h, m, false);
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Ahora
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      isDark
                        ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Cerrar
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTime(draftHour, draftMinute, true)}
                    className="rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-rose-500 cursor-pointer"
                  >
                    Aceptar
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
