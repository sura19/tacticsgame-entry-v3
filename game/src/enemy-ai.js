// enemy-ai.js — clockwork pests play by the same rules as gardeners:
// same flood-fill movement, same hit maths, same terrain. Each kind
// scores tiles differently, so crows hunt, spitters keep range, the
// fox leaps, and the magpie summons its flock.

import { reachable, unitAt, dist, pushUnit } from './board.js';
import { tileAt } from './terrain.js';

function weakest(heroes) {
  return heroes.slice().sort((a, b) => a.hp - b.hp)[0];
}

// Pick a destination tile for one pest. Returns [x, y] (may be current).
function chooseTile(S, foe, heroes) {
  const options = [[foe.x, foe.y], ...[...reachable(S, foe).keys()].map(k => k.split(',').map(Number))];
  const target = weakest(heroes);
  let best = [foe.x, foe.y], bestScore = -1e9;
  for (const [x, y] of options) {
    let score = -Math.random() * 0.01; // stable-ish tie break via rng below
    score = 0;
    const probe = { x, y };
    const dTarget = dist(probe, target);
    const inRange = heroes.some(h => dist(probe, h) <= foe.range);
    if (inRange) score += 50;
    if (foe.range >= 3) { // spitters and magpie keep their distance
      score += dTarget >= 2 && dTarget <= 3 ? 20 : -Math.abs(dTarget - 3) * 6;
    } else {
      score -= dTarget * 7;
    }
    const t = tileAt(S.map, x, y);
    if (t === 'F') score += 8;            // pests use cover too
    if (t === 'C') score -= 30;           // even clockwork avoids compost
    if (t === 'W') score -= 10;
    if (S.gate) {                          // gate mission: batter the gate
      const dGate = Math.abs(x - S.gate.x) + Math.abs(y - S.gate.y);
      score += dGate <= 1 ? 60 : -dGate * 5;
    }
    if (score > bestScore) { bestScore = score; best = [x, y]; }
  }
  return best;
}

// One pest's whole activation. api: {log, strike, hurt, spawnFoe, rng}
export function activateFoe(S, foe, api) {
  const heroes = S.units.filter(u => u.side === 'hero' && u.hp > 0);
  if (!heroes.length || foe.hp <= 0) return;

  // Boss signature: the Grand Magpie calls its flock.
  if (foe.kind === 'grand-magpie' && S.round % 3 === 0 && !foe.summonedThisRound) {
    foe.summonedThisRound = true;
    let spawned = 0;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]) {
      const x = foe.x + dx, y = foe.y + dy;
      if (x < 0 || x > 9 || y < 0 || y > 6 || unitAt(S, x, y)) continue;
      api.spawnFoe('tin-crow', x, y);
      if (++spawned >= 2) break;
    }
    if (spawned) api.log('🪶 Grand Magpie caws — ' + spawned + ' Tin Crows swoop in!');
  }

  // Boss signature: the Tin Fox leaps straight at the weakest gardener.
  if (foe.kind === 'tin-fox' && foe.root <= 0) {
    const prey = weakest(heroes);
    const spots = [[1,0],[-1,0],[0,1],[0,-1]]
      .map(([dx, dy]) => [prey.x + dx, prey.y + dy])
      .filter(([x, y]) => x >= 0 && x < 10 && y >= 0 && y < 7 && !unitAt(S, x, y)
        && tileAt(S.map, x, y) !== 'H' && tileAt(S.map, x, y) !== 'G');
    if (spots.length && dist(foe, prey) > 1) {
      foe.x = spots[0][0]; foe.y = spots[0][1];
      api.log('🦊 The Tin Fox leaps beside ' + prey.name + '!');
    }
  } else if (foe.root > 0) {
    api.log('🪴 ' + foe.name + ' is rooted and cannot move');
  } else {
    const [x, y] = chooseTile(S, foe, heroes);
    foe.x = x; foe.y = y;
  }

  // Gate battering beats attacking a gardener.
  if (S.gate && Math.abs(foe.x - S.gate.x) + Math.abs(foe.y - S.gate.y) <= 1) {
    S.gate.hp -= foe.dmg;
    api.log('🚪 ' + foe.name + ' batters the Garden Gate for ' + foe.dmg + ' (gate ' + Math.max(0, S.gate.hp) + ' HP)');
    foe.acted = true;
    return;
  }

  const inRange = heroes.filter(h => dist(foe, h) <= foe.range);
  if (inRange.length) {
    const prey = weakest(inRange);
    api.strike(foe, prey);
    // Traits that ride on a hit are applied by strike(); hedgehog push here.
    if (foe.kind === 'hedgehog' && prey.hp > 0) {
      const r = pushUnit(S, prey, foe.x, foe.y, 1);
      if (r.moved) api.log('🦔 ' + prey.name + ' is rolled back ' + r.moved + ' tile');
      if (r.bonus) api.hurt(prey, r.bonus, r.why, { ignoreArmor: true });
    }
  } else {
    api.log('· ' + foe.name + ' advances through the beds');
  }
  foe.acted = true;
}
