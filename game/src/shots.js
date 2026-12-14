// shots.js — deterministic screenshot states (?shot=cover|draft|boss|
// terrain). Each one is a real mid-game position reached through the
// same state the player sees: cover sells the whole loop at a glance,
// draft shows the upgrade choice, boss shows the enemy turn and the
// summon, terrain shows push-into-compost targeting.

import { UPGRADES } from './data-upgrades.js';

function place(S, name, x, y, patch = {}) {
  const u = S.units.find(v => v.name === name);
  if (u) Object.assign(u, { x, y }, patch);
  return u;
}
function foeAt(S, i, x, y, patch = {}) {
  const foes = S.units.filter(v => v.side === 'foe');
  if (foes[i]) Object.assign(foes[i], { x, y }, patch);
  return foes[i];
}

export function applyShot(S, ui, name, helpers) {
  if (name === 'cover') {
    // Mid-battle, round 3: marked crow in flowerbed cover, rooted rat,
    // Wren selected with move dots + red target rings + full preview.
    S.round = 3;
    S.upgrades = ['sharp-shears', 'bee-balm'];
    place(S, 'Bram', 4, 3, { hp: 19, shield: 7, moved: true, acted: true });
    place(S, 'Pippa', 3, 1, { hp: 15, moved: true, acted: true });
    place(S, 'Aldo', 5, 5, { hp: 14 });
    place(S, 'Wren', 4, 2, { hp: 14 });
    place(S, 'Moss', 2, 4, { hp: 16, moved: true });
    place(S, 'Otto', 3, 5, { hp: 17 });
    foeAt(S, 0, 7, 2, { hp: 6, mark: 2 });            // Tin Crow, bee-marked
    foeAt(S, 1, 8, 4, { hp: 9 });
    foeAt(S, 2, 6, 5, { hp: 4, root: 1 });            // Gear Rat, rooted
    foeAt(S, 3, 7, 6, { hp: 6, burn: 1 });
    foeAt(S, 4, 9, 1, { hp: 8 });
    S.log = [
      '🐝 Bees swarm Tin Crow — MARKED (+20% hit, +2 dmg)',
      '✂ Aldo Shear Snip: Gear Rat ROOTED — it cannot move',
      '💦 Otto Hose Blast shoved Gear Rat — dumped in the compost heap (+4)',
      '🌻 Your turn, round 3 — Wren has the marked crow in range',
    ];
    ui.selectedId = S.units.find(u => u.name === 'Wren').id;
    ui.hover = { x: 7, y: 2 };
  } else if (name === 'draft') {
    S.round = 5;
    S.upgrades = ['swift-boots'];
    place(S, 'Bram', 6, 3, { hp: 21, shield: 4 });
    place(S, 'Pippa', 5, 1, { hp: 12 });
    place(S, 'Aldo', 7, 4, { hp: 17 });
    place(S, 'Wren', 5, 5, { hp: 11 });
    place(S, 'Moss', 4, 3, { hp: 16 });
    place(S, 'Otto', 6, 5, { hp: 19 });
    S.units.filter(u => u.side === 'foe').forEach((f, i) => { f.hp = 0; f.x = 9; f.y = i; });
    S.log = ['🏆 Hedge Maze cleared in 5 rounds — every gardener standing!',
      '🧺 Draft 1 of 3 upgrades for the next garden'];
    ui.overlay = { type: 'draft', stars: 3,
      choices: ['bee-balm', 'heavy-hose', 'sun-catcher'].map(id => UPGRADES.find(u => u.id === id)) };
    ui.selectedId = S.units.find(u => u.name === 'Aldo').id;
  } else if (name === 'boss') {
    // Grand Magpie mid-summon on the pest turn, flock closing in.
    S.round = 6;
    S.phase = 'foe';
    S.upgrades = ['sharp-shears', 'thick-straw', 'honey-jars'];
    place(S, 'Bram', 5, 3, { hp: 16, shield: 11 });
    place(S, 'Pippa', 4, 1, { hp: 10 });
    place(S, 'Aldo', 6, 5, { hp: 13, root: 1 });
    place(S, 'Wren', 4, 5, { hp: 14 });
    place(S, 'Moss', 3, 3, { hp: 15 });
    place(S, 'Otto', 5, 6, { hp: 12, burn: 1 });
    const magpie = S.units.find(u => u.kind === 'grand-magpie');
    if (magpie) Object.assign(magpie, { x: 8, y: 3, hp: 27, mark: 2 });
    foeAt(S, 1, 9, 1, { hp: 8 });
    foeAt(S, 2, 9, 5, { hp: 5 });
    foeAt(S, 3, 7, 3, { hp: 18 });
    foeAt(S, 4, 8, 0, { hp: 9 });
    helpers.spawnFoe('tin-crow', 8, 2);
    helpers.spawnFoe('tin-crow', 8, 4);
    S.log = [
      '🐝 Pippa bee-marked the Grand Magpie — focus fire!',
      '🍯 Honeycomb Shield on Bram (11 points)',
      '🪶 Grand Magpie caws — 2 Tin Crows swoop in!',
      '🐛 Pest turn: the flock hunts your weakest gardener',
    ];
    ui.banner = '🐛 PEST TURN — Grand Magpie summons its flock!';
    ui.selectedId = S.units.find(u => u.name === 'Bram').id;
    ui.hover = { x: 8, y: 3 };
  } else if (name === 'terrain') {
    // Otto lining up a hose push: snail tank, compost behind it.
    S.round = 2;
    S.upgrades = ['heavy-hose'];
    place(S, 'Bram', 2, 2, { hp: 24 });
    place(S, 'Pippa', 1, 1, { hp: 15, moved: true, acted: true });
    place(S, 'Aldo', 3, 5, { hp: 17 });
    place(S, 'Wren', 2, 6, { hp: 14 });
    place(S, 'Moss', 1, 4, { hp: 16 });
    place(S, 'Otto', 5, 3, { hp: 19 });
    foeAt(S, 0, 7, 3, { hp: 16 });                     // Snail Tank
    foeAt(S, 1, 8, 1, { hp: 9, root: 1 });
    foeAt(S, 2, 8, 5, { hp: 12 });
    foeAt(S, 3, 9, 2, { hp: 6, mark: 2 });
    foeAt(S, 4, 9, 4, { hp: 9 });
    foeAt(S, 5, 9, 6, { hp: 8 });
    S.log = [
      '🌸 Flowerbed cover −25% to be hit · 🪜 trellis +10% hit, +1 dmg',
      '♨ Compost heap: 4 damage to anything pushed in',
      '💦 Otto aims Hose Blast — push the Snail Tank into the compost!',
    ];
    ui.selectedId = S.units.find(u => u.name === 'Otto').id;
    ui.armed = 'hose-blast';
    ui.hover = { x: 7, y: 3 };
    ui.banner = '💦 Push pests into compost ♨ +4 damage';
  }
  helpers.refreshPreview();
}
