import React, { useId, useState } from 'react';
import { SplashScreenConfig } from '../../types/startup';

interface LogoAnimationProps {
  config: SplashScreenConfig;
  reducedMotion: boolean;
  compact?: boolean;
  sequenceKey?: number;
}

export const OfficialSplashShieldSvg: React.FC<{
  colors: SplashScreenConfig['colors'];
  className?: string;
}> = ({ colors, className = 'w-24 h-28' }) => {
  const uid = useId().replace(/:/g, '');
  const rimId = `spSplashRim_${uid}`;
  const metalId = `spSplashMetal_${uid}`;

  return (
    <svg viewBox="0 0 120 132" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={rimId} x1="12" y1="14" x2="108" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={colors.redLuminous} />
          <stop offset="52%" stopColor={colors.redIntense} />
          <stop offset="100%" stopColor={colors.redDark} />
        </linearGradient>
        <linearGradient id={metalId} x1="36" y1="38" x2="90" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={colors.textWhite} />
          <stop offset="58%" stopColor={colors.textWhite} stopOpacity="0.88" />
          <stop offset="100%" stopColor={colors.redIntense} stopOpacity="0.65" />
        </linearGradient>
      </defs>
      {/* Top Star */}
      <path
        d="M60 2L63.1 9.1L70.8 9.8L65 14.9L66.8 22.4L60 18.4L53.2 22.4L55 14.9L49.2 9.8L56.9 9.1L60 2Z"
        fill={colors.redLuminous}
      />
      {/* Outer Shield */}
      <path
        d="M60 24L104 38V72C104 97 84 115 60 126C36 115 16 97 16 72V38L60 24Z"
        fill={colors.bgDeep}
        stroke={`url(#${rimId})`}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* Inner Bevel */}
      <path
        d="M60 32L95 43.5V71C95 91.5 79 106.5 60 116.5C41 106.5 25 91.5 25 71V43.5L60 32Z"
        fill={colors.bgCharcoal}
        stroke={colors.redDark}
        strokeWidth="1.6"
      />
      {/* Stylized S Emblem */}
      <path
        d="M84 44H42L35 58H72L67 66H38L34 75L58 92L42 92L38 100H78L86 84L53 68L57 62H81L84 44Z"
        fill={`url(#${rimId})`}
      />
      <path
        d="M58 62H82L85 52H53L58 62ZM48 80L69 91L63 99H41L48 80Z"
        fill={`url(#${metalId})`}
      />
    </svg>
  );
};

export const LogoAnimation: React.FC<LogoAnimationProps> = ({
  config,
  reducedMotion,
  compact = false,
  sequenceKey = 0,
}) => {
  const [customImgFailed, setCustomImgFailed] = useState(false);
  const { colors, effects, animationsEnabled, logoMode, customLogoUrl } = config;
  const animate = animationsEnabled && !reducedMotion;

  const useCustomLogo = logoMode === 'custom_url' && Boolean(customLogoUrl) && !customImgFailed;
  const stageSizeClass = compact
    ? 'w-28 h-28 sm:w-32 sm:h-32'
    : 'w-36 h-36 sm:w-44 sm:h-44';
  const shieldSizeClass = compact
    ? 'w-20 h-[88px] sm:w-24 sm:h-[106px]'
    : 'w-24 h-[106px] sm:w-32 sm:h-[140px]';

  return (
    <div
      key={sequenceKey}
      className={`relative flex items-center justify-center select-none ${stageSizeClass}`}
    >
      {/* Step 2 & 3: Expanding Center Red Light Core */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 rounded-full ${
          animate ? 'sp-splash-spark' : ''
        }`}
        style={{
          width: compact ? '130px' : '195px',
          height: compact ? '130px' : '195px',
          transform: 'translate3d(-50%, -50%, 0)',
          background: `radial-gradient(circle, ${colors.redLuminous}70 0%, ${colors.redIntense}38 42%, ${colors.redDark}14 70%, transparent 100%)`,
          filter: 'blur(18px)',
        }}
      />

      {/* Step 8: Ambient Dynamic Halo Behind Logo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-1 rounded-full ${
          animate ? 'sp-splash-aura-pulse' : ''
        }`}
        style={{
          background: `radial-gradient(circle, ${colors.redIntense}52 0%, ${colors.redDark}30 48%, transparent 74%)`,
          filter: 'blur(22px)',
        }}
      />

      {/* Step 4: Luminous Red Light Rays Sweeping Across Space */}
      {effects.lightRays && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute h-[2px] w-[175%] ${
              animate ? 'sp-splash-beam' : 'opacity-25'
            }`}
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${colors.redDark} 20%, ${colors.redLuminous} 50%, ${colors.redDark} 80%, transparent 100%)`,
              boxShadow: `0 0 18px ${colors.redLuminous}`,
            }}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute w-[2px] h-[165%] ${
              animate ? 'sp-splash-beam-v' : 'opacity-20'
            }`}
            style={{
              background: `linear-gradient(180deg, transparent 0%, ${colors.redDark} 22%, ${colors.redLuminous} 50%, ${colors.redDark} 78%, transparent 100%)`,
              boxShadow: `0 0 14px ${colors.redIntense}`,
            }}
          />
        </>
      )}

      {/* Subtle Orbital Containment Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-full border"
        style={{
          borderColor: `${colors.redDark}88`,
          boxShadow: `0 0 36px -8px ${colors.redIntense}66, inset 0 0 24px -10px ${colors.redDark}aa`,
        }}
      />

      {/* Steps 5–9: Progressive Blur-to-Focus Logo Reveal */}
      <div
        className={`relative z-10 flex items-center justify-center ${
          animate ? 'sp-splash-logo-reveal' : ''
        }`}
        style={{
          filter: `drop-shadow(0 12px 28px ${colors.redDark}) drop-shadow(0 0 22px ${colors.redIntense}66)`,
        }}
      >
        {useCustomLogo ? (
          <img
            src={customLogoUrl}
            alt={config.platformName}
            decoding="async"
            onError={() => setCustomImgFailed(true)}
            className={`${shieldSizeClass} object-contain`}
          />
        ) : (
          <OfficialSplashShieldSvg colors={colors} className={shieldSizeClass} />
        )}
      </div>

      {/* Step 10: Refined Final Crimson Flash Illuminating Surroundings */}
      {effects.redFlash && animate && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 rounded-full sp-splash-red-flash"
          style={{
            background: `radial-gradient(circle, ${colors.redLuminous}99 0%, ${colors.redIntense}44 40%, transparent 72%)`,
            filter: 'blur(16px)',
          }}
        />
      )}
    </div>
  );
};
