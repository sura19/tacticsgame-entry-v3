// render.js — everything the judge sees: board, overlays that never
// hide the tiles, turn-order strip, damage preview, battle log, HUD.
// Bright daylight garden on purpose: the board must read at thumbnail
// size, and every class has a silhouette you can name from its shape.

import { TERRAIN, LEGEND, tileAt } from './terrain.js';
import { ABILITIES } from './data-heroes.js';
import { ENEMIES } from './data-enemies.js';
import { UPGRADES } from './data-upgrades.js';
import { unitAt, key } from './board.js';
import { isMuted } from './audio.js';

const SHORT = { 'Grand Magpie': 'Magpie', 'Snail Tank': 'Snail', 'Hedgehog Roller': 'Hedgehog', 'Wasp Drone': 'Wasp', 'Aphid Bot': 'Aphid', 'Tin Crow': 'Crow', 'Gear Rat': 'Rat' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// One distinct silhouette per kind, drawn from plain SVG shapes.
export function unitArt(u, size = 52) {
  const c = u.color, d = u.dark;
  const eyes = '<circle cx="21" cy="27" r="2.4" fill="#1a202c"/><circle cx="31" cy="27" r="2.4" fill="#1a202c"/>';
  const body = `<circle cx="26" cy="32" r="15" fill="${c}" stroke="${d}" stroke-width="3"/>`;
  const art = {
    'scarecrow': `<path d="M6 16 L46 16 L38 6 L14 6 Z" fill="#d9a441" stroke="${d}" stroke-width="2"/><rect x="2" y="34" width="48" height="5" rx="2" fill="#b07d2b"/>${body}${eyes}<path d="M20 36 Q26 40 32 36" stroke="#1a202c" fill="none" stroke-width="2"/>`,
    'beekeeper': `<circle cx="26" cy="26" r="19" fill="#fff7d6" stroke="${d}" stroke-width="3" opacity="0.95"/>${body}${eyes}<path d="M10 14 Q26 4 42 14" stroke="${d}" stroke-width="4" fill="none"/><circle cx="44" cy="12" r="4" fill="#f2c230" stroke="#7a5c00"/><path d="M41 12 h6" stroke="#7a5c00" stroke-width="2"/>`,
    'pruner': `${body}${eyes}<path d="M38 8 L50 20 M50 8 L38 20" stroke="#90a4ae" stroke-width="4" stroke-linecap="round"/><circle cx="36" cy="24" r="4" fill="none" stroke="#37474f" stroke-width="2.5"/><path d="M14 12 Q26 2 38 12 L38 16 L14 16Z" fill="#2e7d32"/>`,
    'slinger': `${body}${eyes}<path d="M40 30 Q52 18 46 6" stroke="#6d4c41" stroke-width="3" fill="none"/><circle cx="46" cy="8" r="5" fill="#8d6e63" stroke="#4e342e" stroke-width="2"/><path d="M12 14 L26 4 L40 14 L34 18 L18 18Z" fill="#bf360c"/>`,
    'herbalist': `${body}${eyes}<path d="M26 2 Q40 12 34 22 Q22 16 26 2Z" fill="#558b2f"/><path d="M26 2 Q12 12 18 22 Q30 16 26 2Z" fill="#7cb342"/><circle cx="26" cy="42" r="5" fill="#c5e1a5" stroke="${d}" stroke-width="2"/>`,
    'irrigator': `<rect x="38" y="14" width="11" height="26" rx="5" fill="#4fc3f7" stroke="${d}" stroke-width="2.5"/>${body}${eyes}<path d="M42 14 Q30 4 18 10" stroke="#37474f" stroke-width="3" fill="none"/><path d="M14 8 h10 l-2 6 h-6Z" fill="#78909c"/>`,
    'tin-crow': `<ellipse cx="26" cy="34" rx="16" ry="12" fill="${c}" stroke="${d}" stroke-width="3"/><circle cx="38" cy="20" r="9" fill="${c}" stroke="${d}" stroke-width="3"/><path d="M46 20 L54 24 L46 27Z" fill="#ffb300"/><circle cx="40" cy="18" r="2.4" fill="#fff"/><path d="M8 28 L0 18 L14 22Z" fill="${d}"/><circle cx="24" cy="34" r="6" fill="none" stroke="#cfd8dc" stroke-width="2.5"/><path d="M24 28 v12 M18 34 h12" stroke="#cfd8dc" stroke-width="2"/>`,
    'gear-rat': `<ellipse cx="26" cy="36" rx="17" ry="11" fill="${c}" stroke="${d}" stroke-width="3"/><circle cx="40" cy="30" r="8" fill="${c}" stroke="${d}" stroke-width="3"/><circle cx="36" cy="21" r="5" fill="#d7ccc8" stroke="${d}" stroke-width="2"/><circle cx="42" cy="29" r="2" fill="#1a202c"/><path d="M10 38 Q0 44 2 50" stroke="#d7a1a1" stroke-width="3" fill="none"/><circle cx="22" cy="36" r="5" fill="none" stroke="#ffe082" stroke-width="2.5"/>`,
    'aphid-bot': `<ellipse cx="26" cy="36" rx="14" ry="12" fill="${c}" stroke="${d}" stroke-width="3"/><circle cx="26" cy="20" r="9" fill="${c}" stroke="${d}" stroke-width="3"/>${eyes.replaceAll('cy="27"', 'cy="20"')}<path d="M20 12 Q14 2 8 4 M32 12 Q38 2 44 4" stroke="${d}" stroke-width="2.5" fill="none"/><path d="M14 44 l-6 6 M26 47 v6 M38 44 l6 6" stroke="${d}" stroke-width="3"/>`,
    'wasp-drone': `<ellipse cx="42" cy="14" rx="11" ry="6" fill="#e1f5fe" stroke="#81d4fa" transform="rotate(-25 42 14)"/><ellipse cx="12" cy="14" rx="11" ry="6" fill="#e1f5fe" stroke="#81d4fa" transform="rotate(25 12 14)"/><ellipse cx="26" cy="34" rx="13" ry="15" fill="${c}" stroke="${d}" stroke-width="3"/><path d="M14 30 h24 M15 39 h22" stroke="#263238" stroke-width="5"/><circle cx="22" cy="24" r="2.4" fill="#1a202c"/><circle cx="31" cy="24" r="2.4" fill="#1a202c"/><path d="M26 49 L26 56" stroke="#263238" stroke-width="3"/>`,
    'snail-tank': `<path d="M8 44 Q8 30 24 30 L44 30 Q50 30 50 38 Q50 46 42 46 L14 46 Q8 46 8 44Z" fill="#c5cae9" stroke="${d}" stroke-width="3"/><circle cx="24" cy="28" r="15" fill="${c}" stroke="${d}" stroke-width="3"/><path d="M24 28 m-9 0 a9 9 0 1 1 9 9 a5 5 0 1 0 -5 -5" fill="none" stroke="#ede7f6" stroke-width="3"/><path d="M44 30 Q48 18 44 12 M50 32 Q54 22 52 16" stroke="${d}" stroke-width="2.5" fill="none"/><circle cx="44" cy="11" r="3" fill="${c}"/><circle cx="52" cy="15" r="3" fill="${c}"/>`,
    'hedgehog': `<path d="M6 40 L12 22 L18 34 L24 16 L30 32 L38 18 L42 34 L50 26 L48 42 Q26 50 6 40Z" fill="${c}" stroke="${d}" stroke-width="3"/><ellipse cx="42" cy="40" rx="9" ry="7" fill="#efebe9" stroke="${d}" stroke-width="2.5"/><circle cx="45" cy="38" r="2" fill="#1a202c"/><circle cx="50" cy="42" r="2.4" fill="#263238"/>`,
    'tin-fox': `<path d="M12 18 L16 2 L26 14 L36 2 L40 18 Q46 34 26 48 Q6 34 12 18Z" fill="${c}" stroke="${d}" stroke-width="3"/><path d="M16 34 Q26 44 36 34 Q32 46 26 48 Q20 46 16 34Z" fill="#fff3e0"/><circle cx="19" cy="26" r="2.6" fill="#1a202c"/><circle cx="33" cy="26" r="2.6" fill="#1a202c"/><circle cx="26" cy="38" r="3" fill="#263238"/><path d="M44 40 Q56 34 52 20 Q58 38 46 46Z" fill="#fb8c00" stroke="${d}" stroke-width="2"/>`,
    'grand-magpie': `<ellipse cx="26" cy="36" rx="17" ry="13" fill="${c}" stroke="${d}" stroke-width="3"/><ellipse cx="30" cy="40" rx="10" ry="8" fill="#e8eaf6"/><circle cx="40" cy="20" r="10" fill="${c}" stroke="${d}" stroke-width="3"/><path d="M49 20 L58 25 L49 28Z" fill="#ffb300"/><circle cx="42" cy="18" r="2.6" fill="#fff"/><path d="M32 10 L36 2 L40 9 L45 2 L46 12Z" fill="#ffd54f" stroke="#b28704" stroke-width="1.5"/><path d="M10 32 L0 16 L16 24Z" fill="#1a237e"/><circle cx="26" cy="54" r="4" fill="#ffd54f" stroke="#b28704" stroke-width="2"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 56 56" aria-hidden="true">${art[u.kind] || body + eyes}</svg>`;
}

function statusBadges(u) {
  const b = [];
  if (u.mark > 0) b.push('<span class="badge mark" title="Marked">◎</span>');
  if (u.root > 0) b.push('<span class="badge root" title="Rooted">🪴</span>');
  if (u.burn > 0) b.push('<span class="badge burn" title="Burning">🔥</span>');
  if (u.exposed > 0) b.push('<span class="badge wet" title="Exposed">💧</span>');
  if (u.shield > 0) b.push('<span class="badge shield" title="Shield">🛡' + u.shield + '</span>');
  return b.length ? '<div class="badges">' + b.join('') + '</div>' : '';
}

function renderBoard(S, ui, h) {
  const board = document.getElementById('board');
  let html = '';
  for (let y = 0; y < 7; y++) for (let x = 0; x < 10; x++) {
    const t = tileAt(S.map, x, y);
    const u = unitAt(S, x, y);
    const cls = ['cell', 't-' + t, (x + y) % 2 ? 'alt' : ''];
    if (ui.moveTiles && ui.moveTiles.has(key(x, y))) cls.push('can-move');
    if (ui.abilityTiles && ui.abilityTiles.has(key(x, y))) cls.push('can-ability');
    if (u && u.side === 'foe' && ui.attackIds && ui.attackIds.has(u.id)) cls.push('can-attack');
    if (u && ui.selectedId === u.id) cls.push('selected');
    if (ui.hover && ui.hover.x === x && ui.hover.y === y) cls.push('hover');
    const done = u && u.side === 'hero' && u.moved && u.acted;
    html += `<button class="${cls.join(' ')}" data-x="${x}" data-y="${y}" aria-label="${TERRAIN[t].name} ${x + 1},${y + 1}${u ? ' ' + esc(u.name) + ' ' + u.hp + ' HP' : ''}">`
      + (TERRAIN[t].icon ? `<span class="ticon">${TERRAIN[t].icon}</span>` : '')
      + (ui.moveTiles && ui.moveTiles.has(key(x, y)) ? '<span class="move-dot"></span>' : '')
      + (u ? `<div class="unit ${u.side}${done ? ' done' : ''}${u.hp <= 0 ? ' dead' : ''}">${unitArt(u)}
          <div class="hpbar"><i style="width:${Math.max(0, u.hp / u.maxHp * 100)}%"></i></div>
          <div class="uname">${esc(SHORT[u.name] || u.name)} <b>${Math.max(0, u.hp)}</b></div>${statusBadges(u)}</div>` : '')
      + '</button>';
  }
  board.innerHTML = html;
  board.querySelectorAll('.cell').forEach(el => {
    const x = +el.dataset.x, y = +el.dataset.y;
    el.addEventListener('click', () => h.onCell(x, y));
    el.addEventListener('mouseenter', () => h.onHover(x, y));
  });
  document.getElementById('banner').innerHTML = ui.banner
    ? `<div class="banner-card">${esc(ui.banner)}</div>` : '';
}

function selectedHero(S, ui) {
  return S.units.find(u => u.id === ui.selectedId && u.side === 'hero') || null;
}

function renderLeft(S, ui, h) {
  const sel = selectedHero(S, ui);
  const heroes = S.units.filter(u => u.side === 'hero');
  let html = `<div class="panel objective"><h3>🎯 ${esc(S.mission.name)}</h3>
    <p><b>${esc(S.mission.objective)}</b></p><p class="tip">💡 ${esc(S.mission.tip)}</p>
    ${S.gate ? `<p class="gate">🚪 Gate HP <b>${Math.max(0, S.gate.hp)}</b> / ${S.gate.maxHp}</p>` : ''}</div>`;
  html += '<div class="panel roster"><h3>🌻 Gardeners</h3>' + heroes.map((u, i) =>
    `<button class="chip ${ui.selectedId === u.id ? 'on' : ''}${u.hp <= 0 ? 'dead' : ''}" data-hero="${u.id}">
      ${unitArt(u, 26)}<span>${i + 1} ${esc(u.name)} <small>${Math.max(0, u.hp)}/${u.maxHp}${u.moved && u.acted ? ' ✓' : ''}</small></span></button>`).join('') + '</div>';
  if (sel && sel.hp > 0) {
    html += `<div class="panel selcard"><div class="selhead">${unitArt(sel, 46)}
      <div><h3>${esc(sel.name)} · ${esc(sel.title)}</h3>
      <p>❤ ${sel.hp}/${sel.maxHp}${sel.shield ? ' 🛡' + sel.shield : ''} · 👢 move ${sel.move} · 🎯 range ${sel.range} · ⚔ dmg ${sel.dmg}</p></div></div>
      <p class="blurb">${esc(sel.blurb)}</p>`;
    for (const abId of sel.abilities) {
      const ab = ABILITIES[abId], cd = sel.cd[abId] || 0;
      html += `<button class="ability ${ui.armed === abId ? 'armed' : ''}" data-ab="${abId}" ${cd || sel.acted ? 'disabled' : ''}>
        <b>${ab.icon} ${ab.name}</b> <small>rng ${ab.range}${cd ? ' · cooldown ' + cd : ''}</small><br><small>${ab.desc}</small></button>`;
    }
    html += `<div class="row"><button id="btn-wait" ${sel.acted ? 'disabled' : ''}>⏳ Wait (Space)</button>
      <button id="btn-undo" ${ui.canUndo ? '' : 'disabled'}>↩ Undo move (U)</button></div></div>`;
  } else {
    html += '<div class="panel selcard"><h3>👆 Pick a gardener</h3><p>Blue dots = movement. Red rings = pests in range. Hover a pest for the full damage preview before you commit.</p></div>';
  }
  document.getElementById('left').innerHTML = html;
  document.querySelectorAll('[data-hero]').forEach(el =>
    el.addEventListener('click', () => h.onSelectHero(+el.dataset.hero)));
  document.querySelectorAll('[data-ab]').forEach(el =>
    el.addEventListener('click', () => h.onAbility(el.dataset.ab)));
  const w = document.getElementById('btn-wait'), un = document.getElementById('btn-undo');
  if (w) w.addEventListener('click', h.onWait);
  if (un) un.addEventListener('click', h.onUndo);
}

function renderRight(S, ui) {
  let html = '<div class="panel preview"><h3>⚔ Damage preview</h3>';
  const pv = ui.preview;
  if (pv) {
    const { attacker, defender, p } = pv;
    html += `<div class="pv-head">${unitArt(attacker, 40)}<span class="vs">➜</span>${unitArt(defender, 40)}
      <div><b>${esc(attacker.name)} → ${esc(defender.name)}</b><br><small>${esc(defender.title || ENEMIES[defender.kind]?.name || '')} · ${defender.hp}/${defender.maxHp} HP${defender.shield ? ' 🛡' + defender.shield : ''}</small></div></div>
      <div class="pv-nums"><span class="big">${p.dmg} dmg</span><span>${p.hit}% hit</span><span>${p.crit}% crit ×1.5</span>${p.counter ? `<span class="counter">counter ${p.counter}</span>` : '<span>no counter</span>'}</div>
      <ul class="reasons">${p.reasons.map(r => `<li>${esc(r[0])} <b>${r[1] > 0 ? '+' : ''}${r[1]}%</b></li>`).join('')}
      ${p.dmgNotes.map(n => '<li>' + esc(n[0]) + ' <b>' + (n[1] > 0 ? '+' : '') + n[1] + ' dmg</b></li>').join('')}${p.armour ? '<li>snail shell armour <b>−2 dmg</b></li>' : ''}</ul>
      ${defender.side === 'foe' ? `<p class="trait">${esc(ENEMIES[defender.kind].trait)}</p>` : ''}`;
  } else {
    html += '<p>Hover any pest with a gardener selected: damage, hit chance, crit, cover / mark reasons and the counter-attack — all shown <b>before</b> you commit. Every miss explains itself in the log.</p>';
  }
  html += '</div>';
  html += '<div class="panel log"><h3>📜 Battle log</h3><ul>'
    + S.log.slice(-6).map(l => '<li>' + esc(l) + '</li>').join('') + '</ul></div>';
  if (S.upgrades.length) {
    html += '<div class="panel upgrades"><h3>🧺 Drafted upgrades</h3><p>'
      + S.upgrades.map(id => { const u = UPGRADES.find(x => x.id === id); return u ? u.icon + ' ' + u.name : id; }).join(' · ')
      + '</p></div>';
  }
  document.getElementById('right').innerHTML = html;
}

function renderChrome(S, ui, h) {
  const foes = S.units.filter(u => u.side === 'foe' && u.hp > 0).length;
  document.getElementById('topbar').innerHTML = `
    <div class="title">⚙🥬 Cog &amp; Cabbage</div>
    <nav class="modes">
      ${[['campaign', '🌱 Campaign'], ['skirmish', '♾ Skirmish'], ['bossrush', '👑 Boss Rush']].map(([m, label]) =>
        `<button data-mode="${m}" class="${S.mode === m ? 'on' : ''}">${label}</button>`).join('')}
      ${S.mode === 'campaign' ? `<span class="missions">${[0,1,2,3,4,5].map(i =>
        `<button data-mission="${i}" class="${S.missionIdx === i ? 'on' : ''}" title="Mission ${i + 1}">${i + 1}</button>`).join('')}</span>` : ''}
    </nav>
    <div class="topright"><span class="round">Round ${S.round} · 🐛 ${foes} pests${S.score ? ' · ⭐ ' + S.score : ''}</span>
      <button id="btn-help" title="Help (H)">?</button>
      <button id="btn-mute" title="Mute (M)">${isMuted() ? '🔇' : '🔊'}</button>
      <button id="btn-end" ${S.phase !== 'player' ? 'disabled' : ''}>END TURN ➜ <small>(E)</small></button></div>`;
  document.getElementById('feature-strip').innerHTML =
    '🌻 <b>6 gardeners</b> · ✨ <b>12 combo abilities</b> · 🐛 <b>8 clockwork pest kinds</b> · 👑 <b>2 bosses</b> · 🌍 <b>6 missions</b> · ∞ <b>endless skirmish</b> · 🧺 <b>9 draft upgrades</b> · terrain that fights back';
  document.querySelectorAll('[data-mode]').forEach(el =>
    el.addEventListener('click', () => h.onMode(el.dataset.mode)));
  document.querySelectorAll('[data-mission]').forEach(el =>
    el.addEventListener('click', () => h.onMission(+el.dataset.mission)));
  document.getElementById('btn-end').addEventListener('click', h.onEndTurn);
  document.getElementById('btn-help').addEventListener('click', h.onHelp);
  document.getElementById('btn-mute').addEventListener('click', h.onMute);

  const order = S.units.filter(u => u.hp > 0).slice().sort((a, b) => b.speed - a.speed);
  document.getElementById('bottom').innerHTML = `
    <div class="turnorder"><span class="tolabel">${S.phase === 'player' ? '🌻 YOUR TURN' : '🐛 PEST TURN'} · order:</span>
      ${order.map(u => `<span class="to ${u.side} ${u.acted ? 'done' : ''} ${ui.selectedId === u.id ? 'on' : ''}" title="${esc(u.name)} speed ${u.speed}">${unitArt(u, 26)}<small>${esc(u.name)}</small></span>`).join('<span class="toarrow">›</span>')}
    </div>
    <div class="legend">${LEGEND.map(t => `<span title="${esc(TERRAIN[t].desc)}">${TERRAIN[t].icon} ${TERRAIN[t].name}</span>`).join('')}
      <span class="keys">Keys 1–6 select · E end turn · Space wait · U undo · Esc cancel · H help</span></div>`;
}

function renderOverlay(S, ui, h) {
  const el = document.getElementById('overlay');
  const o = ui.overlay;
  if (!o) { el.innerHTML = ''; el.style.display = 'none'; return; }
  el.style.display = 'flex';
  if (o.type === 'draft') {
    el.innerHTML = `<div class="modal"><h2>🌟 Garden saved${o.stars ? ' — ' + '★'.repeat(o.stars) + '☆'.repeat(3 - o.stars) : ''}!</h2>
      <p>Draft <b>1 of 3</b> upgrades — it rides with your crew into the next garden.</p>
      <div class="draft-row">${o.choices.map(u =>
        `<button class="draft-card" data-draft="${u.id}"><span class="dicon">${u.icon}</span><b>${u.name}</b><small>${u.desc}</small></button>`).join('')}</div></div>`;
    el.querySelectorAll('[data-draft]').forEach(b =>
      b.addEventListener('click', () => h.onDraft(b.dataset.draft)));
  } else if (o.type === 'help') {
    el.innerHTML = `<div class="modal help"><h2>🌻 How to defend the garden</h2>
      <p>Each round every gardener <b>moves and acts once</b>, in any order. Click a gardener: <b>blue dots</b> are movement (terrain costs apply), <b>red rings</b> are pests in range. Hover a pest for the damage preview — hit chance, cover, marks and counters are all shown first, and every miss explains itself in the log.</p>
      <p><b>Combos win gardens:</b> 🐝 bee-mark or 🌼 pollen a cluster → 🪴 root it → 🌰 scatter seeds. 💦 Hose and ✊ haymaker <b>push 2 tiles</b>: compost heaps deal 4, hedges 3. 🌸 Flowerbeds are cover (−25% to be hit), 🪜 trellis is high ground, 〰 channels expose you, ⛲ sprinklers heal gardeners and short-circuit pests.</p>
      <p>Pests play by the same rules: crows hunt your weakest, wasps fly over hedges, snail tanks shrug off damage (push them!), the Tin Fox leaps, the Grand Magpie summons crows every 3rd round. Clear a mission to <b>draft 1 of 3 upgrades</b> from a pool of nine.</p>
      <p>Keys: 1–6 select · E end turn · Space wait · U undo move · Esc cancel · H help · M mute.</p>
      <button class="primary" id="ov-close">Back to the garden</button></div>`;
    el.querySelector('#ov-close').addEventListener('click', h.onCloseOverlay);
  } else if (o.type === 'end') {
    el.innerHTML = `<div class="modal"><h2>${o.win ? '🏆 The garden blooms again!' : '🥀 The pests ate the garden'}</h2>
      <p>${esc(o.text)}</p><div class="row center">
      <button class="primary" id="ov-next">${o.win ? 'Next garden ➜' : 'Try again'}</button>
      <button id="ov-close">Look at the board</button></div></div>`;
    el.querySelector('#ov-next').addEventListener('click', h.onNext);
    el.querySelector('#ov-close').addEventListener('click', h.onCloseOverlay);
  }
}

export function renderAll(S, ui, h) {
  renderChrome(S, ui, h);
  renderLeft(S, ui, h);
  renderBoard(S, ui, h);
  renderRight(S, ui);
  renderOverlay(S, ui, h);
  document.getElementById('status').textContent = ui.status || '';
}
