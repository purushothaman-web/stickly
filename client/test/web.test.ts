import { describe, expect, it } from 'vitest';
import { appReducer, initialState } from '../src/app/state';
import { computeMediaDrawRect } from '../src/features/editor/crop';
import {
  buildAnimatedFilterChain,
  formatPadColor,
  runAnimatedLadder,
} from '../src/features/export/animated';
import { runQualityLadder } from '../src/features/export/static';
import { messageForErrorCode } from '../src/lib/errors';
import { parsePostUrl } from '../src/types/api';

describe('web parsePostUrl', () => {
  it('parses valid x/twitter links and rejects others', () => {
    expect(parsePostUrl('https://x.com/alice/status/12345')).toEqual({ user: 'alice', id: '12345' });
    expect(parsePostUrl('https://twitter.com/bob/status/999?s=20')).toEqual({ user: 'bob', id: '999' });
    expect(parsePostUrl('https://youtube.com/watch?v=1')).toBeNull();
  });
});

describe('computeMediaDrawRect', () => {
  it('centers and fits media inside 512x512 at scale 1', () => {
    const rect = computeMediaDrawRect(1000, 500, { x: 0, y: 0, scale: 1 }, 512);
    expect(rect).toEqual({ dx: 0, dy: 128, dw: 512, dh: 256 });
  });

  it('clamps pan offsets to [-1, 1] when zoomed', () => {
    const rect = computeMediaDrawRect(512, 512, { x: 5, y: -5, scale: 2 }, 512);
    expect(rect.dw).toBe(1024);
    expect(rect.dh).toBe(1024);
    expect(rect.dx).toBe(0);
    expect(rect.dy).toBe(-512);
  });
});

describe('runQualityLadder', () => {
  it('stops at the first quality under limitBytes', async () => {
    const fakeCanvas = {} as HTMLCanvasElement;
    const mockEncoder = async (_c: HTMLCanvasElement, q: number) =>
      new Blob([new Uint8Array(q > 75 ? 120_000 : 80_000)], { type: 'image/webp' });

    const res = await runQualityLadder(fakeCanvas, mockEncoder, 100 * 1024);
    expect(res.quality).toBe(75);
    expect(res.blob.size).toBe(80_000);
  });

  it('throws SIZE_LIMIT if no quality fits', async () => {
    const fakeCanvas = {} as HTMLCanvasElement;
    const mockEncoder = async () => new Blob([new Uint8Array(200_000)], { type: 'image/webp' });
    await expect(runQualityLadder(fakeCanvas, mockEncoder, 100 * 1024)).rejects.toThrow('SIZE_LIMIT');
  });
});

describe('appReducer', () => {
  it('transitions through the full sticker flow', () => {
    let s = appReducer(initialState, { type: 'START_RESOLVE' });
    expect(s.screen).toBe('resolving');

    s = appReducer(s, {
      type: 'MEDIA_LOADED',
      post: { id: '1', author: 'a' },
      media: { type: 'photo', objectUrl: 'blob:1', width: 512, height: 512 },
    });
    expect(s.screen).toBe('editing');

    s = appReducer(s, { type: 'START_EXPORT' });
    expect(s.screen).toBe('exporting');

    const file = new File([new Uint8Array(1024)], 'sticker.webp', { type: 'image/webp' });
    s = appReducer(s, { type: 'EXPORT_READY', file });
    expect(s.screen).toBe('ready');

    s = appReducer(s, { type: 'START_SHARE' });
    expect(s.screen).toBe('sharing');

    s = appReducer(s, { type: 'SHARE_DONE' });
    expect(s.screen).toBe('done');

    s = appReducer(s, { type: 'RESET' });
    expect(s).toEqual(initialState);
  });

  it('maps error codes to user-friendly copy', () => {
    expect(messageForErrorCode('NO_MEDIA')).toContain('no photo, GIF or video');
  });
});

describe('animated exporter helpers', () => {
  it('formats pad colors and builds filter chains with/without overlay', () => {
    expect(formatPadColor('transparent')).toBe('0x00000000');
    expect(formatPadColor('#FF4D8D')).toBe('0xFF4D8DFF');

    const simple = buildAnimatedFilterChain(15, 'transparent', false);
    expect(simple).toContain('fps=15');
    expect(simple).toContain('color=0x00000000');
    expect(simple).not.toContain('overlay=0:0');

    const withText = buildAnimatedFilterChain(12, '#1F1147', true);
    expect(withText).toContain('[0:v]');
    expect(withText).toContain('[base][1:v]overlay=0:0');
  });

  it('runs animated ladder until <= 500 KB and throws SIZE_LIMIT otherwise', async () => {
    const res = await runAnimatedLadder(async (fps, q) => {
      return new Uint8Array(fps === 15 ? 600_000 : 300_000);
    });
    expect(res.fps).toBe(12);
    expect(res.quality).toBe(40);

    await expect(
      runAnimatedLadder(async () => new Uint8Array(600_000)),
    ).rejects.toThrow('SIZE_LIMIT');
  });
});
