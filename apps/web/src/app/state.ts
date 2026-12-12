import type { MediaItem, PostMeta } from '@stickly/shared';
import type { EditorSettings } from '../features/editor/crop';

export type ScreenState =
  | 'idle'
  | 'resolving'
  | 'picking'
  | 'editing'
  | 'exporting'
  | 'ready'
  | 'sharing'
  | 'fallback'
  | 'done'
  | 'error';

export interface ActiveMedia {
  type: MediaItem['type'];
  objectUrl: string;
  width: number;
  height: number;
  durationSec?: number | undefined;
  sourceFile?: File | undefined;
}

export interface AppState {
  screen: ScreenState;
  post: PostMeta | null;
  mediaList: MediaItem[];
  activeMedia: ActiveMedia | null;
  editor: EditorSettings;
  exportProgress: number;
  exportStageLabel: string;
  exportedFile: File | null;
  errorMessage: string | null;
  allowUploadFallback: boolean;
}

export const DEFAULT_EDITOR: EditorSettings = {
  crop: { x: 0, y: 0, scale: 1 },
  background: 'transparent',
  text: '',
  trimStartSec: 0,
  trimEndSec: 10,
};

export const initialState: AppState = {
  screen: 'idle',
  post: null,
  mediaList: [],
  activeMedia: null,
  editor: DEFAULT_EDITOR,
  exportProgress: 0,
  exportStageLabel: '',
  exportedFile: null,
  errorMessage: null,
  allowUploadFallback: false,
};

export type AppAction =
  | { type: 'START_RESOLVE' }
  | { type: 'RESOLVE_PICKING'; post: PostMeta; media: MediaItem[] }
  | { type: 'MEDIA_LOADED'; post: PostMeta | null; media: ActiveMedia }
  | { type: 'UPDATE_EDITOR'; patch: Partial<EditorSettings> }
  | { type: 'START_EXPORT'; label?: string }
  | { type: 'EXPORT_PROGRESS'; progress: number; label?: string }
  | { type: 'EXPORT_READY'; file: File }
  | { type: 'EXPORT_ERROR'; message: string }
  | { type: 'START_SHARE' }
  | { type: 'SHARE_DONE' }
  | { type: 'SHARE_CANCELLED' }
  | { type: 'SHARE_UNSUPPORTED' }
  | { type: 'SET_ERROR'; message: string; allowUploadFallback?: boolean }
  | { type: 'RESET' };

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'START_RESOLVE':
      return {
        ...state,
        screen: 'resolving',
        errorMessage: null,
        allowUploadFallback: false,
      };
    case 'RESOLVE_PICKING':
      return {
        ...state,
        screen: 'picking',
        post: action.post,
        mediaList: action.media,
        errorMessage: null,
      };
    case 'MEDIA_LOADED': {
      const dur = action.media.durationSec ?? 10;
      return {
        ...state,
        screen: 'editing',
        post: action.post ?? state.post,
        activeMedia: action.media,
        exportedFile: null,
        errorMessage: null,
        editor: {
          ...DEFAULT_EDITOR,
          trimStartSec: 0,
          trimEndSec: Math.min(10, Math.max(1, dur)),
        },
      };
    }
    case 'UPDATE_EDITOR':
      return {
        ...state,
        screen: state.screen === 'ready' ? 'editing' : state.screen,
        exportedFile: null,
        editor: { ...state.editor, ...action.patch },
      };
    case 'START_EXPORT':
      return {
        ...state,
        screen: 'exporting',
        exportProgress: 0,
        exportStageLabel: action.label ?? 'Making sticker…',
        errorMessage: null,
      };
    case 'EXPORT_PROGRESS':
      return {
        ...state,
        exportProgress: action.progress,
        exportStageLabel: action.label ?? state.exportStageLabel,
      };
    case 'EXPORT_READY':
      return {
        ...state,
        screen: 'ready',
        exportedFile: action.file,
        exportProgress: 1,
      };
    case 'EXPORT_ERROR':
      return {
        ...state,
        screen: 'editing',
        errorMessage: action.message,
      };
    case 'START_SHARE':
      return { ...state, screen: 'sharing' };
    case 'SHARE_DONE':
      return { ...state, screen: 'done' };
    case 'SHARE_CANCELLED':
      return { ...state, screen: 'ready' };
    case 'SHARE_UNSUPPORTED':
      return { ...state, screen: 'fallback' };
    case 'SET_ERROR':
      return {
        ...state,
        screen: 'error',
        errorMessage: action.message,
        allowUploadFallback: action.allowUploadFallback ?? false,
      };
    case 'RESET':
      return { ...initialState };
  }
}
