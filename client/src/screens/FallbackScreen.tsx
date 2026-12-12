import { downloadSticker } from '../features/share';

interface FallbackScreenProps {
  file: File;
  onReset: () => void;
}

export function FallbackScreen({ file, onReset }: FallbackScreenProps) {
  const kb = Math.round(file.size / 1024);

  return (
    <main className="wrap ed">
      <div className="card" style={{ maxWidth: 560, margin: '0 auto' }}>
        <h2>Save your sticker ({kb} KB)</h2>
        <p>
          This browser cannot send files directly to WhatsApp. Download the WebP file and import it
          with any WhatsApp sticker maker app.
        </p>
        <button
          type="button"
          className="btn lime big"
          onClick={() => downloadSticker(file)}
        >
          Download sticker.webp
        </button>
        <p className="hint" style={{ marginTop: 14 }}>
          Tip: If you share a sticker and it arrives as a normal picture, save it and add it through
          a sticker pack app.
        </p>
        <button
          type="button"
          className="btn secondary"
          style={{ marginTop: 16 }}
          onClick={onReset}
        >
          Make another
        </button>
      </div>
    </main>
  );
}
