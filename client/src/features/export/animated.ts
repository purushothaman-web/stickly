import { STICKER_SIZE, renderTextOverlay, type EditorSettings } from '../editor/crop';
import { getFFmpeg } from './ffmpeg-loader';

export const ANIM_LIMIT_BYTES = 500 * 1024;
export const MAX_ANIM_SECONDS = 10;

// Same ladder as reference/make-test-stickers.mjs and docs/06
export const ANIM_LADDER: ReadonlyArray<readonly [fps: number, quality: number]> = [
  [15, 60],
  [15, 45],
  [12, 40],
  [10, 30],
  [8, 20],
  [8, 10],
];

export function formatPadColor(background: string): string {
  if (!background || background === 'transparent') {
    return '0x00000000';
  }
  const hex = background.replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    return `0x${hex}FF`;
  }
  return '0x00000000';
}

export function buildAnimatedFilterChain(
  fps: number,
  background: string,
  hasOverlay: boolean,
): string {
  const padColor = formatPadColor(background);
  const base =
    `fps=${fps},` +
    `scale=${STICKER_SIZE}:${STICKER_SIZE}:force_original_aspect_ratio=decrease:flags=lanczos,` +
    `pad=${STICKER_SIZE}:${STICKER_SIZE}:(ow-iw)/2:(oh-ih)/2:color=${padColor},` +
    `format=yuva420p`;

  if (!hasOverlay) {
    return base;
  }
  return `[0:v]${base}[base];[base][1:v]overlay=0:0`;
}

export async function runAnimatedLadder(
  encodeStep: (fps: number, quality: number) => Promise<Uint8Array>,
  limitBytes = ANIM_LIMIT_BYTES,
  ladder = ANIM_LADDER,
): Promise<{ data: Uint8Array; fps: number; quality: number }> {
  for (const [fps, quality] of ladder) {
    const data = await encodeStep(fps, quality);
    if (data.byteLength <= limitBytes) {
      return { data, fps, quality };
    }
  }
  throw new Error('SIZE_LIMIT');
}

async function buildTextOverlayPng(text: string): Promise<Uint8Array | null> {
  if (!text.trim()) return null;
  const canvas = document.createElement('canvas');
  canvas.width = STICKER_SIZE;
  canvas.height = STICKER_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  renderTextOverlay(ctx, text, STICKER_SIZE);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return null;
  return new Uint8Array(await blob.arrayBuffer());
}

export async function exportAnimatedSticker(
  sourceFile: File,
  settings: EditorSettings,
  onProgress?: (progress: number, label: string) => void,
): Promise<File> {
  onProgress?.(0.05, 'Getting tools…');
  const ffmpeg = await getFFmpeg();

  const onFfmpegProgress = ({ progress }: { progress: number }) => {
    const clamped = Math.max(0, Math.min(1, progress));
    onProgress?.(0.15 + clamped * 0.8, 'Making sticker…');
  };
  ffmpeg.on('progress', onFfmpegProgress);

  const inputName = sourceFile.type === 'image/gif' ? 'input.gif' : 'input.mp4';
  const overlayName = 'overlay.png';
  const outputName = 'output.webp';

  const duration = Math.min(
    MAX_ANIM_SECONDS,
    Math.max(1, settings.trimEndSec - settings.trimStartSec),
  );

  try {
    const inputBytes = new Uint8Array(await sourceFile.arrayBuffer());
    await ffmpeg.writeFile(inputName, inputBytes);

    const overlayBytes = await buildTextOverlayPng(settings.text);
    const hasOverlay = overlayBytes !== null;
    if (overlayBytes) {
      await ffmpeg.writeFile(overlayName, overlayBytes);
    }

    const { data } = await runAnimatedLadder(async (fps, quality) => {
      const filter = buildAnimatedFilterChain(fps, settings.background, hasOverlay);
      const args = [
        '-ss',
        String(settings.trimStartSec),
        '-t',
        String(duration),
        '-i',
        inputName,
        ...(hasOverlay ? ['-i', overlayName, '-filter_complex', filter] : ['-vf', filter]),
        '-loop',
        '0',
        '-an',
        '-c:v',
        'libwebp',
        '-lossless',
        '0',
        '-quality',
        String(quality),
        '-compression_level',
        '6',
        '-y',
        outputName,
      ];

      const exitCode = await ffmpeg.exec(args);
      if (exitCode !== 0) {
        throw new Error(`ffmpeg exited with code ${exitCode}`);
      }
      const out = await ffmpeg.readFile(outputName);
      return out instanceof Uint8Array ? out : new TextEncoder().encode(out);
    });

    onProgress?.(1, 'Checking size…');
    const safeBuffer = new Uint8Array(data).buffer;
    return new File([safeBuffer], 'sticker.webp', { type: 'image/webp' });
  } finally {
    ffmpeg.off('progress', onFfmpegProgress);
    await Promise.allSettled([
      ffmpeg.deleteFile(inputName),
      ffmpeg.deleteFile(overlayName),
      ffmpeg.deleteFile(outputName),
    ]);
  }
}
