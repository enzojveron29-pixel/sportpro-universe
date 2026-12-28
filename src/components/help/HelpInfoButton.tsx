import React, { useState } from 'react';
import { useOptionalHelpCenter } from '../../context/HelpCenterContext';
import type { HelpModalityLevel } from '../../types/helpCenter';

export const HELP_ICON_ASSET_SRC = '/assets/aistudio/image_373622b6.png';

export const HelpBubbleSvgIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M32 6C17.64 6 6 16.93 6 30.4c0 5.46 1.9 10.5 5.14 14.57L8.2 55.6a2.2 2.2 0 0 0 2.75 2.7l10.65-3.13A27.2 27.2 0 0 0 32 56.8c14.36 0 26-10.93 26-26.4C58 16.93 46.36 6 32 6Z"
      fill="#FFFFFF"
      stroke="#1E294B"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <circle cx="32" cy="19.5" r="4.8" fill="#008CFF" />
    <path
      d="M27.5 29h6.5a2 2 0 0 1 2 2v13h2.5a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2H28v-11h-.5a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2Z"
      fill="#008CFF"
    />
  </svg>
);

export interface HelpInfoButtonProps {
  helpId: string;
  label?: string;
  preferredLevel?: HelpModalityLevel;
  size?: 'xs' | 'sm' | 'md';
  isMandatoryWarning?: boolean;
  alwaysShow?: boolean;
  className?: string;
  showLabel?: boolean;
}

export const HelpInfoButton: React.FC<HelpInfoButtonProps> = ({
  helpId,
  label,
  preferredLevel,
  size = 'sm',
  isMandatoryWarning = false,
  alwaysShow = false,
  className = '',
  showLabel = false,
}) => {
  const help = useOptionalHelpCenter();
  const [imgFailed, setImgFailed] = useState(false);

  if (!help) return null;

  const article = help.resolveArticle(helpId);
  const effectiveMandatory = Boolean(isMandatoryWarning || article.isMandatoryWarning);
  const visible =
    alwaysShow ||
    effectiveMandatory ||
    (help.globalSettings.globalEnabled && help.userPrefs.showInfoButtons);

  if (!visible) return null;

  const iconSizeClass =
    size === 'xs'
      ? 'w-4 h-4'
      : size === 'md'
        ? 'w-6 h-6'
        : 'w-5 h-5';

  const buttonPaddingClass =
    size === 'xs'
      ? 'p-0.5'
      : size === 'md'
        ? 'p-1'
        : 'p-0.5';

  const tooltipText = help.userPrefs.hoverExplanations
    ? `${article.functionName}${article.subfunctionName ? ` · ${article.subfunctionName}` : ''}: ${article.quickSummary}`
    : `Ayuda contextual: ${label || article.functionName}`;

  const isActiveTarget = help.activeHelpId === article.id;

  return (
    <button
      type="button"
      data-help-id={helpId}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        help.openHelp(helpId, preferredLevel);
      }}
      title={tooltipText}
      aria-label={label ? `Información sobre ${label}` : `Información sobre ${article.functionName}`}
      className={`group relative inline-flex items-center gap-1.5 rounded-lg transition-all cursor-pointer shrink-0 align-middle focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${buttonPaddingClass} ${
        isActiveTarget
          ? 'ring-2 ring-sky-500 bg-sky-500/15'
          : 'hover:bg-sky-500/10 dark:hover:bg-sky-400/15'
      } ${className}`}
    >
      {!imgFailed ? (
        <img
          src={HELP_ICON_ASSET_SRC}
          alt=""
          onError={() => setImgFailed(true)}
          className={`${iconSizeClass} object-contain shrink-0 transition-transform group-hover:scale-105`}
        />
      ) : (
        <HelpBubbleSvgIcon className={`${iconSizeClass} shrink-0 transition-transform group-hover:scale-105`} />
      )}
      {showLabel && (
        <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
          {label || 'Ayuda'}
        </span>
      )}
      {effectiveMandatory && !help.userPrefs.showInfoButtons && (
        <span className="text-[9px] font-mono font-bold text-amber-600 dark:text-amber-400">
          !
        </span>
      )}
    </button>
  );
};
