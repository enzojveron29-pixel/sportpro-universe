import gymHeroImg from '../../../assets/images/sportpro_gym_hero_1796765380599.jpg';
import trainingFieldImg from '../../../assets/images/sportpro_training_field_1796765379589.jpg';
import tacticalPitchImg from '../../../assets/images/sportpro_tactical_pitch_1796738276125.jpg';
import arenaBgImg from '../../../assets/images/sportpro_arena_bg_1796738276731.jpg';
import { getEntityMedia } from '../../../lib/mediaUtils';
import { PlanningMediaAsset } from '../../../lib/planningMedia';
import { ExerciseCatalogItem } from '../../../lib/planningUtils';

export interface ExerciseMediaItem {
  id: string;
  kind: 'image' | 'gif' | 'video' | 'pdf';
  url: string;
  title: string;
  subtitle?: string;
  isReferenceFallback?: boolean;
}

export interface ResolvedExerciseMediaSummary {
  items: ExerciseMediaItem[];
  primaryPreview: ExerciseMediaItem | null;
  referenceFallback: ExerciseMediaItem;
  hasImage: boolean;
  hasVideo: boolean;
  hasGif: boolean;
  hasPdf: boolean;
  hasCustomMedia: boolean;
}

export interface EmbedVideoInfo {
  provider: 'youtube' | 'vimeo';
  embedUrl: string;
  thumbnailUrl?: string;
}

export function getEmbedVideoInfo(rawUrl: string): EmbedVideoInfo | null {
  const url = (rawUrl || '').trim();
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      let videoId = '';
      if (host.includes('youtu.be')) {
        videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.replace('/shorts/', '').split('/')[0] || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.replace('/embed/', '').split('/')[0] || '';
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
      if (videoId) {
        return {
          provider: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`,
          thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        };
      }
    }
    if (host.includes('vimeo.com')) {
      const segments = parsed.pathname.split('/').filter(Boolean);
      const vimeoId = segments[segments.length - 1];
      if (vimeoId && /^\d+$/.test(vimeoId)) {
        return {
          provider: 'vimeo',
          embedUrl: `https://player.vimeo.com/video/${vimeoId}?autoplay=1`,
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getExerciseReferencePhoto(ex: ExerciseCatalogItem): {
  url: string;
  label: string;
} {
  const block = (ex.category || ex.blockType || '').toLowerCase();
  const disc = (ex.discipline || '').toLowerCase();
  if (
    block.includes('técnico') ||
    block.includes('abp') ||
    block.includes('táctico') ||
    disc.includes('fútbol') ||
    disc.includes('hockey') ||
    disc.includes('rugby')
  ) {
    if (block.includes('técnico') || block.includes('abp')) {
      return { url: tacticalPitchImg, label: `${ex.discipline} · Pizarra y Campo` };
    }
    return { url: trainingFieldImg, label: `${ex.discipline} · Entrenamiento en Campo` };
  }
  if (block.includes('metabólico') || block.includes('resistencia') || block.includes('velocidad')) {
    return { url: arenaBgImg, label: `${ex.discipline} · Pista & Metabólico` };
  }
  if (block.includes('activación') || block.includes('recuperación') || block.includes('movilidad')) {
    return { url: trainingFieldImg, label: `${ex.discipline} · Activación y Movilidad` };
  }
  return { url: gymHeroImg, label: `${ex.discipline} · Sala de Fuerza` };
}

export function resolveExerciseMediaSummary(
  ex: ExerciseCatalogItem,
  mediaAssets: PlanningMediaAsset[] = [],
  resolvedUrls: Record<string, string> = {}
): ResolvedExerciseMediaSummary {
  const items: ExerciseMediaItem[] = [];
  const seenUrls = new Set<string>();

  const pushUnique = (item: ExerciseMediaItem) => {
    if (!item.url || seenUrls.has(item.url)) return;
    seenUrls.add(item.url);
    items.push(item);
  };

  if (ex.videoUrl) {
    pushUnique({
      id: `${ex.id}_direct_video`,
      kind: 'video',
      url: ex.videoUrl,
      title: `${ex.name} · Video técnico`,
      subtitle: 'Video directo',
    });
  }
  if (ex.gifUrl) {
    pushUnique({
      id: `${ex.id}_direct_gif`,
      kind: 'gif',
      url: ex.gifUrl,
      title: `${ex.name} · Animación GIF`,
      subtitle: 'GIF animado',
    });
  }
  if (ex.imageUrl) {
    pushUnique({
      id: `${ex.id}_direct_img`,
      kind: 'image',
      url: ex.imageUrl,
      title: `${ex.name} · Imagen demostrativa`,
      subtitle: 'Imagen principal',
    });
  }

  const linked = mediaAssets.filter(
    (m) => ex.mediaAssetIds?.includes(m.id) || m.relatedExerciseIds.includes(ex.id)
  );
  linked.forEach((asset) => {
    const src = resolvedUrls[asset.id] || asset.downloadUrl;
    if (!src) return;
    pushUnique({
      id: asset.id,
      kind: asset.mediaType,
      url: src,
      title: asset.title || asset.fileName,
      subtitle: asset.description || asset.fileName,
    });
  });

  const legacy = getEntityMedia(ex.id);
  legacy.forEach((att) => {
    if (!att.dataUrl) return;
    const kind: ExerciseMediaItem['kind'] =
      att.kind === 'video'
        ? 'video'
        : att.kind === 'gif'
        ? 'gif'
        : att.mimeType?.toLowerCase().includes('pdf') || att.name?.toLowerCase().endsWith('.pdf')
        ? 'pdf'
        : 'image';
    pushUnique({
      id: att.id,
      kind,
      url: att.dataUrl,
      title: att.name,
      subtitle: att.sizeLabel,
    });
  });

  const visualItems = items.filter((it) => it.kind !== 'pdf');
  const primaryImageOrGif = visualItems.find((it) => it.kind === 'gif' || it.kind === 'image');
  const primaryVideo = visualItems.find((it) => it.kind === 'video');
  const primaryPreview = primaryImageOrGif || primaryVideo || null;

  const refPhoto = getExerciseReferencePhoto(ex);
  const referenceFallback: ExerciseMediaItem = {
    id: `${ex.id}_ref_fallback`,
    kind: 'image',
    url: refPhoto.url,
    title: ex.name,
    subtitle: refPhoto.label,
    isReferenceFallback: true,
  };

  return {
    items,
    primaryPreview,
    referenceFallback,
    hasImage: items.some((i) => i.kind === 'image'),
    hasVideo: items.some((i) => i.kind === 'video'),
    hasGif: items.some((i) => i.kind === 'gif'),
    hasPdf: items.some((i) => i.kind === 'pdf'),
    hasCustomMedia: items.length > 0,
  };
}
