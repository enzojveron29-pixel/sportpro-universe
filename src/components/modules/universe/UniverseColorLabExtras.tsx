import React, { useRef, useState } from 'react';
import { Check, Copy, ImagePlus, Moon, Sun, Wand2 } from 'lucide-react';
import {
  buildSmartModeTogglePatch,
  extractDominantColorsFromImage,
} from '../../../lib/universeColorTools';
import type { UserVisualPreferences } from '../../../lib/userPersonalization';

interface UniverseColorLabExtrasProps {
  theme: 'dark' | 'light';
  activeAccent: string;
  activePrimary: string;
  activeSecondary: string;
  buttonRadiusPx: number;
  onPatchVisual: (patch: UserVisualPreferences, opts?: { syncTheme?: boolean }) => void;
  onToast: (msg: string) => void;
}

export const UniverseColorLabExtras: React.FC<UniverseColorLabExtrasProps> = ({
  theme,
  activeAccent,
  activePrimary,
  activeSecondary,
  buttonRadiusPx,
  onPatchVisual,
  onToast,
}) => {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [extractedColors, setExtractedColors] = useState<string[]>([]);
  const [extractPreviewUrl, setExtractPreviewUrl] = useState<string>('');
  const [extracting, setExtracting] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('Selecciona una imagen válida (PNG, JPG o WebP).');
      return;
    }
    setExtracting(true);
    try {
      const reader = new FileReader();
      reader.onload = () => setExtractPreviewUrl(String(reader.result || ''));
      reader.readAsDataURL(file);
      const colors = await extractDominantColorsFromImage(file, 5);
      setExtractedColors(colors);
      if (colors.length > 0) {
        onToast(`${colors.length} colores dominantes extraídos de la imagen.`);
      } else {
        onToast('No se detectaron colores diferenciados en la imagen.');
      }
    } finally {
      setExtracting(false);
    }
  };

  const handleApplyExtracted = () => {
    if (extractedColors.length === 0) return;
    const accent = extractedColors[0];
    const primary = extractedColors[1] ?? extractedColors[0];
    const secondary = extractedColors[2] ?? extractedColors[1] ?? extractedColors[0];
    const patch = buildSmartModeTogglePatch(accent, primary, secondary, theme);
    onPatchVisual(patch);
    onToast('Paleta extraída del escudo aplicada en vivo.');
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1400);
      onToast(`Color ${hex} copiado.`);
    } catch {
      onToast('No se pudo copiar el código.');
    }
  };

  const handleConvertMode = (targetMode: 'dark' | 'light') => {
    const patch = buildSmartModeTogglePatch(
      activeAccent,
      activePrimary,
      activeSecondary,
      targetMode
    );
    onPatchVisual(patch, { syncTheme: targetMode !== theme });
    onToast(
      targetMode === 'dark'
        ? 'Versión Oscura equilibrada generada con tus mismos colores.'
        : 'Versión Clara equilibrada generada con tus mismos colores.'
    );
  };

  return (
    <div className="space-y-4">
      {/* Smart Light <-> Dark Converter */}
      <div className="sp-card-sub p-3.5 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-bold flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5" style={{ color: activeAccent }} />
              Adaptación Inteligente Claro / Oscuro
            </span>
            <p className="text-[11px] text-[var(--sp-text-muted)] mt-0.5">
              Convierte tu paleta actual entre modo claro y oscuro manteniendo la identidad de tu marca.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleConvertMode('light')}
              style={{ borderRadius: `${buttonRadiusPx}px` }}
              className="px-3 py-1.5 border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] hover:border-[var(--sp-accent)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Sun className="w-3.5 h-3.5 text-amber-500" />
              <span>Generar Claro</span>
            </button>
            <button
              type="button"
              onClick={() => handleConvertMode('dark')}
              style={{ borderRadius: `${buttonRadiusPx}px` }}
              className="px-3 py-1.5 border border-[var(--sp-border-strong)] bg-[var(--sp-surface-2)] hover:border-[var(--sp-accent)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Moon className="w-3.5 h-3.5 text-sky-400" />
              <span>Generar Oscuro</span>
            </button>
          </div>
        </div>
      </div>

      {/* Real Image / Crest Color Extractor */}
      <div className="sp-card-sub p-3.5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-bold flex items-center gap-1.5">
              <ImagePlus className="w-3.5 h-3.5" style={{ color: activeAccent }} />
              Extractor de Colores desde Escudo o Foto
            </span>
            <p className="text-[11px] text-[var(--sp-text-muted)] mt-0.5">
              Sube el logo del club o una imagen para extraer su paleta dominante y aplicarla en 1 clic.
            </p>
          </div>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleImagePick(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={extracting}
            onClick={() => imageInputRef.current?.click()}
            style={{
              backgroundColor: activeAccent,
              borderRadius: `${buttonRadiusPx}px`,
            }}
            className="px-3 py-1.5 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {extracting ? 'Analizando...' : 'Subir Imagen / Escudo'}
          </button>
        </div>

        {extractedColors.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[var(--sp-border)]">
            <div className="flex items-center gap-2.5 flex-wrap">
              {extractPreviewUrl && (
                <img
                  src={extractPreviewUrl}
                  alt="Vista previa de escudo"
                  className="w-10 h-10 rounded-lg object-cover border border-[var(--sp-border)]"
                />
              )}
              <div className="flex items-center gap-1.5 flex-wrap">
                {extractedColors.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => void handleCopyHex(hex)}
                    title={`Copiar ${hex}`}
                    className="group inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-surface-2)] hover:border-[var(--sp-accent)] font-mono text-[10px] cursor-pointer"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                    <span>{hex}</span>
                    {copiedHex === hex ? (
                      <Check className="w-3 h-3 text-emerald-500" />
                    ) : (
                      <Copy className="w-2.5 h-2.5 opacity-50 group-hover:opacity-100" />
                    )}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={handleApplyExtracted}
              style={{ borderRadius: `${buttonRadiusPx}px` }}
              className="px-3 py-1.5 border border-[var(--sp-accent)] text-[var(--sp-accent)] hover:bg-[var(--sp-accent)] hover:text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Aplicar al Tema
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
