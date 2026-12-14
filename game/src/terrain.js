// terrain.js — garden tiles are rules, not paint. Every tile kind
// changes a decision: where to stand, what to push a pest into, and
// which route costs a whole move.

export const TERRAIN = {
  '.': { name: 'Grass', icon: '', cost: 1, desc: 'Open lawn. Nothing special, nothing safe.' },
  'F': { name: 'Flowerbed', icon: '🌸', cost: 1, cover: 25, desc: 'COVER: −25% chance to be hit while standing in blooms.' },
  'H': { name: 'Hedge', icon: '🌳', cost: 99, blocked: true, desc: 'Impassable. Pests shoved into a hedge take +3 damage.' },
  'T': { name: 'Trellis', icon: '🪜', cost: 2, high: true, desc: 'High ground: +10% hit, +1 damage. Costs 2 to climb.' },
  'W': { name: 'Watering Channel', icon: '〰', cost: 2, exposed: 15, desc: 'Slow (2 to enter) and EXPOSED: +15% chance to be hit.' },
  'C': { name: 'Compost Heap', icon: '♨', cost: 2, hazard: 4, desc: 'HAZARD: 4 damage when pushed in or ending a move here.' },
  'S': { name: 'Sprinkler', icon: '⛲', cost: 1, desc: 'At round start: gardeners heal 2, clockwork pests take 2.' },
  'G': { name: 'Garden Gate', icon: '🚪', cost: 99, blocked: true, desc: 'Defend it! Pests adjacent to the gate batter it.' },
};

export const LEGEND = ['F', 'H', 'T', 'W', 'C', 'S'];

export function tileAt(map, x, y) {
  if (y < 0 || y >= map.length || x < 0 || x >= map[0].length) return 'H';
  return map[y][x];
}
