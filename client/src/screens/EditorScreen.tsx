import React, { useEffect, useRef, useState } from 'react';
import type { PostMeta } from '../types/api';
import type { ActiveMedia } from '../app/state';
import {
  STICKER_SIZE,
  clamp,
  renderStickerFrame,
  type EditorSettings,
} from '../features/editor/crop';

const BG_CHIPS = [
  { value: 'transparent', label: 'Transparent', none: true },
  { value: '#35B6FF', label: 'Blue' },
  { value: '#FF4D8D', label: 'Pink' },
  { value: '#B6F03C', label: 'Lime' },
  { value: '#FF7A3D', label: 'Orange' },
  { value: '#1F1147', label: 'Dark purple' },
];

interface EditorScreenProps {
  post: PostMeta | null;
  media: ActiveMedia;
  editor: EditorSettings;
  exporting: boolean;
  exportProgress: number;
  exportStageLabel: string;
  exportedFile: File | null;
  errorMessage: string | null;
  onUpdateEditor: (patch: Partial<EditorSettings>) => void;
  onExport: (sourceEl: HTMLImageElement | HTMLVideoElement | null) => void;
  onDownload: () => void;
  onShare: () => void;
  onReset: () => void;
}

export function EditorScreen({
  post,
  media,
  editor,
  exporting,
  exportProgress,
  exportStageLabel,
  exportedFile,
  errorMessage,
  onUpdateEditor,
  onExport,
  onDownload,
  onShare,
  onReset,
}: EditorScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; cropX: number; cropY: number } | null>(null);
  const [mediaReady, setMediaReady] = useState(false);

  const isAnimated = media.type === 'gif' || media.type === 'video';
  const maxLimitKb = isAnimated ? 500 : 100;
  const currentKb = exportedFile ? Math.round(exportedFile.size / 1024) : null;
  const meterPct = currentKb !== null ? Math.min(100, Math.round((currentKb / maxLimitKb) * 100)) : 25;

  // Load image or video element for live canvas preview
  useEffect(() => {
    setMediaReady(false);
    if (isAnimated) {
      const vid = document.createElement('video');
      vid.src = media.objectUrl;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.crossOrigin = 'anonymous';
      vid.onloadeddata = () => {
        videoRef.current = vid;
        setMediaReady(true);
        void vid.play().catch(() => {});
      };
      return () => {
        vid.pause();
        videoRef.current = null;
      };
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imgRef.current = img;
        setMediaReady(true);
      };
      img.src = media.objectUrl;
      return () => {
        imgRef.current = null;
      };
    }
  }, [media.objectUrl, isAnimated]);

  // Render preview loop
  useEffect(() => {
    if (!mediaReady) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!isAnimated && imgRef.current) {
      renderStickerFrame(
        ctx,
        imgRef.current,
        imgRef.current.naturalWidth || media.width,
        imgRef.current.naturalHeight || media.height,
        editor,
        STICKER_SIZE,
      );
      return;
    }

    let rafId = 0;
    const drawFrame = () => {
      const vid = videoRef.current;
      if (vid && vid.readyState >= 2) {
        if (vid.currentTime < editor.trimStartSec || vid.currentTime > editor.trimEndSec) {
          vid.currentTime = editor.trimStartSec;
        }
        renderStickerFrame(
          ctx,
          vid,
          vid.videoWidth || media.width,
          vid.videoHeight || media.height,
          editor,
          STICKER_SIZE,
        );
      }
      rafId = requestAnimationFrame(drawFrame);
    };
    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [mediaReady, isAnimated, editor, media.width, media.height]);

  function handlePointerDown(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      cropX: editor.crop.x,
      cropY: editor.crop.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const dx = (e.clientX - dragRef.current.x) / 140;
    const dy = (e.clientY - dragRef.current.y) / 140;
    onUpdateEditor({
      crop: {
        ...editor.crop,
        x: clamp(dragRef.current.cropX + dx, -1, 1),
        y: clamp(dragRef.current.cropY + dy, -1, 1),
      },
    });
  }

  function handlePointerUp() {
    dragRef.current = null;
  }

  function handleStageKeyDown(e: React.KeyboardEvent) {
    const step = 0.1;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onUpdateEditor({ crop: { ...editor.crop, x: clamp(editor.crop.x - step, -1, 1) } });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onUpdateEditor({ crop: { ...editor.crop, x: clamp(editor.crop.x + step, -1, 1) } });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      onUpdateEditor({ crop: { ...editor.crop, y: clamp(editor.crop.y - step, -1, 1) } });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onUpdateEditor({ crop: { ...editor.crop, y: clamp(editor.crop.y + step, -1, 1) } });
    }
  }

  const maxDur = Math.min(10, Math.max(1, Math.round((media.durationSec ?? 10) * 10) / 10));

  return (
    <main className="wrap ed">
      <h2>Make it yours</h2>
      <p className="sub">Drag to crop, pick a background, and add a line of text.</p>

      <div className="panel">
        <div className="card">
          <div
            className="stage"
            tabIndex={0}
            aria-label="Sticker preview. Use arrow keys to pan crop."
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={handleStageKeyDown}
          >
            <canvas ref={canvasRef} width={STICKER_SIZE} height={STICKER_SIZE} />
            <div className="crop" aria-hidden="true" />
          </div>
          <p className="from">{post ? `From @${post.author}` : 'From your device'}</p>
        </div>

        <div className="card ctl">
          <div>
            <span className="lb">Background</span>
            <div className="chips">
              {BG_CHIPS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={`chip ${c.none ? 'none' : ''}`}
                  style={c.none ? undefined : { background: c.value }}
                  aria-label={c.label}
                  aria-pressed={editor.background === c.value}
                  onClick={() => onUpdateEditor({ background: c.value })}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="row">
              <label htmlFor="zoom-range" style={{ margin: 0 }}>
                Zoom
              </label>
              <span>{editor.crop.scale.toFixed(1)}×</span>
            </div>
            <input
              id="zoom-range"
              type="range"
              min="1"
              max="3"
              step="0.1"
              value={editor.crop.scale}
              onChange={(e) =>
                onUpdateEditor({
                  crop: { ...editor.crop, scale: Number(e.target.value) },
                })
              }
            />
          </div>

          <div>
            <div className="row">
              <label htmlFor="sticker-text" style={{ margin: 0 }}>
                Text on sticker
              </label>
              <span>{editor.text.length}/24</span>
            </div>
            <input
              id="sticker-text"
              className="txt"
              maxLength={24}
              placeholder="Optional caption…"
              value={editor.text}
              onChange={(e) => onUpdateEditor({ text: e.target.value })}
            />
          </div>

          {isAnimated && (
            <div>
              <div className="row">
                <label htmlFor="trim-end" style={{ margin: 0 }}>
                  GIF length
                </label>
                <span>{editor.trimEndSec.toFixed(1)} s</span>
              </div>
              <input
                id="trim-end"
                type="range"
                min="1"
                max={maxDur}
                step="0.5"
                value={editor.trimEndSec}
                onChange={(e) =>
                  onUpdateEditor({ trimEndSec: Number(e.target.value) })
                }
              />
              <p className="hint">WhatsApp allows up to 10 seconds.</p>
            </div>
          )}

          <div>
            <div className="row">
              <span>File size</span>
              <span>
                {currentKb !== null
                  ? `${currentKb} KB of ${maxLimitKb} KB`
                  : `Limit: ${maxLimitKb} KB`}
              </span>
            </div>
            <div className={`meter ${currentKb && currentKb > maxLimitKb ? 'over' : ''}`}>
              <i style={{ width: `${meterPct}%` }} />
            </div>
          </div>

          {errorMessage && (
            <p className="inline-err" role="alert">
              {errorMessage}
            </p>
          )}

          {exporting && (
            <p className="hint" role="status">
              {exportStageLabel} ({Math.round(exportProgress * 100)}%)
            </p>
          )}

          {!exportedFile ? (
            <button
              type="button"
              className="btn big"
              disabled={!mediaReady || exporting}
              onClick={() => onExport(isAnimated ? videoRef.current : imgRef.current)}
            >
              {exporting ? exportStageLabel : 'Build sticker'}
            </button>
          ) : (
            <>
              <button type="button" className="btn lime big" onClick={onDownload}>
                Download sticker.webp ({currentKb} KB)
              </button>
              <button type="button" className="btn secondary" onClick={onShare}>
                Share via phone
              </button>
              <p className="hint" style={{ marginTop: 0 }}>
                To add as a WhatsApp sticker, import the downloaded <code>.webp</code> with{' '}
                <strong>Personal Stickers for WhatsApp</strong> or <strong>Sticker.ly</strong>.
              </p>
            </>
          )}

          <button type="button" className="btn secondary" onClick={onReset}>
            Start over
          </button>
        </div>
      </div>
    </main>
  );
}
