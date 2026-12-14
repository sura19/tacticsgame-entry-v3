// data-enemies.js — eight clockwork pest kinds, two of them bosses.
// Each kind has one readable trait the AI and combat code both honour,
// so the preview can explain it before the player commits.

export const ENEMIES = {
  'tin-crow':   { name: 'Tin Crow', hp: 9, move: 4, range: 1, dmg: 3, speed: 8, color: '#4a5568', dark: '#1a202c',
    trait: 'Fast. Hunts your weakest gardener.' },
  'gear-rat':   { name: 'Gear Rat', hp: 6, move: 3, range: 1, dmg: 2, speed: 6, color: '#8d6e63', dark: '#3e2723',
    trait: 'Cheap and numerous. Dies to scatter seeds.' },
  'aphid-bot':  { name: 'Aphid Bot', hp: 8, move: 3, range: 3, dmg: 3, speed: 5, color: '#9ccc65', dark: '#33691e',
    trait: 'Spits sap: hits can BURN for 2 a round.' },
  'wasp-drone': { name: 'Wasp Drone', hp: 8, move: 5, range: 2, dmg: 3, speed: 10, color: '#fdd835', dark: '#5d4037',
    trait: 'Flies: ignores terrain costs and compost.' },
  'snail-tank': { name: 'Snail Tank', hp: 20, move: 2, range: 1, dmg: 4, speed: 2, color: '#ab7be8', dark: '#4a148c',
    trait: 'Armoured shell: −2 damage from every hit. Push it instead.' },
  'hedgehog':   { name: 'Hedgehog Roller', hp: 12, move: 4, range: 1, dmg: 3, speed: 7, color: '#a1887f', dark: '#3e2723',
    trait: 'Rolling charge PUSHES your gardener 1 tile.' },
  'tin-fox':    { name: 'The Tin Fox', hp: 34, move: 4, range: 1, dmg: 6, speed: 9, color: '#ef6c00', dark: '#4e2600', boss: true,
    trait: 'BOSS. Leaps to your weakest gardener; hits leave oil (ROOT).' },
  'grand-magpie': { name: 'Grand Magpie', hp: 40, move: 3, range: 3, dmg: 5, speed: 6, color: '#283593', dark: '#0d1230', boss: true,
    trait: 'BOSS. Summons 2 Tin Crows every 3rd round. Kill it first.' },
};
