// combat.js — hit maths with named reasons. The same preview object
// feeds the hover panel, the resolution roll, and the miss explanation
// in the battle log, so what the player reads is what the game does.

import { TERRAIN, tileAt } from './terrain.js';
import { dist } from './board.js';

export function hasUpgrade(S, id) { return S.upgrades.includes(id); }

// Full preview of attacker -> defender with a given base damage.
export function preview(S, attacker, defender, baseDmg) {
  const reasons = [];
  let hit = 85;
  reasons.push(['base aim', 85]);
  const atkTile = TERRAIN[tileAt(S.map, attacker.x, attacker.y)];
  const defTile = TERRAIN[tileAt(S.map, defender.x, defender.y)];
  if (atkTile.high) { hit += 10; reasons.push(['trellis high ground', +10]); }
  if (defTile.cover) {
    const cover = defTile.cover + (defender.side === 'hero' && hasUpgrade(S, 'deep-roots') ? 10 : 0);
    hit -= cover; reasons.push(['flowerbed cover', -cover]);
  }
  if (defTile.exposed) { hit -= 0; hit += defTile.exposed; reasons.push(['exposed in channel', +defTile.exposed]); }
  if (defender.mark > 0) { hit += 20; reasons.push(['bee-marked', +20]); }
  if (defender.exposed > 0) { hit += 15; reasons.push(['soaked & exposed', +15]); }
  const d = dist(attacker, defender);
  if (d >= 4) { hit -= 10; reasons.push(['long shot', -10]); }
  hit = Math.max(15, Math.min(98, hit));

  let dmg = baseDmg;
  const dmgNotes = [];
  if (attacker.side === 'hero' && hasUpgrade(S, 'sharp-shears')) { dmg += 1; dmgNotes.push(['sharper shears', 1]); }
  if (atkTile.high) { dmg += 1; dmgNotes.push(['trellis high ground', 1]); }
  if (defender.mark > 0 && attacker.side === 'hero') {
    const bonus = 2 + (hasUpgrade(S, 'bee-balm') ? 2 : 0);
    dmg += bonus; dmgNotes.push(['bee-marked target', bonus]);
  }
  let armour = 0;
  if (defender.kind === 'snail-tank') { armour = 2; dmg = Math.max(1, dmg - 2); }
  const crit = attacker.side === 'hero' ? 10 + (hasUpgrade(S, 'sun-catcher') ? 15 : 0) : 5;
  const counter = defender.hp > 0 && d <= defender.range
    ? Math.max(1, Math.ceil(defender.dmg / 2)) : 0;
  return { hit, dmg, crit, counter, reasons, dmgNotes, armour, distance: d };
}

// Why did that miss? Name the biggest penalty in the preview.
export function missReason(pv, defender) {
  const worst = pv.reasons.filter(r => r[1] < 0).sort((a, b) => a[1] - b[1])[0];
  if (worst) return 'missed — ' + worst[0] + ' (' + worst[1] + '%) saved ' + defender.name;
  return 'missed — ' + defender.name + ' ducked at the last cog-tick';
}
