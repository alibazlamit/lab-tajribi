// An eight-point star in cross-stitch, the shape behind the "Moon" motifs of Palestinian tatreez.
// One entry per stitch, on a square grid, ordered outwards from the centre the way a motif is counted on cloth.
export type Tone = 'red' | 'ink' | 'lime';
export interface Stitch {
  x: number;
  y: number;
  tone: Tone;
  i: number;
}

export const GRID = 29;

const c = (GRID - 1) / 2;
const inStar = (a: number, b: number) => Math.max(a, b) <= 7 || a + b <= 10;
const rings: (Tone | null)[] = ['lime', null, 'red', 'ink', null, 'red', 'red', 'ink'];

function build(): Stitch[] {
  const out: Stitch[] = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const a = Math.abs(x - c);
      const b = Math.abs(y - c);
      const m = Math.max(a, b);
      const s = a + b;
      let tone: Tone | null = null;

      if (inStar(a, b)) {
        // Concentric star-shaped rings, counted inwards from the outline.
        tone = rings[Math.max(0, Math.min(m, s - 3))];
      } else if (m === 14) {
        if ((x + y) % 2 === 0) tone = 'red';
      } else if (Math.abs(a - 11) + Math.abs(b - 11) <= 1) {
        tone = Math.abs(a - 11) + Math.abs(b - 11) === 0 ? 'lime' : 'ink';
      } else if (m === 12 && Math.min(a, b) <= 2 && Math.min(a, b) !== 1) {
        tone = 'red';
      }
      if (tone) out.push({ x, y, tone, i: 0 });
    }
  }
  out.sort((p, q) => Math.hypot(p.x - c, p.y - c) - Math.hypot(q.x - c, q.y - c)).forEach((st, i) => (st.i = i));
  return out;
}

export const stitches = build();
