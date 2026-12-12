const logEl = document.getElementById('log');
function log(msg) {
  const time = new Date().toLocaleTimeString();
  logEl.textContent = `[${time}] ${msg}\n` + logEl.textContent;
}

// 1. Environment checks
document.getElementById('ua').textContent = navigator.userAgent;
const secEl = document.getElementById('sec');
secEl.textContent = String(window.isSecureContext);
secEl.className = window.isSecureContext ? 'ok' : 'bad';

document.getElementById('has-share').textContent = String(typeof navigator.share === 'function');
document.getElementById('has-canshare').textContent = String(typeof navigator.canShare === 'function');

function checkCanShare(file) {
  // Source: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/canShare
  if (typeof navigator.canShare !== 'function') {
    return { supported: false, result: 'navigator.canShare missing' };
  }
  try {
    const ok = navigator.canShare({ files: [file] });
    return { supported: ok, result: String(ok) };
  } catch (err) {
    return { supported: false, result: `threw ${err.name}: ${err.message}` };
  }
}

async function shareFile(file, label) {
  // Source: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
  // Must be called directly inside the click handler (transient activation)
  // with the File already created before the tap.
  const can = checkCanShare(file);
  log(`${label} -> canShare({ files }): ${can.result}`);

  if (typeof navigator.share !== 'function') {
    log(`${label} -> navigator.share is not supported in this browser.`);
    return;
  }

  try {
    await navigator.share({ files: [file] });
    log(`${label} -> navigator.share resolved (success).`);
  } catch (err) {
    log(`${label} -> ERROR name="${err.name}" message="${err.message}"`);
  }
}

// 2. Build 512x512 sticker on canvas before any tap
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let staticFile = null;

function drawSticker(ctx) {
  ctx.clearRect(0, 0, 512, 512);

  // Transparent corners + bold white sticker border + yellow face
  ctx.save();
  ctx.translate(256, 256);

  ctx.beginPath();
  ctx.arc(0, 0, 224, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#1F1147';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 196, 0, Math.PI * 2);
  ctx.fillStyle = '#FFC928';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#1F1147';
  ctx.beginPath();
  ctx.ellipse(-66, -34, 24, 34, 0, 0, Math.PI * 2);
  ctx.ellipse(66, -34, 24, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Smile
  ctx.beginPath();
  ctx.arc(0, 24, 96, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.closePath();
  ctx.fill();

  // Badge text
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FF4D8D';
  ctx.strokeStyle = '#1F1147';
  ctx.lineWidth = 8;
  ctx.strokeText('STICKLY TEST', 0, 168);
  ctx.fillText('STICKLY TEST', 0, 168);

  ctx.restore();
}

drawSticker(ctx);

// Source: https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob
// Browsers that do not support image/webp silently fall back to image/png.
canvas.toBlob((blob) => {
  if (!blob) {
    document.getElementById('mime').textContent = 'null (toBlob failed)';
    log('Canvas toBlob returned null.');
    return;
  }

  const isWebp = blob.type === 'image/webp';
  document.getElementById('mime').textContent = blob.type || '(empty)';
  const isWebpEl = document.getElementById('is-webp');
  isWebpEl.textContent = isWebp ? 'YES (image/webp)' : `NO (fell back to ${blob.type})`;
  isWebpEl.className = isWebp ? 'ok' : 'bad';

  const kb = (blob.size / 1024).toFixed(2);
  document.getElementById('static-size').textContent = `${kb} KB (${blob.size} bytes)`;

  staticFile = new File([blob], isWebp ? 'sticker-static.webp' : 'sticker-static.png', {
    type: blob.type,
  });

  const can = checkCanShare(staticFile);
  document.getElementById('static-canshare').textContent = can.result;
  document.getElementById('share-static').disabled = false;
  log(`Canvas built: ${kb} KB, type=${blob.type}, canShare=${can.result}`);
}, 'image/webp', 0.85);

document.getElementById('share-static').addEventListener('click', () => {
  if (staticFile) shareFile(staticFile, 'Static canvas');
});

// 3. Pick a .webp file from disk before tapping Share
let pickedFile = null;
const fileInput = document.getElementById('file-input');
const sharePickedBtn = document.getElementById('share-picked');

fileInput.addEventListener('change', () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) {
    pickedFile = null;
    sharePickedBtn.disabled = true;
    return;
  }

  // Some mobile pickers leave file.type empty for .webp; preserve or default to image/webp.
  const effectiveType = file.type || 'image/webp';
  pickedFile = file.type
    ? file
    : new File([file], file.name || 'sticker-animated.webp', { type: effectiveType });

  const kb = (pickedFile.size / 1024).toFixed(2);
  document.getElementById('picked-name').textContent = `${pickedFile.name} (raw type: ${file.type || 'empty'})`;
  document.getElementById('picked-size').textContent = `${kb} KB (${pickedFile.size} bytes)`;

  const can = checkCanShare(pickedFile);
  document.getElementById('picked-canshare').textContent = can.result;
  sharePickedBtn.disabled = false;
  log(`Picked "${pickedFile.name}": ${kb} KB, type=${pickedFile.type}, canShare=${can.result}`);
});

sharePickedBtn.addEventListener('click', () => {
  if (pickedFile) shareFile(pickedFile, 'Picked file');
});
