import type { Theme } from '@penpot/plugin-types';
import type { ShapeId } from './shapes';
import type { StyleId } from './styles';

export const DATA_KEY = 'wordart';

export interface Settings {
  text: string;
  shape: ShapeId;
  style: StyleId;
  fontSize: number;
  startOffset: number;
  flip: boolean;
}

// What the plugin stores on a shape: the settings and the flat text size.
export interface StoredSettings extends Settings {
  base: { width: number; height: number };
}

export interface Support {
  textPath: boolean;
  bends: boolean;
}

export type UIMessage =
  | { type: 'ready' }
  | { type: 'insert'; settings: Settings }
  | { type: 'apply'; settings: Settings }
  | { type: 'flat' };

export type PluginMessage =
  | { type: 'theme'; theme: Theme }
  | { type: 'support'; support: Support }
  | { type: 'selection'; texts: number; settings: Settings | null }
  | { type: 'done' }
  | { type: 'error'; message: string };
