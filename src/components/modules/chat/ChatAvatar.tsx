import React from 'react';
import { Building2, Users } from 'lucide-react';
import { ChatAvailability } from '../../../types/sportpro';

interface ChatAvatarProps {
  name: string;
  avatarUrl?: string;
  type?: 'direct' | 'group' | 'channel' | 'user';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  availability?: ChatAvailability;
  showOnlineDot?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<ChatAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

const AVAILABILITY_DOT: Record<ChatAvailability, string> = {
  Disponible: 'bg-emerald-500',
  'En entrenamiento': 'bg-amber-500',
  Ocupado: 'bg-rose-500',
  'Solo urgencias': 'bg-purple-500',
};

function getInitials(name: string): string {
  const parts = (name || 'SP').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getToneClass(name: string, type: ChatAvatarProps['type']): string {
  if (type === 'channel') return 'from-emerald-600 to-teal-700';
  if (type === 'group') return 'from-sky-600 to-indigo-700';
  const tones = [
    'from-emerald-600 to-cyan-700',
    'from-indigo-600 to-blue-700',
    'from-teal-600 to-emerald-700',
    'from-amber-600 to-orange-700',
    'from-violet-600 to-purple-700',
  ];
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return tones[sum % tones.length];
}

export const ChatAvatar: React.FC<ChatAvatarProps> = ({
  name,
  avatarUrl,
  type = 'user',
  size = 'md',
  online,
  availability,
  showOnlineDot = false,
}) => {
  const safeImg =
    avatarUrl && (avatarUrl.startsWith('https://') || avatarUrl.startsWith('/api/chat/files/'))
      ? avatarUrl
      : undefined;

  const dotColor = availability
    ? AVAILABILITY_DOT[availability]
    : online
    ? 'bg-emerald-500'
    : 'bg-slate-400';

  return (
    <div className={`relative shrink-0 ${SIZE_CLASSES[size]}`}>
      {safeImg ? (
        <img
          src={safeImg}
          alt={name}
          className="w-full h-full rounded-full object-cover border border-black/10 dark:border-white/10"
        />
      ) : (
        <div
          className={`w-full h-full rounded-full bg-gradient-to-br ${getToneClass(
            name,
            type
          )} text-white font-semibold flex items-center justify-center shadow-sm select-none`}
        >
          {type === 'channel' ? (
            <Building2 className={size === 'xl' ? 'w-8 h-8' : size === 'lg' ? 'w-6 h-6' : 'w-4 h-4'} />
          ) : type === 'group' ? (
            <Users className={size === 'xl' ? 'w-8 h-8' : size === 'lg' ? 'w-6 h-6' : 'w-4 h-4'} />
          ) : (
            getInitials(name)
          )}
        </div>
      )}
      {showOnlineDot && (
        <span
          title={online ? availability || 'En línea' : 'Desconectado'}
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white dark:ring-slate-900 ${
            online === false && !availability ? 'bg-slate-400' : dotColor
          }`}
        />
      )}
    </div>
  );
};
