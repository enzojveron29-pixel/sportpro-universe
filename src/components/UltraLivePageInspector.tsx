import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layout,
  MousePointerClick,
  Paintbrush,
  PanelLeft,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { SYSTEM_MODULES } from '../data/catalog';
import { useSportPro } from '../context/SportProContext';
import { UltraInspectTarget, useUltraEditor } from '../context/UltraEditorContext';
import {
  DEFAULT_SIDEBAR_CONFIG,
  DEFAULT_VISUAL_CONFIG,
} from '../lib/ultraEditorEngine';
import {
  UltraButtonActionType,
  UltraButtonConfig,
  UltraElementOverride,
  UltraSidebarConfig,
  UltraTextAlign,
  UltraVisualConfig,
} from '../types/ultraEditor';
import { ULTRA_ICON_NAMES } from './AreaIcons';
import { uploadSharedMediaFile } from '../lib/cloudFiles';

interface DomSnapshot {
  color: string;
  backgroundColor: string;
  borderColor: string;
  fontSize: string;
  fontWeight: string;
  textAlign: string;
  borderRadius: string;
  padding: string;
  display: string;
  imgSrc?: string;
  textTarget?: Node;
  originalText?: string;
}

const domSnapshotCache = new WeakMap<HTMLElement, DomSnapshot>();
const currentlyAppliedElements = new Set<HTMLElement>();

function rgbToHex(rgb: string): string {
  if (!rgb || rgb === 'transparent' || rgb === 'rgba(0, 0, 0, 0)') return '#0f172a';
  if (rgb.startsWith('#')) return rgb.slice(0, 7);
  const m = rgb.match(/\d+/g);
  if (!m || m.length < 3) return '#0f172a';
  const r = Math.min(255, Number(m[0])).toString(16).padStart(2, '0');
  const g = Math.min(255, Number(m[1])).toString(16).padStart(2, '0');
  const b = Math.min(255, Number(m[2])).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}

function findPrimaryTextNode(el: HTMLElement): { node: Text | null; text: string } {
  for (let i = 0; i < el.childNodes.length; i += 1) {
    const child = el.childNodes[i];
    if (child.nodeType === Node.TEXT_NODE && (child.textContent ?? '').trim().length > 0) {
      return { node: child as Text, text: (child.textContent ?? '').trim() };
    }
  }
  const textLeaves = el.querySelectorAll('span, p, h1, h2, h3, h4, h5, h6, strong, label');
  if (textLeaves.length <= 2) {
    for (let i = 0; i < textLeaves.length; i += 1) {
      const leaf = textLeaves[i];
      for (let j = 0; j < leaf.childNodes.length; j += 1) {
        const ch = leaf.childNodes[j];
        if (ch.nodeType === Node.TEXT_NODE && (ch.textContent ?? '').trim().length > 0) {
          return { node: ch as Text, text: (ch.textContent ?? '').trim() };
        }
      }
    }
  }
  if (el.children.length === 0 && (el.textContent ?? '').trim().length > 0) {
    const first = el.firstChild;
    if (first && first.nodeType === Node.TEXT_NODE) {
      return { node: first as Text, text: (first.textContent ?? '').trim() };
    }
  }
  return { node: null, text: '' };
}

function buildDeterministicSelector(el: HTMLElement): string {
  const ultraId = el.getAttribute('data-ultra-id');
  if (ultraId) {
    return `[data-ultra-id="${CSS.escape(ultraId)}"]`;
  }
  const parts: string[] = [];
  let cur: HTMLElement | null = el;
  while (cur && cur.id !== 'ultra-app-root' && cur !== document.body) {
    const curUltraId = cur.getAttribute('data-ultra-id');
    if (curUltraId) {
      parts.unshift(`[data-ultra-id="${CSS.escape(curUltraId)}"]`);
      return parts.join(' > ');
    }
    if (cur.id === 'ultra-main-viewport') {
      parts.unshift('#ultra-main-viewport');
      return parts.join(' > ');
    }
    const tag = cur.tagName.toLowerCase();
    const parent: HTMLElement | null = cur.parentElement;
    if (!parent) {
      parts.unshift(tag);
      break;
    }
    const sameTagSiblings = Array.from(parent.children).filter(
      (c: Element) => c.tagName.toLowerCase() === tag
    );
    const idx = sameTagSiblings.indexOf(cur) + 1;
    parts.unshift(sameTagSiblings.length > 1 ? `${tag}:nth-of-type(${idx})` : tag);
    cur = parent;
  }
  if (cur?.id === 'ultra-app-root') {
    parts.unshift('#ultra-app-root');
  }
  return parts.join(' > ');
}

function describeElement(el: HTMLElement): string {
  const ultraId = el.getAttribute('data-ultra-id');
  if (ultraId) {
    return ultraId.replace(/^left-sidebar-mod-/, 'Módulo ').replace(/-/g, ' ');
  }
  const aria = el.getAttribute('aria-label') || el.getAttribute('title');
  if (aria) return aria.slice(0, 42);
  const { text } = findPrimaryTextNode(el);
  if (text) return text.slice(0, 42);
  return `<${el.tagName.toLowerCase()}>`;
}

function restoreElementSnapshot(el: HTMLElement) {
  const snap = domSnapshotCache.get(el);
  if (!snap) return;
  el.style.color = snap.color;
  el.style.backgroundColor = snap.backgroundColor;
  el.style.borderColor = snap.borderColor;
  el.style.fontSize = snap.fontSize;
  el.style.fontWeight = snap.fontWeight;
  el.style.textAlign = snap.textAlign;
  el.style.borderRadius = snap.borderRadius;
  el.style.padding = snap.padding;
  el.style.display = snap.display;
  if (snap.imgSrc !== undefined && el instanceof HTMLImageElement) {
    el.src = snap.imgSrc;
  }
  if (snap.textTarget && snap.originalText !== undefined) {
    snap.textTarget.textContent = snap.originalText;
  }
  el.removeAttribute('data-ultra-styled');
  domSnapshotCache.delete(el);
  currentlyAppliedElements.delete(el);
}

function applyOverrideToDom(el: HTMLElement, ov: UltraElementOverride) {
  let snap = domSnapshotCache.get(el);
  if (!snap) {
    const primary = findPrimaryTextNode(el);
    snap = {
      color: el.style.color,
      backgroundColor: el.style.backgroundColor,
      borderColor: el.style.borderColor,
      fontSize: el.style.fontSize,
      fontWeight: el.style.fontWeight,
      textAlign: el.style.textAlign,
      borderRadius: el.style.borderRadius,
      padding: el.style.padding,
      display: el.style.display,
      imgSrc: el instanceof HTMLImageElement ? el.src : undefined,
      textTarget: primary.node ?? undefined,
      originalText: primary.node ? (primary.node.textContent ?? '') : undefined,
    };
    domSnapshotCache.set(el, snap);
  }
  currentlyAppliedElements.add(el);
  el.setAttribute('data-ultra-styled', '1');

  if (ov.textColor) el.style.color = ov.textColor;
  else el.style.color = snap.color;

  if (ov.bgColor) el.style.backgroundColor = ov.bgColor;
  else el.style.backgroundColor = snap.backgroundColor;

  if (ov.borderColor) el.style.borderColor = ov.borderColor;
  else el.style.borderColor = snap.borderColor;

  if (typeof ov.fontSizePx === 'number' && ov.fontSizePx > 0) el.style.fontSize = `${ov.fontSizePx}px`;
  else el.style.fontSize = snap.fontSize;

  if (ov.fontWeight) el.style.fontWeight = ov.fontWeight;
  else el.style.fontWeight = snap.fontWeight;

  if (ov.textAlign) el.style.textAlign = ov.textAlign;
  else el.style.textAlign = snap.textAlign;

  if (typeof ov.borderRadiusPx === 'number') el.style.borderRadius = `${ov.borderRadiusPx}px`;
  else el.style.borderRadius = snap.borderRadius;

  if (typeof ov.paddingPx === 'number') el.style.padding = `${ov.paddingPx}px`;
  else el.style.padding = snap.padding;

  if (ov.hidden) el.style.display = 'none';
  else el.style.display = snap.display;

  if (ov.imageUrl && el instanceof HTMLImageElement) {
    el.src = ov.imageUrl;
  } else if (snap.imgSrc !== undefined && el instanceof HTMLImageElement) {
    el.src = snap.imgSrc;
  }

  if (ov.text !== undefined && snap.textTarget) {
    snap.textTarget.textContent = ov.text;
  } else if (snap.textTarget && snap.originalText !== undefined) {
    snap.textTarget.textContent = snap.originalText;
  }
}

async function fileToWebpBlob(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo preparar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('No se pudo convertir la imagen a WebP.')), 'image/webp', 0.85);
      };
      img.onerror = () => reject(new Error('No se pudo cargar la imagen para convertirla.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });
}

type InspectorTab = 'elemento' | 'sidebar' | 'pagina' | 'botones';

export const UltraLivePageInspector: React.FC = () => {
  const {
    effectiveRole,
    canEditContent,
    activeInstitution,
    activeModuleId,
    navigateTo,
    theme,
  } = useSportPro();
  const {
    liveBundle,
    draftBundle,
    effectiveVisual,
    effectiveMenus,
    effectiveSidebarConfig,
    getUltraModuleTitle,
    liveInspectMode,
    setLiveInspectMode,
    inspectPickEnabled,
    setInspectPickEnabled,
    selectedInspectTarget,
    setSelectedInspectTarget,
    upsertElementOverride,
    removeElementOverride,
    clearPageOverrides,
    updateDraft,
    undoDraft,
    redoDraft,
    canUndo,
    canRedo,
    hasUnpublishedChanges,
    publishDraft,
    mediaLibrary,
    addMediaAsset,
    sendQuickToast,
  } = useUltraEditor();

  const [activeTab, setActiveTab] = useState<InspectorTab>('elemento');
  const [scopeLevel, setScopeLevel] = useState<'global' | 'institution'>('global');
  const [drawerMinimized, setDrawerMinimized] = useState(false);
  const [hoverRect, setHoverRect] = useState<{ top: number; left: number; width: number; height: number; label: string } | null>(null);
  const [moduleSearch, setModuleSearch] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [newBtnForm, setNewBtnForm] = useState<{
    label: string;
    color: string;
    position: UltraButtonConfig['position'];
    actionType: UltraButtonActionType;
    targetValue: string;
  }>({
    label: 'Nuevo Acceso',
    color: '#B63A4E',
    position: 'quick_bar',
    actionType: 'open_module',
    targetValue: 'calendario',
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const isDark = theme === 'dark';

  // 1. Always-on Safe DOM Override Applicator (applies published or live-edited element overrides on any page)
  const activeElementOverrides = useMemo(() => {
    const all = Object.values(liveBundle.elementOverrides ?? {});
    return all.filter(
      (ov) =>
        (ov.institutionId === '*' || ov.institutionId === activeInstitution.id) &&
        (ov.moduleId === '*' || ov.moduleId === activeModuleId)
    );
  }, [liveBundle.elementOverrides, activeInstitution.id, activeModuleId]);

  const applyAllActiveOverrides = useCallback(() => {
    const root = document.getElementById('ultra-app-root');
    if (!root) return;
    const nextMatched = new Set<HTMLElement>();

    activeElementOverrides.forEach((ov) => {
      try {
        const nodes = root.querySelectorAll(ov.selector);
        nodes.forEach((n) => {
          if (n instanceof HTMLElement && !n.closest('[data-ultra-inspector-ui="true"]')) {
            nextMatched.add(n);
            applyOverrideToDom(n, ov);
          }
        });
      } catch {
        // Invalid selector fallback safely ignored
      }
    });

    // Restore elements that no longer have an active override
    Array.from(currentlyAppliedElements).forEach((el) => {
      if (!nextMatched.has(el) || !document.contains(el)) {
        restoreElementSnapshot(el);
      }
    });
  }, [activeElementOverrides]);

  useEffect(() => {
    applyAllActiveOverrides();
    const root = document.getElementById('ultra-app-root');
    if (!root) return;
    let timer: number | undefined;
    const obs = new MutationObserver(() => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => applyAllActiveOverrides(), 60);
    });
    obs.observe(root, { childList: true, subtree: true });
    return () => {
      obs.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [applyAllActiveOverrides]);

  // 2. Hover + Click Element Picker inside liveInspectMode
  useEffect(() => {
    if (!liveInspectMode || effectiveRole !== 'Superadmin') {
      setHoverRect(null);
      return;
    }

    const resolveTargetEl = (raw: EventTarget | null): HTMLElement | null => {
      if (!(raw instanceof HTMLElement)) return null;
      if (raw.closest('[data-ultra-inspector-ui="true"]')) return null;
      const root = document.getElementById('ultra-app-root');
      if (!root || !root.contains(raw)) return null;
      // Avoid selecting SVG internal paths; snap to closest SVG or parent interactive element
      if (raw.closest('svg')) {
        const btnOrHost = raw.closest('button, a, [data-ultra-id]') as HTMLElement | null;
        return btnOrHost ?? (raw.closest('svg') as HTMLElement | null);
      }
      if (raw.id === 'ultra-app-root' || raw.id === 'ultra-main-viewport') return null;
      return raw;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!inspectPickEnabled || e.altKey) {
        setHoverRect(null);
        return;
      }
      const el = resolveTargetEl(e.target);
      if (!el) {
        setHoverRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 6 || r.height < 6) return;
      setHoverRect({
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
        label: describeElement(el),
      });
    };

    const onClick = (e: MouseEvent) => {
      if (!inspectPickEnabled || e.altKey) return;
      const el = resolveTargetEl(e.target);
      if (!el) return;

      e.preventDefault();
      e.stopPropagation();

      const selector = buildDeterministicSelector(el);
      const ultraId = el.getAttribute('data-ultra-id') || el.closest('[data-ultra-id]')?.getAttribute('data-ultra-id') || undefined;
      const ultraModuleId = el.getAttribute('data-ultra-module-id') || el.closest('[data-ultra-module-id]')?.getAttribute('data-ultra-module-id') || undefined;
      const ultraButtonId = el.getAttribute('data-ultra-button-id') || el.closest('[data-ultra-button-id]')?.getAttribute('data-ultra-button-id') || undefined;
      const isGlobalChrome = Boolean(
        el.closest('#ultra-left-sidebar, #ultra-right-sidebar, #ultra-top-navbar, [data-ultra-id="page-footer"]')
      );
      const targetModuleScope = isGlobalChrome ? '*' : activeModuleId;
      const instScope = scopeLevel === 'institution' ? activeInstitution.id : '*';
      const overrideKey = `${instScope}::${targetModuleScope}::${selector}`;
      const cs = window.getComputedStyle(el);
      const primary = findPrimaryTextNode(el);
      const imgEl = el instanceof HTMLImageElement ? el : el.querySelector('img');
      const rect = el.getBoundingClientRect();

      const target: UltraInspectTarget = {
        overrideKey,
        selector,
        moduleId: targetModuleScope,
        tagName: el.tagName.toLowerCase(),
        label: describeElement(el),
        text: primary.text,
        isTextLeaf: Boolean(primary.node),
        imageSrc: imgEl ? imgEl.src : '',
        computedTextColor: rgbToHex(cs.color),
        computedBgColor: rgbToHex(cs.backgroundColor),
        computedBorderColor: rgbToHex(cs.borderColor),
        computedFontSizePx: Math.round(parseFloat(cs.fontSize) || 14),
        computedBorderRadiusPx: Math.round(parseFloat(cs.borderRadius) || 0),
        ultraId,
        ultraModuleId,
        ultraButtonId,
        rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      };

      setSelectedInspectTarget(target);
      setDrawerMinimized(false);
      setActiveTab('elemento');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedInspectTarget) {
          setSelectedInspectTarget(null);
        } else {
          setLiveInspectMode(false);
        }
      }
    };

    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousemove', onMouseMove, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [
    liveInspectMode,
    effectiveRole,
    inspectPickEnabled,
    activeModuleId,
    activeInstitution.id,
    scopeLevel,
    selectedInspectTarget,
    setSelectedInspectTarget,
    setLiveInspectMode,
  ]);

  const allMergedModules = useMemo(() => {
    const customAsSystem = liveBundle.customModules
      .filter((cm) => !cm.deleted)
      .map((cm) => ({
        id: cm.id,
        areaId: cm.areaId,
        title: cm.name,
        shortTitle: cm.shortName || cm.name.slice(0, 16),
      }));
    return [...SYSTEM_MODULES, ...customAsSystem];
  }, [liveBundle.customModules]);

  const orderedModulesForSidebar = useMemo(() => {
    const order = effectiveMenus.sidebarOrderIds ?? [];
    const indexMap = new Map(order.map((id, idx) => [id, idx]));
    const q = moduleSearch.trim().toLowerCase();
    return [...allMergedModules]
      .sort((a, b) => (indexMap.get(a.id) ?? 9999) - (indexMap.get(b.id) ?? 9999))
      .filter((m) => {
        if (!q) return true;
        const display = getUltraModuleTitle(m.id, m.title).toLowerCase();
        return display.includes(q) || m.id.toLowerCase().includes(q);
      });
  }, [allMergedModules, effectiveMenus.sidebarOrderIds, moduleSearch, getUltraModuleTitle]);

  if (!canEditContent || effectiveRole !== 'Superadmin' || !liveInspectMode) {
    return null;
  }

  const currentOverride: UltraElementOverride | undefined = selectedInspectTarget
    ? (draftBundle.elementOverrides ?? {})[selectedInspectTarget.overrideKey]
    : undefined;

  const patchSelectedOverride = (patch: Partial<UltraElementOverride>) => {
    if (!selectedInspectTarget) return;
    const instScope = scopeLevel === 'institution' ? activeInstitution.id : '*';
    const next: UltraElementOverride = {
      id: selectedInspectTarget.overrideKey,
      moduleId: selectedInspectTarget.moduleId,
      institutionId: instScope,
      selector: selectedInspectTarget.selector,
      label: selectedInspectTarget.label,
      originalText: selectedInspectTarget.text,
      ...(currentOverride ?? {}),
      ...patch,
      updatedAtISO: new Date().toISOString(),
    };
    upsertElementOverride(next);
  };

  const updateSidebarField = (patch: Partial<UltraSidebarConfig>) => {
    updateDraft((prev) => {
      if (scopeLevel === 'institution') {
        return {
          ...prev,
          institutionSidebarOverrides: {
            ...(prev.institutionSidebarOverrides ?? {}),
            [activeInstitution.id]: {
              ...(prev.institutionSidebarOverrides?.[activeInstitution.id] ?? {}),
              ...patch,
            },
          },
        };
      }
      return {
        ...prev,
        sidebarConfig: {
          ...DEFAULT_SIDEBAR_CONFIG,
          ...(prev.sidebarConfig ?? {}),
          ...patch,
        },
      };
    });
  };

  const updateVisualField = (patch: Partial<UltraVisualConfig>, targetModule?: string) => {
    updateDraft((prev) => {
      if (targetModule) {
        return {
          ...prev,
          moduleVisualOverrides: {
            ...prev.moduleVisualOverrides,
            [targetModule]: {
              ...(prev.moduleVisualOverrides[targetModule] ?? {}),
              ...patch,
            },
          },
        };
      }
      if (scopeLevel === 'institution') {
        return {
          ...prev,
          institutionVisualOverrides: {
            ...prev.institutionVisualOverrides,
            [activeInstitution.id]: {
              ...(prev.institutionVisualOverrides[activeInstitution.id] ?? {}),
              ...patch,
            },
          },
        };
      }
      return {
        ...prev,
        globalVisual: {
          ...prev.globalVisual,
          ...patch,
        },
      };
    });
  };

  const moveModuleInSidebar = (moduleId: string, dir: -1 | 1) => {
    updateDraft((prev) => {
      const fullIds = Array.from(
        new Set([
          ...(prev.globalMenus.sidebarOrderIds ?? []),
          ...allMergedModules.map((m) => m.id),
        ])
      );
      const idx = fullIds.indexOf(moduleId);
      if (idx === -1) return prev;
      const swapIdx = idx + dir;
      if (swapIdx < 0 || swapIdx >= fullIds.length) return prev;
      const next = [...fullIds];
      const [moved] = next.splice(idx, 1);
      next.splice(swapIdx, 0, moved);
      return {
        ...prev,
        globalMenus: {
          ...prev.globalMenus,
          sidebarOrderIds: next,
        },
      };
    });
  };

  const toggleModuleVisibility = (moduleId: string) => {
    updateDraft((prev) => {
      const hidden = prev.globalMenus.hiddenModuleIds ?? [];
      const exists = hidden.includes(moduleId);
      return {
        ...prev,
        globalMenus: {
          ...prev.globalMenus,
          hiddenModuleIds: exists ? hidden.filter((id) => id !== moduleId) : [...hidden, moduleId],
        },
      };
    });
  };

  const handlePublishNow = async () => {
    setPublishing(true);
    try {
      await publishDraft({
        label: `Edición en Vivo (${activeModuleId})`,
        scope: scopeLevel,
        institutionId: scopeLevel === 'institution' ? activeInstitution.id : undefined,
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleElementImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, forBanner = false) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const blob = await fileToWebpBlob(file);
      const assetFile = new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.webp`, { type: 'image/webp' });
      const url = await uploadSharedMediaFile({ institutionId: activeInstitution.id, route: 'asset', file: assetFile });
      addMediaAsset({
        folder: 'Edición en Vivo',
        name: assetFile.name,
        url,
        mimeType: 'image/webp',
        sizeBytes: blob.size,
        usedIn: [forBanner ? 'Fondo Pantalla' : selectedInspectTarget?.label || activeModuleId],
        institutionId: scopeLevel === 'institution' ? activeInstitution.id : '*',
      });
      if (forBanner) {
        updateVisualField({ bannerImageUrl: url });
      } else {
        patchSelectedOverride({ imageUrl: url });
      }
      sendQuickToast('Imagen optimizada en WebP, guardada en la nube y aplicada en vivo.');
    } catch (error) {
      sendQuickToast(error instanceof Error ? error.message : 'No se pudo guardar la imagen en la nube.');
    }
  };

  const handleCreateQuickButton = () => {
    if (!newBtnForm.label.trim()) return;
    const created: UltraButtonConfig = {
      id: `btn_live_${Date.now()}`,
      name: newBtnForm.label.trim(),
      label: newBtnForm.label.trim(),
      iconName: 'Sparkles',
      color: newBtnForm.color,
      size: 'sm',
      position: newBtnForm.position,
      visible: true,
      actionType: newBtnForm.actionType,
      targetValue: newBtnForm.targetValue.trim() || 'dashboard',
      allowedRoles: [
        'Superadmin',
        'Presidente',
        'Administrador',
        'Dueño de Gimnasio',
        'Profesor',
        'Entrenador',
        'Director Técnico (DT)',
        'Atleta/Deportista',
        'Cliente',
        'Alumno',
      ],
      institutionIds: [scopeLevel === 'institution' ? activeInstitution.id : '*'],
      order: (draftBundle.buttons.length || 0) + 1,
    };
    updateDraft((prev) => ({
      ...prev,
      buttons: [...prev.buttons, created],
    }));
    sendQuickToast(`Botón "${created.label}" agregado a ${created.position}.`);
    setNewBtnForm((p) => ({ ...p, label: 'Nuevo Acceso' }));
  };

  const pageOverrides = Object.values(draftBundle.elementOverrides ?? {}).filter(
    (ov) => ov.moduleId === activeModuleId || ov.moduleId === '*'
  );

  const selectedLinkedModule = selectedInspectTarget?.ultraModuleId
    ? allMergedModules.find((m) => m.id === selectedInspectTarget.ultraModuleId)
    : undefined;

  const selectedLinkedButton = selectedInspectTarget?.ultraButtonId
    ? draftBundle.buttons.find((b) => b.id === selectedInspectTarget.ultraButtonId)
    : undefined;

  const currentPageSystemMod = allMergedModules.find((m) => m.id === activeModuleId);

  return (
    <>
      {/* Hover Bounding Highlight Overlay */}
      {hoverRect && inspectPickEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[90] border-2 border-amber-400 bg-amber-400/10 rounded-lg transition-all duration-75"
          style={{
            top: hoverRect.top,
            left: hoverRect.left,
            width: hoverRect.width,
            height: hoverRect.height,
          }}
        >
          <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-mono text-[10px] font-bold whitespace-nowrap shadow">
            {hoverRect.label}
          </span>
        </div>
      )}

      {/* Selected Element Bounding Frame */}
      {selectedInspectTarget && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[89] border-2 border-rose-500 rounded-lg ring-2 ring-rose-500/20"
          style={{
            top: selectedInspectTarget.rect.top,
            left: selectedInspectTarget.rect.left,
            width: selectedInspectTarget.rect.width,
            height: selectedInspectTarget.rect.height,
          }}
        />
      )}

      {/* Floating Bottom-Center Live Edit Bar */}
      <div
        data-ultra-inspector-ui="true"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] max-w-[96vw] overflow-x-auto no-print"
      >
        <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#0B0E14]/95 border border-amber-500/50 text-slate-100 shadow-2xl backdrop-blur-md whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-xl bg-amber-500 text-slate-950 text-[11px] font-bold shrink-0">
            <Paintbrush className="w-3.5 h-3.5" />
            <span>MODO EDICIÓN</span>
          </span>

          <button
            type="button"
            onClick={() => setInspectPickEnabled(!inspectPickEnabled)}
            title="Alternar entre seleccionar elementos en pantalla o navegar normalmente (también podés mantener Alt + clic)"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition ${
              inspectPickEnabled
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {inspectPickEnabled ? <Crosshair className="w-3.5 h-3.5" /> : <MousePointerClick className="w-3.5 h-3.5" />}
            <span>{inspectPickEnabled ? 'Seleccionar' : 'Navegar'}</span>
          </button>

          <button
            type="button"
            onClick={() => setScopeLevel((s) => (s === 'global' ? 'institution' : 'global'))}
            title="Alcance de los cambios: toda la plataforma o solo la sede activa"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-medium cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{scopeLevel === 'global' ? 'Alcance: Global' : `Sede: ${activeInstitution.crestInitials}`}</span>
          </button>

          <button
            type="button"
            onClick={undoDraft}
            disabled={!canUndo}
            title="Deshacer"
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 cursor-pointer shrink-0"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redoDraft}
            disabled={!canRedo}
            title="Rehacer"
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 cursor-pointer shrink-0"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => void handlePublishNow()}
            disabled={publishing}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition ${
              hasUnpublishedChanges
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : 'bg-emerald-700/70 text-emerald-100'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{publishing ? 'Publicando...' : hasUnpublishedChanges ? 'Publicar en Vivo' : 'Publicado'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setLiveInspectMode(false);
              navigateTo('superadmin_ultra');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-600/80 hover:bg-indigo-500 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Centro Ultra</span>
          </button>

          <button
            type="button"
            onClick={() => setLiveInspectMode(false)}
            title="Salir del Modo Edición"
            className="p-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Floating Right-Hand Inspector Drawer */}
      <aside
        data-ultra-inspector-ui="true"
        className={`fixed top-16 right-3 z-[98] w-[352px] max-w-[94vw] rounded-2xl border shadow-2xl flex flex-col overflow-hidden no-print transition-all ${
          drawerMinimized ? 'max-h-12' : 'max-h-[calc(100vh-9.5rem)]'
        } ${
          isDark
            ? 'bg-[#0B0E14]/96 border-amber-500/40 text-slate-100 backdrop-blur-xl'
            : 'bg-white/96 border-amber-400 text-slate-900 backdrop-blur-xl'
        }`}
      >
        {/* Drawer Header */}
        <div className="px-3.5 py-2.5 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-gradient-to-r from-amber-500/15 to-rose-500/15">
          <div className="flex items-center gap-2 min-w-0">
            <Sliders className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">Editor Completo en Vivo</p>
              <p className="text-[10px] font-mono text-slate-400 truncate">
                {getUltraModuleTitle(activeModuleId, currentPageSystemMod?.title ?? activeModuleId)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerMinimized((v) => !v)}
              className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              title={drawerMinimized ? 'Expandir panel' : 'Minimizar panel'}
            >
              {drawerMinimized ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {!drawerMinimized && (
          <>
            {/* Drawer Tabs */}
            <div className="p-1.5 border-b border-white/[0.07] grid grid-cols-4 gap-1 bg-black/20">
              {(
                [
                  { id: 'elemento', label: 'Elemento', icon: <Type className="w-3 h-3" /> },
                  { id: 'sidebar', label: 'Sidebar', icon: <PanelLeft className="w-3 h-3" /> },
                  { id: 'pagina', label: 'Página', icon: <Layout className="w-3 h-3" /> },
                  { id: 'botones', label: 'Botones', icon: <Plus className="w-3 h-3" /> },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-xl text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition ${
                    activeTab === t.id
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : isDark
                      ? 'text-slate-300 hover:bg-white/[0.06]'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
              {/* TAB 1: SELECTED ELEMENT */}
              {activeTab === 'elemento' && (
                <>
                  {!selectedInspectTarget ? (
                    <div className="rounded-xl border border-dashed border-amber-500/40 p-4 text-center space-y-2.5">
                      <Crosshair className="w-7 h-7 text-amber-400 mx-auto" />
                      <p className="font-semibold text-xs">
                        Haz clic en cualquier parte de esta pantalla
                      </p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Puedes seleccionar textos, tarjetas, títulos, imágenes, botones, la barra superior, el pie de página o cualquier botón de la barra lateral para modificarlo al instante.
                      </p>
                      <p className="text-[10px] font-mono text-amber-400">
                        Tip: Mantén ALT + clic para navegar entre pantallas sin salir del editor.
                      </p>
                      <div className="pt-2 grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab('sidebar')}
                          className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Editar Sidebar
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('pagina')}
                          className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Editar Página
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] uppercase text-rose-400">
                            &lt;{selectedInspectTarget.tagName}&gt; · {selectedInspectTarget.moduleId === '*' ? 'Global Chrome' : 'Esta Página'}
                          </span>
                          <p className="font-semibold truncate">{selectedInspectTarget.label}</p>
                        </div>
                        {currentOverride && (
                          <button
                            type="button"
                            onClick={() => removeElementOverride(currentOverride.id)}
                            title="Restaurar elemento a su estado original"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500 hover:text-white text-[10px] font-semibold cursor-pointer shrink-0"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restaurar</span>
                          </button>
                        )}
                      </div>

                      {/* Contextual Sidebar Module Editor if clicked on a sidebar module */}
                      {selectedLinkedModule && (
                        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-2">
                          <p className="text-[10px] font-mono uppercase text-amber-400 font-bold">
                            Módulo en Sidebar: {selectedLinkedModule.id}
                          </p>
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-300">Nombre en Sidebar & Navegación</label>
                            <input
                              type="text"
                              value={getUltraModuleTitle(selectedLinkedModule.id, selectedLinkedModule.shortTitle)}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateDraft((prev) => ({
                                  ...prev,
                                  moduleTitleOverrides: {
                                    ...(prev.moduleTitleOverrides ?? {}),
                                    [selectedLinkedModule.id]: val,
                                  },
                                }));
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/15 text-xs focus:outline-none focus:border-amber-400"
                            />
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => moveModuleInSidebar(selectedLinkedModule.id, -1)}
                              className="flex-1 py-1 rounded-lg bg-black/30 hover:bg-black/50 text-[11px] cursor-pointer"
                            >
                              Subir ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => moveModuleInSidebar(selectedLinkedModule.id, 1)}
                              className="flex-1 py-1 rounded-lg bg-black/30 hover:bg-black/50 text-[11px] cursor-pointer"
                            >
                              Bajar ↓
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleModuleVisibility(selectedLinkedModule.id)}
                              className="flex-1 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 text-[11px] cursor-pointer"
                            >
                              {effectiveMenus.hiddenModuleIds.includes(selectedLinkedModule.id) ? 'Mostrar' : 'Ocultar'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Contextual Ultra Button Editor if clicked on an Ultra button */}
                      {selectedLinkedButton && (
                        <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/35 space-y-2">
                          <p className="text-[10px] font-mono uppercase text-sky-400 font-bold">
                            Botón Configurable Ultra
                          </p>
                          <input
                            type="text"
                            value={selectedLinkedButton.label}
                            onChange={(e) => {
                              const label = e.target.value;
                              updateDraft((prev) => ({
                                ...prev,
                                buttons: prev.buttons.map((b) =>
                                  b.id === selectedLinkedButton.id ? { ...b, label } : b
                                ),
                              }));
                            }}
                            placeholder="Texto del botón"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/15 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <select
                              value={selectedLinkedButton.actionType}
                              onChange={(e) => {
                                const actionType = e.target.value as UltraButtonActionType;
                                updateDraft((prev) => ({
                                  ...prev,
                                  buttons: prev.buttons.map((b) =>
                                    b.id === selectedLinkedButton.id ? { ...b, actionType } : b
                                  ),
                                }));
                              }}
                              className="px-2 py-1.5 rounded-lg bg-black/40 border border-white/15 text-[11px]"
                            >
                              <option value="open_module">Abrir módulo</option>
                              <option value="navigate">Navegar pantalla</option>
                              <option value="external_url">Enlace web</option>
                              <option value="whatsapp">WhatsApp</option>
                              <option value="phone_call">Llamar</option>
                              <option value="google_maps">Google Maps</option>
                              <option value="open_document">Documento</option>
                              <option value="download_file">Descargar</option>
                              <option value="show_form">Formulario</option>
                              <option value="internal_action">Acción interna</option>
                            </select>
                            <input
                              type="text"
                              value={selectedLinkedButton.targetValue}
                              onChange={(e) => {
                                const targetValue = e.target.value;
                                updateDraft((prev) => ({
                                  ...prev,
                                  buttons: prev.buttons.map((b) =>
                                    b.id === selectedLinkedButton.id ? { ...b, targetValue } : b
                                  ),
                                }));
                              }}
                              placeholder="Destino / URL / Tel"
                              className="px-2 py-1.5 rounded-lg bg-black/40 border border-white/15 text-[11px]"
                            />
                          </div>
                        </div>
                      )}

                      {/* Direct Text Editor */}
                      {selectedInspectTarget.isTextLeaf && (
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-300">Texto del elemento</label>
                          <textarea
                            rows={2}
                            value={currentOverride?.text ?? selectedInspectTarget.text}
                            onChange={(e) => patchSelectedOverride({ text: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-xl bg-black/30 border border-white/15 text-xs focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      )}

                      {/* Image Replacement */}
                      {(selectedInspectTarget.tagName === 'img' || selectedInspectTarget.imageSrc) && (
                        <div className="space-y-1.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                          <label className="text-[11px] font-semibold flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                            <span>Reemplazar Imagen</span>
                          </label>
                          <input
                            type="url"
                            value={currentOverride?.imageUrl ?? selectedInspectTarget.imageSrc}
                            onChange={(e) => patchSelectedOverride({ imageUrl: e.target.value })}
                            placeholder="https://... o /assets/..."
                            className="w-full px-2 py-1.5 rounded-lg bg-black/30 border border-white/15 text-[11px]"
                          />
                          <div className="flex items-center gap-1.5">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => void handleElementImageUpload(e, false)}
                            />
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-bold cursor-pointer"
                            >
                              <Upload className="w-3 h-3" />
                              <span>Subir WebP</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Colors */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 block">Texto</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="color"
                              value={currentOverride?.textColor || selectedInspectTarget.computedTextColor}
                              onChange={(e) => patchSelectedOverride({ textColor: e.target.value })}
                              className="w-8 h-7 rounded cursor-pointer bg-transparent border border-white/15"
                            />
                            {currentOverride?.textColor && (
                              <button
                                type="button"
                                onClick={() => patchSelectedOverride({ textColor: undefined })}
                                className="text-[10px] text-rose-400 cursor-pointer"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 block">Fondo</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="color"
                              value={currentOverride?.bgColor || selectedInspectTarget.computedBgColor}
                              onChange={(e) => patchSelectedOverride({ bgColor: e.target.value })}
                              className="w-8 h-7 rounded cursor-pointer bg-transparent border border-white/15"
                            />
                            {currentOverride?.bgColor && (
                              <button
                                type="button"
                                onClick={() => patchSelectedOverride({ bgColor: undefined })}
                                className="text-[10px] text-rose-400 cursor-pointer"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 block">Borde</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="color"
                              value={currentOverride?.borderColor || selectedInspectTarget.computedBorderColor}
                              onChange={(e) => patchSelectedOverride({ borderColor: e.target.value })}
                              className="w-8 h-7 rounded cursor-pointer bg-transparent border border-white/15"
                            />
                            {currentOverride?.borderColor && (
                              <button
                                type="button"
                                onClick={() => patchSelectedOverride({ borderColor: undefined })}
                                className="text-[10px] text-rose-400 cursor-pointer"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Typography & Alignment */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>Tamaño letra</span>
                            <span className="font-mono tabular-nums">
                              {currentOverride?.fontSizePx ?? selectedInspectTarget.computedFontSizePx}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={48}
                            value={currentOverride?.fontSizePx ?? selectedInspectTarget.computedFontSizePx}
                            onChange={(e) => patchSelectedOverride({ fontSizePx: Number(e.target.value) })}
                            className="w-full accent-amber-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] text-slate-400 block">Grosor & Alineación</label>
                          <div className="flex items-center gap-1">
                            <select
                              value={currentOverride?.fontWeight ?? ''}
                              onChange={(e) => patchSelectedOverride({ fontWeight: e.target.value || undefined })}
                              className="flex-1 px-1.5 py-1 rounded-lg bg-black/30 border border-white/15 text-[10px]"
                            >
                              <option value="">Auto</option>
                              <option value="400">Normal</option>
                              <option value="600">Semi</option>
                              <option value="700">Bold</option>
                              <option value="800">Extra</option>
                            </select>
                            {(['left', 'center', 'right'] as UltraTextAlign[]).map((al) => (
                              <button
                                key={al}
                                type="button"
                                onClick={() => patchSelectedOverride({ textAlign: al })}
                                className={`p-1 rounded border cursor-pointer ${
                                  currentOverride?.textAlign === al
                                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                                    : 'border-white/15 text-slate-300'
                                }`}
                              >
                                {al === 'left' ? (
                                  <AlignLeft className="w-3 h-3" />
                                ) : al === 'center' ? (
                                  <AlignCenter className="w-3 h-3" />
                                ) : (
                                  <AlignRight className="w-3 h-3" />
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Border Radius & Padding */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>Radio borde</span>
                            <span className="font-mono tabular-nums">
                              {currentOverride?.borderRadiusPx ?? selectedInspectTarget.computedBorderRadiusPx}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={32}
                            value={currentOverride?.borderRadiusPx ?? selectedInspectTarget.computedBorderRadiusPx}
                            onChange={(e) => patchSelectedOverride({ borderRadiusPx: Number(e.target.value) })}
                            className="w-full accent-amber-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-slate-400">
                            <span>Margen interno</span>
                            <span className="font-mono tabular-nums">{currentOverride?.paddingPx ?? 12}px</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={40}
                            value={currentOverride?.paddingPx ?? 12}
                            onChange={(e) => patchSelectedOverride({ paddingPx: Number(e.target.value) })}
                            className="w-full accent-amber-500"
                          />
                        </div>
                      </div>

                      {/* Visibility Switch */}
                      <button
                        type="button"
                        onClick={() => patchSelectedOverride({ hidden: !currentOverride?.hidden })}
                        className={`w-full py-2 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer ${
                          currentOverride?.hidden
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                            : 'bg-rose-500/15 border-rose-500/35 text-rose-400 hover:bg-rose-500/25'
                        }`}
                      >
                        {currentOverride?.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{currentOverride?.hidden ? 'Mostrar este elemento' : 'Ocultar este elemento'}</span>
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: COMPLETE SIDEBAR EDITOR */}
              {activeTab === 'sidebar' && (
                <div className="space-y-3">
                  <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
                    <p className="text-[11px] font-bold text-amber-400">Dimensiones & Colores del Sidebar</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>Ancho Izquierdo</span>
                          <span className="font-mono tabular-nums">{effectiveSidebarConfig.leftWidthPx}px</span>
                        </div>
                        <input
                          type="range"
                          min={96}
                          max={240}
                          value={effectiveSidebarConfig.leftWidthPx}
                          onChange={(e) => updateSidebarField({ leftWidthPx: Number(e.target.value) })}
                          className="w-full accent-amber-500"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>Ancho Derecho</span>
                          <span className="font-mono tabular-nums">{effectiveSidebarConfig.rightWidthPx}px</span>
                        </div>
                        <input
                          type="range"
                          min={220}
                          max={380}
                          value={effectiveSidebarConfig.rightWidthPx}
                          onChange={(e) => updateSidebarField({ rightWidthPx: Number(e.target.value) })}
                          className="w-full accent-amber-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block">Izquierda</label>
                        <input
                          type="color"
                          value={effectiveSidebarConfig.leftBgColor || '#0B0E14'}
                          onChange={(e) => updateSidebarField({ leftBgColor: e.target.value })}
                          className="w-full h-7 rounded cursor-pointer bg-transparent border border-white/15"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Derecha</label>
                        <input
                          type="color"
                          value={effectiveSidebarConfig.rightBgColor || '#0E121B'}
                          onChange={(e) => updateSidebarField({ rightBgColor: e.target.value })}
                          className="w-full h-7 rounded cursor-pointer bg-transparent border border-white/15"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Activo Bg</label>
                        <input
                          type="color"
                          value={effectiveSidebarConfig.activeBgColor || '#C83246'}
                          onChange={(e) => updateSidebarField({ activeBgColor: e.target.value })}
                          className="w-full h-7 rounded cursor-pointer bg-transparent border border-white/15"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Borde</label>
                        <input
                          type="color"
                          value={effectiveSidebarConfig.borderColor || '#334155'}
                          onChange={(e) => updateSidebarField({ borderColor: e.target.value })}
                          className="w-full h-7 rounded cursor-pointer bg-transparent border border-white/15"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={effectiveSidebarConfig.hubLabelIdle}
                        onChange={(e) => updateSidebarField({ hubLabelIdle: e.target.value })}
                        placeholder="Etiqueta Hub"
                        className="px-2 py-1 rounded-lg bg-black/30 border border-white/15 text-[11px]"
                      />
                      <input
                        type="text"
                        value={effectiveSidebarConfig.areasButtonLabel}
                        onChange={(e) => updateSidebarField({ areasButtonLabel: e.target.value })}
                        placeholder="Texto Áreas"
                        className="px-2 py-1 rounded-lg bg-black/30 border border-white/15 text-[11px]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      {(
                        [
                          { k: 'showCrest', label: 'Mostrar Escudo Crest' },
                          { k: 'showQuickNodes', label: 'Accesos Rápidos' },
                          { k: 'showAreasButton', label: 'Botón Áreas' },
                          { k: 'showBottomUtilities', label: 'Utilidades Abajo' },
                          { k: 'showRightSidebar', label: 'Barra Derecha' },
                        ] as const
                      ).map((opt) => (
                        <label key={opt.k} className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={effectiveSidebarConfig[opt.k]}
                            onChange={(e) => updateSidebarField({ [opt.k]: e.target.checked })}
                            className="accent-amber-500"
                          />
                          <span className="truncate">{opt.label}</span>
                        </label>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => updateSidebarField({ ...DEFAULT_SIDEBAR_CONFIG })}
                      className="w-full py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] text-slate-300 cursor-pointer"
                    >
                      Restaurar Colores y Medidas Originales del Sidebar
                    </button>
                  </div>

                  {/* Modules Reorder, Rename, Icon & Visibility */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-amber-400">
                        Módulos, Orden, Nombres e Iconos
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {orderedModulesForSidebar.length}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={moduleSearch}
                      onChange={(e) => setModuleSearch(e.target.value)}
                      placeholder="Buscar módulo..."
                      className="w-full px-2.5 py-1.5 rounded-xl bg-black/30 border border-white/15 text-xs focus:outline-none focus:border-amber-400"
                    />
                    <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                      {orderedModulesForSidebar.map((mod) => {
                        const isHidden = effectiveMenus.hiddenModuleIds.includes(mod.id);
                        const customIcon = effectiveVisual.iconOverrides[mod.id] ?? '';
                        return (
                          <div
                            key={mod.id}
                            className="p-2 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5"
                          >
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={getUltraModuleTitle(mod.id, mod.shortTitle)}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateDraft((prev) => ({
                                    ...prev,
                                    moduleTitleOverrides: {
                                      ...(prev.moduleTitleOverrides ?? {}),
                                      [mod.id]: val,
                                    },
                                  }));
                                }}
                                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-black/35 border border-white/10 text-[11px] font-medium"
                              />
                              <button
                                type="button"
                                onClick={() => moveModuleInSidebar(mod.id, -1)}
                                title="Subir"
                                className="p-1 rounded bg-black/30 hover:bg-white/10 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveModuleInSidebar(mod.id, 1)}
                                title="Bajar"
                                className="p-1 rounded bg-black/30 hover:bg-white/10 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleModuleVisibility(mod.id)}
                                title={isHidden ? 'Mostrar módulo' : 'Ocultar módulo'}
                                className={`p-1 rounded cursor-pointer ${
                                  isHidden ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/15 text-emerald-400'
                                }`}
                              >
                                {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono text-slate-400 truncate flex-1">{mod.id}</span>
                              <select
                                value={customIcon}
                                onChange={(e) => {
                                  const icon = e.target.value;
                                  updateVisualField({
                                    iconOverrides: {
                                      ...effectiveVisual.iconOverrides,
                                      [mod.id]: icon,
                                    },
                                  });
                                }}
                                className="px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-[10px] max-w-[115px]"
                              >
                                <option value="">Icono default</option>
                                {ULTRA_ICON_NAMES.map((ico) => (
                                  <option key={ico} value={ico}>
                                    {ico}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CURRENT PAGE & GLOBAL DESIGN */}
              {activeTab === 'pagina' && (
                <div className="space-y-3">
                  <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
                    <p className="text-[11px] font-bold text-amber-400">Textos & Títulos de Esta Página</p>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Nombre del Módulo Activo</label>
                      <input
                        type="text"
                        value={getUltraModuleTitle(activeModuleId, currentPageSystemMod?.title ?? activeModuleId)}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateDraft((prev) => ({
                            ...prev,
                            moduleTitleOverrides: {
                              ...(prev.moduleTitleOverrides ?? {}),
                              [activeModuleId]: val,
                            },
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black/30 border border-white/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Título Principal Cabecera</label>
                      <input
                        type="text"
                        value={effectiveVisual.headerTitle}
                        onChange={(e) => updateVisualField({ headerTitle: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black/30 border border-white/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Pie de Página (Footer)</label>
                      <input
                        type="text"
                        value={effectiveVisual.footerText}
                        onChange={(e) => updateVisualField({ footerText: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-black/30 border border-white/15 text-xs"
                      />
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
                    <p className="text-[11px] font-bold text-amber-400">Paleta, Tarjetas & Tipografía</p>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block">Primario</label>
                        <input
                          type="color"
                          value={effectiveVisual.primaryColor || '#2E8B6D'}
                          onChange={(e) => updateVisualField({ primaryColor: e.target.value })}
                          className="w-full h-7 rounded cursor-pointer bg-transparent border border-white/15"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Secundario</label>
                        <input
                          type="color"
                          value={effectiveVisual.secondaryColor || '#3B7DDD'}
                          onChange={(e) => updateVisualField({ secondaryColor: e.target.value })}
                          className="w-full h-7 rounded cursor-pointer bg-transparent border border-white/15"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Acento</label>
                        <input
                          type="color"
                          value={effectiveVisual.accentColor || '#C83246'}
                          onChange={(e) => updateVisualField({ accentColor: e.target.value })}
                          className="w-full h-7 rounded cursor-pointer bg-transparent border border-white/15"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>Escala texto</span>
                          <span className="font-mono tabular-nums">{Math.round(effectiveVisual.fontSizeScale * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0.85}
                          max={1.25}
                          step={0.05}
                          value={effectiveVisual.fontSizeScale}
                          onChange={(e) => updateVisualField({ fontSizeScale: Number(e.target.value) })}
                          className="w-full accent-amber-500"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>Radio tarjetas</span>
                          <span className="font-mono tabular-nums">{effectiveVisual.cardBorderRadiusPx}px</span>
                        </div>
                        <input
                          type="range"
                          min={4}
                          max={28}
                          value={effectiveVisual.cardBorderRadiusPx}
                          onChange={(e) => updateVisualField({ cardBorderRadiusPx: Number(e.target.value) })}
                          className="w-full accent-amber-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={effectiveVisual.sansFont}
                        onChange={(e) => updateVisualField({ sansFont: e.target.value })}
                        className="px-2 py-1.5 rounded-lg bg-black/30 border border-white/15 text-[11px]"
                      >
                        <option value="DM Sans">DM Sans</option>
                        <option value="Inter">Inter</option>
                        <option value="Manrope">Manrope</option>
                        <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                        <option value="Poppins">Poppins</option>
                      </select>
                      <select
                        value={effectiveVisual.cardShadow}
                        onChange={(e) => updateVisualField({ cardShadow: e.target.value as UltraVisualConfig['cardShadow'] })}
                        className="px-2 py-1.5 rounded-lg bg-black/30 border border-white/15 text-[11px]"
                      >
                        <option value="none">Sombra: Ninguna</option>
                        <option value="sm">Sombra: Suave</option>
                        <option value="md">Sombra: Media</option>
                        <option value="glow">Sombra: Glow</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] text-slate-400 block">Fondo de Pantalla / Arena</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="url"
                          value={effectiveVisual.bannerImageUrl}
                          onChange={(e) => updateVisualField({ bannerImageUrl: e.target.value })}
                          placeholder="URL de imagen de fondo"
                          className="flex-1 px-2 py-1 rounded-lg bg-black/30 border border-white/15 text-[11px]"
                        />
                        <input
                          ref={bannerInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => void handleElementImageUpload(e, true)}
                        />
                        <button
                          type="button"
                          onClick={() => bannerInputRef.current?.click()}
                          className="px-2 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-[10px] cursor-pointer shrink-0"
                        >
                          Subir
                        </button>
                      </div>
                    </div>

                    {mediaLibrary.length > 0 && (
                      <div className="flex gap-1.5 overflow-x-auto pb-1">
                        {mediaLibrary.slice(0, 6).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => updateVisualField({ bannerImageUrl: m.url })}
                            title={m.name}
                            className="w-12 h-8 rounded-lg overflow-hidden border border-white/15 shrink-0 cursor-pointer hover:border-amber-400"
                          >
                            <img src={m.url} alt={m.name} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => updateVisualField({ ...DEFAULT_VISUAL_CONFIG })}
                      className="w-full py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] text-slate-300 cursor-pointer"
                    >
                      Restaurar Visual Default
                    </button>
                  </div>

                  {/* Active DOM Overrides on This Page */}
                  <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-rose-400">
                        Cambios por Elemento ({pageOverrides.length})
                      </span>
                      {pageOverrides.length > 0 && (
                        <button
                          type="button"
                          onClick={() => clearPageOverrides(activeModuleId)}
                          className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                        >
                          Limpiar página
                        </button>
                      )}
                    </div>
                    {pageOverrides.length === 0 ? (
                      <p className="text-[11px] text-slate-400">
                        Sin overrides individuales todavía. Haz clic en cualquier texto o tarjeta para personalizarlo.
                      </p>
                    ) : (
                      <div className="space-y-1 max-h-36 overflow-y-auto">
                        {pageOverrides.map((ov) => (
                          <div
                            key={ov.id}
                            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-black/30 text-[11px]"
                          >
                            <span className="truncate">{ov.text || ov.label}</span>
                            <button
                              type="button"
                              onClick={() => removeElementOverride(ov.id)}
                              className="text-rose-400 hover:text-rose-300 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: QUICK BUTTON CREATOR & EDITOR */}
              {activeTab === 'botones' && (
                <div className="space-y-3">
                  <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
                    <p className="text-[11px] font-bold text-amber-400">Agregar Nuevo Botón en Vivo</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="text"
                        value={newBtnForm.label}
                        onChange={(e) => setNewBtnForm((p) => ({ ...p, label: e.target.value }))}
                        placeholder="Etiqueta"
                        className="col-span-2 px-2 py-1.5 rounded-lg bg-black/30 border border-white/15 text-xs"
                      />
                      <input
                        type="color"
                        value={newBtnForm.color}
                        onChange={(e) => setNewBtnForm((p) => ({ ...p, color: e.target.value }))}
                        className="w-full h-8 rounded cursor-pointer bg-transparent border border-white/15"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={newBtnForm.position}
                        onChange={(e) =>
                          setNewBtnForm((p) => ({ ...p, position: e.target.value as UltraButtonConfig['position'] }))
                        }
                        className="px-2 py-1.5 rounded-lg bg-black/30 border border-white/15 text-[11px]"
                      >
                        <option value="quick_bar">Barra rápida</option>
                        <option value="navbar">Barra superior</option>
                      </select>
                      <select
                        value={newBtnForm.actionType}
                        onChange={(e) =>
                          setNewBtnForm((p) => ({ ...p, actionType: e.target.value as UltraButtonActionType }))
                        }
                        className="px-2 py-1.5 rounded-lg bg-black/30 border border-white/15 text-[11px]"
                      >
                        <option value="open_module">Abrir módulo</option>
                        <option value="navigate">Navegar pantalla</option>
                        <option value="external_url">Página externa</option>
                        <option value="whatsapp">WhatsApp</option>
                        <option value="phone_call">Llamada</option>
                        <option value="google_maps">Google Maps</option>
                        <option value="open_document">Documento</option>
                        <option value="download_file">Descargar</option>
                        <option value="show_form">Formulario</option>
                        <option value="internal_action">Acción interna</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={newBtnForm.targetValue}
                      onChange={(e) => setNewBtnForm((p) => ({ ...p, targetValue: e.target.value }))}
                      placeholder="ID de módulo, URL https:// o teléfono"
                      className="w-full px-2 py-1.5 rounded-lg bg-black/30 border border-white/15 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleCreateQuickButton}
                      className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Agregar Botón</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-300">
                      Botones Configurables ({draftBundle.buttons.length})
                    </p>
                    {draftBundle.buttons.map((b) => (
                      <div
                        key={b.id}
                        className="p-2 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5"
                      >
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={b.color}
                            onChange={(e) => {
                              const color = e.target.value;
                              updateDraft((prev) => ({
                                ...prev,
                                buttons: prev.buttons.map((x) => (x.id === b.id ? { ...x, color } : x)),
                              }));
                            }}
                            className="w-6 h-6 rounded cursor-pointer bg-transparent border border-white/15 shrink-0"
                          />
                          <input
                            type="text"
                            value={b.label}
                            onChange={(e) => {
                              const label = e.target.value;
                              updateDraft((prev) => ({
                                ...prev,
                                buttons: prev.buttons.map((x) => (x.id === b.id ? { ...x, label } : x)),
                              }));
                            }}
                            className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-black/35 border border-white/10 text-[11px] font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              updateDraft((prev) => ({
                                ...prev,
                                buttons: prev.buttons.map((x) => (x.id === b.id ? { ...x, visible: !x.visible } : x)),
                              }));
                            }}
                            className={`p-1 rounded cursor-pointer ${
                              b.visible ? 'text-emerald-400 bg-emerald-500/15' : 'text-rose-400 bg-rose-500/15'
                            }`}
                          >
                            {b.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateDraft((prev) => ({
                                ...prev,
                                buttons: prev.buttons.filter((x) => x.id !== b.id),
                              }));
                            }}
                            className="p-1 rounded text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">{b.position}</span>
                          <input
                            type="text"
                            value={b.targetValue}
                            onChange={(e) => {
                              const targetValue = e.target.value;
                              updateDraft((prev) => ({
                                ...prev,
                                buttons: prev.buttons.map((x) => (x.id === b.id ? { ...x, targetValue } : x)),
                              }));
                            }}
                            className="flex-1 min-w-0 px-2 py-0.5 rounded bg-black/30 border border-white/10 text-[10px] font-mono"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </aside>
    </>
  );
};
