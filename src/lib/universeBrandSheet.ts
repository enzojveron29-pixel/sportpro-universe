import { getContrastRatio } from './universeColorTools';

export interface BrandSheetInput {
  title: string;
  subtitle: string;
  themeMode: 'dark' | 'light';
  accentColor: string;
  primaryColor: string;
  secondaryColor: string;
  surfaceBg: string;
  cardBg: string;
  navBarBg: string;
  textColor: string;
  bannerStartColor: string;
  bannerEndColor: string;
  displayFont: string;
  sansFont: string;
  cardStyle: string;
  cardBorderRadiusPx: number;
  buttonRadiusPx: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function downloadBrandSheetPng(input: BrandSheetInput): void {
  const width = 1200;
  const height = 630;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isDark = input.themeMode === 'dark';

  // Canvas Background
  ctx.fillStyle = input.surfaceBg;
  ctx.fillRect(0, 0, width, height);

  // Header Gradient Banner
  const grad = ctx.createLinearGradient(0, 0, width, 180);
  grad.addColorStop(0, input.bannerStartColor);
  grad.addColorStop(1, input.bannerEndColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, 172);

  // Accent bar line
  ctx.fillStyle = input.accentColor;
  ctx.fillRect(0, 172, width, 6);

  // Header Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 40px Manrope, system-ui, sans-serif';
  ctx.fillText(input.title, 56, 86);

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText(input.subtitle, 56, 126);

  // Mode label top right
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(isDark ? 'MODO OSCURO' : 'MODO CLARO', width - 56, 82);
  ctx.fillText(`ESTILO: ${input.cardStyle.toUpperCase()}`, width - 56, 112);
  ctx.textAlign = 'left';

  // Palette Swatches Row
  const swatches = [
    { label: 'Acento', hex: input.accentColor },
    { label: 'Primario', hex: input.primaryColor },
    { label: 'Secundario', hex: input.secondaryColor },
    { label: 'Fondo App', hex: input.surfaceBg },
    { label: 'Tarjeta', hex: input.cardBg },
    { label: 'Barra Nav', hex: input.navBarBg },
  ];

  const cardY = 216;
  const swatchGap = 20;
  const swatchW = (width - 112 - swatchGap * (swatches.length - 1)) / swatches.length;

  ctx.fillStyle = input.textColor;
  ctx.font = '700 18px Manrope, system-ui, sans-serif';
  ctx.fillText('Paleta de Colores', 56, cardY);

  swatches.forEach((sw, i) => {
    const x = 56 + i * (swatchW + swatchGap);
    const y = cardY + 20;

    drawRoundedRect(ctx, x, y, swatchW, 148, 16);
    ctx.fillStyle = input.cardBg;
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    drawRoundedRect(ctx, x + 10, y + 10, swatchW - 20, 82, 10);
    ctx.fillStyle = sw.hex;
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = input.textColor;
    ctx.font = '700 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText(sw.label, x + 12, y + 114);

    ctx.fillStyle = isDark ? 'rgba(241,245,249,0.72)' : 'rgba(15,23,42,0.68)';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(sw.hex.toUpperCase(), x + 12, y + 135);
  });

  // Bottom Spec Cards
  const specY = 428;
  const specW = (width - 112 - 40) / 3;
  const contrastRatio = getContrastRatio(input.textColor, input.cardBg).toFixed(2);
  const specs = [
    {
      title: 'Tipografía',
      line1: `Títulos: ${input.displayFont}`,
      line2: `Cuerpo: ${input.sansFont}`,
    },
    {
      title: 'Geometría UI',
      line1: `Radio tarjetas: ${input.cardBorderRadiusPx}px`,
      line2: `Radio botones: ${input.buttonRadiusPx}px`,
    },
    {
      title: 'Legibilidad WCAG',
      line1: `Texto / Tarjeta: ${contrastRatio}:1`,
      line2: Number(contrastRatio) >= 7 ? 'Nivel AAA' : Number(contrastRatio) >= 4.5 ? 'Nivel AA' : 'Revisar contraste',
    },
  ];

  specs.forEach((sp, i) => {
    const x = 56 + i * (specW + 20);
    drawRoundedRect(ctx, x, specY, specW, 132, 16);
    ctx.fillStyle = input.cardBg;
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = input.accentColor;
    ctx.font = '700 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText(sp.title, x + 22, specY + 38);

    ctx.fillStyle = input.textColor;
    ctx.font = '600 18px Manrope, system-ui, sans-serif';
    ctx.fillText(sp.line1, x + 22, specY + 74);

    ctx.fillStyle = isDark ? 'rgba(241,245,249,0.72)' : 'rgba(15,23,42,0.68)';
    ctx.font = '500 16px "DM Sans", system-ui, sans-serif';
    ctx.fillText(sp.line2, x + 22, specY + 104);
  });

  // Footer
  ctx.fillStyle = isDark ? 'rgba(241,245,249,0.55)' : 'rgba(15,23,42,0.55)';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText(
    `Generado el ${new Date().toLocaleDateString('es-AR')} · Ficha de Identidad Visual`,
    56,
    height - 28
  );

  // Trigger download
  const slug = input.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const link = document.createElement('a');
  link.download = `ficha_visual_${slug || 'tema'}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
