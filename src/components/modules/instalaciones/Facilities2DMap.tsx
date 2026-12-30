import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Copy,
  Crosshair,
  Eye,
  FileImage,
  Globe2,
  Grid,
  Layers,
  Maximize2,
  Move,
  Plus,
  RotateCw,
  Ruler,
  Save,
  Square,
  Trash2,
  Trees,
  Wrench,
  ZoomIn,
  ZoomOut,
  CalendarDays,
} from 'lucide-react';
import {
  FACILITY_SPORTS_LIBRARY,
  FacilityAssetRecord,
  FacilityLayoutConfig,
  FacilityMaintenanceRecord,
  FacilityProStatus,
  FacilityRecord,
  FacilityReservationRecord,
  FacilitySpaceType,
  LayoutPathSpec,
} from '../../../types/facilitiesPro';
import {
  createFacilityFromPreset,
  syncLocation3DFrom2D,
} from '../../../lib/facilitiesProStore';
import { toLocalDateISO } from '../../../lib/calendarUtils';
import { cloudFileObjectUrl, uploadCloudFile } from '../../../lib/cloudFiles';

interface Facilities2DMapProps {
  facilities: FacilityRecord[];
  assets: FacilityAssetRecord[];
  reservations: FacilityReservationRecord[];
  maintenance: FacilityMaintenanceRecord[];
  layout: FacilityLayoutConfig;
  selectedFacilityId: string | null;
  onSelectFacility: (id: string | null) => void;
  onGoTo3D: (facilityId: string) => void;
  onOpenCalendarFor: (facilityId: string) => void;
  onOpenMaintenanceFor: (facilityId: string) => void;
  canEdit: boolean;
  editorOpen: boolean;
  onUpdateFacilities: (next: FacilityRecord[]) => void;
  onUpdateAssets: (next: FacilityAssetRecord[]) => void;
  onUpdateLayout: (next: FacilityLayoutConfig) => void;
  onSaveSnapshot?: () => void;
}

type LayerKey = 'canchas' | 'edificios' | 'piscinas' | 'gimnasios' | 'recreativas';

function classifyLayer(fac: FacilityRecord): LayerKey {
  if (fac.type.startsWith('piscina')) return 'piscinas';
  if (fac.type === 'gimnasio' || fac.type === 'musculacion') return 'gimnasios';
  if (fac.type === 'recreativo' || fac.type === 'tribunas' || fac.type === 'estacionamiento') {
    return 'recreativas';
  }
  if (fac.model3D.walkableInterior) return 'edificios';
  return 'canchas';
}

const STATUS_COLORS: Record<FacilityProStatus, { stroke: string; badge: string; dot: string }> = {
  Disponible: { stroke: '#2E8B6D', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', dot: '#2E8B6D' },
  Ocupado: { stroke: '#C83246', badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40', dot: '#C83246' },
  Reservado: { stroke: '#C68A32', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40', dot: '#C68A32' },
  Mantenimiento: { stroke: '#C96846', badge: 'bg-orange-500/20 text-orange-300 border-orange-500/40', dot: '#C96846' },
  'Fuera de servicio': { stroke: '#64748b', badge: 'bg-slate-500/25 text-slate-300 border-slate-500/40', dot: '#64748b' },
};

function polygonAreaM2(pts: Array<{ x: number; y: number }>): number {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    sum += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return Math.abs(sum) / 2;
}

export const Facilities2DMap: React.FC<Facilities2DMapProps> = React.memo(({
  facilities,
  assets,
  reservations,
  maintenance,
  layout,
  selectedFacilityId,
  onSelectFacility,
  onGoTo3D,
  onOpenCalendarFor,
  onOpenMaintenanceFor,
  canEdit,
  editorOpen,
  onUpdateFacilities,
  onUpdateAssets,
  onUpdateLayout,
  onSaveSnapshot,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Camera pan & zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [resolvedBlueprintUrl, setResolvedBlueprintUrl] = useState('');
  const [blueprintUploading, setBlueprintUploading] = useState(false);
  const [blueprintUploadError, setBlueprintUploadError] = useState('');
  const panStartRef = useRef<{ cx: number; cy: number; px: number; py: number } | null>(null);
  const panRafRef = useRef<number | null>(null);
  const pendingPanRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (panRafRef.current !== null) cancelAnimationFrame(panRafRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const overlay = layout.blueprintOverlay;
    if (!overlay?.storagePath) {
      setResolvedBlueprintUrl(overlay?.url || '');
      return () => { active = false; };
    }
    setResolvedBlueprintUrl('');
    void cloudFileObjectUrl(overlay.storagePath)
      .then((url) => { if (active) setResolvedBlueprintUrl(url); })
      .catch(() => { if (active) setResolvedBlueprintUrl(''); });
    return () => { active = false; };
  }, [layout.blueprintOverlay?.storagePath, layout.blueprintOverlay?.url]);

  // Dragging or resizing facility in Editor mode
  const dragFacRef = useRef<{
    id: string;
    mode: 'move' | 'resize';
    startWorldX: number;
    startWorldY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  // Filters, layers, floor/sector, measurement tool
  const [activeLayers, setActiveLayers] = useState<Record<LayerKey, boolean>>({
    canchas: true,
    edificios: true,
    piscinas: true,
    gimnasios: true,
    recreativas: true,
  });
  const [sectorFilter, setSectorFilter] = useState<string>('Todos');
  const [floorFilter, setFloorFilter] = useState<string>('Todos');
  const [showGrid, setShowGrid] = useState(true);
  const [measureMode, setMeasureMode] = useState<'none' | 'distance' | 'area'>('none');
  const [measurePts, setMeasurePts] = useState<Array<{ x: number; y: number }>>([]);
  const [hoveredFacId, setHoveredFacId] = useState<string | null>(null);
  const [presetToAdd, setPresetToAdd] = useState<FacilitySpaceType>('futbol_7');

  const todayISO = toLocalDateISO(new Date());

  const visibleFacilities = useMemo(() => {
    return facilities.filter((f) => {
      const layer = classifyLayer(f);
      if (!activeLayers[layer]) return false;
      if (sectorFilter !== 'Todos' && f.location2D.sector !== sectorFilter) return false;
      if (floorFilter !== 'Todos' && f.location2D.floor !== floorFilter) return false;
      return true;
    });
  }, [facilities, activeLayers, sectorFilter, floorFilter]);

  const selectedFacility = useMemo(
    () => facilities.find((f) => f.id === selectedFacilityId) || visibleFacilities[0] || null,
    [facilities, selectedFacilityId, visibleFacilities]
  );

  const selectedTodayBookings = useMemo(() => {
    if (!selectedFacility) return [];
    return reservations.filter(
      (r) =>
        r.facilityId === selectedFacility.id &&
        r.date === todayISO &&
        r.status !== 'Cancelada'
    );
  }, [reservations, selectedFacility, todayISO]);

  const selectedNextMaint = useMemo(() => {
    if (!selectedFacility) return null;
    return (
      maintenance.find(
        (m) => m.facilityId === selectedFacility.id && m.status !== 'En condiciones'
      ) ||
      maintenance.find((m) => m.facilityId === selectedFacility.id) ||
      null
    );
  }, [maintenance, selectedFacility]);

  const clientToWorld = (clientX: number, clientY: number): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const viewW = layout.worldWidthM / zoom;
    const viewH = layout.worldDepthM / zoom;
    const viewX = layout.worldWidthM / 2 - viewW / 2 - pan.x;
    const viewY = layout.worldDepthM / 2 - viewH / 2 - pan.y;
    const nx = (clientX - rect.left) / Math.max(1, rect.width);
    const ny = (clientY - rect.top) / Math.max(1, rect.height);
    return {
      x: Number((viewX + nx * viewW).toFixed(2)),
      y: Number((viewY + ny * viewH).toFixed(2)),
    };
  };

  const viewW = layout.worldWidthM / zoom;
  const viewH = layout.worldDepthM / zoom;
  const viewX = layout.worldWidthM / 2 - viewW / 2 - pan.x;
  const viewY = layout.worldDepthM / 2 - viewH / 2 - pan.y;

  const handleFitCenter = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (measureMode !== 'none') {
      const pt = clientToWorld(e.clientX, e.clientY);
      if (measureMode === 'distance') {
        setMeasurePts((prev) => (prev.length >= 2 ? [pt] : [...prev, pt]));
      } else {
        setMeasurePts((prev) => [...prev, pt]);
      }
      return;
    }

    // Start pan unless dragging a facility handle
    if (!dragFacRef.current) {
      setIsPanning(true);
      panStartRef.current = { cx: e.clientX, cy: e.clientY, px: pan.x, py: pan.y };
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragFacRef.current && editorOpen && canEdit) {
      const df = dragFacRef.current;
      const wpt = clientToWorld(e.clientX, e.clientY);
      const dx = wpt.x - df.startWorldX;
      const dy = wpt.y - df.startWorldY;

      onUpdateFacilities(
        facilities.map((f) => {
          if (f.id !== df.id) return f;
          if (df.mode === 'move') {
            const nx = Math.max(2, Math.min(layout.worldWidthM - f.location2D.width - 2, Number((df.origX + dx).toFixed(1))));
            const ny = Math.max(2, Math.min(layout.worldDepthM - f.location2D.height - 2, Number((df.origY + dy).toFixed(1))));
            return syncLocation3DFrom2D(
              { ...f, location2D: { ...f.location2D, x: nx, y: ny } },
              layout
            );
          }
          const nw = Math.max(6, Math.min(130, Number((df.origW + dx).toFixed(1))));
          const nh = Math.max(6, Math.min(100, Number((df.origH + dy).toFixed(1))));
          return syncLocation3DFrom2D(
            { ...f, location2D: { ...f.location2D, width: nw, height: nh } },
            layout
          );
        })
      );
      return;
    }

    if (isPanning && panStartRef.current && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const dxPx = e.clientX - panStartRef.current.cx;
      const dyPx = e.clientY - panStartRef.current.cy;
      const scaleX = viewW / Math.max(1, rect.width);
      const scaleY = viewH / Math.max(1, rect.height);
      pendingPanRef.current = {
        x: panStartRef.current.px + dxPx * scaleX,
        y: panStartRef.current.py + dyPx * scaleY,
      };
      if (panRafRef.current === null) {
        panRafRef.current = requestAnimationFrame(() => {
          panRafRef.current = null;
          if (pendingPanRef.current) {
            setPan(pendingPanRef.current);
          }
        });
      }
    }
  };

  const handleSvgPointerUp = () => {
    setIsPanning(false);
    panStartRef.current = null;
    dragFacRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setZoom((z) => Math.max(0.65, Math.min(4.2, Number((z * factor).toFixed(2)))));
  };

  const handleAddFacility = () => {
    const fac = createFacilityFromPreset({
      institutionId: layout.institutionId,
      type: presetToAdd,
      layout,
      existingCount: facilities.length,
    });
    onUpdateFacilities([...facilities, fac]);
    onSelectFacility(fac.id);
  };

  const handleDuplicateSelected = () => {
    if (!selectedFacility) return;
    const copy = syncLocation3DFrom2D(
      {
        ...selectedFacility,
        id: `fac_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        code: `ESP-${String(facilities.length + 1).padStart(2, '0')}`,
        name: `${selectedFacility.name} (Copia)`,
        location2D: {
          ...selectedFacility.location2D,
          x: Math.min(layout.worldWidthM - selectedFacility.location2D.width - 4, selectedFacility.location2D.x + 8),
          y: Math.min(layout.worldDepthM - selectedFacility.location2D.height - 4, selectedFacility.location2D.y + 8),
        },
      },
      layout
    );
    onUpdateFacilities([...facilities, copy]);
    onSelectFacility(copy.id);
  };

  const handleDeleteSelected = () => {
    if (!selectedFacility) return;
    const remaining = facilities.filter((f) => f.id !== selectedFacility.id);
    onUpdateFacilities(remaining);
    onSelectFacility(remaining[0]?.id || null);
  };

  const handleUpdateSelected = (patch: Partial<FacilityRecord>) => {
    if (!selectedFacility) return;
    onUpdateFacilities(
      facilities.map((f) =>
        f.id === selectedFacility.id ? syncLocation3DFrom2D({ ...f, ...patch }, layout) : f
      )
    );
  };

  const handleAddPath = (kind: LayoutPathSpec['kind']) => {
    const newPath: LayoutPathSpec = {
      id: `path_${Date.now()}`,
      label: kind === 'road' ? 'Calle Interna' : 'Sendero Peatonal',
      x: Math.round(layout.worldWidthM * 0.25),
      y: Math.round(layout.worldDepthM * 0.45),
      width: 48,
      height: kind === 'road' ? 8 : 5,
      kind,
      color: kind === 'road' ? '#1f2937' : '#475569',
    };
    onUpdateLayout({
      ...layout,
      paths: [...layout.paths, newPath],
      version: layout.version + 1,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddTreeAsset = (kind: 'palmera' | 'arbol') => {
    const ast: FacilityAssetRecord = {
      id: `ast_${Date.now()}`,
      facilityId: selectedFacility?.id || 'campus',
      institutionId: layout.institutionId,
      assetType: kind,
      label: kind === 'palmera' ? 'Palmera Decorativa' : 'Árbol Campus',
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    };
    onUpdateAssets([...assets, ast]);
  };

  const handleBlueprintUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBlueprintUploading(true);
    setBlueprintUploadError('');
    try {
      const storagePath = await uploadCloudFile({
        institutionId: layout.institutionId,
        area: 'facility_blueprints',
        file,
        name: file.name,
      });
      onUpdateLayout({
        ...layout,
        blueprintOverlay: {
          url: '',
          storagePath,
          name: file.name,
          opacity: 0.45,
          scale: 1,
          offsetX: 0,
          offsetY: 0,
          visible: true,
        },
        version: layout.version + 1,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      setBlueprintUploadError(error instanceof Error ? error.message : 'No se pudo guardar el plano en la nube.');
    } finally {
      setBlueprintUploading(false);
    }
  };

  const distanceVal =
    measureMode === 'distance' && measurePts.length === 2
      ? Math.hypot(measurePts[1].x - measurePts[0].x, measurePts[1].y - measurePts[0].y).toFixed(2)
      : null;
  const areaVal =
    measureMode === 'area' && measurePts.length >= 3
      ? polygonAreaM2(measurePts).toFixed(1)
      : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* Left + Center Interactive Architectural Map */}
      <div className="xl:col-span-9 rounded-2xl border border-white/[0.1] bg-[#0B0E14] overflow-hidden shadow-2xl flex flex-col">
        {/* Map Sub-toolbar */}
        <div className="px-3.5 py-2.5 bg-[#11151F] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-rose-500" />
              Capas:
            </span>
            {(
              [
                ['canchas', 'Canchas'],
                ['edificios', 'Edificios'],
                ['piscinas', 'Piscinas'],
                ['gimnasios', 'Gimnasios'],
                ['recreativas', 'Recreativas'],
              ] as Array<[LayerKey, string]>
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setActiveLayers((prev) => ({ ...prev, [k]: !prev[k] }))}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeLayers[k]
                    ? 'bg-rose-600/20 border-rose-500/45 text-rose-200'
                    : 'bg-white/[0.03] border-white/[0.08] text-slate-500'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="px-2 py-1 rounded-lg bg-[#090C11] border border-white/[0.1] text-slate-200 text-[11px]"
            >
              <option value="Todos">Sector: Todos</option>
              {layout.sectors.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              className="px-2 py-1 rounded-lg bg-[#090C11] border border-white/[0.1] text-slate-200 text-[11px]"
            >
              <option value="Todos">Planta: Todas</option>
              {layout.floors.map((fl) => (
                <option key={fl} value={fl}>
                  {fl}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setMeasureMode((m) => (m === 'distance' ? 'none' : 'distance'));
                setMeasurePts([]);
              }}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                measureMode === 'distance'
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-white/[0.05] border-white/[0.1] text-slate-300'
              }`}
              title="Medir distancia en metros"
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>Distancia</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMeasureMode((m) => (m === 'area' ? 'none' : 'area'));
                setMeasurePts([]);
              }}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                measureMode === 'area'
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-white/[0.05] border-white/[0.1] text-slate-300'
              }`}
              title="Medir superficie en m²"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Área m²</span>
            </button>

            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              className={`p-1.5 rounded-lg border cursor-pointer ${
                showGrid
                  ? 'bg-white/[0.1] border-white/20 text-white'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-400'
              }`}
              title="Mostrar / ocultar grilla métrica"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Interactive SVG Complex Canvas */}
        <div className="relative flex-1 min-h-[460px] lg:min-h-[560px] bg-[#080B10] select-none overflow-hidden">
          <svg
            ref={svgRef}
            viewBox={`${viewX} ${viewY} ${viewW} ${viewH}`}
            onPointerDown={handleSvgPointerDown}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerLeave={handleSvgPointerUp}
            onWheel={handleWheel}
            className={`w-full h-full min-h-[460px] lg:min-h-[560px] block ${
              measureMode !== 'none'
                ? 'cursor-crosshair'
                : isPanning
                ? 'cursor-grabbing'
                : 'cursor-grab'
            }`}
          >
            <defs>
              <pattern id="spGrid10" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="0.25" />
              </pattern>
              <pattern id="spStripesPitch" width="6" height="60" patternUnits="userSpaceOnUse">
                <rect width="3" height="60" fill="rgba(255,255,255,0.055)" />
              </pattern>
              <pattern id="spPavers2D" width="4" height="4" patternUnits="userSpaceOnUse">
                <path d="M 4 0 L 0 0 0 4" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.18" />
              </pattern>
              <linearGradient id="spLawnGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#14361c" />
                <stop offset="50%" stopColor="#194222" />
                <stop offset="100%" stopColor="#112f18" />
              </linearGradient>
              <linearGradient id="spPoolGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0369a1" />
                <stop offset="50%" stopColor="#3B7DDD" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>

            {/* Campus Green Ground Base */}
            <rect
              x={0}
              y={0}
              width={layout.worldWidthM}
              height={layout.worldDepthM}
              fill="url(#spLawnGrad)"
              stroke="#334155"
              strokeWidth={0.8}
              rx={2}
            />

            {/* Uploaded Architectural Blueprint Reference */}
            {layout.blueprintOverlay?.visible && resolvedBlueprintUrl && (
              <image
                href={resolvedBlueprintUrl}
                x={layout.blueprintOverlay.offsetX}
                y={layout.blueprintOverlay.offsetY}
                width={layout.worldWidthM * layout.blueprintOverlay.scale}
                height={layout.worldDepthM * layout.blueprintOverlay.scale}
                opacity={layout.blueprintOverlay.opacity}
                preserveAspectRatio="xMidYMid slice"
              />
            )}

            {showGrid && (
              <rect
                x={0}
                y={0}
                width={layout.worldWidthM}
                height={layout.worldDepthM}
                fill="url(#spGrid10)"
                pointerEvents="none"
              />
            )}

            {/* Walkways, Plazas & Roads */}
            {layout.paths.map((p) => (
              <g key={p.id}>
                <rect
                  x={p.x}
                  y={p.y}
                  width={p.width}
                  height={p.height}
                  fill={p.color || '#334155'}
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth={0.32}
                  rx={0.6}
                />
                {p.kind !== 'road' && (
                  <rect
                    x={p.x}
                    y={p.y}
                    width={p.width}
                    height={p.height}
                    fill="url(#spPavers2D)"
                    rx={0.6}
                    pointerEvents="none"
                  />
                )}
                {p.kind === 'road' && (
                  <line
                    x1={p.x + 2}
                    y1={p.y + p.height / 2}
                    x2={p.x + p.width - 2}
                    y2={p.y + p.height / 2}
                    stroke="#C68A32"
                    strokeDasharray="3 2.5"
                    strokeWidth={0.38}
                  />
                )}
              </g>
            ))}

            {/* Facilities */}
            {visibleFacilities.map((fac) => {
              const { x, y, width, height, rotation, color } = fac.location2D;
              const isSelected = selectedFacility?.id === fac.id;
              const isHovered = hoveredFacId === fac.id;
              const stColor = STATUS_COLORS[fac.status].stroke;
              const cx = x + width / 2;
              const cy = y + height / 2;

              return (
                <g
                  key={fac.id}
                  transform={`rotate(${rotation} ${cx} ${cy})`}
                  onPointerEnter={() => setHoveredFacId(fac.id)}
                  onPointerLeave={() => setHoveredFacId(null)}
                  onPointerDown={(e) => {
                    if (measureMode !== 'none') return;
                    e.stopPropagation();
                    onSelectFacility(fac.id);
                    if (editorOpen && canEdit) {
                      const wpt = clientToWorld(e.clientX, e.clientY);
                      dragFacRef.current = {
                        id: fac.id,
                        mode: 'move',
                        startWorldX: wpt.x,
                        startWorldY: wpt.y,
                        origX: x,
                        origY: y,
                        origW: width,
                        origH: height,
                      };
                    }
                  }}
                  className={editorOpen && canEdit ? 'cursor-move' : 'cursor-pointer'}
                >
                  {/* Selection / Hover Glow */}
                  {(isSelected || isHovered) && (
                    <rect
                      x={x - 1.2}
                      y={y - 1.2}
                      width={width + 2.4}
                      height={height + 2.4}
                      fill="none"
                      stroke={isSelected ? '#C83246' : '#ffffff'}
                      strokeWidth={isSelected ? 0.9 : 0.45}
                      strokeDasharray={isSelected ? undefined : '1.5 1'}
                      rx={1.2}
                    />
                  )}

                  {/* Base Shape */}
                  <rect
                    x={x}
                    y={y}
                    width={width}
                    height={height}
                    fill={color}
                    fillOpacity={fac.model3D.walkableInterior ? 0.88 : 0.92}
                    stroke={stColor}
                    strokeWidth={0.65}
                    rx={0.8}
                  />

                  {/* Architectural Markings by Space Type */}
                  {fac.type.startsWith('futbol_') && (
                    <g pointerEvents="none">
                      <rect x={x + 1} y={y + 1} width={width - 2} height={height - 2} fill="url(#spStripesPitch)" />
                      <rect x={x + 1.5} y={y + 1.5} width={width - 3} height={height - 3} fill="none" stroke="rgba(255,255,255,0.88)" strokeWidth={0.34} />
                      <line x1={cx} y1={y + 1.5} x2={cx} y2={y + height - 1.5} stroke="rgba(255,255,255,0.88)" strokeWidth={0.32} />
                      <circle cx={cx} cy={cy} r={Math.min(width, height) * 0.16} fill="none" stroke="rgba(255,255,255,0.88)" strokeWidth={0.3} />
                      <circle cx={cx} cy={cy} r={0.55} fill="#ffffff" />
                      <rect x={x + 1.5} y={cy - height * 0.27} width={width * 0.15} height={height * 0.54} fill="none" stroke="rgba(255,255,255,0.82)" strokeWidth={0.28} />
                      <rect x={x + 1.5} y={cy - height * 0.13} width={width * 0.055} height={height * 0.26} fill="none" stroke="rgba(255,255,255,0.72)" strokeWidth={0.22} />
                      <rect x={x + width - 1.5 - width * 0.15} y={cy - height * 0.27} width={width * 0.15} height={height * 0.54} fill="none" stroke="rgba(255,255,255,0.82)" strokeWidth={0.28} />
                      <rect x={x + width - 1.5 - width * 0.055} y={cy - height * 0.13} width={width * 0.055} height={height * 0.26} fill="none" stroke="rgba(255,255,255,0.72)" strokeWidth={0.22} />
                    </g>
                  )}

                  {fac.type === 'hockey' && (
                    <g pointerEvents="none">
                      <rect x={x + 1.5} y={y + 1.5} width={width - 3} height={height - 3} fill="none" stroke="#fff" strokeWidth={0.32} />
                      <line x1={cx} y1={y + 1.5} x2={cx} y2={y + height - 1.5} stroke="#fff" strokeWidth={0.28} />
                      <line x1={x + width * 0.25} y1={y + 1.5} x2={x + width * 0.25} y2={y + height - 1.5} stroke="#fff" strokeWidth={0.25} />
                      <line x1={x + width * 0.75} y1={y + 1.5} x2={x + width * 0.75} y2={y + height - 1.5} stroke="#fff" strokeWidth={0.25} />
                      <path d={`M ${x + 1.5} ${cy - height * 0.24} A ${height * 0.24} ${height * 0.24} 0 0 1 ${x + 1.5} ${cy + height * 0.24}`} fill="none" stroke="#fff" strokeWidth={0.28} />
                      <path d={`M ${x + width - 1.5} ${cy - height * 0.24} A ${height * 0.24} ${height * 0.24} 0 0 0 ${x + width - 1.5} ${cy + height * 0.24}`} fill="none" stroke="#fff" strokeWidth={0.28} />
                    </g>
                  )}

                  {(fac.type === 'softbol' || fac.type === 'beisbol') && (
                    <g pointerEvents="none">
                      <path
                        d={`M ${x + 3} ${y + height - 3} L ${x + 3} ${y + 3} A ${width - 6} ${height - 6} 0 0 1 ${x + width - 3} ${y + height - 3} Z`}
                        fill="rgba(21,128,61,0.5)"
                        stroke="#fff"
                        strokeWidth={0.32}
                      />
                      <polygon
                        points={`${x + 4},${y + height - 4} ${x + 4},${y + height * 0.45} ${x + width * 0.48},${y + height * 0.45} ${x + width * 0.48},${y + height - 4}`}
                        fill="#b45309"
                        stroke="#fff"
                        strokeWidth={0.26}
                      />
                      <circle cx={x + width * 0.24} cy={y + height * 0.72} r={1.2} fill="#92400e" stroke="#fff" strokeWidth={0.2} />
                    </g>
                  )}

                  {fac.type.startsWith('piscina') && (
                    <g pointerEvents="none">
                      <rect x={x + 1.4} y={y + 1.4} width={width - 2.8} height={height - 2.8} fill="url(#spPoolGrad)" stroke="#e2e8f0" strokeWidth={0.75} />
                      {[0.18, 0.31, 0.44, 0.56, 0.69, 0.82].map((r) => (
                        <line
                          key={r}
                          x1={x + 1.8}
                          y1={y + height * r}
                          x2={x + width - 1.8}
                          y2={y + height * r}
                          stroke="rgba(248,250,252,0.85)"
                          strokeWidth={0.24}
                          strokeDasharray="1.1 0.7"
                        />
                      ))}
                    </g>
                  )}

                  {(fac.type === 'basquet' || fac.type === 'futsal' || fac.type === 'voley') && (
                    <g pointerEvents="none">
                      <rect x={x + 2.2} y={y + 2.2} width={width - 4.4} height={height - 4.4} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={0.32} />
                      <line x1={cx} y1={y + 2.2} x2={cx} y2={y + height - 2.2} stroke="#fff" strokeWidth={0.3} />
                      <circle cx={cx} cy={cy} r={Math.min(width, height) * 0.15} fill="none" stroke="#fff" strokeWidth={0.28} />
                      {fac.type === 'basquet' && (
                        <>
                          <rect x={x + 2.2} y={cy - height * 0.16} width={width * 0.14} height={height * 0.32} fill="rgba(217,20,47,0.35)" stroke="#fff" strokeWidth={0.24} />
                          <rect x={x + width - 2.2 - width * 0.14} y={cy - height * 0.16} width={width * 0.14} height={height * 0.32} fill="rgba(217,20,47,0.35)" stroke="#fff" strokeWidth={0.24} />
                        </>
                      )}
                    </g>
                  )}

                  {fac.type === 'tribunas' && (
                    <g pointerEvents="none">
                      {[0.2, 0.4, 0.6, 0.8].map((r) => (
                        <line
                          key={r}
                          x1={x + 0.8}
                          y1={y + height * r}
                          x2={x + width - 0.8}
                          y2={y + height * r}
                          stroke="rgba(255,255,255,0.35)"
                          strokeWidth={0.25}
                        />
                      ))}
                    </g>
                  )}

                  {fac.type === 'estacionamiento' && (
                    <g pointerEvents="none">
                      {Array.from({ length: Math.max(4, Math.floor((height - 10) / 7.5)) }).map((_, idx) => (
                        <g key={idx}>
                          <line
                            x1={x + 1.1}
                            y1={y + 6 + idx * 7.5}
                            x2={x + width * 0.35}
                            y2={y + 6 + idx * 7.5}
                            stroke="rgba(255,255,255,0.52)"
                            strokeWidth={0.24}
                          />
                          <line
                            x1={x + width * 0.65}
                            y1={y + 6 + idx * 7.5}
                            x2={x + width - 1.1}
                            y2={y + 6 + idx * 7.5}
                            stroke="rgba(255,255,255,0.52)"
                            strokeWidth={0.24}
                          />
                        </g>
                      ))}
                      {/* Landscaped parking median islands */}
                      <rect x={x + 1.5} y={y + height * 0.22} width={3.2} height={5.2} rx={0.7} fill="#166534" stroke="#94a3b8" strokeWidth={0.25} />
                      <rect x={x + 1.5} y={y + height * 0.72} width={3.2} height={5.2} rx={0.7} fill="#166534" stroke="#94a3b8" strokeWidth={0.25} />
                      <line
                        x1={cx}
                        y1={y + 2}
                        x2={cx}
                        y2={y + height - 2}
                        stroke="#C68A32"
                        strokeDasharray="2 1.5"
                        strokeWidth={0.32}
                      />
                    </g>
                  )}

                  {fac.model3D.walkableInterior && (
                    <g pointerEvents="none">
                      <rect
                        x={x + 0.5}
                        y={y + 0.5}
                        width={width - 1}
                        height={height - 1}
                        fill="none"
                        stroke="rgba(255,255,255,0.32)"
                        strokeWidth={0.45}
                      />
                      <line x1={x + 1.2} y1={y + 0.6} x2={x + width - 1.2} y2={y + 0.6} stroke="#C83246" strokeWidth={0.45} />
                      {(fac.model3D.doors || []).map((dr) => {
                        const dx =
                          dr.wall === 'north' || dr.wall === 'south'
                            ? x + width * dr.offsetRatio
                            : dr.wall === 'west'
                            ? x
                            : x + width;
                        const dy =
                          dr.wall === 'north'
                            ? y
                            : dr.wall === 'south'
                            ? y + height
                            : y + height * dr.offsetRatio;
                        return (
                          <circle
                            key={dr.id}
                            cx={dx}
                            cy={dy}
                            r={1.1}
                            fill="#C83246"
                            stroke="#ffffff"
                            strokeWidth={0.28}
                          />
                        );
                      })}
                    </g>
                  )}

                  {/* Label Pill inside Map */}
                  <rect
                    x={cx - Math.min(width * 0.46, 15)}
                    y={cy - 2.3}
                    width={Math.min(width * 0.92, 30)}
                    height={4.6}
                    rx={0.9}
                    fill="rgba(8,11,16,0.78)"
                    pointerEvents="none"
                  />
                  <text
                    x={cx}
                    y={cy + 0.3}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#f8fafc"
                    fontSize={Math.max(1.8, Math.min(2.6, width * 0.08))}
                    fontWeight="700"
                    pointerEvents="none"
                  >
                    {fac.code} · {fac.name.slice(0, 20)}
                  </text>

                  {/* Status Dot Corner */}
                  <circle cx={x + width - 1.8} cy={y + 1.8} r={1.05} fill={stColor} stroke="#0B0E14" strokeWidth={0.3} />

                  {/* Resize Handle in Editor Mode */}
                  {editorOpen && canEdit && isSelected && (
                    <rect
                      x={x + width - 1.5}
                      y={y + height - 1.5}
                      width={3}
                      height={3}
                      rx={0.5}
                      fill="#B63A4E"
                      stroke="#ffffff"
                      strokeWidth={0.4}
                      className="cursor-nwse-resize"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        const wpt = clientToWorld(e.clientX, e.clientY);
                        dragFacRef.current = {
                          id: fac.id,
                          mode: 'resize',
                          startWorldX: wpt.x,
                          startWorldY: wpt.y,
                          origX: x,
                          origY: y,
                          origW: width,
                          origH: height,
                        };
                      }}
                    />
                  )}
                </g>
              );
            })}

            {/* Trees / Palms (distinct CAD foliage crown & palm star symbols) */}
            {assets
              .filter((a) => a.assetType === 'palmera' || a.assetType === 'arbol')
              .map((a) => {
                const ax = a.position.x + layout.worldWidthM / 2;
                const ay = a.position.z + layout.worldDepthM / 2;
                const isPalm = a.assetType === 'palmera';
                return (
                  <g key={a.id} pointerEvents="none">
                    <circle
                      cx={ax}
                      cy={ay}
                      r={isPalm ? 1.9 : 2.5}
                      fill={isPalm ? 'rgba(34,197,94,0.72)' : 'rgba(21,128,61,0.78)'}
                      stroke={isPalm ? '#15803d' : '#14532d'}
                      strokeWidth={0.35}
                    />
                    <circle cx={ax} cy={ay} r={0.5} fill="#78350f" />
                  </g>
                );
              })}

            {/* Measurement Graphics */}
            {measureMode !== 'none' && measurePts.length > 0 && (
              <g pointerEvents="none">
                {measureMode === 'area' && measurePts.length >= 3 && (
                  <polygon
                    points={measurePts.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="rgba(90,155,226,0.22)"
                    stroke="#5A9BE2"
                    strokeWidth={0.5}
                  />
                )}
                {measurePts.length >= 2 && (
                  <polyline
                    points={measurePts.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="none"
                    stroke="#5A9BE2"
                    strokeWidth={0.6}
                    strokeDasharray="1.5 1"
                  />
                )}
                {measurePts.map((p, idx) => (
                  <circle key={idx} cx={p.x} cy={p.y} r={1.1} fill="#5A9BE2" stroke="#080b10" strokeWidth={0.35} />
                ))}
              </g>
            )}
          </svg>

          {/* Floating Measurement Result Pill */}
          {measureMode !== 'none' && (
            <div className="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-sky-950/95 border border-sky-400/40 text-sky-100 text-xs font-semibold flex items-center gap-2 shadow-lg">
              <Ruler className="w-3.5 h-3.5 text-sky-400" />
              <span>
                {measureMode === 'distance'
                  ? distanceVal
                    ? `Distancia medida: ${distanceVal} m`
                    : 'Clic en 2 puntos del plano para medir'
                  : areaVal
                  ? `Área medida: ${areaVal} m² (${measurePts.length} vértices)`
                  : `Clic en vértices (${measurePts.length}/3 mín.)`}
              </span>
              {measurePts.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMeasurePts([])}
                  className="px-1.5 py-0.5 rounded bg-sky-800 hover:bg-sky-700 text-[10px] cursor-pointer"
                >
                  Limpiar
                </button>
              )}
            </div>
          )}

          {/* Floating Zoom & Compass Controls */}
          <div className="absolute top-3 right-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(4.2, Number((z * 1.2).toFixed(2))))}
              className="w-8 h-8 rounded-lg bg-[#0F131C]/95 hover:bg-rose-600 border border-white/[0.14] text-white flex items-center justify-center shadow-lg cursor-pointer"
              title="Acercar"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z * 0.82).toFixed(2))))}
              className="w-8 h-8 rounded-lg bg-[#0F131C]/95 hover:bg-rose-600 border border-white/[0.14] text-white flex items-center justify-center shadow-lg cursor-pointer"
              title="Alejar"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleFitCenter}
              className="w-8 h-8 rounded-lg bg-[#0F131C]/95 hover:bg-rose-600 border border-white/[0.14] text-white flex items-center justify-center shadow-lg cursor-pointer"
              title="Centrar vista completa"
            >
              <Crosshair className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-lg bg-[#0F131C]/90 border border-white/[0.1] text-slate-300 flex flex-col items-center justify-center text-[9px] font-bold">
              <Compass className="w-3.5 h-3.5 text-rose-400" />
              <span>N</span>
            </div>
          </div>

          {/* Bottom Legend Bar */}
          <div className="absolute bottom-3 left-3 right-3 pointer-events-none flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto px-3 py-1.5 rounded-xl bg-[#0B0E14]/90 border border-white/[0.1] flex flex-wrap items-center gap-3 text-[10px] text-slate-300">
              {(Object.keys(STATUS_COLORS) as FacilityProStatus[]).map((st) => (
                <span key={st} className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[st].dot }}
                  />
                  <span>{st}</span>
                </span>
              ))}
              <span className="text-slate-500">·</span>
              <span className="font-mono text-slate-400">
                Complejo {layout.worldWidthM}×{layout.worldDepthM}m · Zoom {Math.round(zoom * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* 2D Admin Editor Toolbar (When active) */}
        {editorOpen && canEdit && (
          <div className="p-3.5 bg-[#121622] border-t border-rose-500/30 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-rose-400">
                <Move className="w-4 h-4" />
                <span>Editor Arquitectónico 2D (Sincronizado 1:1 con Escena 3D)</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={presetToAdd}
                  onChange={(e) => setPresetToAdd(e.target.value as FacilitySpaceType)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#090C11] border border-white/[0.12] text-white"
                >
                  {FACILITY_SPORTS_LIBRARY.map((p) => (
                    <option key={p.type} value={p.type}>
                      + {p.label} ({p.defaultWidthM}×{p.defaultHeightM}m)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddFacility}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Instalación</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPath('walkway')}
                  className="px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 font-semibold cursor-pointer"
                >
                  + Camino
                </button>
                <button
                  type="button"
                  onClick={() => handleAddTreeAsset('palmera')}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trees className="w-3.5 h-3.5" />
                  <span>+ Palmera</span>
                </button>
                <label className="px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 font-semibold flex items-center gap-1 cursor-pointer">
                  <FileImage className="w-3.5 h-3.5 text-sky-400" />
                  <span>{blueprintUploading ? 'Guardando plano…' : 'Subir Plano Img'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBlueprintUpload}
                    className="hidden"
                  />
                </label>
                {blueprintUploadError && <span role="status" className="text-amber-300">{blueprintUploadError}</span>}
                {onSaveSnapshot && (
                  <button
                    type="button"
                    onClick={onSaveSnapshot}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar</span>
                  </button>
                )}
              </div>
            </div>

            {selectedFacility && (
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2 border-t border-white/[0.08]">
                <div className="col-span-2">
                  <label className="block text-[10px] text-slate-400 mb-0.5">Nombre</label>
                  <input
                    type="text"
                    value={selectedFacility.name}
                    onChange={(e) => handleUpdateSelected({ name: e.target.value })}
                    className="w-full px-2.5 py-1 rounded bg-[#090C11] border border-white/[0.1] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Ancho / Largo (m)</label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min={6}
                      value={selectedFacility.location2D.width}
                      onChange={(e) =>
                        handleUpdateSelected({
                          location2D: { ...selectedFacility.location2D, width: Math.max(6, Number(e.target.value) || 10) },
                        })
                      }
                      className="w-full px-2 py-1 rounded bg-[#090C11] border border-white/[0.1] text-white"
                    />
                    <input
                      type="number"
                      min={6}
                      value={selectedFacility.location2D.height}
                      onChange={(e) =>
                        handleUpdateSelected({
                          location2D: { ...selectedFacility.location2D, height: Math.max(6, Number(e.target.value) || 10) },
                        })
                      }
                      className="w-full px-2 py-1 rounded bg-[#090C11] border border-white/[0.1] text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Rotación / Color</label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSelected({
                          location2D: {
                            ...selectedFacility.location2D,
                            rotation: (selectedFacility.location2D.rotation + 15) % 360,
                          },
                        })
                      }
                      className="px-2 py-1 rounded bg-[#090C11] border border-white/[0.1] text-white flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>{selectedFacility.location2D.rotation}°</span>
                    </button>
                    <input
                      type="color"
                      value={selectedFacility.location2D.color}
                      onChange={(e) =>
                        handleUpdateSelected({
                          location2D: { ...selectedFacility.location2D, color: e.target.value },
                        })
                      }
                      className="w-9 h-7 rounded bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">Capacidad</label>
                  <input
                    type="number"
                    min={1}
                    value={selectedFacility.capacity}
                    onChange={(e) => handleUpdateSelected({ capacity: Number(e.target.value) || 1 })}
                    className="w-full px-2 py-1 rounded bg-[#090C11] border border-white/[0.1] text-white"
                  />
                </div>
                <div className="flex items-end gap-1.5">
                  <button
                    type="button"
                    onClick={handleDuplicateSelected}
                    className="flex-1 px-2 py-1.5 rounded bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    className="px-2.5 py-1.5 rounded bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white cursor-pointer"
                    title="Eliminar instalación"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {(layout.blueprintOverlay?.url || layout.blueprintOverlay?.storagePath) && (
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/[0.08] text-[11px]">
                <span className="text-sky-300 font-semibold">Plano ref: {layout.blueprintOverlay.name}</span>
                <label className="flex items-center gap-1.5 text-slate-300">
                  Opacidad
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={layout.blueprintOverlay.opacity}
                    onChange={(e) =>
                      onUpdateLayout({
                        ...layout,
                        blueprintOverlay: { ...layout.blueprintOverlay!, opacity: Number(e.target.value) },
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLayout({
                      ...layout,
                      blueprintOverlay: {
                        ...layout.blueprintOverlay!,
                        visible: !layout.blueprintOverlay!.visible,
                      },
                    })
                  }
                  className="px-2 py-0.5 rounded bg-white/[0.08] text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  <span>{layout.blueprintOverlay.visible ? 'Ocultar' : 'Mostrar'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right-Hand Architectural Inspector Sidebar */}
      <div className="xl:col-span-3 rounded-2xl border border-white/[0.1] bg-[#0B0E14] text-slate-100 p-4 flex flex-col justify-between gap-4 shadow-2xl">
        {selectedFacility ? (
          <>
            <div className="space-y-3.5">
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono text-rose-400 font-bold uppercase tracking-wider">
                    {selectedFacility.code} · {selectedFacility.discipline}
                  </span>
                  <h3 className="text-base font-black text-white leading-tight mt-0.5">
                    {selectedFacility.name}
                  </h3>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${
                    STATUS_COLORS[selectedFacility.status].badge
                  }`}
                >
                  {selectedFacility.status}
                </span>
              </div>

              {/* Architectural Schematic Preview Box */}
              <div className="h-24 rounded-xl border border-white/[0.08] bg-[#080B10] flex items-center justify-center relative overflow-hidden p-2">
                <div
                  className="w-full h-full rounded-lg border flex items-center justify-center relative"
                  style={{
                    backgroundColor: selectedFacility.location2D.color,
                    borderColor: STATUS_COLORS[selectedFacility.status].stroke,
                  }}
                >
                  <div className="px-2.5 py-1 rounded bg-black/75 text-[11px] font-mono font-bold text-white">
                    {selectedFacility.dimensions.lengthM}m × {selectedFacility.dimensions.widthM}m
                    {selectedFacility.model3D.walkableInterior ? ' · Interior 3D' : ''}
                  </div>
                </div>
              </div>

              {/* Specs Grid */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between gap-2 py-1 border-b border-white/[0.06]">
                  <span className="text-slate-400">Superficie</span>
                  <span className="font-semibold text-right text-slate-200">{selectedFacility.surface}</span>
                </div>
                <div className="flex justify-between gap-2 py-1 border-b border-white/[0.06]">
                  <span className="text-slate-400">Dimensiones</span>
                  <span className="font-mono text-slate-200">
                    {selectedFacility.dimensions.lengthM} × {selectedFacility.dimensions.widthM} m
                  </span>
                </div>
                <div className="flex justify-between gap-2 py-1 border-b border-white/[0.06]">
                  <span className="text-slate-400">Capacidad / Ocupación</span>
                  <span className="font-mono text-slate-200">
                    {selectedFacility.occupied} / {selectedFacility.capacity} personas
                  </span>
                </div>
                <div className="flex justify-between gap-2 py-1 border-b border-white/[0.06]">
                  <span className="text-slate-400">Iluminación</span>
                  <span className="text-right text-slate-200">{selectedFacility.lighting}</span>
                </div>
                <div className="flex justify-between gap-2 py-1 border-b border-white/[0.06]">
                  <span className="text-slate-400">Horario & Resp.</span>
                  <span className="text-right text-slate-200">
                    {selectedFacility.openingHours} · {selectedFacility.responsible}
                  </span>
                </div>
              </div>

              {/* Equipment pills */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Equipamiento Principal
                </div>
                <div className="flex flex-wrap gap-1">
                  {selectedFacility.equipment.map((eq, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-[10px] text-slate-300"
                    >
                      {eq}
                    </span>
                  ))}
                </div>
              </div>

              {/* Today's schedule & maintenance snapshot */}
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-1.5 text-[11px]">
                <div className="font-semibold text-slate-200 flex items-center justify-between">
                  <span>Reservas de Hoy</span>
                  <span className="font-mono text-amber-300">{selectedTodayBookings.length}</span>
                </div>
                {selectedTodayBookings.slice(0, 2).map((b) => (
                  <div key={b.id} className="text-slate-400 truncate">
                    {b.startTime}–{b.endTime} · {b.activityTitle}
                  </div>
                ))}
                {selectedNextMaint && (
                  <div className="pt-1 border-t border-white/[0.06] text-orange-300 truncate">
                    Mantenimiento: {selectedNextMaint.status} ({selectedNextMaint.scheduledDate})
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => onOpenCalendarFor(selectedFacility.id)}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-rose-600/25 cursor-pointer"
              >
                <CalendarDays className="w-4 h-4" />
                <span>Reservar Ahora / Agenda</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onOpenMaintenanceFor(selectedFacility.id)}
                  className="py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5 text-orange-400" />
                  <span>Mantenimiento</span>
                </button>
                <button
                  type="button"
                  onClick={() => onGoTo3D(selectedFacility.id)}
                  className="py-2 rounded-xl bg-white/[0.08] hover:bg-rose-600 border border-white/[0.14] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Globe2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Ir en 3D</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 text-xs py-12">
            <Maximize2 className="w-8 h-8 mb-2 text-slate-600" />
            <p>Seleccioná una instalación en el plano 2D para ver detalles y operar.</p>
          </div>
        )}
      </div>
    </div>
  );
});
