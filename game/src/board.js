// board.js — grid maths: movement flood-fill with terrain costs,
// Manhattan ranges, occupancy, and push resolution (the heart of the
// compost/hedge combos). Pure functions over the state object.

import { TERRAIN, tileAt } from './terrain.js';

export const W = 10, H = 7;
export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function unitAt(S, x, y) {
  return S.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Dijkstra flood: every tile the unit can reach this move, with cost.
// Flying pests pay 1 everywhere and may end on compost unharmed.
export function reachable(S, unit) {
  const out = new Map();
  if (unit.root > 0) return out;
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [[unit.x, unit.y, 0]];
  while (queue.length) {
    queue.sort((a, b) => a[2] - b[2]);
    const [x, y, c] = queue.shift();
    if (c > (best.get(key(x, y)) ?? 99)) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inBoard(nx, ny)) continue;
      const t = TERRAIN[tileAt(S.map, nx, ny)];
      if (t.blocked) continue;
      const occ = unitAt(S, nx, ny);
      if (occ && occ.side !== unit.side) continue; // cannot pass through foes
      const step = unit.kind === 'wasp-drone' ? 1 : t.cost;
      const nc = c + step;
      if (nc > unit.move) continue;
      if (nc < (best.get(key(nx, ny)) ?? 99)) {
        best.set(key(nx, ny), nc);
        queue.push([nx, ny, nc]);
        if (!occ) out.set(key(nx, ny), nc);
      }
    }
  }
  out.delete(key(unit.x, unit.y));
  return out;
}

// Tiles within Manhattan range of a point (for ability targeting).
export function tilesInRange(x, y, range) {
  const out = [];
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    if (Math.abs(tx - x) + Math.abs(ty - y) <= range) out.push([tx, ty]);
  }
  return out;
}

// Shove a unit away from (fromX, fromY). Returns events for the log:
// extra damage from hedges/compost, and whether it actually moved.
export function pushUnit(S, unit, fromX, fromY, tiles) {
  let dx = Math.sign(unit.x - fromX), dy = Math.sign(unit.y - fromY);
  if (dx === 0 && dy === 0) dx = 1;
  if (Math.abs(unit.x - fromX) >= Math.abs(unit.y - fromY)) dy = 0; else dx = 0;
  let moved = 0, bonus = 0, why = '';
  for (let i = 0; i < tiles; i++) {
    const nx = unit.x + dx, ny = unit.y + dy;
    if (!inBoard(nx, ny)) { bonus += 2; why = 'slammed into the garden fence (+2)'; break; }
    const t = TERRAIN[tileAt(S.map, nx, ny)];
    if (t.blocked) { bonus += 3; why = 'shoved into the hedge (+3)'; break; }
    if (unitAt(S, nx, ny)) { bonus += 2; why = 'crashed into another unit (+2)'; break; }
    unit.x = nx; unit.y = ny; moved++;
    if (t.hazard && unit.kind !== 'wasp-drone') {
      bonus += t.hazard; why = 'dumped in the compost heap (+' + t.hazard + ')';
      break;
    }
  }
  return { moved, bonus, why };
}
