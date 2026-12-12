import React, { useRef, useState } from 'react';
import { parsePostUrl } from '@stickly/shared';

interface HomeScreenProps {
  loading: boolean;
  errorMessage: string | null;
  allowUploadFallback: boolean;
  onSubmitUrl: (url: string) => void;
  onTrySample: () => void;
  onUploadFile: (file: File) => void;
}

export function HomeScreen({
  loading,
  errorMessage,
  allowUploadFallback,
  onSubmitUrl,
  onTrySample,
  onUploadFile,
}: HomeScreenProps) {
  const [url, setUrl] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const displayError = localError || errorMessage;

  function triggerShake() {
    setShaking(false);
    requestAnimationFrame(() => setShaking(true));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parsePostUrl(url);
    if (!parsed) {
      setLocalError('That is not an X post link. Paste a link like x.com/name/status/123.');
      triggerShake();
      inputRef.current?.focus();
      return;
    }
    setLocalError(null);
    onSubmitUrl(url.trim());
  }

  return (
    <>
      <div className="wrap">
        <section className="hero">
          <div>
            <h1>
              Paste a post. Get a <span>sticker.</span>
            </h1>
            <p>
              Drop in a link from X, trim it, add some text, and send it to any chat on WhatsApp.
            </p>
            <form className={`paste ${shaking ? 'shake' : ''}`} onSubmit={handleSubmit} noValidate>
              <input
                ref={inputRef}
                type="url"
                inputMode="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="https://x.com/name/status/123…"
                aria-label="X post link"
                autoComplete="off"
              />
              <button className="btn" type="submit" disabled={loading}>
                {loading ? 'Finding media…' : 'Make sticker'}
              </button>
            </form>

            {displayError && (
              <p className="inline-err" role="alert">
                {displayError}
              </p>
            )}

            <div className="hero-actions">
              <button className="try" type="button" onClick={onTrySample}>
                Try with a sample sticker
              </button>
              <button
                className="try"
                type="button"
                onClick={() => fileRef.current?.click()}
              >
                {allowUploadFallback ? 'Upload a file instead' : 'Or pick a file from device'}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/mp4,image/gif,image/webp"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadFile(file);
                }}
              />
            </div>
          </div>

          <div className="stack" aria-hidden="true">
            <svg className="main" viewBox="0 0 200 200">
              <use href="#face" />
            </svg>
            <div className="fl f1">🔥</div>
            <div className="fl f2">😂</div>
            <div className="fl f3">✨</div>
            <div className="fl f4">💀</div>
          </div>
        </section>
      </div>

      <div className="tick" aria-hidden="true">
        <div>
          <span>GIFs</span><b>✦</b><span>Photos</span><b>✦</b><span>Videos</span><b>✦</b>
          <span>512×512</span><b>✦</b><span>Under 100 KB</span><b>✦</b><span>Made on your phone</span><b>✦</b>
          <span>GIFs</span><b>✦</b><span>Photos</span><b>✦</b><span>Videos</span><b>✦</b>
          <span>512×512</span><b>✦</b><span>Under 100 KB</span><b>✦</b><span>Made on your phone</span><b>✦</b>
        </div>
      </div>

      <div className="wrap">
        <section className="how" aria-label="How it works">
          <div className="step">
            <h3>Paste</h3>
            <p>Copy the link of any X post with a photo, GIF or video.</p>
          </div>
          <div className="step">
            <h3>Edit</h3>
            <p>Crop it square, add text, set how long it plays.</p>
          </div>
          <div className="step">
            <h3>Send</h3>
            <p>Pick WhatsApp and a chat. Your friend can save it from there.</p>
          </div>
        </section>
      </div>
    </>
  );
}
