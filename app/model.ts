import data from './atlas.json';
export const DX = 450,
  DY = 784,
  W = 282,
  H = 582,
  gap = 90;
export const roles = ['c', 't'] as const;
export const names = { c: 'Customer', t: 'Technician' };
export type Role = (typeof roles)[number];
export const number = (n: number) => String(n + 1).padStart(2, '0');
export const boards = data.map((g, index) => {
  const cols = 1 + Math.max(...g.nodes.map((n) => n.x)),
    rows = 1 + Math.max(...g.nodes.map((n) => n.y));
  const start = data
    .slice(0, index)
    .filter((b) => b.role === g.role)
    .reduce((n, b) => n + b.nodes.length, 0);
  return {
    ...g,
    index,
    role: g.role as Role,
    cols,
    rows,
    width: cols * DX - DX + W + gap * 2,
    height: rows * DY,
    nodes: g.nodes.map((n, i) => ({
      ...n,
      index: start + i,
      board: index,
      left: n.x * DX + gap,
      top: n.y * DY + 98,
    })),
  };
});
export type Board = (typeof boards)[number];
export type Frame = Board['nodes'][number];
export const frames = boards.flatMap((b) => b.nodes);
export const byId = new Map(frames.map((n) => [n.id, n]));
export function neighbors(node: Frame) {
  const ids = new Set([
    ...frames.filter((f) => f.from === node.id).map((f) => f.id),
    ...node.more,
  ]);
  return [...ids].map((id) => byId.get(id)!);
}
declare global {
  interface Window {
    embedded?: Record<string, string>;
  }
}
export const asset = (path: string) =>
  (typeof window !== 'undefined' && window.embedded?.[path]) || path;
export const shot = (n: Frame, dark: boolean) =>
  asset('/frames/' + (dark ? 'dark' : 'light') + '/' + n.id + '.webp');
export function connector(a: Frame, b: Frame) {
  const sx = a.left + W / 2,
    sy = a.top + H / 2,
    ex = b.left + W / 2,
    ey = b.top + H / 2;
  if (a.y === b.y && Math.abs(b.x - a.x) === 1) {
    const d = Math.sign(ex - sx);
    return {
      path: 'M' + (sx + (d * W) / 2) + ' ' + sy + ' H' + (ex - d * (W / 2 + 6)),
      x: (sx + ex) / 2,
      y: sy,
    };
  }
  const sign = b.y < a.y ? -1 : 1;
  const y1 = sy + (sign * H) / 2,
    y2 = ey - sign * (H / 2 + (sign === 1 ? 54 : 8));
  if (Math.abs(a.y - b.y) === 1) {
    const mid = (y1 + y2) / 2;
    return {
      path: `M${sx} ${y1} C${sx} ${mid},${ex} ${mid},${ex} ${y2}`,
      x: ex,
      y: y2 - sign * 27,
    };
  }
  const lane = a.left + (b.x < a.x ? -75 : W + 75),
    ty = b.top - 128;
  const cy = a.y === b.y ? a.top - 110 : y1 + sign * 58;
  return {
    path: `M${sx} ${a.y === b.y ? a.top - 45 : y1} V${cy} H${lane} V${ty} H${ex} V${b.top - 54}`,
    x: ex,
    y: b.top - 81,
  };
}
