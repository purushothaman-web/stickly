export const STICKER_SIZE = 512;

export interface CropState {
  /** Normalized pan offset in [-1, 1] relative to available slack */
  x: number;
  y: number;
  /** Zoom multiplier >= 1 */
  scale: number;
}

export interface EditorSettings {
  crop: CropState;
  background: string; // 'transparent' or hex
  text: string;
  trimStartSec: number;
  trimEndSec: number;
}

export interface DrawRect {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function computeMediaDrawRect(
  srcW: number,
  srcH: number,
  crop: CropState,
  targetSize = STICKER_SIZE,
): DrawRect {
  const safeW = Math.max(1, srcW);
  const safeH = Math.max(1, srcH);
  const scale = clamp(crop.scale, 1, 4);

  // Contain inside square at scale=1, then zoom by crop.scale
  const baseRatio = Math.min(targetSize / safeW, targetSize / safeH);
  const dw = safeW * baseRatio * scale;
  const dh = safeH * baseRatio * scale;

  const maxOffsetX = Math.max(0, (dw - targetSize) / 2);
  const maxOffsetY = Math.max(0, (dh - targetSize) / 2);

  const nx = clamp(crop.x, -1, 1);
  const ny = clamp(crop.y, -1, 1);

  const dx = (targetSize - dw) / 2 + nx * maxOffsetX;
  const dy = (targetSize - dh) / 2 + ny * maxOffsetY;

  return { dx, dy, dw, dh };
}

export function renderTextOverlay(
  ctx: CanvasRenderingContext2D,
  text: string,
  size = STICKER_SIZE,
): void {
  const trimmed = text.trim();
  if (!trimmed) return;

  ctx.save();
  ctx.font = `400 ${Math.round(size * 0.11)}px "Bagel Fat One", "Arial Rounded MT Bold", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(6, Math.round(size * 0.022));
  ctx.strokeStyle = '#1F1147';
  ctx.fillStyle = '#FFFFFF';

  const x = size / 2;
  const y = size * 0.92;
  ctx.strokeText(trimmed, x, y, size * 0.9);
  ctx.fillText(trimmed, x, y, size * 0.9);
  ctx.restore();
}

export function renderStickerFrame(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  settings: Pick<EditorSettings, 'crop' | 'background' | 'text'>,
  size = STICKER_SIZE,
): void {
  ctx.clearRect(0, 0, size, size);

  if (settings.background && settings.background !== 'transparent') {
    ctx.fillStyle = settings.background;
    ctx.fillRect(0, 0, size, size);
  }

  const { dx, dy, dw, dh } = computeMediaDrawRect(srcW, srcH, settings.crop, size);
  ctx.drawImage(source, dx, dy, dw, dh);

  renderTextOverlay(ctx, settings.text, size);
}
