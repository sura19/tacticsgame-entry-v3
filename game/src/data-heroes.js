// data-heroes.js — the six gardeners and their twelve combo abilities.
// Silhouettes are deliberately unlike each other: straw hat, bee veil,
// shears, sling, leaf hood, water tank. Abilities are built to chain:
// mark or root a cluster, shove it into compost, then scatter seeds.

export const HEROES = [
  { kind: 'scarecrow', name: 'Bram', title: 'Scarecrow', hp: 24, move: 3, range: 1, dmg: 5, speed: 4,
    color: '#e8a33d', dark: '#8a5a12', blurb: 'Straw tank. Shoves pests where they least want to stand.',
    abilities: ['haymaker', 'crowscarer'] },
  { kind: 'beekeeper', name: 'Pippa', title: 'Beekeeper', hp: 15, move: 4, range: 3, dmg: 3, speed: 7,
    color: '#f2c230', dark: '#7a5c00', blurb: 'Bee-mark a pest: every gardener hits it harder.',
    abilities: ['bee-mark', 'honey-shield'] },
  { kind: 'pruner', name: 'Aldo', title: 'Pruner', hp: 17, move: 4, range: 1, dmg: 6, speed: 8,
    color: '#3f9e4d', dark: '#14532d', blurb: 'Shears first. Snips roots, leaps hedges, ends arguments.',
    abilities: ['shear-snip', 'prune-leap'] },
  { kind: 'slinger', name: 'Wren', title: 'Seed-Slinger', hp: 14, move: 4, range: 4, dmg: 4, speed: 9,
    color: '#e4572e', dark: '#7c2d12', blurb: 'Long range, wide scatter. Loves a rooted cluster.',
    abilities: ['scatter-seeds', 'pollen-cloud'] },
  { kind: 'herbalist', name: 'Moss', title: 'Herbalist', hp: 16, move: 3, range: 3, dmg: 2, speed: 5,
    color: '#7fb069', dark: '#2d5016', blurb: 'Mends gardeners, snares pests in living bramble.',
    abilities: ['mend', 'bramble-snare'] },
  { kind: 'irrigator', name: 'Otto', title: 'Irrigator', hp: 19, move: 3, range: 3, dmg: 3, speed: 6,
    color: '#2e86ab', dark: '#123c52', blurb: 'Hose pressure is a positioning tool. Compost is a weapon.',
    abilities: ['hose-blast', 'sprinkler-surge'] },
];

// kind drives abilities.js; range is in tiles (Manhattan), cd in rounds.
export const ABILITIES = {
  'haymaker':      { name: 'Haymaker Shove', icon: '✊', range: 1, cd: 1, target: 'enemy',
    desc: '4 damage and PUSH 2 tiles. Compost and hedges add pain.' },
  'crowscarer':    { name: 'Crowscarer!', icon: '🎩', range: 0, cd: 3, target: 'self',
    desc: 'All pests within 2 are pushed away and ROOTED 1 round.' },
  'bee-mark':      { name: 'Bee Mark', icon: '🐝', range: 4, cd: 2, target: 'enemy',
    desc: 'MARK: +20% hit and +2 damage from every gardener, 2 rounds.' },
  'honey-shield':  { name: 'Honeycomb Shield', icon: '🍯', range: 3, cd: 2, target: 'ally',
    desc: 'Ally gains a 7-point shield that eats damage first.' },
  'shear-snip':    { name: 'Shear Snip', icon: '✂', range: 1, cd: 2, target: 'enemy',
    desc: '5 damage and ROOT: the pest cannot move next round.' },
  'prune-leap':    { name: 'Prune & Leap', icon: '🌿', range: 4, cd: 3, target: 'enemy',
    desc: 'Leap beside a pest anywhere in 4, deal 4 damage.' },
  'scatter-seeds': { name: 'Scatter Seeds', icon: '🌰', range: 4, cd: 2, target: 'tile',
    desc: '3 damage to every pest in a 3×3 patch. Root them first!' },
  'pollen-cloud':  { name: 'Pollen Cloud', icon: '🌼', range: 4, cd: 3, target: 'tile',
    desc: 'Pests in 3×3 are MARKED and ROOTED. Set up the combo.' },
  'mend':          { name: 'Mend', icon: '💚', range: 3, cd: 1, target: 'ally',
    desc: 'Heal an ally 8 and clear burn/root. Gardeners keep standing.' },
  'bramble-snare': { name: 'Bramble Snare', icon: '🪴', range: 3, cd: 2, target: 'tile',
    desc: '2 damage and ROOT every pest in a 3×3 patch of bramble.' },
  'hose-blast':    { name: 'Hose Blast', icon: '💦', range: 3, cd: 1, target: 'enemy',
    desc: '3 damage and PUSH 2. Aim pests at compost heaps.' },
  'sprinkler-surge': { name: 'Sprinkler Surge', icon: '⛲', range: 0, cd: 3, target: 'self',
    desc: 'Every pest within 2 is pushed away, soaked and EXPOSED (+15% to be hit).' },
};
