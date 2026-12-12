interface DoneScreenProps {
  onReset: () => void;
}

export function DoneScreen({ onReset }: DoneScreenProps) {
  return (
    <main className="wrap ed">
      <div className="card" style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center' }}>
        <h2>Sent!</h2>
        <p>
          Your sticker is on its way. In WhatsApp, you can long-press it and tap{' '}
          <strong>Add to favourites</strong> to keep it.
        </p>
        <button type="button" className="btn lime big" onClick={onReset}>
          Make another sticker
        </button>
      </div>
    </main>
  );
}
