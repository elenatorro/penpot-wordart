import type { Fill, Shadow, Stroke } from '@penpot/plugin-types';
import { buildCurve, envelopeY, fillSpiral, modeOf, reversePath, textBlock } from './shapes';
import { styleOf } from './styles';
import type { Settings } from './model';

const FONT_SIZE = 24;
let uid = 0;

const n = (v: number) => +v.toFixed(2);

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function paint(fill: Fill | undefined, id: string): { def: string; value: string } {
  const g = fill?.fillColorGradient;
  if (!g) return { def: '', value: fill?.fillColor ?? 'none' };
  const stops = g.stops
    .map((s) => `<stop offset="${s.offset}" stop-color="${s.color}" stop-opacity="${s.opacity ?? 1}"/>`)
    .join('');
  return {
    def: `<linearGradient id="${id}" x1="${g.startX}" y1="${g.startY}" x2="${g.endX}" y2="${g.endY}">${stops}</linearGradient>`,
    value: `url(#${id})`,
  };
}

function shadowFilter(shadows: Shadow[], id: string): string {
  if (!shadows.length) return '';
  const drops = shadows
    .map(
      (s) =>
        `<feDropShadow dx="${s.offsetX ?? 0}" dy="${s.offsetY ?? 0}" stdDeviation="${(s.blur ?? 0) / 2}" flood-color="${s.color?.color ?? '#000'}" flood-opacity="${s.color?.opacity ?? 1}"/>`,
    )
    .join('');
  return `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%">${drops}</filter>`;
}

// Outer strokes are drawn as a double-width stroke behind the fill, scaled
// from the real font size to the preview's.
function strokeAttrs(stroke: Stroke | undefined, fontSize: number): string {
  if (!stroke) return '';
  const width = ((stroke.strokeWidth ?? 1) * 2 * FONT_SIZE) / fontSize;
  return `stroke="${stroke.strokeColor}" stroke-width="${n(width)}" stroke-linejoin="round" paint-order="stroke"`;
}

const GUIDE = `fill="none" stroke="#1f2937" stroke-width="1" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"`;

export function renderPreview(
  settings: Pick<Settings, 'text' | 'shape' | 'style' | 'startOffset' | 'flip' | 'fontSize'>,
  guide = false,
): string {
  const id = `wa${++uid}`;
  const style = styleOf(settings.style);
  const label = settings.text.trim() || 'Penpot';
  const text = settings.shape === 'spiral' ? fillSpiral(label, FONT_SIZE) : label;
  const mode = modeOf(settings.shape);
  const block = textBlock(text, FONT_SIZE, mode);
  const fill = paint(style.fills[0], `${id}g`);
  const filter = shadowFilter(style.shadows, `${id}f`);
  const attrs = [
    `fill="${fill.value}"`,
    strokeAttrs(style.strokes[0], settings.fontSize),
    filter && `filter="url(#${id}f)"`,
    `font-family="'${style.fontFamily}', sans-serif"`,
    `font-weight="${style.fontWeight}"`,
  ].join(' ');

  const curve = buildCurve(settings.shape, { x: 0, y: 0, ...block });
  const guidePath = guide ? `<path d="${curve.d}" ${GUIDE}/>` : '';
  let body: string;
  let { width, height } = block;
  if (mode === 'follow') {
    ({ width, height } = curve);
    body = `<path id="${id}p" d="${settings.flip ? reversePath(curve.d) : curve.d}" fill="none"/>
      <text font-size="${FONT_SIZE}" ${attrs}><textPath href="#${id}p" startOffset="${settings.startOffset * 100}%">${escape(text)}</textPath></text>`;
  } else {
    const chars = [...text];
    const step = width / chars.length;
    const letters = chars.map((c, i) => {
      const u = (i + 0.5) / chars.length;
      const top = envelopeY(settings.shape, 'top', u) * height;
      const bottom = envelopeY(settings.shape, 'bottom', u) * height;
      const scaleY = (bottom - top) / (FONT_SIZE * 0.72);
      return `<text transform="translate(${u * width} ${bottom}) scale(1 ${scaleY.toFixed(3)})" text-anchor="middle" font-size="${FONT_SIZE}" textLength="${step * 0.95}" lengthAdjust="spacingAndGlyphs">${escape(c)}</text>`;
    });
    body = `<g ${attrs}>${letters.join('')}</g>`;
  }

  const pad = 6;
  return `<svg viewBox="${-pad} ${-pad} ${width + 2 * pad} ${height + 2 * pad}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escape(label)}">
    <defs>${fill.def}${filter}</defs>${body}${guidePath}</svg>`;
}
