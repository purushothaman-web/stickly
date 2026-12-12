import { useEffect, useRef } from 'react';

interface LegalModalProps {
  open: boolean;
  onClose: () => void;
}

export function LegalModal({ open, onClose }: LegalModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(20, 8, 50, 0.55)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
        zIndex: 40,
      }}
    >
      <div className="card" style={{ maxWidth: 540, width: '100%', maxHeight: '85vh', overflowY: 'auto' }}>
        <h2 id="legal-title" style={{ marginBottom: 12 }}>
          Privacy &amp; Terms
        </h2>
        <p>
          <strong>Privacy:</strong> Stickly has no accounts and stores no links, media, or
          stickers on any server. Image and video conversion runs locally in your browser.
        </p>
        <p>
          <strong>Terms of use:</strong> You are responsible for the content you convert and
          share. Do not use Stickly for harassment, illegal content, or copyright infringement.
        </p>
        <p>
          <strong>Abuse &amp; takedown contact:</strong>{' '}
          <a href="mailto:abuse@stickly.example">abuse@stickly.example</a> (replace with your
          live contact email before public launch).
        </p>
        <button
          ref={closeBtnRef}
          type="button"
          className="btn lime"
          style={{ width: '100%', marginTop: 12 }}
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>
  );
}
