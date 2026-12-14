// data-missions.js — six campaign gardens, a boss rush, and the
// endless skirmish generator. Maps are 10×7; terrain letters are
// defined in terrain.js. Heroes always enter from the west beds.

export const MISSIONS = [
  { name: '1 · First Crows', objective: 'Rout every clockwork pest', kind: 'rout',
    tip: 'Bee-mark a crow, then let Aldo finish it. Push pests into compost!',
    map: [
      '....F..C..',
      '.F..H.....',
      '....H..F..',
      '..T....C..',
      '....W.....',
      '.F..W..H..',
      '....F.....',
    ],
    heroes: [[0,1],[0,3],[0,5],[1,2],[1,4],[2,3]],
    foes: [['tin-crow',8,1],['tin-crow',9,3],['gear-rat',7,5],['gear-rat',8,4],['aphid-bot',9,1]] },
  { name: '2 · Hedge Maze', objective: 'Rout every pest — hedges split the garden', kind: 'rout',
    tip: 'Aldo leaps hedges. Wren shoots over them. Wasps ignore them.',
    map: [
      '..H...H.F.',
      '.F.H.T.H..',
      '...H...H.C',
      '.W.H.F....',
      '.W...H..F.',
      '...H.H....',
      '.F...H..C.',
    ],
    heroes: [[0,1],[0,3],[0,5],[1,2],[1,4],[1,6]],
    foes: [['wasp-drone',8,0],['tin-crow',9,2],['gear-rat',7,3],['gear-rat',8,5],['aphid-bot',9,6],['hedgehog',7,6]] },
  { name: '3 · Defend the Gate', objective: 'Gate 18 HP — rout the pests before it falls', kind: 'gate', gateHp: 18,
    tip: 'Pests batter the gate when adjacent. Root them, shove them, body-block.',
    map: [
      '....F....G',
      '.F....H...',
      '...W......',
      '..T.W..C..',
      '...W......',
      '.F....H...',
      '....F....S',
    ],
    heroes: [[6,1],[6,3],[6,5],[5,2],[5,4],[7,3]],
    foes: [['tin-crow',1,0],['tin-crow',0,3],['gear-rat',1,6],['hedgehog',2,3],['aphid-bot',0,1],['wasp-drone',2,5]] },
  { name: '4 · Compost Corner', objective: 'Rout — the heaps do half the work', kind: 'rout',
    tip: 'Otto and Bram push 2 tiles. Line pests up with compost and hedges.',
    map: [
      '.C..F..C..',
      '....H.....',
      '.F.C..T.F.',
      '....CC....',
      '.T..CC..H.',
      '.....H....',
      '.C..F...C.',
    ],
    heroes: [[0,2],[0,3],[0,4],[1,3],[2,2],[2,4]],
    foes: [['snail-tank',8,3],['hedgehog',7,1],['hedgehog',7,5],['tin-crow',9,2],['tin-crow',9,4],['aphid-bot',8,6]] },
  { name: '5 · The Tin Fox', objective: 'BOSS — bring down the Tin Fox', kind: 'rout',
    tip: 'It leaps at your weakest gardener and roots with oil. Shield Pippa and Wren.',
    map: [
      '..F...H...',
      '....W...F.',
      '.H..W..T..',
      '....S.....',
      '.H..W..C..',
      '....W...F.',
      '..F...H...',
    ],
    heroes: [[0,1],[0,3],[0,5],[1,2],[1,4],[2,3]],
    foes: [['tin-fox',8,3],['tin-crow',9,1],['tin-crow',9,5],['gear-rat',7,2],['gear-rat',7,4]] },
  { name: '6 · Grand Magpie', objective: 'BOSS — stop the Magpie before crows overwhelm', kind: 'rout',
    tip: 'It summons 2 crows every 3rd round. Mark it, root the flock, focus fire.',
    map: [
      '.F..T..F..',
      '....H.....',
      '..W...W.C.',
      '.F..S..F..',
      '..W...W...',
      '....H..H..',
      '.F..C..F..',
    ],
    heroes: [[0,1],[0,3],[0,5],[1,2],[1,4],[2,3]],
    foes: [['grand-magpie',8,3],['wasp-drone',9,1],['aphid-bot',9,5],['snail-tank',7,3],['tin-crow',8,0]] },
];

export const BOSS_RUSH = [MISSIONS[4], MISSIONS[5]];

// Endless skirmish: wave n grows in count and mixes tougher kinds.
export function skirmishWave(n, rng) {
  const pool = ['tin-crow', 'gear-rat', 'aphid-bot', 'wasp-drone', 'hedgehog', 'snail-tank'];
  const count = Math.min(4 + n, 9);
  const foes = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    let x = 7 + Math.floor(rng() * 3), y = Math.floor(rng() * 7), guard = 0;
    while (used.has(x + ',' + y) && guard++ < 20) { x = 7 + Math.floor(rng() * 3); y = Math.floor(rng() * 7); }
    used.add(x + ',' + y);
    const kind = n >= 4 && i === 0 ? (n % 2 ? 'tin-fox' : 'grand-magpie')
      : pool[Math.min(pool.length - 1, Math.floor(rng() * (2 + n)))];
    foes.push([kind, x, y]);
  }
  return {
    name: 'Skirmish · Wave ' + n, objective: 'Survive wave ' + n + ' — score grows each wave', kind: 'rout',
    tip: 'Endless. Draft an upgrade after every wave you clear.',
    map: MISSIONS[n % MISSIONS.length].map,
    heroes: [[0,1],[0,3],[0,5],[1,2],[1,4],[2,3]],
    foes,
  };
}
