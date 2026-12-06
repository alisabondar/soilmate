// Rosie, SoilMate's radish buddy, drawn from shapes on a pixel grid.
// Ported from the drawing Alisa approved (docs/superpowers/specs/2026-12-05-rosie-gen.reference.mjs);
// keep the two in step. After changing a pixel here, re-export the shipped files with
//   bun scripts/sprites/export-rosie.ts
// (lib/rosie.test.ts fails until public/rosie/*.svg and app/icon.svg match this file again).
//
// rosie(N, mood) -> N x N array of "#rrggbb" | null. Shapes are written in a 32-unit space,
// so the same drawing works at 24 or 32 pixels. Face features are drawn on the left half and
// mirrored, so both sides match pixel for pixel; one-sided features (wink, raised brow, tear,
// sweat, Zzz, sparkles) are added after mirroring.

export type RosieGrid = (string | null)[][];

export const COL = {
  leafO: "#2f6b2f", leaf: "#4c9a3a", leafL: "#7cc24a",
  bodyO: "#8c2a45", body: "#d9506e", bodyS: "#b83c5a", bodyL: "#f08aa0", bodyH: "#ffd0da",
  root: "#f6efe6", rootS: "#e3d2c8",
  eye: "#2b1d14", shine: "#fffaf0", cheek: "#ff8f8a", mouth: "#6e1a2e", tongue: "#ff7f8f",
  star: "#f6c445", starO: "#b9791a", heart: "#c0213a", tear: "#7fc4f0", tearH: "#e3f4ff", zzz: "#2f4a3a", spark: "#f6c445",
};

export const ROSIE_MOODS = [
  "hello", "thinking", "happy", "excited", "proud", "love", "wink",
  "worried", "oops", "sad", "sleepy", "surprised", "relieved", "curious",
] as const;

export type RosieMood = (typeof ROSIE_MOODS)[number];

type Label = "leaf" | "body" | "root";
type Colors = Record<string, string>;

export function rosie(N: 24 | 32, mood: RosieMood = "hello"): RosieGrid {
  const u = N / 32, half = N / 2;
  const P = (x: number, y: number): [number, number] => [(x + 0.5) / u, (y + 0.5) / u];
  const inEll = (px: number, py: number, cx: number, cy: number, rx: number, ry: number, rot = 0) => {
    const c = Math.cos(-rot), s = Math.sin(-rot), dx = px - cx, dy = py - cy;
    const X = dx * c - dy * s, Y = dx * s + dy * c;
    return (X * X) / (rx * rx) + (Y * Y) / (ry * ry) <= 1;
  };
  const B = { cx: 16, cy: 19.6, rx: 12, ry: 9.4 };
  const leaves = [{ cx: 16, cy: 5.6, rx: 2.7, ry: 5.2, rot: 0 }, { cx: 10.2, cy: 7.2, rx: 2.6, ry: 5.2, rot: -0.75 }, { cx: 21.8, cy: 7.2, rx: 2.6, ry: 5.2, rot: 0.75 }];
  const grid = <T>(): (T | null)[][] => Array.from({ length: N }, () => Array<T | null>(N).fill(null));
  const lab = grid<Label>(), col = grid<string>();

  // --- body, leaves, root ---
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [px, py] = P(x, y);
    let L: Label | null = null;
    leaves.forEach((l) => { if (inEll(px, py, l.cx, l.cy, l.rx, l.ry, l.rot)) L = "leaf"; });
    if (Math.abs(px - 16) < 0.9 && py > 8 && py < 11.5) L = "leaf";
    if (inEll(px, py, B.cx, B.cy, B.rx, B.ry)) L = "body";
    if (py >= 27.6 && py <= 31.6 && Math.abs(px - 16) <= (1.6 * (31.6 - py)) / 4 + 0.35) L = L ?? "root";
    lab[y][x] = L;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const L = lab[y][x]; if (!L) continue;
    const [px, py] = P(x, y);
    if (L === "body") {
      const dx = (px - B.cx) / B.rx, dy = (py - B.cy) / B.ry;
      col[y][x] = dx * 0.6 + dy * 0.8 > 0.5 ? COL.bodyS : dx * 0.7 + dy * 0.7 < -0.5 ? COL.bodyL : COL.body;
      if (inEll(px, py, B.cx - 6.2, B.cy - 4.6, 2.3, 1.4, -0.5)) col[y][x] = COL.bodyH;
    } else if (L === "leaf") {
      let c = COL.leaf;
      leaves.forEach((l) => { if (inEll(px, py, l.cx, l.cy, l.rx, l.ry, l.rot)) {
        const cs = Math.cos(-l.rot), sn = Math.sin(-l.rot), X = (px - l.cx) * cs - (py - l.cy) * sn;
        c = X < -0.15 ? COL.leafL : COL.leaf; } });
      col[y][x] = c;
    } else col[y][x] = px > 16.3 ? COL.rootS : COL.root;
  }
  const out = col.map((r) => r.slice());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const L = lab[y][x]; if (!L) continue;
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const yy = y + b, xx = x + a; return yy < 0 || xx < 0 || yy >= N || xx >= N || lab[yy][xx] !== L; });
    if (edge) out[y][x] = L === "leaf" ? COL.leafO : COL.bodyO;
  }

  // --- face (left half, then mirrored) ---
  const face = grid<string>();
  // extras can sit outside the body (sweat, Zzz, sparkles)
  const extra = grid<string>();
  const onBody = (x: number, y: number) => lab[y]?.[x] === "body";
  const put = (x: number, y: number, c: string, any = false) => { const X = Math.floor(x * u), Y = Math.floor(y * u); if (X >= 0 && Y >= 0 && X < N && Y < N && onBody(X, Y) && (any || X < half)) face[Y][X] = c; };
  const fillEll = (cx: number, cy: number, rx: number, ry: number, c: string, any = false) => { for (let y = 0; y < N; y++) for (let x = 0; x < (any ? N : half); x++) { const [px, py] = P(x, y); if (inEll(px, py, cx, cy, rx, ry) && onBody(x, y)) face[y][x] = c; } };
  const arc = (cx: number, cy: number, r: number, ry: number, a0: number, a1: number, c: string, any = false) => { for (let t = a0; t <= a1; t += 0.01) put(cx + r * Math.cos(t), cy + ry * Math.sin(t), c, any); };
  const stampAt = (X0: number, Y0: number, rows: string[], colors: Colors, target = face, any = false) => rows.forEach((r, j) => [...r].forEach((ch, i) => {
    const x = X0 + i, y = Y0 + j;
    if (ch !== "." && x >= 0 && y >= 0 && x < N && y < N && (any || (x < half && onBody(x, y)))) target[y][x] = colors[ch];
  }));
  const stamp = (cx: number, cy: number, rows: string[], colors: Colors = { K: COL.eye }) => stampAt(Math.round(cx * u - rows[0].length / 2), Math.round(cy * u - rows.length / 2), rows, colors);
  const mirror = () => { for (let y = 0; y < N; y++) for (let x = half; x < N; x++) face[y][x] = face[y][N - 1 - x]; };
  const clearRight = (y0: number, y1: number) => { for (let y = Math.floor(y0 * u); y <= Math.ceil(y1 * u); y++) for (let x = half; x < N; x++) if (y >= 0 && y < N) face[y][x] = null; };

  const big = N >= 32;
  const OPEN = big ? ["KKK", "KKK", "KKK", "KKK"] : ["KK", "KK", "KK"];
  const WIDE = big ? [".KK.", "KKKK", "KKKK", "KKKK", ".KK."] : ["KKK", "KKK", "KKK"];
  const HAPPY = big ? [".KK.", "K..K"] : [".K.", "K.K"];
  const CLOSED = big ? ["K..K", ".KK."] : ["K.K", ".K."];
  const STAR = big ? ["..S..", ".SSS.", "SSSSS", ".SSS.", ".S.S."] : [".S.", "SSS", "S.S"];
  const HEART = big ? ["HH.HH", "HHHHH", ".HHH.", "..H.."] : ["H.H", "HHH", ".H."];
  const ex = B.cx - 4.7, ey = B.cy - 0.6, my = B.cy + 2.4;
  const eyeX = Math.round(ex * u - OPEN[0].length / 2);
  let shineEyes = false;
  const brow = (dy: number, tilt: number, c = COL.bodyO) => { for (let t = -1.6; t <= 1.6; t += 0.05) put(ex + t, ey - 3.5 + dy + t * tilt, c); };
  const smile = () => arc(B.cx, my - 0.6, 1.9, 1.5, Math.PI / 2, Math.PI - 0.25, COL.mouth);
  const openSmile = () => { for (let y = 0; y < N; y++) for (let x = 0; x < half; x++) { const [px, py] = P(x, y); if (py >= my - 0.4 && inEll(px, py, B.cx, my - 0.4, 2.6, 2.4) && onBody(x, y)) face[y][x] = py > my + 1.0 && Math.abs(px - B.cx) < 1.4 ? COL.tongue : COL.mouth; } };
  const frown = () => arc(B.cx, my + 1.0, 1.8, 1.2, Math.PI + 0.3, (3 * Math.PI) / 2, COL.mouth);
  const oMouth = (rx = 1.1, ry = 1.2) => fillEll(B.cx, my + 0.3, rx, ry, COL.mouth);

  const sparkles = (pts: [number, number][]) => pts.forEach(([x, y]) => { const X = Math.round(x * u), Y = Math.round(y * u); const S = big ? [".s.", "sss", ".s."] : ["s"]; stampAt(X - (big ? 1 : 0), Y - (big ? 1 : 0), S, { s: COL.spark }, extra, true); });
  const drop = ([x, y]: [number, number]) => stampAt(x, y, big ? [".t.", "tWt", "ttt"] : ["t", "t"], { t: COL.tear, W: COL.tearH }, extra, true);
  const zzz = () => { const Z = big ? ["zzzz", "..z.", ".z..", "zzzz"] : ["zzz", ".z.", "zzz"]; stampAt(big ? 26 : 19, 1, Z, { z: COL.zzz }, extra, true); if (big) stampAt(23, 7, ["zzz", ".z.", "zzz"], { z: COL.zzz }, extra, true); };
  const tear = () => stampAt(eyeX, Math.round((ey + 2.2) * u), big ? ["t", "t"] : ["t"], { t: COL.tear }, face, true);
  const squiggle = () => { const W = big ? ["m.m.", ".m.m"] : ["m.m", ".m."]; stampAt(Math.round(B.cx * u - W[0].length / 2), Math.round((my - 0.2) * u), W, { m: COL.mouth }, face, true); };
  const shiftEyes = (dx: number) => {
    const eyes: [number, number][] = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (face[y][x] === COL.eye) eyes.push([x, y]);
    eyes.forEach(([x, y]) => { face[y][x] = null; });
    eyes.forEach(([x, y]) => { if (onBody(x + dx, y)) face[y][x + dx] = COL.eye; });
  };

  fillEll(ex - 2.6, ey + 3.1, 1.9, 1.05, COL.cheek); // cheeks

  const after: (() => void)[] = []; // one-sided features, drawn after mirroring
  switch (mood) {
    case "hello": stamp(ex, ey, OPEN); shineEyes = true; smile(); break;
    case "thinking": stamp(ex, ey - 0.7, OPEN); shineEyes = true; arc(ex, ey - 4.2, 1.6, 0.5, Math.PI + 0.3, 2 * Math.PI - 0.3, COL.bodyO);
      after.push(() => arc(B.cx + 0.9, my + 0.3, 1.3, 0.35, 0, Math.PI, COL.mouth, true)); break;
    case "happy": stamp(ex, ey + 0.2, HAPPY); openSmile(); break;
    case "excited": stamp(ex, ey, STAR, { S: COL.star }); openSmile(); after.push(() => sparkles([[3, 9], [27, 13], [5, 23]])); break;
    case "proud": stamp(ex, ey + 0.2, HAPPY); smile(); after.push(() => sparkles([[27, 12]])); break;
    case "love": stamp(ex, ey, HEART, { H: COL.heart }); smile(); break;
    case "wink": stamp(ex, ey, OPEN); shineEyes = true; smile();
      after.push(() => { clearRight(ey - 3, ey + 3); const X0 = N - 1 - (eyeX + HAPPY[0].length - 1); stampAt(X0, Math.round((ey + 0.2) * u - HAPPY.length / 2), HAPPY, { K: COL.eye }, face, true); }); break;
    case "worried": stamp(ex, ey, OPEN); shineEyes = true; brow(0, 0.45); oMouth(); after.push(() => drop(big ? [26, 12] : [19, 9])); break;
    case "oops": stamp(ex, ey, OPEN); shineEyes = true;
      after.push(() => { squiggle(); for (let t = -1.6; t <= 1.6; t += 0.05) put(32 - ex + t, ey - 4.2 - t * 0.35, COL.bodyO, true); }); break;
    case "sad": stamp(ex, ey + 0.3, OPEN); shineEyes = true; brow(0.4, 0.5); frown(); after.push(() => tear()); break;
    case "sleepy": arc(ex, ey - 0.2, 1.8, 1.2, 0.2, Math.PI - 0.2, COL.eye); arc(B.cx, my, 1.0, 0.6, Math.PI / 2, Math.PI - 0.3, COL.mouth); after.push(() => zzz()); break;
    case "surprised": stamp(ex, ey - 0.3, WIDE); shineEyes = true; brow(-0.6, 0); oMouth(1.4, 1.7); break;
    case "relieved": stamp(ex, ey + 0.2, CLOSED); smile(); after.push(() => drop(big ? [26, 12] : [19, 9])); break;
    case "curious": stamp(ex, ey, OPEN); shineEyes = true; smile();
      after.push(() => { shiftEyes(-1); for (let t = -1.6; t <= 1.6; t += 0.05) put(32 - ex + t, ey - 4.3 - t * 0.3, COL.bodyO, true); }); break;
    default: throw new Error(`unknown mood: ${String(mood)}`);
  }
  mirror();
  after.forEach((f) => f());

  // eye shine: top-left of each open eye, not mirrored
  if (shineEyes) [[0, half], [half, N]].forEach(([x0, x1]) => {
    const pts: [number, number][] = []; for (let y = 0; y < N; y++) for (let x = x0; x < x1; x++) if (face[y][x] === COL.eye) pts.push([x, y]);
    if (!pts.length) return;
    const minX = Math.min(...pts.map((p) => p[0])), minY = Math.min(...pts.map((p) => p[1]));
    const s = pts.reduce((b, p) => (Math.hypot(p[0] - minX, p[1] - minY) < Math.hypot(b[0] - minX, b[1] - minY) ? p : b));
    face[s[1]][s[0]] = COL.shine;
  });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (face[y][x]) out[y][x] = face[y][x]; if (extra[y][x]) out[y][x] = extra[y][x]; }
  return out;
}

/** One SVG `<rect>` per horizontal run of a color; crisp edges so the pixels stay square at any integer scale. */
export function rosieSvg(grid: RosieGrid, title = ""): string {
  const N = grid.length; let r = "";
  grid.forEach((row, y) => { let x = 0; while (x < N) { const c = row[x]; if (!c) { x++; continue; } let w = 1; while (x + w < N && row[x + w] === c) w++; r += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`; x += w; } });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges">${title ? `<title>${title}</title>` : ""}${r}</svg>`;
}

// The simple 16-pixel Rosie for the browser tab, where the 32-pixel one turns to mush.
const ROSIE_16_COLORS: Colors = {
  g: "#4c9a3a", l: "#7cc24a", G: "#2f6b2f", Q: "#9c2f4c", M: "#d9506e", o: "#f08aa0",
  q: "#ffd0da", W: "#fffaf0", K: "#2b1d14", p: "#ff9a8a", i: "#f6efe6",
};

export const ROSIE_16: readonly string[] = [
  "...gg..gg..gg...",
  "..gllg.gg.gllg..",
  "..glllgllglllg..",
  "...gllgllgllg...",
  "....gggGGggg....",
  ".......GG.......",
  ".....QQQQQQ.....",
  "...QQooMMMMQQ...",
  "..QMoqMMMMMMMQ..",
  "..QMMWKMMWKMMQ..",
  ".QMMMKKMMKKMMMQ.",
  ".QMMpMMQQMMpMMQ.",
  "..QMMMMMMMMMMQ..",
  "...QQMMMMMMQQ...",
  ".....QQiiQQ.....",
  ".......ii.......",
];

export function rosie16Svg(): string {
  return rosieSvg(ROSIE_16.map((row) => [...row].map((ch) => (ch === "." ? null : ROSIE_16_COLORS[ch]))));
}
