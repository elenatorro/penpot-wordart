import type { Fill, Gradient, Shadow, Stroke } from '@penpot/plugin-types';
import type { ShapeId } from './shapes';

export type StyleId =
  | 'rainbow'
  | 'gold'
  | 'ocean'
  | 'fire'
  | 'neon'
  | 'retro'
  | 'chrome'
  | 'outline'
  | 'classic';

export interface WordArtStyle {
  id: StyleId;
  label: string;
  fontFamily: string;
  fontWeight: string;
  fills: Fill[];
  strokes: Stroke[];
  shadows: Shadow[];
}

function gradient(colors: string[], vertical = true): Fill {
  const g: Gradient = {
    type: 'linear',
    startX: vertical ? 0.5 : 0,
    startY: vertical ? 0 : 0.5,
    endX: vertical ? 0.5 : 1,
    endY: vertical ? 1 : 0.5,
    width: 1,
    stops: colors.map((color, i) => ({ color, opacity: 1, offset: i / (colors.length - 1) })),
  };
  return { fillColorGradient: g, fillOpacity: 1 };
}

const solid = (fillColor: string): Fill => ({ fillColor, fillOpacity: 1 });

const outer = (strokeColor: string, strokeWidth: number): Stroke => ({
  strokeColor,
  strokeOpacity: 1,
  strokeWidth,
  strokeStyle: 'solid',
  strokeAlignment: 'outer',
});

const drop = (color: string, offsetX: number, offsetY: number, blur: number, opacity = 1): Shadow => ({
  style: 'drop-shadow',
  offsetX,
  offsetY,
  blur,
  spread: 0,
  color: { color, opacity },
});

export const STYLES: WordArtStyle[] = [
  {
    id: 'rainbow',
    label: 'Rainbow',
    fontFamily: 'Work Sans',
    fontWeight: '700',
    fills: [gradient(['#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de'], false)],
    strokes: [outer('#1c1c1e', 0.5)],
    shadows: [drop('#000000', 2, 2, 2, 0.35)],
  },
  {
    id: 'gold',
    label: 'Gold',
    fontFamily: 'Source Sans Pro',
    fontWeight: '700',
    fills: [gradient(['#fff4b0', '#e2b33c', '#8a5a00'])],
    strokes: [outer('#4a2f00', 0.75)],
    shadows: [drop('#4a2f00', 3, 3, 0, 0.6)],
  },
  {
    id: 'ocean',
    label: 'Ocean',
    fontFamily: 'Work Sans',
    fontWeight: '700',
    fills: [gradient(['#a8edff', '#1e88e5', '#0d2c6b'])],
    strokes: [outer('#ffffff', 1)],
    shadows: [drop('#0d2c6b', 0, 4, 6, 0.5)],
  },
  {
    id: 'fire',
    label: 'Fire',
    fontFamily: 'Source Sans Pro',
    fontWeight: '700',
    fills: [gradient(['#ffe259', '#ff7b00', '#c40000'])],
    strokes: [outer('#5c0000', 0.75)],
    shadows: [drop('#ff3d00', 0, 0, 8, 0.6)],
  },
  {
    id: 'neon',
    label: 'Neon',
    fontFamily: 'Work Sans',
    fontWeight: '400',
    fills: [solid('#ffffff')],
    strokes: [outer('#ff2bd6', 1)],
    shadows: [drop('#ff2bd6', 0, 0, 10)],
  },
  {
    id: 'retro',
    label: 'Retro',
    fontFamily: 'Work Sans',
    fontWeight: '700',
    fills: [solid('#ff5e5b')],
    strokes: [outer('#2b2d42', 0.75)],
    shadows: [drop('#2b2d42', 4, 4, 0)],
  },
  {
    id: 'chrome',
    label: 'Chrome',
    fontFamily: 'Source Sans Pro',
    fontWeight: '700',
    fills: [gradient(['#ffffff', '#9ea7b3', '#ffffff', '#4b5563', '#d1d5db'])],
    strokes: [outer('#374151', 0.5)],
    shadows: [drop('#000000', 1, 2, 3, 0.4)],
  },
  {
    id: 'outline',
    label: 'Outline',
    fontFamily: 'Work Sans',
    fontWeight: '700',
    fills: [solid('#ffffff')],
    strokes: [outer('#111111', 1)],
    shadows: [],
  },
  {
    id: 'classic',
    label: 'Classic',
    fontFamily: 'Source Sans Pro',
    fontWeight: '400',
    fills: [solid('#1d3557')],
    strokes: [],
    shadows: [],
  },
];

export const styleOf = (id: StyleId) => STYLES.find((s) => s.id === id) ?? STYLES[0];

export const GALLERY: { shape: ShapeId; style: StyleId }[] = [
  { shape: 'arch-up', style: 'rainbow' },
  { shape: 'arch-down', style: 'gold' },
  { shape: 'circle', style: 'retro' },
  { shape: 'spiral', style: 'rainbow' },
  { shape: 'wave', style: 'ocean' },
  { shape: 'slant-up', style: 'fire' },
  { shape: 'slant-down', style: 'neon' },
  { shape: 'inflate', style: 'chrome' },
  { shape: 'deflate', style: 'outline' },
  { shape: 'wave-envelope', style: 'rainbow' },
  { shape: 'perspective', style: 'gold' },
  { shape: 'triangle-up', style: 'fire' },
  { shape: 'fade-right', style: 'ocean' },
  { shape: 'cascade', style: 'classic' },
];
