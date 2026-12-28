import { setCloudLocalItem } from './cloudLocalWrite';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export type RivalFormation = '4-3-3' | '4-4-2' | '3-5-2' | '4-2-3-1' | '5-3-2' | '4-1-4-1';
export type PressingStyle = 'Presión Alta' | 'Bloque Medio' | 'Bloque Bajo' | 'Marcaje Mixto';
export type ZonePinKind = 'peligro' | 'espacio' | 'presion';

export interface RivalKeyPlayer {
  id: string;
  shirtNumber: number;
  name: string;
  position: 'ARQ' | 'DEF' | 'MED' | 'DEL';
  foot: 'Derecho' | 'Zurdo' | 'Ambidiestro';
  threatLevel: number;
  profileNote: string;
  neutralizePlan: string;
}

export interface RivalPitchPin {
  id: string;
  kind: ZonePinKind;
  x: number;
  y: number;
  label: string;
}

export interface RivalRecentMatch {
  id: string;
  opponent: string;
  score: string;
  result: 'G' | 'E' | 'P';
  venue: 'L' | 'V';
}

export interface RivalSetPieceProfile {
  cornerDefenseMode: 'Zonal Puro' | 'Mixto (3 Zonas + Marcas)' | 'Hombre a Hombre';
  offensiveCornerZones: {
    primerPalo: number;
    puntoPenal: number;
    segundoPalo: number;
    cortoRebote: number;
  };
  primaryTaker: string;
  takerFoot: 'Derecho' | 'Zurdo';
  setPieceDangerRating: number;
  setPieceNotes: string;
}

export interface RivalChecklistTask {
  id: string;
  label: string;
  done: boolean;
}

export interface RivalDossier {
  id: string;
  institutionId: string;
  linkedModuleItemId?: string;
  clubName: string;
  competition: string;
  coachName: string;
  formation: RivalFormation;
  altFormation: RivalFormation;
  pressingStyle: PressingStyle;
  threatLevel: number;
  eloRating: number;
  possessionAvg: number;
  ppda: number;
  blockHeightM: number;
  xgPerMatch: number;
  xgaPerMatch: number;
  abpSharePct: number;
  lanes: {
    left: number;
    center: number;
    right: number;
  };
  radar: {
    ataquePosicional: number;
    transiciones: number;
    presionAlta: number;
    solidezDefensiva: number;
    balonParado: number;
    intensidadFisica: number;
  };
  strengths: string;
  weaknesses: string;
  tacticalSummary: string;
  recentMatches: RivalRecentMatch[];
  keyPlayers: RivalKeyPlayer[];
  pitchPins: RivalPitchPin[];
  setPieces: RivalSetPieceProfile;
  counterChecklist: RivalChecklistTask[];
  updatedAt: string;
}

export const RIVAL_FORMATION_NODES: Record<
  RivalFormation,
  Array<{ label: string; x: number; y: number }>
> = {
  '4-3-3': [
    { label: 'ARQ', x: 9, y: 50 },
    { label: 'LD', x: 26, y: 17 },
    { label: 'DFC', x: 23, y: 39 },
    { label: 'DFC', x: 23, y: 61 },
    { label: 'LI', x: 26, y: 83 },
    { label: 'MCD', x: 45, y: 50 },
    { label: 'MC', x: 54, y: 27 },
    { label: 'MC', x: 54, y: 73 },
    { label: 'ED', x: 76, y: 20 },
    { label: 'DC', x: 82, y: 50 },
    { label: 'EI', x: 76, y: 80 },
  ],
  '4-4-2': [
    { label: 'ARQ', x: 9, y: 50 },
    { label: 'LD', x: 26, y: 16 },
    { label: 'DFC', x: 23, y: 38 },
    { label: 'DFC', x: 23, y: 62 },
    { label: 'LI', x: 26, y: 84 },
    { label: 'MD', x: 52, y: 17 },
    { label: 'MC', x: 48, y: 39 },
    { label: 'MC', x: 48, y: 61 },
    { label: 'MI', x: 52, y: 83 },
    { label: 'DC', x: 78, y: 37 },
    { label: 'DC', x: 78, y: 63 },
  ],
  '3-5-2': [
    { label: 'ARQ', x: 9, y: 50 },
    { label: 'DFC', x: 24, y: 24 },
    { label: 'LIB', x: 21, y: 50 },
    { label: 'DFC', x: 24, y: 76 },
    { label: 'CAR', x: 49, y: 13 },
    { label: 'MC', x: 46, y: 36 },
    { label: 'MCO', x: 58, y: 50 },
    { label: 'MC', x: 46, y: 64 },
    { label: 'CAR', x: 49, y: 87 },
    { label: 'DC', x: 79, y: 38 },
    { label: 'DC', x: 79, y: 62 },
  ],
  '4-2-3-1': [
    { label: 'ARQ', x: 9, y: 50 },
    { label: 'LD', x: 26, y: 16 },
    { label: 'DFC', x: 23, y: 38 },
    { label: 'DFC', x: 23, y: 62 },
    { label: 'LI', x: 26, y: 84 },
    { label: 'MCD', x: 43, y: 37 },
    { label: 'MCD', x: 43, y: 63 },
    { label: 'MP', x: 63, y: 50 },
    { label: 'ED', x: 66, y: 20 },
    { label: 'EI', x: 66, y: 80 },
    { label: 'DC', x: 83, y: 50 },
  ],
  '5-3-2': [
    { label: 'ARQ', x: 9, y: 50 },
    { label: 'CAR', x: 29, y: 13 },
    { label: 'DFC', x: 22, y: 32 },
    { label: 'LIB', x: 20, y: 50 },
    { label: 'DFC', x: 22, y: 68 },
    { label: 'CAR', x: 29, y: 87 },
    { label: 'MC', x: 51, y: 28 },
    { label: 'MCD', x: 46, y: 50 },
    { label: 'MC', x: 51, y: 72 },
    { label: 'DC', x: 78, y: 38 },
    { label: 'DC', x: 78, y: 62 },
  ],
  '4-1-4-1': [
    { label: 'ARQ', x: 9, y: 50 },
    { label: 'LD', x: 26, y: 17 },
    { label: 'DFC', x: 23, y: 39 },
    { label: 'DFC', x: 23, y: 61 },
    { label: 'LI', x: 26, y: 83 },
    { label: 'MCD', x: 40, y: 50 },
    { label: 'MD', x: 58, y: 16 },
    { label: 'MC', x: 56, y: 38 },
    { label: 'MC', x: 56, y: 62 },
    { label: 'MI', x: 58, y: 84 },
    { label: 'DC', x: 81, y: 50 },
  ],
};

export function buildDefaultRivalDossiers(_institutionId: string): RivalDossier[] {
  return [];
}

const STORAGE_KEY_PREFIX = 'sportpro_scouting_rivales_v1_';

export function loadRivalDossiers(institutionId: string): RivalDossier[] {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${institutionId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as RivalDossier[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // fallback limpio
  }
  return [];
}

export function saveRivalDossiers(institutionId: string, dossiers: RivalDossier[]): void {
  try {
    setCloudLocalItem(`${STORAGE_KEY_PREFIX}${institutionId}`, JSON.stringify(dossiers));
  } catch {
    // ignore quota errors
  }
}

export interface MatchupEvaluation {
  advantageScore: number;
  verdict: string;
  keyEdges: string[];
  riskWarnings: string[];
}

export function evaluateMatchup(
  ourFormation: RivalFormation,
  ourPressingPct: number,
  ourTempoPct: number,
  rival: RivalDossier
): MatchupEvaluation {
  let score = 56;
  const edges: string[] = [];
  const risks: string[] = [];

  if (rival.formation === '4-2-3-1' && (ourFormation === '3-5-2' || ourFormation === '4-3-3')) {
    score += 11;
    edges.push(`${ourFormation} genera superioridad 3v2 en salida frente a su doble pivote.`);
  } else if (rival.formation === '3-5-2' && ourFormation === '4-3-3') {
    score += 12;
    edges.push('Tus 2 extremos fijan a sus carrileros y atacan las espaldas de los stoppers.');
  } else if (rival.formation === '4-4-2' && (ourFormation === '4-2-3-1' || ourFormation === '4-3-3')) {
    score += 10;
    edges.push('Superioridad numérica por carril central (3 vs 2 mediocentros rivales).');
  } else if (rival.formation === '5-3-2' && ourFormation === '4-4-2') {
    score -= 4;
    risks.push('Choque frontal ante línea de 5 defensores; priorizá amplitudes o 4-2-3-1.');
  } else {
    score += 5;
    edges.push(`Emparejamiento equilibrado entre ${ourFormation} y ${rival.formation}.`);
  }

  if (rival.pressingStyle === 'Presión Alta' && ourTempoPct >= 70) {
    score += 9;
    edges.push('Ritmo de circulación alto permite saltar su primera línea y encontrar espacios.');
  } else if (rival.pressingStyle === 'Presión Alta' && ourTempoPct < 55) {
    score -= 8;
    risks.push(`Cuidado: su PPDA (${rival.ppda}) castiga salidas lentas en campo propio.`);
  }

  if (rival.pressingStyle === 'Bloque Bajo' && ourPressingPct > 80) {
    edges.push('Presión tras pérdida alta evita sus contragolpes directos tras despeje.');
  }

  if (rival.abpSharePct >= 30) {
    risks.push(`${rival.abpSharePct}% de sus goles nacen en balón parado; reforzar marcas en 1° palo.`);
  }

  if (rival.lanes.left >= 38) {
    edges.push('Cargan el 40%+ de ataques por izquierda: doblar marca en tu banda derecha.');
  }

  const clamped = Math.max(25, Math.min(94, score + Math.round((80 - rival.eloRating) * 0.35)));
  const verdict =
    clamped >= 72
      ? 'Ventaja Táctica Favorable'
      : clamped >= 54
      ? 'Matchup Competitivo / Equilibrado'
      : 'Escenario de Alta Exigencia Táctica';

  return {
    advantageScore: clamped,
    verdict,
    keyEdges: edges.slice(0, 3),
    riskWarnings: risks.slice(0, 3),
  };
}

export function formatRivalBriefWhatsApp(dossier: RivalDossier): string {
  const form = dossier.recentMatches.map((r) => r.result).join('-');
  const keys = dossier.keyPlayers
    .map((k) => `#${k.shirtNumber} ${k.name} (${k.position})`)
    .join(', ');
  return [
    `🎯 *SCOUTING RIVAL: ${dossier.clubName}* (${dossier.competition})`,
    `📐 Sistema: ${dossier.formation} (Alt: ${dossier.altFormation}) · ${dossier.pressingStyle}`,
    `📊 Amenaza ${dossier.threatLevel}/5 · ELO ${dossier.eloRating} · Racha: ${form}`,
    `⚡ Peligros: ${keys || 'Por definir'}`,
    `✅ Fortalezas: ${dossier.strengths}`,
    `🔍 Debilidades a explotar: ${dossier.weaknesses}`,
  ].join('\n');
}

export function exportRivalDossierPDF(dossier: RivalDossier, institutionName: string): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 35, 'F');
  doc.setTextColor(16, 185, 129);
  doc.setFontSize(9.5);
  doc.text(`DOSSIER DE SCOUTING RIVAL · ${institutionName.toUpperCase()}`, 14, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.text(`${dossier.clubName} (${dossier.formation})`, 14, 21);
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${dossier.competition} · DT: ${dossier.coachName} · ${dossier.pressingStyle} · Amenaza ${dossier.threatLevel}/5 · ELO ${dossier.eloRating}`,
    14,
    29
  );

  autoTable(doc, {
    startY: 41,
    head: [['Posesión %', 'PPDA Presión', 'Altura Bloque', 'xG / Partido', 'xGA / Partido', 'Peso ABP']],
    body: [
      [
        `${dossier.possessionAvg}%`,
        `${dossier.ppda}`,
        `${dossier.blockHeightM} m`,
        `${dossier.xgPerMatch.toFixed(2)}`,
        `${dossier.xgaPerMatch.toFixed(2)}`,
        `${dossier.abpSharePct}%`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [16, 185, 129], textColor: [15, 23, 42] },
    styles: { fontSize: 8.5, halign: 'center' },
  });

  const y1 = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 65;

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10.5);
  doc.text('Análisis Táctico (Fortalezas, Debilidades & Pelota Parada)', 14, y1 + 8);
  doc.setFontSize(8.5);
  const fText = doc.splitTextToSize(`Fortalezas: ${dossier.strengths}`, 182);
  const wText = doc.splitTextToSize(`Debilidades: ${dossier.weaknesses}`, 182);
  const aText = doc.splitTextToSize(
    `ABP (${dossier.setPieces.cornerDefenseMode}): ${dossier.setPieces.setPieceNotes}`,
    182
  );
  doc.text(fText, 14, y1 + 14);
  doc.text(wText, 14, y1 + 22);
  doc.text(aText, 14, y1 + 30);

  autoTable(doc, {
    startY: y1 + 40,
    head: [['Dorsal', 'Jugador Clave', 'Pos', 'Pie', 'Amenaza', 'Plan de Neutralización']],
    body: dossier.keyPlayers.map((kp) => [
      `#${kp.shirtNumber}`,
      kp.name,
      kp.position,
      kp.foot,
      `${kp.threatLevel}/5`,
      kp.neutralizePlan || kp.profileNote,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
    styles: { fontSize: 8 },
  });

  doc.save(`scouting_rival_${dossier.clubName.replace(/\s+/g, '_').toLowerCase()}.pdf`);
}

export function exportAllRivalsCSV(dossiers: RivalDossier[], institutionName: string): void {
  const header = ['Rival', 'Competicion', 'DT', 'Esquema', 'Estilo', 'Amenaza', 'ELO', 'Posesion', 'PPDA', 'xG', 'xGA', 'Debilidades'];
  const rows = dossiers.map((d) => [
    d.clubName,
    d.competition,
    d.coachName,
    d.formation,
    d.pressingStyle,
    String(d.threatLevel),
    String(d.eloRating),
    `${d.possessionAvg}%`,
    String(d.ppda),
    d.xgPerMatch.toFixed(2),
    d.xgaPerMatch.toFixed(2),
    d.weaknesses,
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `scouting_rivales_${institutionName.replace(/\s+/g, '_').toLowerCase()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
