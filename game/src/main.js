// main.js — game state, turn flow, input, modes and the upgrade
// draft. Mechanics live in board/combat/abilities/enemy-ai; this file
// wires them to clicks and keys and decides when a garden is won.

import { HEROES, ABILITIES } from './data-heroes.js';
import { ENEMIES } from './data-enemies.js';
import { MISSIONS, BOSS_RUSH, skirmishWave } from './data-missions.js';
import { UPGRADES } from './data-upgrades.js';
import { TERRAIN, tileAt } from './terrain.js';
import { reachable, tilesInRange, unitAt, dist, key } from './board.js';
import { preview, missReason, hasUpgrade } from './combat.js';
import { applyAbility, abilityTargetOk } from './abilities.js';
import { activateFoe } from './enemy-ai.js';
import { renderAll } from './render.js';
import { applyShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const FAST = params.has('fast') || params.has('autotest');
const delay = ms => new Promise(r => setTimeout(r, FAST ? 25 : ms));

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextId = 1;
const S = {
  mode: params.get('mode') || 'campaign',
  missionIdx: Math.min(5, Math.max(0, +(params.get('mission') || 0))),
  wave: 1, bossIdx: 0, score: 0,
  mission: null, map: [], units: [], round: 1, phase: 'player',
  log: [], upgrades: [], gate: null, rng: mulberry(+(params.get('seed') || 20261214)),
  over: false,
};
const ui = { selectedId: null, armed: null, hover: null, preview: null,
  moveTiles: null, abilityTiles: null, attackIds: null, overlay: null,
  banner: '', canUndo: false, status: '' };
let undoSnap = null;

function log(msg) { S.log.push(msg); if (S.log.length > 40) S.log.shift(); }

function spawnHero(def, x, y) {
  const hpBonus = hasUpgrade(S, 'thick-straw') ? 5 : 0;
  return { id: nextId++, side: 'hero', kind: def.kind, name: def.name, title: def.title,
    blurb: def.blurb, abilities: def.abilities, x, y,
    hp: def.hp + hpBonus, maxHp: def.hp + hpBonus,
    move: def.move + (hasUpgrade(S, 'swift-boots') ? 1 : 0),
    range: def.range, dmg: def.dmg, speed: def.speed,
    color: def.color, dark: def.dark,
    moved: false, acted: false, shield: 0, mark: 0, root: 0, burn: 0, exposed: 0, cd: {} };
}
function spawnFoe(kind, x, y) {
  const def = ENEMIES[kind];
  const scale = S.mode === 'skirmish' ? Math.floor(S.wave / 3) : 0;
  const u = { id: nextId++, side: 'foe', kind, name: def.name, title: def.boss ? 'Boss pest' : 'Clockwork pest',
    x, y, hp: def.hp + scale * 2, maxHp: def.hp + scale * 2,
    move: def.move, range: def.range, dmg: def.dmg + (scale > 1 ? 1 : 0), speed: def.speed,
    color: def.color, dark: def.dark,
    moved: false, acted: false, shield: 0, mark: 0, root: 0, burn: 0, exposed: 0, cd: {} };
  S.units.push(u);
  return u;
}

function startMission(mission) {
  S.mission = mission;
  S.map = mission.map;
  S.units = [];
  S.round = 1; S.phase = 'player'; S.over = false;
  S.gate = mission.kind === 'gate'
    ? { x: 9, y: 0, hp: mission.gateHp, maxHp: mission.gateHp } : null;
  mission.heroes.forEach(([x, y], i) => S.units.push(spawnHero(HEROES[i], x, y)));
  mission.foes.forEach(([kind, x, y]) => spawnFoe(kind, x, y));
  S.log = ['🌻 ' + mission.name + ' — ' + mission.objective,
    '👆 Click a gardener: blue dots move, red rings attack, hover previews damage'];
  ui.selectedId = S.units[0].id;
  ui.armed = null; ui.overlay = null; ui.banner = ''; undoSnap = null;
  refresh();
}

function startMode(mode) {
  S.mode = mode; S.upgrades = []; S.score = 0; S.wave = 1; S.bossIdx = 0;
  if (mode === 'campaign') startMission(MISSIONS[S.missionIdx]);
  else if (mode === 'skirmish') startMission(skirmishWave(1, S.rng));
  else startMission(BOSS_RUSH[0]);
}

const heroesAlive = () => S.units.filter(u => u.side === 'hero' && u.hp > 0);
const foesAlive = () => S.units.filter(u => u.side === 'foe' && u.hp > 0);
const selected = () => S.units.find(u => u.id === ui.selectedId && u.side === 'hero' && u.hp > 0) || null;

function hurt(u, amount, label, opts = {}) {
  if (u.hp <= 0 || amount <= 0) return;
  let dmg = amount;
  if (u.kind === 'snail-tank' && !opts.ignoreArmor) dmg = Math.max(1, dmg - 2);
  if (u.shield > 0) {
    const eaten = Math.min(u.shield, dmg);
    u.shield -= eaten; dmg -= eaten;
    if (eaten) log('🛡 ' + u.name + "'s shield eats " + eaten + ' damage');
  }
  u.hp -= dmg;
  log((label ? label + ': ' : '') + u.name + ' takes ' + dmg + ' (HP ' + Math.max(0, u.hp) + '/' + u.maxHp + ')');
  if (u.hp <= 0) {
    log(u.side === 'foe' ? '💥 ' + u.name + ' breaks into cogs and cabbage leaves!' : '🥀 ' + u.name + ' is down!');
    if (u.side === 'foe') S.score += ENEMIES[u.kind].boss ? 100 : 10;
  }
}
function heal(u, amount, label) {
  const before = u.hp;
  u.hp = Math.min(u.maxHp, u.hp + amount);
  log('💚 ' + label + ': ' + u.name + ' heals ' + (u.hp - before) + ' (HP ' + u.hp + '/' + u.maxHp + ')');
  sfx.heal();
}

// One basic attack, player or pest, with preview-identical maths.
function strike(attacker, defender) {
  const pv = preview(S, attacker, defender, attacker.dmg);
  const roll = S.rng() * 100;
  if (roll > pv.hit) {
    log('💨 ' + attacker.name + ' ' + missReason(pv, defender) + ' [' + pv.hit + '% hit]');
    sfx.miss();
  } else {
    const crit = S.rng() * 100 < pv.crit;
    const dmg = crit ? Math.ceil(pv.dmg * 1.5) : pv.dmg;
    log('⚔ ' + attacker.name + ' hits ' + defender.name + (crit ? ' — CRITICAL!' : '') + ' [' + pv.hit + '% hit]');
    hurt(defender, dmg, '', { ignoreArmor: true });
    crit ? sfx.crit() : sfx.hit();
    if (defender.hp > 0 && attacker.kind === 'aphid-bot') { defender.burn = 2; log('🔥 Sap ignites — ' + defender.name + ' is BURNING'); }
    if (defender.hp > 0 && attacker.kind === 'tin-fox') { defender.root = Math.max(defender.root, 1); log('🛢 Oil slick — ' + defender.name + ' is ROOTED'); }
  }
  attacker.acted = true;
  if (defender.hp > 0 && pv.counter > 0 && dist(attacker, defender) <= defender.range) {
    log('↩ ' + defender.name + ' counters ' + attacker.name);
    hurt(attacker, pv.counter, 'Counter', {});
  }
  checkEnd();
}

function checkEnd() {
  if (S.over) return true;
  if (S.gate && S.gate.hp <= 0) return endGame(false, 'The Garden Gate splintered and the pests poured in. Root and shove them before they reach it.');
  if (!heroesAlive().length) return endGame(false, 'Every gardener is down. Mark, root and push — do not trade blows fairly with clockwork.');
  if (!foesAlive().length) {
    S.over = true;
    const standing = heroesAlive().length;
    const stars = standing >= 6 ? 3 : standing >= 4 ? 2 : 1;
    sfx.win();
    const last = (S.mode === 'campaign' && S.missionIdx >= 5) || (S.mode === 'bossrush' && S.bossIdx >= 1);
    if (last) {
      ui.overlay = { type: 'end', win: true,
        text: 'Campaign complete — ' + stars + '★, ' + standing + '/6 gardeners standing, score ' + S.score + '. The cabbages are safe. Try endless Skirmish or Boss Rush!' };
    } else {
      const pool = UPGRADES.filter(u => !S.upgrades.includes(u.id));
      const choices = [];
      const bag = (pool.length >= 3 ? pool : UPGRADES).slice();
      while (choices.length < 3 && bag.length) choices.push(bag.splice(Math.floor(S.rng() * bag.length), 1)[0]);
      ui.overlay = { type: 'draft', stars, choices };
      log('🌟 Garden saved — ' + '★'.repeat(stars) + ' Draft an upgrade!');
    }
    refresh();
    return true;
  }
  return false;
}
function endGame(win, text) {
  S.over = true;
  if (!win) sfx.lose();
  ui.overlay = { type: 'end', win, text };
  refresh();
  return true;
}

function refreshPreview() {
  const sel = selected();
  ui.preview = null;
  if (!sel) return;
  let target = ui.hover ? unitAt(S, ui.hover.x, ui.hover.y) : null;
  if (!target || target.side !== 'foe') {
    const foes = foesAlive().sort((a, b) => dist(sel, a) - dist(sel, b));
    target = foes.find(f => dist(sel, f) <= sel.range) || foes[0] || null;
  }
  if (target) ui.preview = { attacker: sel, defender: target, p: preview(S, sel, target, sel.dmg) };
}

function refresh() {
  const sel = selected();
  ui.moveTiles = null; ui.abilityTiles = null; ui.attackIds = null;
  if (sel && S.phase === 'player' && !ui.overlay) {
    if (!sel.moved && !ui.armed) ui.moveTiles = reachable(S, sel);
    if (!sel.acted) ui.attackIds = new Set(foesAlive().filter(f => dist(sel, f) <= sel.range).map(f => f.id));
    if (ui.armed) {
      const ab = ABILITIES[ui.armed];
      ui.abilityTiles = new Set(tilesInRange(sel.x, sel.y, ab.range).map(([x, y]) => key(x, y)));
    }
  }
  ui.canUndo = !!(undoSnap && sel && undoSnap.id === sel.id && !sel.acted);
  refreshPreview();
  renderAll(S, ui, handlers);
}

function selectHero(id) {
  const u = S.units.find(v => v.id === id);
  if (!u || u.hp <= 0) return;
  ui.selectedId = id; ui.armed = null;
  sfx.select();
  refresh();
}

function onCell(x, y) {
  if (S.phase !== 'player' || ui.overlay || S.over) return;
  const sel = selected();
  const u = unitAt(S, x, y);
  if (ui.armed && sel) {
    if (abilityTargetOk(S, sel, ui.armed, x, y)) {
      const abId = ui.armed; ui.armed = null;
      applyAbility(S, sel, abId, { unit: u, x, y }, { log, hurt, heal });
      sfx.ability();
      undoSnap = null;
      if (!checkEnd()) refresh();
      return;
    }
    log('✋ ' + ABILITIES[ui.armed].name + ' cannot target there — purple tiles are in range');
    refresh();
    return;
  }
  if (u && u.side === 'hero') { selectHero(u.id); return; }
  if (!sel) return;
  if (u && u.side === 'foe' && !sel.acted && dist(sel, u) <= sel.range) {
    strike(sel, u);
    undoSnap = null;
    if (!S.over) refresh();
    return;
  }
  if (!sel.moved && ui.moveTiles && ui.moveTiles.has(key(x, y))) {
    undoSnap = { id: sel.id, x: sel.x, y: sel.y };
    sel.x = x; sel.y = y; sel.moved = true;
    sfx.move();
    const t = TERRAIN[tileAt(S.map, x, y)];
    log('👢 ' + sel.name + ' moves to ' + t.name + (t.cover ? ' (cover −25% to be hit)' : t.high ? ' (high ground +10% hit)' : ''));
    if (t.hazard) hurt(sel, t.hazard, 'Compost heap', { ignoreArmor: true });
    if (!checkEnd()) refresh();
    return;
  }
  ui.hover = { x, y };
  refresh();
}

async function endTurn() {
  if (S.phase !== 'player' || ui.overlay || S.over) return;
  ui.armed = null; undoSnap = null;
  S.phase = 'foe';
  ui.banner = '🐛 PEST TURN — clockwork pests advance';
  log('🐛 Pest turn, round ' + S.round);
  refresh();
  await delay(650);
  const order = foesAlive().sort((a, b) => b.speed - a.speed);
  for (const foe of order) {
    if (foe.hp <= 0 || S.over) continue;
    if (foe.burn > 0) { hurt(foe, 2, '🔥 Burning', { ignoreArmor: true }); foe.burn--; }
    if (foe.hp > 0) {
      activateFoe(S, foe, { log, hurt, strike, spawnFoe });
      const t = TERRAIN[tileAt(S.map, foe.x, foe.y)];
      if (t.hazard && foe.kind !== 'wasp-drone' && foe.hp > 0) hurt(foe, t.hazard, 'Compost heap', { ignoreArmor: true });
      if (tileAt(S.map, foe.x, foe.y) === 'S' && foe.hp > 0) hurt(foe, 2, 'Sprinkler short-circuit', { ignoreArmor: true });
    }
    if (foe.root > 0) foe.root--;
    refresh();
    if (checkEnd()) return;
    await delay(420);
  }
  // New player round: reset, tick cooldowns/status, sprinklers heal.
  S.round++;
  S.phase = 'player';
  ui.banner = '';
  for (const u of S.units) {
    u.moved = false; u.acted = false; u.summonedThisRound = false;
    for (const k in u.cd) if (u.cd[k] > 0) u.cd[k]--;
    if (u.mark > 0) u.mark--;
    if (u.exposed > 0) u.exposed--;
  }
  for (const h of heroesAlive()) {
    if (h.burn > 0) { hurt(h, 2, '🔥 Burning', { ignoreArmor: true }); h.burn--; }
    if (h.root > 0) h.root--;
    if (tileAt(S.map, h.x, h.y) === 'S' && h.hp > 0) heal(h, 2 + (hasUpgrade(S, 'compost-tea') ? 3 : 0), 'Sprinkler');
  }
  log('🌻 Your turn, round ' + S.round + ' — ' + foesAlive().length + ' pest(s) remain');
  const next = heroesAlive().find(h => !h.acted);
  if (next) ui.selectedId = next.id;
  if (!checkEnd()) refresh();
}

const handlers = {
  onCell,
  onHover(x, y) {
    if (ui.hover && ui.hover.x === x && ui.hover.y === y) return;
    ui.hover = { x, y };
    refreshPreview();
    renderAll(S, ui, handlers);
  },
  onSelectHero: selectHero,
  onAbility(abId) {
    const sel = selected();
    if (!sel || sel.acted || (sel.cd[abId] || 0) > 0) return;
    const ab = ABILITIES[abId];
    if (ab.target === 'self') {
      applyAbility(S, sel, abId, { unit: sel, x: sel.x, y: sel.y }, { log, hurt, heal });
      sfx.ability(); undoSnap = null;
      if (!checkEnd()) refresh();
      return;
    }
    ui.armed = ui.armed === abId ? null : abId;
    if (ui.armed) log('✨ ' + ab.name + ' armed — click a purple tile' + (ab.target === 'tile' ? '' : ' with a valid target'));
    refresh();
  },
  onWait() {
    const sel = selected();
    if (sel) { sel.acted = true; sel.moved = true; log('⏳ ' + sel.name + ' waits among the cabbages'); }
    ui.armed = null;
    const next = heroesAlive().find(h => !h.acted || !h.moved);
    if (next) ui.selectedId = next.id;
    refresh();
  },
  onUndo() {
    const sel = selected();
    if (sel && undoSnap && undoSnap.id === sel.id && !sel.acted) {
      sel.x = undoSnap.x; sel.y = undoSnap.y; sel.moved = false;
      undoSnap = null;
      log('↩ ' + sel.name + ' steps back — move undone');
      refresh();
    }
  },
  onEndTurn: endTurn,
  onMode: mode => startMode(mode),
  onMission(i) { S.missionIdx = i; startMode('campaign'); },
  onHelp() { ui.overlay = { type: 'help' }; refresh(); },
  onMute() { setMuted(!isMuted()); refresh(); },
  onCloseOverlay() { ui.overlay = null; refresh(); },
  onDraft(id) {
    S.upgrades.push(id);
    const up = UPGRADES.find(u => u.id === id);
    log('🧺 Drafted ' + up.icon + ' ' + up.name + ' — ' + up.desc);
    ui.overlay = null;
    if (S.mode === 'campaign') { S.missionIdx++; startMission(MISSIONS[S.missionIdx]); }
    else if (S.mode === 'skirmish') { S.wave++; S.score += 50; startMission(skirmishWave(S.wave, S.rng)); }
    else { S.bossIdx++; startMission(BOSS_RUSH[S.bossIdx]); }
    // startMission resets the log; keep the draft visible in the new garden.
    S.log.push('🧺 Carrying upgrade: ' + up.icon + ' ' + up.name);
    refresh();
  },
  onNext() {
    ui.overlay = null;
    if (S.mode === 'campaign' && S.missionIdx >= 5 && heroesAlive().length) { S.missionIdx = 0; startMode('campaign'); }
    else startMode(S.mode);
  },
};

document.addEventListener('keydown', e => {
  if (e.key >= '1' && e.key <= '6') {
    const h = S.units.filter(u => u.side === 'hero')[+e.key - 1];
    if (h) selectHero(h.id);
  } else if (e.key === 'e' || e.key === 'E') endTurn();
  else if (e.key === ' ') { e.preventDefault(); handlers.onWait(); }
  else if (e.key === 'u' || e.key === 'U') handlers.onUndo();
  else if (e.key === 'Escape') { ui.armed = null; ui.overlay = null; refresh(); }
  else if (e.key === 'h' || e.key === 'H') handlers.onHelp();
  else if (e.key === 'm' || e.key === 'M') handlers.onMute();
});

// Scale the fixed 1280×800 stage down on smaller windows.
function fit() {
  const s = Math.min(1, innerWidth / 1280, innerHeight / 800);
  document.getElementById('stage').style.transform = s < 1 ? 'scale(' + s + ')' : '';
}
addEventListener('resize', fit);

// Boot: mode/mission from URL, then optional screenshot state.
startMode(S.mode === 'campaign' ? 'campaign' : S.mode);
if (params.get('shot')) {
  const shot = params.get('shot');
  if (shot === 'draft') { S.missionIdx = 1; startMission(MISSIONS[1]); }
  if (shot === 'boss') { S.missionIdx = 5; startMission(MISSIONS[5]); }
  if (shot === 'terrain') { S.missionIdx = 3; startMission(MISSIONS[3]); }
  applyShot(S, ui, shot, { spawnFoe, refreshPreview });
  refresh();
}
fit();
window.__game = { S, ui, handlers };

// ?autotest=1 — DOM-click self-test: select, move, undo, arm ability,
// end turn (pests move), help, mode switch. Result in #status.
if (params.has('autotest')) {
  (async () => {
    const clickCell = (x, y) => document.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`).click();
    const steps = [];
    try {
      const bram = S.units.find(u => u.name === 'Bram');
      clickCell(bram.x, bram.y); steps.push('select');
      const dest = [...reachable(S, bram).keys()][0].split(',').map(Number);
      clickCell(dest[0], dest[1]); steps.push('move:' + (bram.moved ? 'ok' : 'FAIL'));
      document.getElementById('btn-undo').click(); steps.push('undo:' + (!bram.moved ? 'ok' : 'FAIL'));
      document.querySelector('[data-ab="haymaker"]').click();
      steps.push('arm:' + (ui.armed === 'haymaker' ? 'ok' : 'FAIL'));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      const foeBefore = foesAlive().map(f => f.x + ',' + f.y).join('|');
      document.getElementById('btn-end').click();
      for (let i = 0; i < 200 && S.phase !== 'player'; i++) await delay(50);
      steps.push('enemy-phase:' + (S.phase === 'player' && S.round === 2 ? 'ok' : 'FAIL'));
      steps.push('foes-moved:' + (foesAlive().map(f => f.x + ',' + f.y).join('|') !== foeBefore ? 'ok' : 'same'));
      document.getElementById('btn-help').click();
      steps.push('help:' + (ui.overlay && ui.overlay.type === 'help' ? 'ok' : 'FAIL'));
      document.getElementById('ov-close').click();
      document.querySelector('[data-mode="skirmish"]').click();
      steps.push('skirmish:' + (S.mode === 'skirmish' && foesAlive().length >= 4 ? 'ok' : 'FAIL'));
      ui.status = 'AUTOTEST ' + (steps.some(s => s.includes('FAIL')) ? 'FAIL ' : 'OK ') + steps.join(' ');
    } catch (err) {
      ui.status = 'AUTOTEST ERROR ' + err.message + ' after ' + steps.join(' ');
    }
    refresh();
  })();
}
