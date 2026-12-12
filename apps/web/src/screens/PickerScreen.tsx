import type { MediaItem, PostMeta } from '@stickly/shared';

interface PickerScreenProps {
  post: PostMeta | null;
  mediaList: MediaItem[];
  onPick: (item: MediaItem) => void;
  onBack: () => void;
}

export function PickerScreen({ post, mediaList, onPick, onBack }: PickerScreenProps) {
  return (
    <main className="wrap ed">
      <h2>Pick one to turn into a sticker</h2>
      <p className="sub">
        {post ? `From @${post.author} — ${mediaList.length} items found.` : 'Choose a media item.'}
      </p>
      <div className="card">
        <div className="picker-grid">
          {mediaList.map((item) => (
            <button
              key={item.index}
              type="button"
              className="pick-card"
              onClick={() => onPick(item)}
            >
              <img src={item.thumbUrl} alt={`Media ${item.index} (${item.type})`} />
              <strong>
                #{item.index} · {item.type.toUpperCase()}
                {item.durationSec ? ` (${item.durationSec.toFixed(1)}s)` : ''}
              </strong>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn secondary"
          style={{ marginTop: 20 }}
          onClick={onBack}
        >
          Back
        </button>
      </div>
    </main>
  );
}
