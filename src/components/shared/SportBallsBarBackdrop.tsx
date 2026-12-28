import React from 'react';

type SportBallKind =
  | 'soccer'
  | 'basketball'
  | 'volleyball'
  | 'tennis'
  | 'rugby'
  | 'baseball'
  | 'padel'
  | 'hockey'
  | 'handball';

interface SportBallSvgProps {
  kind: SportBallKind;
  size: number;
  isDark: boolean;
}

const SportBallSvg: React.FC<SportBallSvgProps> = ({ kind, size, isDark }) => {
  const strokeMain = isDark ? '#0f172a' : '#1e293b';

  switch (kind) {
    case 'soccer':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10.2" fill="#f8fafc" stroke={strokeMain} strokeWidth="1.4" />
          <polygon points="12,7.2 16,10.1 14.4,14.8 9.6,14.8 8,10.1" fill="#0f172a" />
          <path
            d="M12 7.2V2.4M16 10.1L20.8 8.3M14.4 14.8L17.6 19.3M9.6 14.8L6.4 19.3M8 10.1L3.2 8.3"
            stroke="#0f172a"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'basketball':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10.2" fill="#f97316" stroke="#7c2d12" strokeWidth="1.4" />
          <path d="M12 1.8V22.2M1.8 12H22.2" stroke="#431407" strokeWidth="1.2" />
          <path d="M5.2 4.5C9.2 8.4 9.2 15.6 5.2 19.5" stroke="#431407" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M18.8 4.5C14.8 8.4 14.8 15.6 18.8 19.5" stroke="#431407" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'volleyball':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10.2" fill="#fef3c7" stroke={strokeMain} strokeWidth="1.4" />
          <path d="M12 12C12 7.2 15.5 3.6 19.2 5" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 12C7.8 14.2 3.8 13.4 2.4 9.6" stroke="#eab308" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 12C15 15.6 15.5 19.4 12.2 21.8" stroke="#0284c7" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="12" r="10.2" stroke={strokeMain} strokeWidth="1.3" />
        </svg>
      );
    case 'tennis':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10.2" fill="#bef264" stroke="#3f6212" strokeWidth="1.4" />
          <path
            d="M4.8 5.2C8.4 8.6 8.4 15.4 4.8 18.8M19.2 5.2C15.6 8.6 15.6 15.4 19.2 18.8"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'rugby':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <ellipse
            cx="12"
            cy="12"
            rx="10.5"
            ry="6.8"
            transform="rotate(-24 12 12)"
            fill="#b45309"
            stroke="#451a03"
            strokeWidth="1.4"
          />
          <path
            d="M8.2 13.7L15.8 10.3M10.2 11.4L11.2 13.6M12 10.6L13 12.8M13.8 9.8L14.8 12"
            stroke="#fef2f2"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'baseball':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10.2" fill="#ffffff" stroke={strokeMain} strokeWidth="1.4" />
          <path
            d="M6.4 4.4C9.5 8.5 9.5 15.5 6.4 19.6M17.6 4.4C14.5 8.5 14.5 15.5 17.6 19.6"
            stroke="#C83246"
            strokeWidth="1.4"
            strokeDasharray="2 1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'padel':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#E3C15B" stroke="#854d0e" strokeWidth="1.4" />
          <path
            d="M4.2 6.8C8.2 9.4 8.2 14.6 4.2 17.2M19.8 6.8C15.8 9.4 15.8 14.6 19.8 17.2"
            stroke="#2B8499"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'hockey':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.8" fill="#5A9BE2" stroke="#1E3A5F" strokeWidth="1.4" />
          <circle cx="9" cy="8.5" r="1.1" fill="#e0f2fe" />
          <circle cx="14.5" cy="9" r="1.1" fill="#e0f2fe" />
          <circle cx="11.5" cy="13.5" r="1.1" fill="#e0f2fe" />
          <circle cx="15.5" cy="14.5" r="1" fill="#e0f2fe" />
          <circle cx="8" cy="14" r="1" fill="#e0f2fe" />
        </svg>
      );
    case 'handball':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10.2" fill="#B63A4E" stroke="#6E1E2E" strokeWidth="1.4" />
          <polygon points="12,7.6 15.8,10.4 14.3,14.9 9.7,14.9 8.2,10.4" fill="#D47484" stroke="#fff1f2" strokeWidth="1" />
          <path d="M12 7.6V2.4M15.8 10.4L20.8 8.8M8.2 10.4L3.2 8.8M9.7 14.9L6.8 19.6M14.3 14.9L17.2 19.6" stroke="#fff1f2" strokeWidth="1.1" />
        </svg>
      );
  }
};

interface BallSpec {
  id: string;
  kind: SportBallKind;
  size: number;
  offsetPct: number;
  durationSec: number;
  delaySec: number;
  reverse?: boolean;
  bobDurationSec: number;
}

const TOP_BAR_BALLS: BallSpec[] = [
  { id: 't1', kind: 'soccer', size: 17, offsetPct: 16, durationSec: 17, delaySec: -2, bobDurationSec: 4.2 },
  { id: 't2', kind: 'basketball', size: 16, offsetPct: 54, durationSec: 21, delaySec: -11, reverse: true, bobDurationSec: 5.0 },
  { id: 't3', kind: 'tennis', size: 14, offsetPct: 26, durationSec: 15, delaySec: -6, bobDurationSec: 3.6 },
  { id: 't4', kind: 'volleyball', size: 16, offsetPct: 60, durationSec: 23, delaySec: -15, bobDurationSec: 4.8 },
  { id: 't5', kind: 'rugby', size: 18, offsetPct: 22, durationSec: 19, delaySec: -9, reverse: true, bobDurationSec: 4.5 },
  { id: 't6', kind: 'baseball', size: 14, offsetPct: 56, durationSec: 16, delaySec: -4, bobDurationSec: 3.9 },
  { id: 't7', kind: 'padel', size: 15, offsetPct: 30, durationSec: 20, delaySec: -13, reverse: true, bobDurationSec: 4.4 },
  { id: 't8', kind: 'hockey', size: 14, offsetPct: 62, durationSec: 18, delaySec: -8, bobDurationSec: 4.1 },
  { id: 't9', kind: 'handball', size: 16, offsetPct: 18, durationSec: 22, delaySec: -18, reverse: true, bobDurationSec: 5.2 },
];

const LEFT_BAR_BALLS: BallSpec[] = [
  { id: 'l1', kind: 'soccer', size: 18, offsetPct: 14, durationSec: 18, delaySec: -3, bobDurationSec: 4.6 },
  { id: 'l2', kind: 'basketball', size: 17, offsetPct: 68, durationSec: 22, delaySec: -12, reverse: true, bobDurationSec: 5.1 },
  { id: 'l3', kind: 'tennis', size: 14, offsetPct: 42, durationSec: 15, delaySec: -7, bobDurationSec: 3.8 },
  { id: 'l4', kind: 'volleyball', size: 17, offsetPct: 22, durationSec: 24, delaySec: -16, reverse: true, bobDurationSec: 4.9 },
  { id: 'l5', kind: 'rugby', size: 18, offsetPct: 72, durationSec: 20, delaySec: -10, bobDurationSec: 4.3 },
  { id: 'l6', kind: 'baseball', size: 14, offsetPct: 34, durationSec: 17, delaySec: -1, reverse: true, bobDurationSec: 4.0 },
  { id: 'l7', kind: 'padel', size: 15, offsetPct: 58, durationSec: 21, delaySec: -14, bobDurationSec: 4.7 },
  { id: 'l8', kind: 'hockey', size: 14, offsetPct: 16, durationSec: 19, delaySec: -6, reverse: true, bobDurationSec: 4.2 },
  { id: 'l9', kind: 'handball', size: 16, offsetPct: 50, durationSec: 23, delaySec: -19, bobDurationSec: 5.0 },
];

const RIGHT_BAR_BALLS: BallSpec[] = [
  { id: 'r1', kind: 'basketball', size: 18, offsetPct: 22, durationSec: 19, delaySec: -4, reverse: true, bobDurationSec: 4.8 },
  { id: 'r2', kind: 'soccer', size: 17, offsetPct: 64, durationSec: 22, delaySec: -13, bobDurationSec: 4.5 },
  { id: 'r3', kind: 'padel', size: 15, offsetPct: 36, durationSec: 16, delaySec: -8, reverse: true, bobDurationSec: 3.9 },
  { id: 'r4', kind: 'rugby', size: 18, offsetPct: 70, durationSec: 24, delaySec: -17, bobDurationSec: 5.2 },
  { id: 'r5', kind: 'volleyball', size: 16, offsetPct: 18, durationSec: 20, delaySec: -11, reverse: true, bobDurationSec: 4.4 },
  { id: 'r6', kind: 'tennis', size: 14, offsetPct: 54, durationSec: 15, delaySec: -2, bobDurationSec: 3.7 },
  { id: 'r7', kind: 'hockey', size: 15, offsetPct: 30, durationSec: 21, delaySec: -15, reverse: true, bobDurationSec: 4.6 },
  { id: 'r8', kind: 'baseball', size: 14, offsetPct: 68, durationSec: 18, delaySec: -6, bobDurationSec: 4.1 },
  { id: 'r9', kind: 'handball', size: 16, offsetPct: 44, durationSec: 23, delaySec: -20, reverse: true, bobDurationSec: 5.0 },
];

interface SportBallsBarBackdropProps {
  variant: 'top' | 'left' | 'right';
  isDark: boolean;
}

export const SportBallsBarBackdrop: React.FC<SportBallsBarBackdropProps> = React.memo(({ variant, isDark }) => {
  const balls =
    variant === 'top' ? TOP_BAR_BALLS : variant === 'left' ? LEFT_BAR_BALLS : RIGHT_BAR_BALLS;

  const isHorizontal = variant === 'top';

  return (
    <div
      aria-hidden="true"
      style={{ contain: 'layout style paint' }}
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden select-none ${
        isDark ? 'opacity-[0.28]' : 'opacity-[0.32]'
      }`}
    >
      {balls.map((b) => (
        <div
          key={b.id}
          className={`absolute ${
            isHorizontal ? 'inset-x-0' : 'inset-y-0'
          } ${
            isHorizontal
              ? b.reverse
                ? 'sp-ball-track-x-rev'
                : 'sp-ball-track-x'
              : b.reverse
              ? 'sp-ball-track-y-rev'
              : 'sp-ball-track-y'
          }`}
          style={{
            top: isHorizontal ? `${b.offsetPct}%` : undefined,
            left: isHorizontal ? undefined : `${b.offsetPct}%`,
            animationDuration: `${b.durationSec}s`,
            animationDelay: `${b.delaySec}s`,
          }}
        >
          <div
            className={`inline-block ${isHorizontal ? 'sp-ball-bob-spin' : 'sp-ball-sway-spin'}`}
            style={{
              animationDuration: `${b.bobDurationSec}s`,
              animationDelay: `${b.delaySec * 0.4}s`,
            }}
          >
            <SportBallSvg kind={b.kind} size={b.size} isDark={isDark} />
          </div>
        </div>
      ))}
    </div>
  );
});
