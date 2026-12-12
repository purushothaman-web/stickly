export function createSampleStickerBlobUrl(onReady: (objectUrl: string) => void): void {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFC928';
    ctx.beginPath();
    ctx.arc(256, 256, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#1F1147';
    ctx.stroke();
    ctx.fillStyle = '#1F1147';
    ctx.beginPath();
    ctx.arc(190, 210, 24, 0, Math.PI * 2);
    ctx.arc(322, 210, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(256, 270, 96, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.fill();
  }
  canvas.toBlob((blob) => {
    if (blob) onReady(URL.createObjectURL(blob));
  }, 'image/png');
}
