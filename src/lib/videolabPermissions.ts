import { SportProRole } from '../types/sportpro';
import {
  VideoLabCompilation,
  VideoLabEventClip,
  VideoLabPlaylist,
  VideoLabVideoAsset,
} from '../types/videolab';

export interface VideoLabPermissions {
  canViewModule: boolean;
  isStaffAnalyst: boolean;
  isAthleteRestrictedViewer: boolean;
  canUploadVideos: boolean;
  canEditVideoMetadata: boolean;
  canArchiveOrDeleteVideos: boolean;
  canManageFolders: boolean;
  canTagEvents: boolean;
  canManageCustomTags: boolean;
  canEditClipsAndCompilations: boolean;
  canTelestrate: boolean;
  canManageTacticsRivalsAbp: boolean;
  canUseComparator: boolean;
  canUseAIAndVision: boolean;
  canGenerateReportsAndExport: boolean;
  canShareContent: boolean;
}

const ADMIN_AND_TECH_ROLES: SportProRole[] = [
  'Superadmin',
  'Presidente',
  'Administrador',
  'Dueño de Gimnasio',
  'Director Técnico (DT)',
  'Entrenador',
  'Profesor',
  'Preparador Físico',
];

const HEALTH_SUPPORT_ROLES: SportProRole[] = ['Fisioterapeuta', 'Nutricionista'];

export function getVideoLabPermissions(
  role: SportProRole,
  ax02RoleCode?: string
): VideoLabPermissions {
  const isTopAdmin =
    role === 'Superadmin' ||
    role === 'Presidente' ||
    role === 'Administrador' ||
    role === 'Dueño de Gimnasio' ||
    ax02RoleCode === 'AX-DIR-01' ||
    ax02RoleCode === 'AX-DIR-02';

  const isCoachOrAnalyst =
    ADMIN_AND_TECH_ROLES.includes(role) ||
    ax02RoleCode === 'AX-CT-01' ||
    ax02RoleCode === 'AX-CT-02' ||
    ax02RoleCode === 'AX-CT-03' ||
    ax02RoleCode === 'AX-VID-01';

  const isHealthStaff = HEALTH_SUPPORT_ROLES.includes(role);
  const isStaff = isTopAdmin || isCoachOrAnalyst || isHealthStaff;

  const isAthlete =
    role === 'Atleta/Deportista' ||
    role === 'Alumno' ||
    role === 'Cliente' ||
    role === 'Usuario general';

  return {
    canViewModule: isStaff || isAthlete,
    isStaffAnalyst: isStaff,
    isAthleteRestrictedViewer: !isStaff,
    canUploadVideos: isTopAdmin || isCoachOrAnalyst,
    canEditVideoMetadata: isTopAdmin || isCoachOrAnalyst,
    canArchiveOrDeleteVideos: isTopAdmin || role === 'Director Técnico (DT)' || role === 'Entrenador',
    canManageFolders: isTopAdmin || isCoachOrAnalyst,
    canTagEvents: isStaff,
    canManageCustomTags: isTopAdmin || isCoachOrAnalyst,
    canEditClipsAndCompilations: isTopAdmin || isCoachOrAnalyst,
    canTelestrate: isStaff,
    canManageTacticsRivalsAbp: isTopAdmin || isCoachOrAnalyst,
    canUseComparator: isStaff,
    canUseAIAndVision: isTopAdmin || isCoachOrAnalyst,
    canGenerateReportsAndExport: isStaff,
    canShareContent: isTopAdmin || isCoachOrAnalyst,
  };
}

export function canViewerAccessVideo(
  video: VideoLabVideoAsset,
  perms: VideoLabPermissions,
  viewerAthleteIds: string[]
): boolean {
  if (perms.isStaffAnalyst) return true;
  if (video.archived) return false;
  if (video.visibility === 'team') return true;
  if (video.visibility === 'shared_athletes') {
    if (video.allowedAthleteIds.length === 0) return true;
    return viewerAthleteIds.some((id) => video.allowedAthleteIds.includes(id));
  }
  return false;
}

export function canViewerAccessClip(
  clip: VideoLabEventClip,
  parentVideo: VideoLabVideoAsset | undefined,
  perms: VideoLabPermissions,
  viewerAthleteIds: string[]
): boolean {
  if (perms.isStaffAnalyst) return true;
  if (parentVideo && canViewerAccessVideo(parentVideo, perms, viewerAthleteIds)) return true;
  if (!clip.sharedWithAthletes) return false;
  if (!clip.allowedAthleteIds || clip.allowedAthleteIds.length === 0) return true;
  return (
    viewerAthleteIds.some((id) => clip.allowedAthleteIds?.includes(id)) ||
    viewerAthleteIds.some((id) => clip.playerIds.includes(id))
  );
}

export function canViewerAccessCompilation(
  comp: VideoLabCompilation,
  perms: VideoLabPermissions,
  viewerAthleteIds: string[]
): boolean {
  if (perms.isStaffAnalyst) return true;
  if (comp.visibility === 'team') return true;
  if (comp.visibility === 'shared_athletes') {
    if (comp.allowedAthleteIds.length === 0) return true;
    return viewerAthleteIds.some((id) => comp.allowedAthleteIds.includes(id));
  }
  return false;
}

export function canViewerAccessPlaylist(
  playlist: VideoLabPlaylist,
  perms: VideoLabPermissions,
  viewerAthleteIds: string[]
): boolean {
  if (perms.isStaffAnalyst) return true;
  if (playlist.visibility === 'team') return true;
  if (playlist.visibility === 'shared_athletes') {
    if (playlist.allowedAthleteIds.length === 0) return true;
    return viewerAthleteIds.some((id) => playlist.allowedAthleteIds.includes(id));
  }
  return false;
}
