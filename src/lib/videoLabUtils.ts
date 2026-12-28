import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export type VideoLabPhase =
  | 'Organización Ofensiva'
  | 'Transición Defensiva'
  | 'Organización Defensiva'
  | 'Transición Ofensiva'
  | 'ABP / Balón Parado'
  | 'Individual / Técnica';

export type VideoLabTeamSide = 'Propio' | 'Rival' | 'Neutro';
export type VideoLabRating = 'Positivo' | 'A Mejorar' | 'Crítico';
export type VideoLabSourceType = 'tactical_sim' | 'local_file' | 'direct_url' | 'youtube';

export type TelestrationTool =
  | 'select'
  | 'arrow'
  | 'dashed'
  | 'circle'
  | 'rect'
  | 'spotlight'
  | 'freehand'
  | 'measure'
  | 'angle'
  | 'triangle'
  | 'player_pin'
  | 'text';

export interface VideoLabPoint {
  x: number; // 0..100 % width
  y: number; // 0..100 % height
}

export interface VideoLabTelestration {
  id: string;
  timeSec: number;
  durationSec: number;
  tool: Exclude<TelestrationTool, 'select'>;
  color: string;
  strokeWidth: number;
  points: VideoLabPoint[];
  text?: string;
  clipId?: string;
}

export interface VideoLabTagPreset {
  id: string;
  label: string;
  phase: VideoLabPhase;
  color: string;
  defaultTeamSide: VideoLabTeamSide;
  preRollSec: number;
  postRollSec: number;
}

export interface VideoLabClip {
  id: string;
  startSec: number;
  endSec: number;
  tag: string;
  phase: VideoLabPhase;
  teamSide: VideoLabTeamSide;
  rating: VideoLabRating;
  players: string[];
  note: string;
  color: string;
  starred?: boolean;
  pitchPos?: VideoLabPoint;
  audioDataUrl?: string;
  createdAtISO: string;
}

export interface VideoLabBookmark {
  id: string;
  timeSec: number;
  label: string;
  kind: 'kickoff' | 'goal' | 'halftime' | 'sub' | 'note';
  color: string;
}

export interface VideoLabPlaylist {
  id: string;
  name: string;
  description: string;
  targetAudience:
    | 'Plantel Completo'
    | 'Defensores'
    | 'Mediocampistas'
    | 'Delanteros'
    | 'Arqueros'
    | 'Cuerpo Técnico'
    | 'Individual';
  clipIds: string[];
}

export interface VideoLabProject {
  id: string;
  institutionId: string;
  title: string;
  competition: string;
  matchday: string;
  categoryName: string;
  opponent: string;
  scoreline: string;
  dateISO: string;
  analystName: string;
  sourceType: VideoLabSourceType;
  sourceUrl?: string;
  sourceLabel: string;
  durationSec: number;
  secondarySourceType?: VideoLabSourceType;
  secondarySourceUrl?: string;
  secondarySourceLabel?: string;
  notes: string;
  isFavorite?: boolean;
  updatedAtISO: string;
  tagPresets: VideoLabTagPreset[];
  clips: VideoLabClip[];
  telestrations: VideoLabTelestration[];
  playlists: VideoLabPlaylist[];
  bookmarks?: VideoLabBookmark[];
}

export const VIDEOLAB_PHASES: VideoLabPhase[] = [
  'Organización Ofensiva',
  'Transición Defensiva',
  'Organización Defensiva',
  'Transición Ofensiva',
  'ABP / Balón Parado',
  'Individual / Técnica',
];

export const DEFAULT_TAG_PRESETS: VideoLabTagPreset[] = [
  {
    id: 'tp_presion',
    label: 'Presión Tras Pérdida',
    phase: 'Transición Defensiva',
    color: '#C83246',
    defaultTeamSide: 'Propio',
    preRollSec: 4,
    postRollSec: 6,
  },
  {
    id: 'tp_trans_of',
    label: 'Transición Ofensiva',
    phase: 'Transición Ofensiva',
    color: '#2E8B6D',
    defaultTeamSide: 'Propio',
    preRollSec: 4,
    postRollSec: 7,
  },
  {
    id: 'tp_salida',
    label: 'Salida Limpia',
    phase: 'Organización Ofensiva',
    color: '#5A9BE2',
    defaultTeamSide: 'Propio',
    preRollSec: 5,
    postRollSec: 7,
  },
  {
    id: 'tp_bloque',
    label: 'Bloque Defensivo',
    phase: 'Organización Defensiva',
    color: '#C68A32',
    defaultTeamSide: 'Propio',
    preRollSec: 4,
    postRollSec: 6,
  },
  {
    id: 'tp_abp',
    label: 'ABP / Balón Parado',
    phase: 'ABP / Balón Parado',
    color: '#735EC2',
    defaultTeamSide: 'Propio',
    preRollSec: 5,
    postRollSec: 8,
  },
  {
    id: 'tp_ocasion',
    label: 'Ocasión / Finalización',
    phase: 'Organización Ofensiva',
    color: '#2E8B6D',
    defaultTeamSide: 'Propio',
    preRollSec: 6,
    postRollSec: 5,
  },
  {
    id: 'tp_rival',
    label: 'Peligro Rival',
    phase: 'Organización Defensiva',
    color: '#C94040',
    defaultTeamSide: 'Rival',
    preRollSec: 5,
    postRollSec: 6,
  },
  {
    id: 'tp_ajuste',
    label: 'Corrección Táctica',
    phase: 'Individual / Técnica',
    color: '#C68A32',
    defaultTeamSide: 'Propio',
    preRollSec: 4,
    postRollSec: 5,
  },
];

export function formatTimecode(sec: number, showTenths = false): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const mins = Math.floor(safe / 60);
  const rem = Math.floor(safe % 60);
  const base = `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  if (!showTenths) return base;
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  return `${base}.${tenths}`;
}

export function parseTimecodeToSec(tc: string): number {
  const parts = tc.trim().split(':').map((n) => Number(n));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return Math.max(0, parts[0] * 60 + parts[1]);
  }
  if (parts.length === 3 && parts.every((p) => !Number.isNaN(p))) {
    return Math.max(0, parts[0] * 3600 + parts[1] * 60 + parts[2]);
  }
  return 0;
}

export function extractYouTubeVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace(/^\//, '').split('/')[0];
      return id && id.length >= 6 ? id : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (embedIdx >= 0 && parts[embedIdx + 1]) return parts[embedIdx + 1];
    }
  } catch {
    return null;
  }
  return null;
}

export function detectVideoSourceType(url: string): VideoLabSourceType {
  if (extractYouTubeVideoId(url)) return 'youtube';
  return 'direct_url';
}

export function buildSeedVideoLabProjects(
  _institutionId: string,
  _institutionName: string
): VideoLabProject[] {
  return [];
}

export function exportVideoLabCSV(project: VideoLabProject): void {
  const headers = [
    'Inicio',
    'Fin',
    'Duracion (s)',
    'Etiqueta',
    'Fase',
    'Equipo',
    'Valoracion',
    'Jugadores',
    'Nota',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = project.clips.map((c) => [
    formatTimecode(c.startSec),
    formatTimecode(c.endSec),
    Math.max(1, Math.round(c.endSec - c.startSec)),
    c.tag,
    c.phase,
    c.teamSide,
    c.rating,
    c.players.join(', '),
    c.note,
  ]);
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `VideoLab_${project.title.replace(/[^a-z0-9]/gi, '_')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportVideoLabJSON(project: VideoLabProject): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `VideoLab_${project.title.replace(/[^a-z0-9]/gi, '_')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportVideoLabPDF(project: VideoLabProject, institutionName: string): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFillColor(10, 14, 24);
  doc.rect(0, 0, 297, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(`VIDEOLAB PRO — ${project.title}`, 14, 13);
  doc.setFontSize(9);
  doc.setTextColor(200, 210, 225);
  doc.text(
    `${institutionName} · ${project.competition} · ${project.matchday} · ${project.categoryName} · ${project.dateISO} · Resultado: ${project.scoreline}`,
    14,
    21
  );

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.text(`Notas del Analista: ${project.notes || 'Sin notas generales.'}`, 14, 36, { maxWidth: 268 });

  const tableRows = project.clips.map((c, idx) => [
    String(idx + 1),
    `${formatTimecode(c.startSec)} – ${formatTimecode(c.endSec)}`,
    c.tag,
    c.phase,
    c.teamSide,
    c.rating,
    c.players.join(', ') || '—',
    c.note || '—',
  ]);

  autoTable(doc, {
    startY: 44,
    head: [['#', 'Tiempo', 'Etiqueta', 'Fase del Juego', 'Foco', 'Valoración', 'Jugadores', 'Observación Táctica']],
    body: tableRows,
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [200, 50, 70], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save(`Informe_VideoLab_${project.title.replace(/[^a-z0-9]/gi, '_')}.pdf`);
}

export function exportVideoLabXML(project: VideoLabProject): void {
  const escXml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const instances = project.clips
    .map(
      (c, idx) => `    <instance>
      <ID>${idx + 1}</ID>
      <start>${c.startSec.toFixed(2)}</start>
      <end>${c.endSec.toFixed(2)}</end>
      <code>${escXml(c.tag)}</code>
      <label><group>Fase</group><text>${escXml(c.phase)}</text></label>
      <label><group>Equipo</group><text>${escXml(c.teamSide)}</text></label>
      <label><group>Valoracion</group><text>${escXml(c.rating)}</text></label>
      <free_text>${escXml(c.note)}</free_text>
    </instance>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<file>
  <SORT_INFO>
    <sort_type>sort order</sort_type>
  </SORT_INFO>
  <ALL_INSTANCES>
${instances}
  </ALL_INSTANCES>
</file>`;

  const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `VideoLab_${project.title.replace(/[^a-z0-9]/gi, '_')}.xml`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportedVideoLabJSON(
  rawText: string,
  institutionId: string
): VideoLabProject | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<VideoLabProject>;
    if (!parsed || typeof parsed.title !== 'string' || !Array.isArray(parsed.clips)) {
      return null;
    }
    return {
      id: `vlab_imp_${Date.now()}`,
      institutionId,
      title: parsed.title,
      competition: parsed.competition || 'Importado',
      matchday: parsed.matchday || 'Sesión Importada',
      categoryName: parsed.categoryName || 'Primera División',
      opponent: parsed.opponent || 'Rival',
      scoreline: parsed.scoreline || '0 - 0',
      dateISO: parsed.dateISO || new Date().toISOString().slice(0, 10),
      analystName: parsed.analystName || 'Videoanalista',
      sourceType: parsed.sourceType === 'direct_url' || parsed.sourceType === 'youtube' ? parsed.sourceType : 'tactical_sim',
      sourceUrl: parsed.sourceUrl,
      sourceLabel: parsed.sourceLabel || 'Sesión Importada',
      durationSec: typeof parsed.durationSec === 'number' && parsed.durationSec > 0 ? parsed.durationSec : 2700,
      notes: parsed.notes || '',
      updatedAtISO: new Date().toISOString(),
      tagPresets: Array.isArray(parsed.tagPresets) && parsed.tagPresets.length > 0 ? parsed.tagPresets : DEFAULT_TAG_PRESETS,
      clips: parsed.clips,
      telestrations: Array.isArray(parsed.telestrations) ? parsed.telestrations : [],
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
    };
  } catch {
    return null;
  }
}

export function computeAngleDeg(p1: VideoLabPoint, vertex: VideoLabPoint, p2: VideoLabPoint): number {
  const v1x = p1.x - vertex.x;
  const v1y = p1.y - vertex.y;
  const v2x = p2.x - vertex.x;
  const v2y = p2.y - vertex.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 0.001 || mag2 < 0.001) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return Math.round((Math.acos(cos) * 180) / Math.PI);
}

export function computePitchZoneMetrics(clips: VideoLabClip[]) {
  const located = clips.filter((c) => c.pitchPos);
  const total = located.length;
  const thirds = {
    propio: located.filter((c) => (c.pitchPos?.x ?? 50) < 33.3).length,
    medio: located.filter((c) => {
      const x = c.pitchPos?.x ?? 50;
      return x >= 33.3 && x <= 66.6;
    }).length,
    ofensivo: located.filter((c) => (c.pitchPos?.x ?? 50) > 66.6).length,
  };
  const lanes = {
    izquierdo: located.filter((c) => (c.pitchPos?.y ?? 50) < 33.3).length,
    central: located.filter((c) => {
      const y = c.pitchPos?.y ?? 50;
      return y >= 33.3 && y <= 66.6;
    }).length,
    derecho: located.filter((c) => (c.pitchPos?.y ?? 50) > 66.6).length,
  };
  return { total, thirds, lanes };
}

