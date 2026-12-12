import { STICKER_SIZE, renderStickerFrame, type EditorSettings } from '../editor/crop';

export const STATIC_LIMIT_BYTES = 100 * 1024;
export const STATIC_QUALITY_LADDER = [95, 90, 85, 80, 75, 70, 60, 50, 40, 30] as const;

export type WebPEncoderFn = (canvas: HTMLCanvasElement, quality: number) => Promise<Blob>;

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * Default browser WebP encoder with automatic @jsquash/webp fallback
 * when canvas.toBlob('image/webp') silently falls back to image/png (e.g., iOS Safari).
 * Source: https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob
 */
export async function encodeCanvasWebP(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const blob = await canvasToBlob(canvas, 'image/webp', quality / 100);
  if (blob && blob.type === 'image/webp') {
    return blob;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not read canvas 2D context.');
  }
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { encode } = await import('@jsquash/webp');
  const buffer = await encode(imageData, { quality });
  return new Blob([buffer], { type: 'image/webp' });
}

export async function runQualityLadder(
  canvas: HTMLCanvasElement,
  encodeFn: WebPEncoderFn = encodeCanvasWebP,
  limitBytes = STATIC_LIMIT_BYTES,
  ladder: readonly number[] = STATIC_QUALITY_LADDER,
): Promise<{ blob: Blob; quality: number }> {
  for (const q of ladder) {
    const blob = await encodeFn(canvas, q);
    if (blob.size <= limitBytes) {
      return { blob, quality: q };
    }
  }
  throw new Error('SIZE_LIMIT');
}

export async function exportStaticSticker(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  settings: Pick<EditorSettings, 'crop' | 'background' | 'text'>,
  onProgress?: (p: number) => void,
): Promise<File> {
  onProgress?.(0.2);
  const canvas = document.createElement('canvas');
  canvas.width = STICKER_SIZE;
  canvas.height = STICKER_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  renderStickerFrame(ctx, source, srcW, srcH, settings, STICKER_SIZE);
  onProgress?.(0.5);

  const { blob } = await runQualityLadder(canvas);
  onProgress?.(1);

  return new File([blob], 'sticker.webp', { type: 'image/webp' });
}
