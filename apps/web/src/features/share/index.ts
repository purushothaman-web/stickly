export type ShareOutcome = 'shared' | 'cancelled' | 'unsupported';

/**
 * Must be called directly inside a user tap handler with a pre-built File.
 * Source: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
 */
export async function shareSticker(file: File): Promise<ShareOutcome> {
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      throw err;
    }
  }
  return 'unsupported';
}

export function downloadSticker(file: File): void {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name || 'sticker.webp';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
