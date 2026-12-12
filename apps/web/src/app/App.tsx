import { useReducer, useState } from 'react';
import type { MediaItem } from '@stickly/shared';
import { appReducer, initialState } from './state';
import { resolvePost, ResolveError } from '../features/resolve/api';
import { exportAnimatedSticker } from '../features/export/animated';
import { exportStaticSticker } from '../features/export/static';
import { shareSticker } from '../features/share';
import { HomeScreen } from '../screens/HomeScreen';
import { PickerScreen } from '../screens/PickerScreen';
import { EditorScreen } from '../screens/EditorScreen';
import { FallbackScreen } from '../screens/FallbackScreen';
import { DoneScreen } from '../screens/DoneScreen';
import { LegalModal } from '../screens/LegalModal';

export function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [toast, setToast] = useState<string | null>(null);
  const [legalOpen, setLegalOpen] = useState(false);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  async function loadMediaItem(item: MediaItem, post: typeof state.post) {
    try {
      const res = await fetch(item.mediaUrl);
      if (!res.ok) throw new Error('Failed to load media');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      dispatch({
        type: 'MEDIA_LOADED',
        post,
        media: {
          type: item.type,
          objectUrl,
          width: item.width,
          height: item.height,
          durationSec: item.durationSec,
          sourceFile: new File([blob], 'source', { type: blob.type }),
        },
      });
    } catch {
      dispatch({
        type: 'SET_ERROR',
        message: 'We could not download that media item. Try another post.',
        allowUploadFallback: true,
      });
    }
  }

  async function handleSubmitUrl(url: string) {
    dispatch({ type: 'START_RESOLVE' });
    try {
      const data = await resolvePost(url);
      if (data.media.length === 1 && data.media[0]) {
        await loadMediaItem(data.media[0], data.post);
      } else {
        dispatch({ type: 'RESOLVE_PICKING', post: data.post, media: data.media });
      }
    } catch (err) {
      if (err instanceof ResolveError) {
        dispatch({
          type: 'SET_ERROR',
          message: err.message,
          allowUploadFallback: err.allowUploadFallback,
        });
      } else {
        dispatch({
          type: 'SET_ERROR',
          message: 'We could not reach X right now.',
          allowUploadFallback: true,
        });
      }
    }
  }

  function handleTrySample() {
    // Generate a crisp 512x512 sample PNG in memory so sample works offline
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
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
    c.toBlob((blob) => {
      if (!blob) return;
      const objectUrl = URL.createObjectURL(blob);
      dispatch({
        type: 'MEDIA_LOADED',
        post: { id: 'sample', author: 'stickly' },
        media: { type: 'photo', objectUrl, width: 512, height: 512 },
      });
    }, 'image/png');
  }

  function handleUploadFile(file: File) {
    const objectUrl = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/') || file.type === 'image/gif';
    dispatch({
      type: 'MEDIA_LOADED',
      post: null,
      media: {
        type: isVideo ? (file.type === 'image/gif' ? 'gif' : 'video') : 'photo',
        objectUrl,
        width: 512,
        height: 512,
        sourceFile: file,
      },
    });
  }

  async function handleExport(sourceEl: HTMLImageElement | HTMLVideoElement | null) {
    if (!state.activeMedia || !sourceEl) return;
    dispatch({ type: 'START_EXPORT', label: 'Making sticker…' });

    try {
      if (state.activeMedia.type === 'photo') {
        const img = sourceEl as HTMLImageElement;
        const file = await exportStaticSticker(
          img,
          img.naturalWidth || state.activeMedia.width,
          img.naturalHeight || state.activeMedia.height,
          state.editor,
          (p) => dispatch({ type: 'EXPORT_PROGRESS', progress: p }),
        );
        dispatch({ type: 'EXPORT_READY', file });
        showToast(`Sticker ready (${Math.round(file.size / 1024)} KB)`);
      } else if (state.activeMedia.sourceFile) {
        const file = await exportAnimatedSticker(
          state.activeMedia.sourceFile,
          state.editor,
          (progress, label) => dispatch({ type: 'EXPORT_PROGRESS', progress, label }),
        );
        dispatch({ type: 'EXPORT_READY', file });
        showToast(`Sticker ready (${Math.round(file.size / 1024)} KB)`);
      } else {
        dispatch({
          type: 'EXPORT_ERROR',
          message: 'Missing source video file for animated export.',
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message === 'SIZE_LIMIT'
          ? 'We could not fit this under WhatsApp’s size limit. Remove background or crop tighter.'
          : 'Could not export sticker. Please try again.';
      dispatch({ type: 'EXPORT_ERROR', message: msg });
    }
  }

  async function handleShare() {
    if (!state.exportedFile) return;
    dispatch({ type: 'START_SHARE' });
    try {
      const outcome = await shareSticker(state.exportedFile);
      if (outcome === 'shared') {
        dispatch({ type: 'SHARE_DONE' });
      } else if (outcome === 'cancelled') {
        dispatch({ type: 'SHARE_CANCELLED' });
      } else {
        dispatch({ type: 'SHARE_UNSUPPORTED' });
      }
    } catch {
      dispatch({ type: 'SHARE_UNSUPPORTED' });
    }
  }

  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <symbol id="face" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="94" fill="#fff" stroke="#1F1147" strokeWidth="6" />
          <circle cx="100" cy="100" r="82" fill="#FFC928" stroke="#1F1147" strokeWidth="5" />
          <ellipse cx="72" cy="84" rx="11" ry="15" fill="#1F1147" />
          <ellipse cx="128" cy="84" rx="11" ry="15" fill="#1F1147" />
          <circle cx="76" cy="78" r="4" fill="#fff" />
          <circle cx="132" cy="78" r="4" fill="#fff" />
          <circle cx="52" cy="116" r="11" fill="#FF4D8D" opacity=".8" />
          <circle cx="148" cy="116" r="11" fill="#FF4D8D" opacity=".8" />
          <path d="M66 118q34 44 68 0z" fill="#1F1147" stroke="#1F1147" strokeWidth="5" strokeLinejoin="round" />
          <path d="M82 128q18 14 36 0q-18-6-36 0z" fill="#FF4D8D" />
          <path d="M150 30l6 14 14 6-14 6-6 14-6-14-14-6 14-6z" fill="#B6F03C" stroke="#1F1147" strokeWidth="4" strokeLinejoin="round" />
        </symbol>
      </svg>

      <div className="wrap">
        <header>
          <button type="button" className="logo" onClick={() => dispatch({ type: 'RESET' })}>
            <i />
            Stickly
          </button>
          <span className="pill">Free, no sign-up</span>
        </header>
      </div>

      {(state.screen === 'idle' || state.screen === 'resolving' || state.screen === 'error') && (
        <HomeScreen
          loading={state.screen === 'resolving'}
          errorMessage={state.errorMessage}
          allowUploadFallback={state.allowUploadFallback}
          onSubmitUrl={handleSubmitUrl}
          onTrySample={handleTrySample}
          onUploadFile={handleUploadFile}
        />
      )}

      {state.screen === 'picking' && (
        <PickerScreen
          post={state.post}
          mediaList={state.mediaList}
          onPick={(item) => loadMediaItem(item, state.post)}
          onBack={() => dispatch({ type: 'RESET' })}
        />
      )}

      {(state.screen === 'editing' ||
        state.screen === 'exporting' ||
        state.screen === 'ready' ||
        state.screen === 'sharing') &&
        state.activeMedia && (
          <EditorScreen
            post={state.post}
            media={state.activeMedia}
            editor={state.editor}
            exporting={state.screen === 'exporting'}
            exportProgress={state.exportProgress}
            exportStageLabel={state.exportStageLabel}
            exportedFile={state.exportedFile}
            errorMessage={state.errorMessage}
            onUpdateEditor={(patch) => dispatch({ type: 'UPDATE_EDITOR', patch })}
            onExport={handleExport}
            onShare={handleShare}
            onReset={() => dispatch({ type: 'RESET' })}
          />
        )}

      {state.screen === 'fallback' && state.exportedFile && (
        <FallbackScreen file={state.exportedFile} onReset={() => dispatch({ type: 'RESET' })} />
      )}

      {state.screen === 'done' && <DoneScreen onReset={() => dispatch({ type: 'RESET' })} />}

      <footer className="wrap">
        <span>Everything is made on your device. Nothing is stored.</span>
        <button
          type="button"
          className="try"
          style={{ margin: '0 auto' }}
          onClick={() => setLegalOpen(true)}
        >
          Privacy &amp; Terms
        </button>
      </footer>

      <LegalModal open={legalOpen} onClose={() => setLegalOpen(false)} />

      <div className={`toast ${toast ? 'on' : ''}`} role="status">
        {toast}
      </div>
    </>
  );
}
