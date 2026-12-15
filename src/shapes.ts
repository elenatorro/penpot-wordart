export type Mode = 'follow' | 'envelope';

export type ShapeId =
  | 'arch-up'
  | 'arch-down'
  | 'circle'
  | 'spiral'
  | 'wave'
  | 'slant-up'
  | 'slant-down'
  | 'inflate'
  | 'deflate'
  | 'wave-envelope'
  | 'perspective'
  | 'triangle-up'
  | 'fade-right'
  | 'cascade';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

// `width` and `height` are the size of the curve plus room for the glyphs.
export interface Curve {
  d: string;
  mode: Mode;
  width: number;
  height: number;
}

type FollowId = 'arch-up' | 'arch-down' | 'circle' | 'spiral' | 'wave' | 'slant-up' | 'slant-down';
type EnvelopeId = Exclude<ShapeId, FollowId>;

// An edge is a run of Bézier segments of equal width, given by their y values
// (0 = top of the box, 1 = bottom). Control points are spread evenly along x,
// so x grows linearly with t and y can be read at any x.
type Edge = number[][];

const K = 4 / 3;

const ENVELOPES: Record<EnvelopeId, { top: Edge; bottom: Edge }> = {
  inflate: { top: [[0.25, -0.25, 0.25]], bottom: [[0.75, 1.25, 0.75]] },
  deflate: { top: [[0, 0.5, 0]], bottom: [[1, 0.5, 1]] },
  'wave-envelope': {
    top: [
      [0.12, 0.12 - 0.12 * K, 0.12 - 0.12 * K, 0.12],
      [0.12, 0.12 + 0.12 * K, 0.12 + 0.12 * K, 0.12],
    ],
    bottom: [
      [0.88, 0.88 - 0.12 * K, 0.88 - 0.12 * K, 0.88],
      [0.88, 0.88 + 0.12 * K, 0.88 + 0.12 * K, 0.88],
    ],
  },
  perspective: { top: [[0.3, 0]], bottom: [[0.7, 1]] },
  'triangle-up': { top: [[0.6, 0], [0, 0.6]], bottom: [[1, 1]] },
  'fade-right': { top: [[0, 0.35]], bottom: [[1, 0.65]] },
  cascade: { top: [[0.65, 0]], bottom: [[1, 0.8]] },
};

export const SHAPES: { id: ShapeId; label: string; mode: Mode }[] = [
  { id: 'arch-up', label: 'Arch up', mode: 'follow' },
  { id: 'arch-down', label: 'Arch down', mode: 'follow' },
  { id: 'circle', label: 'Circle', mode: 'follow' },
  { id: 'spiral', label: 'Spiral', mode: 'follow' },
  { id: 'wave', label: 'Wave', mode: 'follow' },
  { id: 'slant-up', label: 'Slant up', mode: 'follow' },
  { id: 'slant-down', label: 'Slant down', mode: 'follow' },
  { id: 'inflate', label: 'Inflate', mode: 'envelope' },
  { id: 'deflate', label: 'Deflate', mode: 'envelope' },
  { id: 'wave-envelope', label: 'Wave envelope', mode: 'envelope' },
  { id: 'perspective', label: 'Perspective', mode: 'envelope' },
  { id: 'triangle-up', label: 'Triangle up', mode: 'envelope' },
  { id: 'fade-right', label: 'Fade right', mode: 'envelope' },
  { id: 'cascade', label: 'Cascade up', mode: 'envelope' },
];

export const modeOf = (id: ShapeId): Mode => SHAPES.find((s) => s.id === id)?.mode ?? 'follow';

const n = (v: number) => +v.toFixed(2);

const ARCH_ANGLE = (2 * Math.PI) / 3;

function arch({ x, y, width, height }: Box, up: boolean): Curve {
  const r = (width * 1.1) / ARCH_ANGLE;
  const chord = 2 * r * Math.sin(ARCH_ANGLE / 2);
  const sag = r * (1 - Math.cos(ARCH_ANGLE / 2));
  const margin = up ? height * Math.sin(ARCH_ANGLE / 2) : 0;
  const x0 = x + margin;
  const y0 = y + height + (up ? sag : 0);
  return {
    d: `M ${n(x0)} ${n(y0)} A ${n(r)} ${n(r)} 0 0 ${up ? 1 : 0} ${n(x0 + chord)} ${n(y0)}`,
    mode: 'follow',
    width: chord + 2 * margin,
    height: height + sag,
  };
}

function circle({ x, y, width, height }: Box): Curve {
  const r = Math.max(width / (2 * Math.PI), height / 2);
  const cx = x + height + r;
  const cy = y + height + r;
  const arc = (toX: number) => `A ${n(r)} ${n(r)} 0 1 1 ${n(toX)} ${n(cy)}`;
  return {
    d: `M ${n(cx - r)} ${n(cy)} ${arc(cx + r)} ${arc(cx - r)}`,
    mode: 'follow',
    width: 2 * (r + height),
    height: 2 * (r + height),
  };
}

// Archimedean spiral r = r0 + b·θ, going outward clockwise from the left.
// It makes at least SPIRAL_TURNS turns, more when the text is longer. Turns
// are one line apart, so glyphs don't touch. The box holds the drawn part
// plus room for the glyphs.
const SPIRAL_TURNS = 2.75;
const SPIRAL_MIN_SWEEP = SPIRAL_TURNS * 2 * Math.PI;

const spiralLength = (r0: number, b: number, sweep: number) => r0 * sweep + (b * sweep * sweep) / 2;

function spiral({ x, y, width, height }: Box): Curve {
  const length = width * 1.1;
  const b = height / (2 * Math.PI);
  const r0 = height;
  const sweep = Math.max(SPIRAL_MIN_SWEEP, (Math.sqrt(r0 * r0 + 2 * b * length) - r0) / b);
  const segments = Math.max(1, Math.ceil(sweep / (Math.PI / 2)));
  const step = sweep / segments;
  const point = (t: number) => {
    const r = r0 + b * t;
    const a = Math.PI + t;
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    return { x: r * cos, y: r * sin, dx: b * cos - r * sin, dy: b * sin + r * cos };
  };
  const samples = Array.from({ length: 64 }, (_, i) => point((i / 63) * sweep));
  const minX = Math.min(...samples.map((p) => p.x)) - height;
  const minY = Math.min(...samples.map((p) => p.y)) - height;
  const maxX = Math.max(...samples.map((p) => p.x)) + height;
  const maxY = Math.max(...samples.map((p) => p.y)) + height;
  const at = (px: number, py: number) => `${n(x + px - minX)} ${n(y + py - minY)}`;
  const k = step / 3;
  const parts = [`M ${at(point(0).x, point(0).y)}`];
  for (let i = 0; i < segments; i++) {
    const a = point(i * step);
    const z = point((i + 1) * step);
    parts.push(`C ${at(a.x + a.dx * k, a.y + a.dy * k)} ${at(z.x - z.dx * k, z.y - z.dy * k)} ${at(z.x, z.y)}`);
  }
  return { d: parts.join(' '), mode: 'follow', width: maxX - minX, height: maxY - minY };
}

function wave({ x, y, width, height }: Box): Curve {
  const a = height * 0.5;
  const m = y + height + a;
  const c = a * K;
  const step = width / 6;
  const p = (i: number, dy: number) => `${n(x + i * step)} ${n(m + dy)}`;
  return {
    d: `M ${p(0, 0)} C ${p(1, -c)} ${p(2, -c)} ${p(3, 0)} C ${p(4, c)} ${p(5, c)} ${p(6, 0)}`,
    mode: 'follow',
    width,
    height: height + 2 * a,
  };
}

function slant({ x, y, width, height }: Box, up: boolean): Curve {
  const rise = width * 0.25;
  const [y0, y1] = up ? [y + height + rise, y + height] : [y + height, y + height + rise];
  return {
    d: `M ${n(x)} ${n(y0)} L ${n(x + width)} ${n(y1)}`,
    mode: 'follow',
    width,
    height: height + rise,
  };
}

const COMMANDS = ['', 'L', 'Q', 'C'];

function edgePath(edge: Edge, { x, y, width, height }: Box): string {
  const seg = width / edge.length;
  const parts = [`M ${n(x)} ${n(y + edge[0][0] * height)}`];
  edge.forEach((ys, i) => {
    const deg = ys.length - 1;
    const points = ys.slice(1).map((v, j) => `${n(x + seg * (i + (j + 1) / deg))} ${n(y + v * height)}`);
    parts.push(`${COMMANDS[deg]} ${points.join(' ')}`);
  });
  return parts.join(' ');
}

function bernstein(ys: number[], t: number): number {
  const deg = ys.length - 1;
  const binom = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]][deg];
  return ys.reduce((sum, v, i) => sum + binom[i] * (1 - t) ** (deg - i) * t ** i * v, 0);
}

// The edge's y (0..1 of the box height) at u (0..1 of the box width).
export function envelopeY(id: ShapeId, side: 'top' | 'bottom', u: number): number {
  const edge = ENVELOPES[id as EnvelopeId][side];
  const i = Math.min(Math.floor(u * edge.length), edge.length - 1);
  return bernstein(edge[i], u * edge.length - i);
}

// The same curve walked from its end, as Penpot's flip does. Takes one
// subpath of absolute M, L, C and A commands, as the curves here are.
export function reversePath(d: string): string {
  const tokens = d.trim().split(/\s+/);
  const segments: { cmd: string; args: string[]; from: string[] }[] = [];
  let pen: string[] = [];
  for (let i = 0; i < tokens.length; ) {
    const cmd = tokens[i++];
    const size = { M: 2, L: 2, C: 6, A: 7 }[cmd] ?? 0;
    const args = tokens.slice(i, i + size);
    i += size;
    if (cmd !== 'M') segments.push({ cmd, args, from: pen });
    pen = args.slice(-2);
  }
  const parts = [`M ${pen.join(' ')}`];
  for (const { cmd, args, from } of segments.reverse()) {
    if (cmd === 'C') parts.push(`C ${args[2]} ${args[3]} ${args[0]} ${args[1]} ${from.join(' ')}`);
    else if (cmd === 'A') parts.push(`A ${args.slice(0, 4).join(' ')} ${args[4] === '1' ? 0 : 1} ${from.join(' ')}`);
    else parts.push(`${cmd} ${from.join(' ')}`);
  }
  return parts.join(' ');
}

export function buildCurve(id: ShapeId, box: Box): Curve {
  switch (id) {
    case 'arch-up':
      return arch(box, true);
    case 'arch-down':
      return arch(box, false);
    case 'circle':
      return circle(box);
    case 'spiral':
      return spiral(box);
    case 'wave':
      return wave(box);
    case 'slant-up':
      return slant(box, true);
    case 'slant-down':
      return slant(box, false);
    default: {
      const { top, bottom } = ENVELOPES[id];
      return {
        d: `${edgePath(top, box)} ${edgePath(bottom, box)}`,
        mode: 'envelope',
        width: box.width,
        height: box.height,
      };
    }
  }
}

// The text block a curve is built for: an estimate of the flat text size.
// Envelopes stretch the glyphs, so they get a taller block.
// Repeats a short text until it fills the shortest spiral.
export function fillSpiral(text: string, fontSize: number): string {
  const { height } = textBlock(text, fontSize, 'follow');
  const length = spiralLength(height, height / (2 * Math.PI), SPIRAL_MIN_SWEEP);
  const chars = length / 1.1 / (fontSize * 0.6);
  const times = Math.max(1, Math.round((chars + 1) / (text.length + 1)));
  return Array(times).fill(text).join(' ');
}

export function textBlock(text: string, fontSize: number, mode: Mode) {
  return {
    width: Math.max(1, text.length) * fontSize * 0.6,
    height: fontSize * (mode === 'envelope' ? 2 : 1.2),
  };
}
