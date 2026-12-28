import React from 'react';
import { SplashScreenConfig } from '../../types/startup';

interface LoadingProgressProps {
  progress: number;
  message: string;
  config: SplashScreenConfig;
  isError?: boolean;
  isReady?: boolean;
  compact?: boolean;
}

export const LoadingProgress: React.FC<LoadingProgressProps> = ({
  progress,
  message,
  config,
  isError = false,
  isReady = false,
  compact = false,
}) => {
  const { colors, ui, animationsEnabled } = config;
  const clampedPct = Math.max(0, Math.min(100, Math.round(progress)));

  if (!ui.showProgressBar && !ui.showPercentage) {
    return (
      <p
        className="text-xs font-medium tracking-[0.14em] uppercase text-center"
        style={{ color: colors.textWhite, opacity: 0.78 }}
      >
        {message}
      </p>
    );
  }

  return (
    <div className={`w-full ${compact ? 'max-w-xs' : 'max-w-sm sm:max-w-md'} mx-auto space-y-2.5`}>
      {/* Real task status caption + exact percentage */}
      <div className="flex items-center justify-between gap-3 px-0.5">
        <span
          className="text-[11px] sm:text-xs font-medium tracking-[0.12em] uppercase truncate"
          style={{
            color: isError ? colors.redLuminous : colors.textWhite,
            opacity: isError ? 1 : 0.84,
          }}
        >
          {message}
        </span>
        {ui.showPercentage && (
          <span
            className="font-mono text-xs sm:text-[13px] font-bold tabular-nums shrink-0"
            style={{
              color: isReady ? colors.textWhite : colors.redLuminous,
            }}
          >
            {clampedPct}%
          </span>
        )}
      </div>

      {/* Horizontal Luminous Crimson Bar on Deep Black */}
      {ui.showProgressBar && (
        <div
          role="progressbar"
          aria-valuenow={clampedPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={message}
          className="relative h-2 w-full overflow-hidden rounded-full border"
          style={{
            backgroundColor: colors.bgCharcoal,
            borderColor: isError ? colors.redLuminous : colors.redDark,
            boxShadow: `inset 0 1px 2px ${colors.bgDeep}, 0 0 16px -4px ${colors.redDark}`,
          }}
        >
          <div
            className="relative h-full rounded-full transition-[width] duration-300 ease-out overflow-hidden"
            style={{
              width: `${clampedPct}%`,
              background: isError
                ? colors.redDark
                : `linear-gradient(90deg, ${colors.redDark} 0%, ${colors.redIntense} 55%, ${colors.redLuminous} 100%)`,
              boxShadow: isError ? 'none' : `0 0 14px ${colors.redLuminous}`,
            }}
          >
            {animationsEnabled && !isError && clampedPct < 100 && (
              <div
                aria-hidden="true"
                className="absolute inset-y-0 w-1/2 sp-splash-bar-glow"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${colors.textWhite}45 50%, transparent 100%)`,
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
