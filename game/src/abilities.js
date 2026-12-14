// abilities.js — resolving the twelve gardener abilities. Each one
// either sets up a combo (mark, root, push) or cashes it in (scatter,
// leap), so turn order inside the player phase is a real decision.

import { ABILITIES } from './data-heroes.js';
import { pushUnit, unitAt, dist } from './board.js';
import { hasUpgrade } from './combat.js';

function foesNear(S, x, y, r) {
  return S.units.filter(u => u.side === 'foe' && u.hp > 0 && Math.abs(u.x - x) + Math.abs(u.y - y) <= r);
}
function foesInPatch(S, x, y) {
  return S.units.filter(u => u.side === 'foe' && u.hp > 0 && Math.abs(u.x - x) <= 1 && Math.abs(u.y - y) <= 1);
}
function shove(S, api, hero, foe, tiles) {
  const extra = hasUpgrade(S, 'heavy-hose') ? 1 : 0;
  const r = pushUnit(S, foe, hero.x, hero.y, tiles + extra);
  if (r.moved) api.log('↪ ' + foe.name + ' shoved ' + r.moved + ' tile' + (r.moved > 1 ? 's' : ''));
  if (r.bonus) api.hurt(foe, r.bonus, r.why, { ignoreArmor: true });
}

// target: {unit} for enemy/ally abilities, {x,y} for tile abilities.
export function applyAbility(S, hero, abId, target, api) {
  const ab = ABILITIES[abId];
  const foe = target.unit;
  switch (abId) {
    case 'haymaker':
      api.hurt(foe, 4, 'Haymaker Shove');
      if (foe.hp > 0) shove(S, api, hero, foe, 2);
      break;
    case 'crowscarer': {
      const hit = foesNear(S, hero.x, hero.y, 2);
      api.log('🎩 Bram rattles his hat — ' + hit.length + ' pest(s) scatter!');
      for (const f of hit) { f.root = Math.max(f.root, 1); shove(S, api, hero, f, 1); }
      break;
    }
    case 'bee-mark':
      foe.mark = 2;
      api.log('🐝 Bees swarm ' + foe.name + ' — MARKED (+20% hit, +2 dmg)');
      break;
    case 'honey-shield': {
      const amt = 7 + (hasUpgrade(S, 'honey-jars') ? 4 : 0);
      foe.shield += amt;
      api.log('🍯 ' + foe.name + ' gains a ' + amt + '-point honeycomb shield');
      break;
    }
    case 'shear-snip':
      api.hurt(foe, 5, 'Shear Snip');
      if (foe.hp > 0) { foe.root = Math.max(foe.root, 1); api.log('✂ ' + foe.name + ' ROOTED — it cannot move'); }
      break;
    case 'prune-leap': {
      const spots = [[1,0],[-1,0],[0,1],[0,-1]]
        .map(([dx, dy]) => [foe.x + dx, foe.y + dy])
        .filter(([x, y]) => x >= 0 && x < 10 && y >= 0 && y < 7 && !unitAt(S, x, y));
      if (spots.length) { hero.x = spots[0][0]; hero.y = spots[0][1]; hero.moved = true; }
      api.log('🌿 Aldo leaps the hedge beside ' + foe.name);
      api.hurt(foe, 4, 'Prune & Leap');
      break;
    }
    case 'scatter-seeds': {
      const hit = foesInPatch(S, target.x, target.y);
      api.log('🌰 Scatter Seeds rains on ' + hit.length + ' pest(s)');
      for (const f of hit) api.hurt(f, 3, 'Scatter Seeds');
      break;
    }
    case 'pollen-cloud': {
      const hit = foesInPatch(S, target.x, target.y);
      api.log('🌼 Pollen Cloud — ' + hit.length + ' pest(s) marked + rooted');
      for (const f of hit) { f.mark = Math.max(f.mark, 2); f.root = Math.max(f.root, 1); }
      break;
    }
    case 'mend': {
      const amt = 8 + (hasUpgrade(S, 'compost-tea') ? 3 : 0);
      foe.burn = 0; foe.root = 0;
      api.heal(foe, amt, 'Mend');
      break;
    }
    case 'bramble-snare': {
      const hit = foesInPatch(S, target.x, target.y);
      api.log('🪴 Bramble Snare grabs ' + hit.length + ' pest(s)');
      for (const f of hit) { f.root = Math.max(f.root, 1); api.hurt(f, 2, 'Bramble Snare'); }
      break;
    }
    case 'hose-blast':
      api.hurt(foe, 3, 'Hose Blast');
      if (foe.hp > 0) shove(S, api, hero, foe, 2);
      break;
    case 'sprinkler-surge': {
      const hit = foesNear(S, hero.x, hero.y, 2);
      api.log('⛲ Sprinkler Surge soaks ' + hit.length + ' pest(s) — EXPOSED');
      for (const f of hit) { f.exposed = Math.max(f.exposed, 1); shove(S, api, hero, f, 1); }
      break;
    }
    default:
      return false;
  }
  hero.cd[abId] = ab.cd;
  hero.acted = true;
  return true;
}

// Is this target legal for the armed ability right now?
export function abilityTargetOk(S, hero, abId, x, y) {
  const ab = ABILITIES[abId];
  const d = Math.abs(x - hero.x) + Math.abs(y - hero.y);
  if (ab.target === 'self') return x === hero.x && y === hero.y;
  if (d > ab.range) return false;
  const u = unitAt(S, x, y);
  if (ab.target === 'enemy') return !!u && u.side === 'foe';
  if (ab.target === 'ally') return !!u && u.side === 'hero';
  return true; // tile abilities may aim at any tile in range
}

export { dist };
