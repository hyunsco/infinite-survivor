/* ============================================================
 * INFINITE SURVIVOR — 게임 엔진
 * Vampire Survivors 벤치마크: 자동공격, XP젬, 레벨업, 진화, 상자, 웨이브
 * ============================================================ */
'use strict';

const CANVAS_W = 960, CANVAS_H = 540;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const SMOKE = /[?&]smoke=1/.test(location.search);

/* ================= 유틸 ================= */
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const fmtTime = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/* ================= 오디오 (WebAudio 신스) ================= */
let actx = null, muted = false;
function ensureAudio() {
  if (SMOKE) return;
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ } }
  if (actx && actx.state === 'suspended') actx.resume();
}
function beep(f0, f1, dur, type, vol, delay) {
  if (!actx || muted) return;
  const t0 = actx.currentTime + (delay || 0);
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
  g.gain.setValueAtTime(vol || 0.08, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(actx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function sfx(name) {
  if (!actx || muted) return;
  switch (name) {
    case 'shoot': beep(660, 330, 0.07, 'square', 0.03); break;
    case 'knife': beep(880, 660, 0.05, 'square', 0.025); break;
    case 'whip': beep(220, 520, 0.08, 'sawtooth', 0.04); break;
    case 'hit': beep(200, 140, 0.05, 'triangle', 0.05); break;
    case 'crit': beep(160, 90, 0.1, 'sawtooth', 0.07); break;
    case 'hurt': beep(130, 60, 0.22, 'square', 0.09); break;
    case 'gem': beep(1180, 1580, 0.06, 'sine', 0.045); break;
    case 'coin': beep(988, 1319, 0.08, 'square', 0.04); break;
    case 'chicken': beep(392, 523, 0.15, 'triangle', 0.07); break;
    case 'levelup': [523, 659, 784, 1047].forEach((f, i) => beep(f, f, 0.11, 'square', 0.06, i * 0.09)); break;
    case 'chest': [392, 523, 659, 784, 1047].forEach((f, i) => beep(f, f, 0.13, 'triangle', 0.07, i * 0.11)); break;
    case 'chestItem': beep(988, 1175, 0.09, 'square', 0.05); break;
    case 'evolve': beep(220, 1760, 0.5, 'sawtooth', 0.06); break;
    case 'lightning': beep(1600, 100, 0.18, 'sawtooth', 0.06); break;
    case 'boss': beep(90, 45, 0.7, 'sawtooth', 0.12); break;
    case 'die': [440, 349, 262, 196].forEach((f, i) => beep(f, f, 0.22, 'triangle', 0.08, i * 0.18)); break;
    case 'win': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => beep(f, f, 0.18, 'square', 0.07, i * 0.13)); break;
    case 'magnet': beep(300, 1200, 0.3, 'sine', 0.06); break;
  }
}

/* ================= 입력 ================= */
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  ensureAudio();
  if (e.key === 'Escape' || e.key.toLowerCase() === 'p') togglePause();
  if (e.key.toLowerCase() === 'm') muted = !muted;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
window.addEventListener('click', ensureAudio);
window.addEventListener('blur', () => { if (mode === 'play') togglePause(); });

function inputDir() {
  let x = 0, y = 0;
  if (keys['a'] || keys['arrowleft']) x -= 1;
  if (keys['d'] || keys['arrowright']) x += 1;
  if (keys['w'] || keys['arrowup']) y -= 1;
  if (keys['s'] || keys['arrowdown']) y += 1;
  if (x && y) { x *= 0.7071; y *= 0.7071; }
  return { x, y };
}

/* ================= 게임 상태 ================= */
let mode = 'title'; // title | play | levelup | chest | pause | over
let G = null;
let smokeInput = { x: 1, y: 0 };

function newGame(charId) {
  const ch = CHARACTERS.find(c => c.id === charId) || CHARACTERS[0];
  G = {
    char: ch,
    time: 0,
    player: { x: 0, y: 0, hp: 100, level: 1, xp: 0, xpNext: xpForNext(1) },
    face: { x: 1, y: 0 },
    lastHoriz: 1,
    moving: false,
    stats: null,
    weapons: [],
    passives: {},
    enemies: [], bullets: [], zones: [], pickups: [], floats: [], parts: [], fx: [],
    actions: [],
    kills: 0, gold: 0,
    hurtCd: 0, hurtFlash: 0, shake: 0,
    spawnCd: 1,
    eventIdx: 0,
    levelQueue: 0,
    banner: null,
    boss: null,
    win: false,
    endless: false,
  };
  addWeapon(ch.weapon);
  computeStats();
  G.player.hp = G.stats.maxhp;
}

/* ================= 스탯 ================= */
function computeStats() {
  const s = { ...BASE_STATS };
  let hpFlat = 0, hpMul = 1;
  const apply = (mods, lv) => {
    for (const k in mods) {
      const v = mods[k] * (lv || 1);
      if (k === 'maxhpFlat') hpFlat += v;
      else if (k === 'maxhp') hpMul += v;
      else if (k === 'magnet') s.magnet *= (1 + v);
      else s[k] += v;
    }
  };
  apply(G.char.mods, 1);
  for (const id in G.passives) apply(PASSIVES[id].per, G.passives[id]);
  s.maxhp = Math.round((BASE_STATS.maxhp + hpFlat) * hpMul);
  s.cooldown = clamp(s.cooldown, 0.2, 2);
  s.speed = Math.max(0.3, s.speed);
  const old = G.stats;
  G.stats = s;
  if (old && s.maxhp > old.maxhp) G.player.hp += s.maxhp - old.maxhp;
  G.player.hp = Math.min(G.player.hp, s.maxhp);
  for (const w of G.weapons) computeSpec(w);
}

/* ================= 무기 스펙 ================= */
function computeSpec(w) {
  const def = WEAPONS[w.id];
  const sp = { ...def.base };
  for (let i = 0; i < w.level - 1 && i < def.up.length; i++) {
    const u = def.up[i];
    for (const k in u) if (k !== 'text') sp[k] = (sp[k] || 0) + u[k];
  }
  if (w.evolved) {
    switch (w.id) {
      case 'whip': sp.dmg *= 1.5; sp.crit = 0.35; sp.area = (sp.area || 1) * 1.3; sp.heal = 2; break;
      case 'wand': sp.cd *= 0.3; sp.pierce += 1; sp.dmg *= 1.1; break;
      case 'knife': sp.cd *= 0.3; sp.dmg *= 1.1; break;
      case 'axe': sp.spiral = true; sp.pierce = 1000; sp.dmg *= 1.2; sp.amount += 2; break;
      case 'aura': sp.area = (sp.area || 1) * 1.5; sp.dmg *= 1.4; sp.leech = 0.4; break;
      case 'bible': sp.permanent = true; sp.dmg *= 1.3; sp.speed *= 1.3; break;
      case 'holywater': sp.area = (sp.area || 1) * 1.4; sp.duration *= 1.5; sp.drift = true; sp.dmg *= 1.2; break;
      case 'lightning': sp.echo = true; sp.dmg *= 1.2; break;
      case 'bow': sp.mirror = true; sp.pierce = 1000; sp.dmg *= 1.3; break;
    }
  }
  const st = G.stats || BASE_STATS;
  w.spec = {
    ...sp,
    dmg: sp.dmg * st.might,
    cd: Math.max(0.08, sp.cd * st.cooldown),
    amount: (sp.amount || 1) + st.amount,
    area: (sp.area || 1) * st.area,
    speed: (sp.speed || 0) * (w.id === 'bible' ? 1 : st.projspeed),
    duration: (sp.duration || 0) * st.duration,
    radius: (sp.radius || 0) * (sp.area || 1) * st.area,
  };
  if (w.id === 'bible') w.books = null; // 재생성
}

function addWeapon(id) {
  const w = { id, level: 1, cd: 0.3, evolved: false, books: null };
  G.weapons.push(w);
  computeSpec(w);
  return w;
}

/* ================= 스폰 ================= */
function spawnRingPos() {
  const a = rand(0, Math.PI * 2);
  return { x: G.player.x + Math.cos(a) * 580, y: G.player.y + Math.sin(a) * 580 };
}

function spawnEnemy(type, opts = {}) {
  if (G.enemies.length >= ENEMY_HARD_CAP && !opts.boss && !opts.elite && !opts.forced) return null;
  const def = opts.boss ? BOSSES[type] : ENEMIES[type];
  const pos = opts.pos || spawnRingPos();
  const mult = opts.boss ? 1 : enemyHpMult(G.time);
  const e = {
    type, def,
    x: pos.x, y: pos.y,
    hp: def.hp * mult * (opts.elite ? 8 : 1),
    maxhp: def.hp * mult * (opts.elite ? 8 : 1),
    speed: def.speed * (opts.elite ? 0.92 : 1) * rand(0.92, 1.08),
    dmg: def.dmg * (opts.elite ? 1.5 : 1),
    xp: def.xp * (opts.elite ? 10 : 1),
    r: def.r * (opts.elite ? 1.5 : 1),
    scale: def.scale * (opts.elite ? 1.5 : 1),
    elite: !!opts.elite, boss: !!opts.boss,
    kbx: 0, kby: 0, flash: 0,
    auraCd: 0, bibleCd: 0, zoneCd: 0,
    wob: rand(0, 6.28),
  };
  G.enemies.push(e);
  if (opts.boss) { G.boss = e; banner(`${def.name} 출현!!`); sfx('boss'); }
  return e;
}

function runSpawner(dt) {
  // 분당 웨이브
  const wave = WAVES[Math.min(Math.floor(G.time / 60), WAVES.length - 1)];
  G.spawnCd -= dt;
  if (G.spawnCd <= 0) {
    G.spawnCd = wave.interval;
    const alive = G.enemies.length;
    if (alive < wave.max) {
      for (let i = 0; i < wave.batch; i++) spawnEnemy(pick(wave.types));
    } else if (alive < ENEMY_HARD_CAP) {
      spawnEnemy(pick(wave.types));
    }
  }
  // 시간 이벤트
  while (G.eventIdx < EVENTS.length && EVENTS[G.eventIdx].t <= G.time) {
    const ev = EVENTS[G.eventIdx++];
    if (ev.type === 'ring') {
      banner('포위망 접근!');
      for (let i = 0; i < ev.count; i++) {
        const a = (i / ev.count) * Math.PI * 2;
        spawnEnemy(ev.enemy, { forced: true, pos: { x: G.player.x + Math.cos(a) * 420, y: G.player.y + Math.sin(a) * 420 } });
      }
    } else if (ev.type === 'elite') {
      spawnEnemy(ev.enemy, { elite: true });
      banner('강력한 기운이 느껴진다...');
    } else if (ev.type === 'boss') {
      spawnEnemy(ev.boss, { boss: true });
    }
  }
}

/* ================= 공간 그리드 ================= */
const CELL = 64;
let grid = new Map();
function rebuildGrid() {
  grid.clear();
  for (const e of G.enemies) {
    const k = Math.floor(e.x / CELL) * 131071 + Math.floor(e.y / CELL);
    let arr = grid.get(k);
    if (!arr) { arr = []; grid.set(k, arr); }
    arr.push(e);
  }
}
function forNear(x, y, r, fn) {
  const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
  const y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
    const arr = grid.get(cx * 131071 + cy);
    if (arr) for (const e of arr) fn(e);
  }
}

/* ================= 데미지/처치 ================= */
function damageEnemy(e, dmg, opts = {}) {
  if (e.dead) return;
  let d = dmg;
  let crit = false;
  if (opts.crit && Math.random() < opts.crit) { d *= (opts.critMul || 2); crit = true; }
  d = Math.max(1, Math.round(d * rand(0.92, 1.08)));
  e.hp -= d;
  e.flash = 0.1;
  if (opts.knock && !e.boss) {
    e.kbx += opts.kx * opts.knock * 8;
    e.kby += opts.ky * opts.knock * 8;
  }
  addFloat(e.x + rand(-6, 6), e.y - e.r - 4, String(d), crit ? '#ffd75e' : '#ffffff', crit);
  if (opts.heal) healPlayer(opts.heal);
  sfx(crit ? 'crit' : 'hit');
  if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
  if (e.dead) return;
  e.dead = true;
  G.kills++;
  for (let i = 0; i < (e.boss ? 24 : 5); i++) {
    G.parts.push({ x: e.x, y: e.y, vx: rand(-80, 80), vy: rand(-120, 20), t: rand(0.3, 0.6), color: e.boss ? '#ffd75e' : '#8a5fc0', size: e.boss ? 3 : 2 });
  }
  // 드랍
  dropGem(e.x, e.y, e.xp);
  const roll = Math.random();
  if (e.boss) {
    dropPickup('chest', e.x, e.y + 20);
    for (let i = 0; i < 8; i++) dropPickup('coin', e.x + rand(-40, 40), e.y + rand(-40, 40));
    G.gold += e.def.gold;
    if (e.def.final && !G.endless) { winGame(); return; }
    if (G.boss === e) G.boss = null;
  } else if (e.elite) {
    dropPickup('chest', e.x, e.y);
  } else if (roll < 0.008) dropPickup('chicken', e.x, e.y);
  else if (roll < 0.028) dropPickup('coin', e.x, e.y);
  else if (roll < 0.033) dropPickup('bag', e.x, e.y);
  else if (roll < 0.0345) dropPickup('magnet', e.x, e.y);
}

function dropGem(x, y, value) {
  const gems = G.pickups.filter(p => p.kind === 'gem');
  if (gems.length >= GEM_CAP) {
    // VS 벤치마크: 상한 초과 시 기존 젬에 병합
    let best = gems[0];
    for (const g of gems) if (dist2(g.x, g.y, x, y) < dist2(best.x, best.y, x, y)) best = g;
    best.value += value;
    return;
  }
  G.pickups.push({ kind: 'gem', x: x + rand(-6, 6), y: y + rand(-6, 6), value, pulled: false, vx: 0, vy: 0 });
}
function dropPickup(kind, x, y) {
  G.pickups.push({ kind, x, y, value: kind === 'coin' ? 5 : kind === 'bag' ? 25 : 0, pulled: false, vx: 0, vy: 0 });
}

function healPlayer(v) {
  const before = G.player.hp;
  G.player.hp = Math.min(G.stats.maxhp, G.player.hp + v);
  const gained = Math.round(G.player.hp - before);
  if (gained >= 1) addFloat(G.player.x, G.player.y - 24, '+' + gained, '#5ed17a');
}

function addFloat(x, y, txt, color, big) {
  if (G.floats.length > 70) G.floats.shift();
  G.floats.push({ x, y, txt, color: color || '#fff', t: 0.7, big });
}
function banner(text) { G.banner = { text, t: 2.6 }; }

/* ================= 무기 발사 ================= */
function scheduleAction(delay, fn) { G.actions.push({ t: G.time + delay, fn }); }

function nearestEnemy(x, y, maxDist) {
  let best = null, bd = (maxDist || 480) ** 2;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const d = dist2(x, y, e.x, e.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function fireWeapon(w) {
  const sp = w.spec, p = G.player;
  switch (w.id) {
    case 'whip': {
      for (let i = 0; i < sp.amount; i++) {
        const side = (i % 2 === 0) ? G.lastHoriz : -G.lastHoriz;
        scheduleAction(i * 0.12, () => whipSlash(w, side));
      }
      break;
    }
    case 'wand': {
      for (let i = 0; i < sp.amount; i++) {
        scheduleAction(i * 0.1, () => {
          const t = nearestEnemy(G.player.x, G.player.y, 520);
          let dx = G.face.x, dy = G.face.y;
          if (t) { const d = Math.hypot(t.x - G.player.x, t.y - G.player.y) || 1; dx = (t.x - G.player.x) / d; dy = (t.y - G.player.y) / d; }
          G.bullets.push({ kind: 'wand', x: G.player.x, y: G.player.y, vx: dx * sp.speed, vy: dy * sp.speed, dmg: sp.dmg, pierce: sp.pierce, hits: new Set(), t: 2.2, evolved: w.evolved });
          sfx('shoot');
        });
      }
      break;
    }
    case 'knife': {
      for (let i = 0; i < sp.amount; i++) {
        scheduleAction(i * 0.07, () => {
          const a = Math.atan2(G.face.y, G.face.x) + rand(-0.06, 0.06);
          const off = (i % 3 - 1) * 10;
          G.bullets.push({ kind: 'knife', x: G.player.x - Math.sin(a) * off, y: G.player.y + Math.cos(a) * off, vx: Math.cos(a) * sp.speed, vy: Math.sin(a) * sp.speed, dmg: sp.dmg, pierce: sp.pierce, hits: new Set(), t: 1.6, crit: sp.crit, critMul: sp.critMul, evolved: w.evolved });
          sfx('knife');
        });
      }
      break;
    }
    case 'axe': {
      for (let i = 0; i < sp.amount; i++) {
        scheduleAction(i * 0.12, () => {
          if (sp.spiral) {
            const a = rand(0, 6.28);
            G.bullets.push({ kind: 'spiral', x: G.player.x, y: G.player.y, cx: G.player.x, cy: G.player.y, ang: a, rad: 24, dmg: sp.dmg, pierce: sp.pierce, hits: new Set(), t: 2.4, crit: sp.crit, critMul: sp.critMul });
          } else {
            G.bullets.push({ kind: 'axe', x: G.player.x, y: G.player.y, vx: G.lastHoriz * rand(50, 150), vy: -sp.speed, dmg: sp.dmg, pierce: sp.pierce, hits: new Set(), t: 3, spin: 0, crit: sp.crit, critMul: sp.critMul });
          }
          sfx('shoot');
        });
      }
      break;
    }
    case 'aura': {
      let hitAny = 0;
      forNear(p.x, p.y, sp.radius + 20, (e) => {
        if (e.dead) return;
        if (dist2(p.x, p.y, e.x, e.y) < (sp.radius + e.r) ** 2) {
          const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
          damageEnemy(e, sp.dmg, { knock: sp.knock, kx: (e.x - p.x) / d, ky: (e.y - p.y) / d });
          hitAny++;
        }
      });
      if (sp.leech && hitAny) healPlayer(Math.min(2, sp.leech * hitAny));
      w.auraPulse = 0.25;
      break;
    }
    case 'bible': {
      if (!w.books || (!w.spec.permanent && G.time >= w.books.until)) {
        w.books = { start: G.time, until: sp.permanent ? Infinity : G.time + sp.duration, n: sp.amount };
      }
      break;
    }
    case 'holywater': {
      for (let i = 0; i < sp.amount; i++) {
        scheduleAction(i * 0.25, () => {
          const a = rand(0, 6.28), r = rand(60, 170);
          const tx = G.player.x + Math.cos(a) * r, ty = G.player.y + Math.sin(a) * r;
          G.fx.push({ type: 'bottle', x: G.player.x, y: G.player.y, tx, ty, t: 0.4, t0: 0.4 });
          scheduleAction(0.4, () => {
            G.zones.push({ x: tx, y: ty, r: sp.radius, dmg: sp.dmg, duration: sp.duration, tick: 0, drift: sp.drift });
          });
        });
      }
      break;
    }
    case 'lightning': {
      const onScreen = G.enemies.filter(e => !e.dead && Math.abs(e.x - p.x) < 500 && Math.abs(e.y - p.y) < 300);
      for (let i = 0; i < sp.amount; i++) {
        if (!onScreen.length) break;
        const t = pick(onScreen);
        scheduleAction(i * 0.1, () => strike(t.x, t.y, sp));
        if (sp.echo) scheduleAction(i * 0.1 + 0.35, () => strike(t.x + rand(-20, 20), t.y + rand(-20, 20), sp));
      }
      break;
    }
    case 'bow': {
      const a0 = Math.atan2(G.face.y, G.face.x);
      for (let i = 0; i < sp.amount; i++) {
        scheduleAction(i * 0.08, () => {
          const spread = (i - (sp.amount - 1) / 2) * 0.09;
          G.bullets.push({ kind: 'arrow', x: G.player.x, y: G.player.y, vx: Math.cos(a0 + spread) * sp.speed, vy: Math.sin(a0 + spread) * sp.speed, dmg: sp.dmg, pierce: sp.pierce, hits: new Set(), t: 1.8, crit: sp.crit, critMul: sp.critMul });
          if (sp.mirror) {
            G.bullets.push({ kind: 'arrow', x: G.player.x, y: G.player.y, vx: -Math.cos(a0 + spread) * sp.speed, vy: -Math.sin(a0 + spread) * sp.speed, dmg: sp.dmg, pierce: sp.pierce, hits: new Set(), t: 1.8, crit: sp.crit, critMul: sp.critMul });
          }
          sfx('knife');
        });
      }
      break;
    }
  }
}

function whipSlash(w, side) {
  const sp = w.spec, p = G.player;
  const wd = 118 * sp.area, ht = 62 * sp.area;
  const cx = p.x + side * (wd / 2 + 8), cy = p.y - 4;
  forNear(cx, cy, Math.max(wd, ht), (e) => {
    if (e.dead) return;
    if (Math.abs(e.x - cx) < wd / 2 + e.r && Math.abs(e.y - cy) < ht / 2 + e.r) {
      damageEnemy(e, sp.dmg, { knock: sp.knock, kx: side, ky: 0, crit: sp.crit, critMul: sp.critMul, heal: (w.evolved && sp.heal) ? sp.heal : 0 });
    }
  });
  G.fx.push({ type: 'slash', x: cx, y: cy, w: wd, h: ht, t: 0.16, t0: 0.16, flip: side < 0, evolved: w.evolved });
  sfx('whip');
}

function strike(x, y, sp) {
  const r = sp.radius; // computeSpec에서 이미 area 반영됨
  forNear(x, y, r + 20, (e) => {
    if (e.dead) return;
    if (dist2(x, y, e.x, e.y) < (r + e.r) ** 2) damageEnemy(e, sp.dmg, {});
  });
  G.fx.push({ type: 'bolt', x, y, t: 0.22, t0: 0.22, r });
  G.shake = Math.max(G.shake, 0.12);
  sfx('lightning');
}

/* ================= 업데이트 ================= */
function update(dt) {
  const p = G.player, st = G.stats;
  G.time += dt;

  // 이동
  const dir = SMOKE ? smokeInput : inputDir();
  G.moving = !!(dir.x || dir.y);
  if (G.moving) {
    G.face.x = dir.x; G.face.y = dir.y;
    if (dir.x) G.lastHoriz = Math.sign(dir.x);
    p.x += dir.x * PLAYER_SPEED * st.speed * dt;
    p.y += dir.y * PLAYER_SPEED * st.speed * dt;
  }

  // 재생
  if (st.regen > 0) G.player.hp = Math.min(st.maxhp, G.player.hp + st.regen * dt);
  G.hurtCd -= dt; G.hurtFlash = Math.max(0, G.hurtFlash - dt * 2);
  G.shake = Math.max(0, G.shake - dt);

  // 스폰 & 예약 액션
  runSpawner(dt);
  if (G.actions.length) {
    const due = G.actions.filter(a => a.t <= G.time);
    G.actions = G.actions.filter(a => a.t > G.time);
    for (const a of due) a.fn();
  }

  // 무기 쿨다운
  for (const w of G.weapons) {
    w.cd -= dt;
    if (w.auraPulse) w.auraPulse = Math.max(0, w.auraPulse - dt);
    if (w.cd <= 0) { w.cd += w.spec.cd; fireWeapon(w); }
  }

  rebuildGrid();

  // 적 이동 + 접촉 데미지
  let contact = null;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
    // 멀어진 적 재배치 (VS: 디스폰 후 재스폰)
    if (d > 1150 && !e.boss && !e.elite) {
      const np = spawnRingPos(); e.x = np.x; e.y = np.y;
      continue;
    }
    if (e.boss && d > 900) { const np = spawnRingPos(); e.x = np.x; e.y = np.y; }
    let vx = (p.x - e.x) / d * e.speed, vy = (p.y - e.y) / d * e.speed;
    // 간단 분리 (유령 제외)
    if (!e.def.ghost) {
      const k = Math.floor(e.x / CELL) * 131071 + Math.floor(e.y / CELL);
      const cellArr = grid.get(k);
      if (cellArr) {
        let n = 0;
        for (const o of cellArr) {
          if (o === e || o.dead) continue;
          const dd = dist2(e.x, e.y, o.x, o.y);
          const rr = (e.r + o.r) * 0.8;
          if (dd < rr * rr && dd > 0.01) {
            const dl = Math.sqrt(dd);
            vx += (e.x - o.x) / dl * 30; vy += (e.y - o.y) / dl * 30;
            if (++n >= 3) break;
          }
        }
      }
    }
    e.x += (vx + e.kbx) * dt; e.y += (vy + e.kby) * dt;
    e.kbx *= Math.pow(0.001, dt); e.kby *= Math.pow(0.001, dt);
    e.flash = Math.max(0, e.flash - dt);
    e.auraCd -= dt; e.bibleCd -= dt; e.zoneCd -= dt;
    if (d < e.r + 11 && (!contact || e.dmg > contact.dmg)) contact = e;
  }
  if (contact && G.hurtCd <= 0) {
    const dmg = Math.max(1, Math.round(contact.dmg - st.armor));
    G.player.hp -= dmg;
    G.hurtCd = 0.45; G.hurtFlash = 0.5; G.shake = Math.max(G.shake, 0.18);
    addFloat(p.x, p.y - 20, '-' + dmg, '#ff6060', true);
    sfx('hurt');
    if (G.player.hp <= 0) { loseGame(); return; }
  }
  G.enemies = G.enemies.filter(e => !e.dead);

  // 마도서 공전
  for (const w of G.weapons) {
    if (w.id !== 'bible' || !w.books) continue;
    if (G.time >= w.books.until) { w.books = null; continue; }
    const sp = w.spec;
    const baseA = (G.time - w.books.start) * sp.speed;
    for (let i = 0; i < sp.amount; i++) {
      const a = baseA + (i / sp.amount) * Math.PI * 2;
      const bx = p.x + Math.cos(a) * sp.radius, by = p.y + Math.sin(a) * sp.radius;
      forNear(bx, by, 26, (e) => {
        if (e.dead || e.bibleCd > 0) return;
        if (dist2(bx, by, e.x, e.y) < (16 + e.r) ** 2) {
          e.bibleCd = 0.5;
          const dl = Math.hypot(e.x - p.x, e.y - p.y) || 1;
          damageEnemy(e, sp.dmg, { knock: sp.knock, kx: (e.x - p.x) / dl, ky: (e.y - p.y) / dl });
        }
      });
    }
  }

  // 투사체
  for (const b of G.bullets) {
    b.t -= dt;
    if (b.kind === 'axe') { b.vy += 780 * dt; b.spin += dt * 10; }
    if (b.kind === 'spiral') {
      b.ang += 3.2 * dt; b.rad += 240 * dt;
      b.x = b.cx + Math.cos(b.ang) * b.rad; b.y = b.cy + Math.sin(b.ang) * b.rad;
    } else {
      b.x += b.vx * dt; b.y += b.vy * dt;
    }
    if (b.t <= 0) { b.dead = true; continue; }
    forNear(b.x, b.y, 40, (e) => {
      if (b.dead || e.dead || b.hits.has(e)) return;
      if (dist2(b.x, b.y, e.x, e.y) < (12 + e.r) ** 2) {
        b.hits.add(e);
        const vlen = Math.hypot(b.vx || 1, b.vy || 0) || 1;
        damageEnemy(e, b.dmg, { knock: 6, kx: (b.vx || 1) / vlen, ky: (b.vy || 0) / vlen, crit: b.crit, critMul: b.critMul });
        if (b.hits.size > (b.pierce || 1)) b.dead = true;
      }
    });
  }
  G.bullets = G.bullets.filter(b => !b.dead);

  // 지대 (성수)
  for (const z of G.zones) {
    z.duration -= dt; z.tick -= dt;
    if (z.drift) {
      const d = Math.hypot(p.x - z.x, p.y - z.y) || 1;
      if (d > 40) { z.x += (p.x - z.x) / d * 26 * dt; z.y += (p.y - z.y) / d * 26 * dt; }
    }
    if (z.tick <= 0) {
      z.tick = 0.4;
      forNear(z.x, z.y, z.r + 20, (e) => {
        if (e.dead || e.zoneCd > 0) return;
        if (dist2(z.x, z.y, e.x, e.y) < (z.r + e.r) ** 2) { e.zoneCd = 0.35; damageEnemy(e, z.dmg, {}); }
      });
    }
  }
  G.zones = G.zones.filter(z => z.duration > 0);

  // 픽업
  const magR = st.magnet;
  for (const pk of G.pickups) {
    const d = Math.hypot(p.x - pk.x, p.y - pk.y) || 1;
    if (!pk.pulled && pk.kind === 'gem' && d < magR) pk.pulled = true;
    if (!pk.pulled && (pk.kind === 'coin' || pk.kind === 'bag' || pk.kind === 'chicken') && d < magR * 0.7) pk.pulled = true;
    if (pk.pulled) {
      const sp2 = 300 + (magR - d) * 2.2;
      pk.x += (p.x - pk.x) / d * sp2 * dt;
      pk.y += (p.y - pk.y) / d * sp2 * dt;
    }
    if (d < 20) {
      pk.dead = true;
      switch (pk.kind) {
        case 'gem': gainXP(pk.value); sfx('gem'); break;
        case 'coin': case 'bag': G.gold += pk.value; addFloat(p.x, p.y - 22, `+${pk.value}G`, '#ffd75e'); sfx('coin'); break;
        case 'chicken': healPlayer(30); sfx('chicken'); break;
        case 'magnet': for (const g of G.pickups) if (g.kind === 'gem') g.pulled = true; sfx('magnet'); banner('자석 발동!'); break;
        case 'chest': pk.dead = false; openChest(pk); break;
      }
    }
  }
  G.pickups = G.pickups.filter(pk => !pk.dead);

  // 이펙트/파티클/플로트
  for (const f of G.fx) f.t -= dt;
  G.fx = G.fx.filter(f => f.t > 0);
  for (const pt of G.parts) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; }
  G.parts = G.parts.filter(pt => pt.t > 0);
  for (const f of G.floats) { f.t -= dt; f.y -= 34 * dt; }
  G.floats = G.floats.filter(f => f.t > 0);
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }

  // 레벨업 처리
  if (G.levelQueue > 0 && mode === 'play') triggerLevelUp();
}

function gainXP(v) {
  const p = G.player;
  p.xp += v * G.stats.growth;
  while (p.xp >= p.xpNext) {
    p.xp -= p.xpNext;
    p.level++;
    p.xpNext = xpForNext(p.level);
    G.levelQueue++;
  }
}

/* ================= 레벨업 ================= */
function buildChoicePool() {
  const pool = [];
  const wCount = G.weapons.length, pCount = Object.keys(G.passives).length;
  for (const w of G.weapons) {
    if (w.evolved || w.level >= WEAPONS[w.id].maxLevel) continue;
    const up = WEAPONS[w.id].up[w.level - 1];
    pool.push({ kind: 'weapon', id: w.id, name: WEAPONS[w.id].name, icon: WEAPONS[w.id].icon, lvl: w.level + 1, desc: up.text, weight: 2 });
  }
  if (wCount < WEAPON_SLOTS) {
    for (const id in WEAPONS) {
      if (G.weapons.some(w => w.id === id)) continue;
      pool.push({ kind: 'weapon', id, name: WEAPONS[id].name, icon: WEAPONS[id].icon, isNew: true, desc: WEAPONS[id].desc, weight: 1 });
    }
  }
  for (const id in G.passives) {
    if (G.passives[id] >= PASSIVES[id].maxLevel) continue;
    pool.push({ kind: 'passive', id, name: PASSIVES[id].name, icon: PASSIVES[id].icon, lvl: G.passives[id] + 1, desc: PASSIVES[id].text, weight: 2 });
  }
  if (pCount < PASSIVE_SLOTS) {
    for (const id in PASSIVES) {
      if (G.passives[id]) continue;
      pool.push({ kind: 'passive', id, name: PASSIVES[id].name, icon: PASSIVES[id].icon, isNew: true, desc: PASSIVES[id].text, weight: 1 });
    }
  }
  return pool;
}

function rollChoices() {
  const pool = buildChoicePool();
  if (!pool.length) {
    // VS 벤치마크: 모두 만렙이면 골드/치킨
    return [
      { kind: 'gold', name: '골드 주머니', icon: 'moneybag', desc: '+25 골드', },
      { kind: 'chicken', name: '통닭', icon: 'chicken', desc: '체력 30 회복' },
    ];
  }
  const out = [];
  const p2 = [...pool];
  for (let n = 0; n < 3 && p2.length; n++) {
    let tw = p2.reduce((s, c) => s + c.weight, 0);
    let r = Math.random() * tw;
    let idx = 0;
    for (let i = 0; i < p2.length; i++) { r -= p2[i].weight; if (r <= 0) { idx = i; break; } }
    out.push(p2.splice(idx, 1)[0]);
  }
  return out;
}

function applyChoice(c) {
  switch (c.kind) {
    case 'weapon':
      if (c.isNew) addWeapon(c.id);
      else { const w = G.weapons.find(x => x.id === c.id); w.level++; computeSpec(w); }
      break;
    case 'passive':
      G.passives[c.id] = (G.passives[c.id] || 0) + 1;
      computeStats();
      break;
    case 'gold': G.gold += 25; break;
    case 'chicken': healPlayer(30); break;
  }
}

function triggerLevelUp() {
  G.levelQueue--;
  const choices = rollChoices();
  sfx('levelup');
  if (SMOKE) { applyChoice(pick(choices)); return; }
  mode = 'levelup';
  UI.showLevelUp(choices, (c) => {
    applyChoice(c);
    if (G.levelQueue > 0) { triggerLevelUp(); }
    else mode = 'play';
  });
}

/* ================= 보물상자 (VS 벤치마크: 진화 우선, 1/3/5 순차 롤) ================= */
function eligibleEvolution() {
  for (const w of G.weapons) {
    if (w.evolved) continue;
    const def = WEAPONS[w.id];
    if (w.level >= def.maxLevel && def.evolve && G.passives[def.evolve.with]) return w;
  }
  return null;
}

function openChest(chestPk) {
  chestPk.dead = true;
  // 개수 롤: 5개 3% → 3개 10% → 1개
  let count = 1;
  for (const o of CHEST_ODDS) { if (Math.random() < o.p) { count = o.count; break; } }
  const items = [];
  const evoW = eligibleEvolution();
  if (evoW) {
    const def = WEAPONS[evoW.id];
    evoW.evolved = true;
    evoW.level = def.maxLevel;
    computeSpec(evoW);
    items.push({ icon: def.icon, name: `${def.evolve.name} (진화!)`, sub: def.evolve.evoDesc });
    sfx('evolve');
    count--;
  }
  // 남은 개수: 보유 아이템 강화 (VS: 상자는 보유 아이템만 강화)
  for (let i = 0; i < count; i++) {
    const ups = [];
    for (const w of G.weapons) if (!w.evolved && w.level < WEAPONS[w.id].maxLevel) ups.push({ t: 'w', w });
    for (const id in G.passives) if (G.passives[id] < PASSIVES[id].maxLevel) ups.push({ t: 'p', id });
    if (!ups.length) { G.gold += 25; items.push({ icon: 'moneybag', name: '골드 보너스', sub: '+25 골드' }); continue; }
    const u = pick(ups);
    if (u.t === 'w') {
      u.w.level++; computeSpec(u.w);
      items.push({ icon: WEAPONS[u.w.id].icon, name: WEAPONS[u.w.id].name, sub: `Lv.${u.w.level} — ${WEAPONS[u.w.id].up[u.w.level - 2].text}` });
    } else {
      G.passives[u.id]++;
      items.push({ icon: PASSIVES[u.id].icon, name: PASSIVES[u.id].name, sub: `Lv.${G.passives[u.id]} — ${PASSIVES[u.id].text}` });
    }
  }
  computeStats();
  const goldRange = CHEST_GOLD[count + (evoW ? 1 : 0)] || CHEST_GOLD[1];
  const gold = randi(goldRange[0], goldRange[1]);
  G.gold += gold;
  if (SMOKE) return;
  mode = 'chest';
  sfx('chest');
  UI.showChest({ items, gold }, () => { mode = 'play'; });
}

/* ================= 승패 ================= */
function endStats() {
  const wlist = G.weapons.map(w => `${w.evolved ? WEAPONS[w.id].evolve.name : WEAPONS[w.id].name} Lv.${w.level}${w.evolved ? ' ★' : ''}`).join(', ');
  return `생존 시간: <span class="big-num">${fmtTime(G.time)}</span><br>` +
    `레벨: <span class="big-num">${G.player.level}</span> / 처치: <span class="big-num">${G.kills}</span> / 골드: <span class="big-num">${G.gold}</span><br>` +
    `무기: ${wlist}`;
}
function saveBest() {
  const cur = localStorage.getItem('is_best_t') || 0;
  if (G.time > +cur) {
    localStorage.setItem('is_best_t', G.time);
    localStorage.setItem('is_best', (G.win ? '클리어! ' : '') + fmtTime(G.time));
  }
}
function loseGame() {
  mode = 'over'; G.win = false;
  saveBest(); sfx('die');
  if (!SMOKE) UI.showOver(false, endStats());
}
function winGame() {
  mode = 'over'; G.win = true;
  saveBest(); sfx('win');
  if (!SMOKE) UI.showOver(true, endStats() + '<br><br>마룡 드라코를 쓰러뜨렸다. 새벽이 밝아온다...');
}

function togglePause() {
  if (mode === 'play') {
    mode = 'pause';
    const wl = G.weapons.map(w => `· ${w.evolved ? WEAPONS[w.id].evolve.name + ' ★' : WEAPONS[w.id].name} Lv.${w.level}`).join('<br>');
    const pl = Object.keys(G.passives).map(id => `· ${PASSIVES[id].name} Lv.${G.passives[id]}`).join('<br>') || '· (없음)';
    UI.showPause(`<b>${G.char.name}</b> — Lv.${G.player.level}<br><br><b>무기</b><br>${wl}<br><br><b>패시브</b><br>${pl}`);
  } else if (mode === 'pause') {
    document.getElementById('screen-pause').classList.add('hidden');
    mode = 'play';
  }
}

/* ================= 렌더링 ================= */
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) * 1274126177 | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function drawGround(camX, camY) {
  const T = 32;
  const x0 = Math.floor((camX - CANVAS_W / 2) / T) - 1, x1 = Math.floor((camX + CANVAS_W / 2) / T) + 1;
  const y0 = Math.floor((camY - CANVAS_H / 2) / T) - 1, y1 = Math.floor((camY + CANVAS_H / 2) / T) + 1;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const h = hash2(tx, ty);
      const sx = tx * T, sy = ty * T;
      ctx.fillStyle = ((tx + ty) % 2 === 0) ? '#232f1d' : '#202b1b';
      ctx.fillRect(sx, sy, T, T);
      if (h < 0.14) { // 풀숲
        ctx.fillStyle = '#2c3d22';
        const gx = sx + Math.floor(h * 97) % 22 + 4, gy = sy + Math.floor(h * 53) % 22 + 4;
        ctx.fillRect(gx, gy, 3, 3); ctx.fillRect(gx + 4, gy + 2, 3, 3); ctx.fillRect(gx + 2, gy - 3, 3, 3);
      } else if (h > 0.975) { // 꽃
        ctx.fillStyle = h > 0.988 ? '#c9a04f' : '#9a5fa8';
        ctx.fillRect(sx + 12, sy + 12, 4, 4);
        ctx.fillStyle = '#e8dca8';
        ctx.fillRect(sx + 13, sy + 13, 2, 2);
      } else if (h > 0.95) { // 돌
        ctx.fillStyle = '#3a4438';
        ctx.fillRect(sx + 8, sy + 16, 6, 4);
      }
    }
  }
}

function render() {
  ctx.save();
  ctx.fillStyle = '#151d12';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  if (!G) { ctx.restore(); return; }
  const p = G.player;
  let camX = p.x, camY = p.y;
  if (G.shake > 0) { camX += rand(-5, 5) * G.shake * 4; camY += rand(-5, 5) * G.shake * 4; }
  ctx.translate(Math.round(CANVAS_W / 2 - camX), Math.round(CANVAS_H / 2 - camY));

  drawGround(camX, camY);

  // 성수 지대
  for (const z of G.zones) {
    ctx.fillStyle = 'rgba(80, 160, 220, 0.18)';
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 6.28); ctx.fill();
    ctx.strokeStyle = 'rgba(120, 200, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r * (0.9 + 0.1 * Math.sin(G.time * 6)), 0, 6.28); ctx.stroke();
  }

  // 성역 오라
  for (const w of G.weapons) {
    if (w.id !== 'aura') continue;
    const r = w.spec.radius;
    ctx.fillStyle = w.evolved ? 'rgba(200, 80, 220, 0.10)' : 'rgba(255, 215, 94, 0.09)';
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.28); ctx.fill();
    ctx.strokeStyle = w.evolved ? 'rgba(220, 120, 255, 0.55)' : 'rgba(255, 215, 94, 0.45)';
    ctx.lineWidth = w.auraPulse > 0 ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.28); ctx.stroke();
  }

  // 픽업
  for (const pk of G.pickups) {
    const bob = Math.sin(G.time * 5 + pk.x * 0.1) * 2;
    if (pk.kind === 'gem') drawSprite(ctx, gemSpriteFor(pk.value), pk.x, pk.y + bob, 1.6);
    else if (pk.kind === 'coin') drawSprite(ctx, 'coin', pk.x, pk.y + bob, 1.6);
    else if (pk.kind === 'bag') drawSprite(ctx, 'moneybag', pk.x, pk.y + bob, 1.8);
    else if (pk.kind === 'chicken') drawSprite(ctx, 'chicken', pk.x, pk.y + bob, 2);
    else if (pk.kind === 'magnet') drawSprite(ctx, 'magnet_item', pk.x, pk.y + bob, 2);
    else if (pk.kind === 'chest') {
      const g = 0.5 + 0.5 * Math.sin(G.time * 4);
      ctx.fillStyle = `rgba(255, 215, 94, ${0.1 + g * 0.12})`;
      ctx.beginPath(); ctx.arc(pk.x, pk.y, 26 + g * 5, 0, 6.28); ctx.fill();
      drawSprite(ctx, 'chest', pk.x, pk.y + bob * 0.5, 2.2);
    }
  }

  // 적
  for (const e of G.enemies) {
    const bob = Math.sin(G.time * 8 + e.wob) * 2;
    drawSprite(ctx, 'shadow', e.x, e.y + e.r + 3, e.scale);
    const flip = e.x > p.x;
    const alpha = e.def.ghost ? 0.72 : 1;
    const sprite = (e.elite && SPRITES[e.def.sprite + '_elite']) ? e.def.sprite + '_elite' : e.def.sprite;
    const pop = e.flash > 0 ? 1.12 : 1;
    drawSprite(ctx, sprite, e.x, e.y + bob, e.scale * pop, flip, alpha);
    if (e.elite || e.boss) {
      ctx.strokeStyle = e.boss ? '#ff5050' : '#ffd75e';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(e.x, e.y + e.r + 4, e.r * 0.9, 0, 6.28); ctx.stroke();
    }
  }

  // 마도서 공전
  for (const w of G.weapons) {
    if (w.id !== 'bible' || !w.books) continue;
    const sp = w.spec;
    const baseA = (G.time - w.books.start) * sp.speed;
    for (let i = 0; i < sp.amount; i++) {
      const a = baseA + (i / sp.amount) * Math.PI * 2;
      drawSpriteRot(ctx, 'pj_book', p.x + Math.cos(a) * sp.radius, p.y + Math.sin(a) * sp.radius, 1.8, a + 1.57, w.evolved ? 0.95 : 0.85);
    }
  }

  // 투사체
  for (const b of G.bullets) {
    if (b.kind === 'wand') drawSpriteRot(ctx, 'pj_bolt', b.x, b.y, b.evolved ? 2 : 1.6, G.time * 8);
    else if (b.kind === 'knife') drawSpriteRot(ctx, 'pj_knife', b.x, b.y, 1.6, Math.atan2(b.vy, b.vx));
    else if (b.kind === 'axe') drawSpriteRot(ctx, 'pj_axe', b.x, b.y, 2, b.spin);
    else if (b.kind === 'spiral') drawSpriteRot(ctx, 'pj_axe', b.x, b.y, 2, b.ang * 3);
    else if (b.kind === 'arrow') drawSpriteRot(ctx, 'pj_arrow', b.x, b.y, 1.6, Math.atan2(b.vy, b.vx));
  }

  // 플레이어
  const pbob = G.moving ? Math.sin(G.time * 12) * 2 : 0;
  drawSprite(ctx, 'shadow', p.x, p.y + 16, 2.2);
  const blink = G.hurtCd > 0.2 && Math.floor(G.time * 20) % 2 === 0;
  if (!blink) drawSprite(ctx, G.char.sprite, p.x, p.y + pbob - 2, 2.2, G.lastHoriz < 0);
  // 체력바
  const hpw = 34, hpr = G.player.hp / G.stats.maxhp;
  ctx.fillStyle = '#1a1024'; ctx.fillRect(p.x - hpw / 2 - 1, p.y + 20, hpw + 2, 6);
  ctx.fillStyle = hpr > 0.5 ? '#5ed17a' : hpr > 0.25 ? '#ffd75e' : '#e04848';
  ctx.fillRect(p.x - hpw / 2, p.y + 21, hpw * Math.max(0, hpr), 4);

  // 이펙트
  for (const f of G.fx) {
    const pr = f.t / f.t0;
    if (f.type === 'slash') {
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.flip) ctx.scale(-1, 1);
      ctx.fillStyle = f.evolved ? `rgba(255, 80, 100, ${pr * 0.75})` : `rgba(240, 240, 255, ${pr * 0.7})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, f.w / 2, f.h / 2, 0, -1.2, 1.2);
      ctx.ellipse(0, 0, f.w / 5, f.h / 2.4, 0, 1.2, -1.2, true);
      ctx.fill();
      ctx.restore();
    } else if (f.type === 'bolt') {
      ctx.strokeStyle = `rgba(255, 240, 176, ${pr})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      let bx = f.x, by = f.y - 240;
      ctx.moveTo(bx, by);
      for (let s = 0; s < 5; s++) { bx = f.x + rand(-14, 14) * (1 - s / 5); by += 48; ctx.lineTo(bx, by); }
      ctx.lineTo(f.x, f.y);
      ctx.stroke();
      drawSprite(ctx, 'pj_spark', f.x, f.y, 3 * pr + 1);
      ctx.fillStyle = `rgba(255, 240, 176, ${pr * 0.25})`;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill();
    } else if (f.type === 'bottle') {
      const k = 1 - f.t / f.t0;
      const bx = f.x + (f.tx - f.x) * k, by = f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * 60;
      drawSpriteRot(ctx, 'pj_bottle', bx, by, 1.6, k * 9);
    }
  }

  // 파티클
  for (const pt of G.parts) {
    ctx.globalAlpha = Math.min(1, pt.t * 3);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    ctx.globalAlpha = 1;
  }

  // 데미지 숫자
  for (const f of G.floats) {
    ctx.globalAlpha = Math.min(1, f.t * 2.5);
    ctx.font = f.big ? 'bold 15px NeoDGM, monospace' : '12px NeoDGM, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1a1024';
    ctx.fillText(f.txt, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.txt, f.x, f.y);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
  renderHUD();
}

function renderHUD() {
  if (!G) return;
  const p = G.player;
  // XP 바 (상단 전체 — VS 스타일)
  ctx.fillStyle = '#0d0817';
  ctx.fillRect(0, 0, CANVAS_W, 18);
  ctx.fillStyle = '#2a1a3e';
  ctx.fillRect(2, 2, CANVAS_W - 4, 14);
  ctx.fillStyle = '#4fc3ff';
  ctx.fillRect(2, 2, (CANVAS_W - 4) * clamp(p.xp / p.xpNext, 0, 1), 14);
  ctx.font = '12px NeoDGM, monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.fillText(`LV ${p.level}`, CANVAS_W - 8, 13);

  // 타이머
  ctx.font = 'bold 26px NeoDGM, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1a1024';
  ctx.fillText(fmtTime(G.time), CANVAS_W / 2 + 2, 48);
  ctx.fillStyle = G.time >= RUN_TIME ? '#ff6060' : '#fff';
  ctx.fillText(fmtTime(G.time), CANVAS_W / 2, 46);

  // 처치/골드
  ctx.font = '14px NeoDGM, monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8dff5';
  ctx.fillText(`처치 ${G.kills}`, CANVAS_W - 12, 40);
  ctx.fillStyle = '#ffd75e';
  ctx.fillText(`${G.gold} G`, CANVAS_W - 12, 58);

  // 무기/패시브 아이콘 (좌상단)
  let ix = 8, iy = 26;
  for (const w of G.weapons) {
    const s = SPRITES[WEAPONS[w.id].icon];
    ctx.fillStyle = 'rgba(13, 8, 23, 0.7)';
    ctx.fillRect(ix - 2, iy - 2, 22, 22);
    ctx.strokeStyle = w.evolved ? '#ff8de1' : '#6b4fa0';
    ctx.strokeRect(ix - 2, iy - 2, 22, 22);
    const sc = Math.min(18 / s.w, 18 / s.h);
    ctx.drawImage(s.c, ix + (18 - s.w * sc) / 2, iy + (18 - s.h * sc) / 2, s.w * sc, s.h * sc);
    ctx.font = '9px NeoDGM, monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd75e';
    ctx.fillText(w.evolved ? '★' : w.level, ix + 19, iy + 19);
    ix += 26;
  }
  ix = 8; iy = 52;
  for (const id in G.passives) {
    const s = SPRITES[PASSIVES[id].icon];
    ctx.fillStyle = 'rgba(13, 8, 23, 0.7)';
    ctx.fillRect(ix - 2, iy - 2, 18, 18);
    const sc = Math.min(14 / s.w, 14 / s.h);
    ctx.drawImage(s.c, ix + (14 - s.w * sc) / 2, iy + (14 - s.h * sc) / 2, s.w * sc, s.h * sc);
    ctx.font = '8px NeoDGM, monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#b9a8d4';
    ctx.fillText(G.passives[id], ix + 15, iy + 15);
    ix += 21;
  }

  // 보스 체력바
  if (G.boss && !G.boss.dead) {
    const b = G.boss;
    ctx.fillStyle = 'rgba(13, 8, 23, 0.8)';
    ctx.fillRect(CANVAS_W / 2 - 220, CANVAS_H - 38, 440, 26);
    ctx.fillStyle = '#3a1020';
    ctx.fillRect(CANVAS_W / 2 - 216, CANVAS_H - 34, 432, 10);
    ctx.fillStyle = '#e04848';
    ctx.fillRect(CANVAS_W / 2 - 216, CANVAS_H - 34, 432 * clamp(b.hp / b.maxhp, 0, 1), 10);
    ctx.font = '11px NeoDGM, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb0b0';
    ctx.fillText(b.def.name, CANVAS_W / 2, CANVAS_H - 16);
  }

  // 배너
  if (G.banner) {
    ctx.globalAlpha = Math.min(1, G.banner.t);
    ctx.font = 'bold 22px NeoDGM, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1a1024';
    ctx.fillText(G.banner.text, CANVAS_W / 2 + 2, 112);
    ctx.fillStyle = '#ff8060';
    ctx.fillText(G.banner.text, CANVAS_W / 2, 110);
    ctx.globalAlpha = 1;
  }

  // 피격 플래시
  if (G.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200, 30, 30, ${G.hurtFlash * 0.25})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // 조작 안내 (초반 10초)
  if (G.time < 10) {
    ctx.globalAlpha = clamp(10 - G.time, 0, 1);
    ctx.font = '13px NeoDGM, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b9a8d4';
    ctx.fillText('WASD / 방향키 이동 · 공격은 자동 · ESC 일시정지 · M 음소거', CANVAS_W / 2, CANVAS_H - 52);
    ctx.globalAlpha = 1;
  }
}

/* ================= 메인 루프 ================= */
let lastT = 0;
function loop(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  if (mode === 'play') update(dt);
  render();
  requestAnimationFrame(loop);
}

/* ================= 시작 ================= */
function startRun(charId) {
  newGame(charId);
  mode = 'play';
}

UI.init({
  onStart: (charId) => startRun(charId),
  onResume: () => { mode = 'play'; },
  onQuit: () => { mode = 'title'; G = null; UI.toTitle(); },
});

requestAnimationFrame(loop);

/* ================= 스모크 테스트 (?smoke=1) ================= */
function debugGrantAll() {
  for (const id in WEAPONS) {
    let w = G.weapons.find(x => x.id === id);
    if (!w && G.weapons.length < 20) w = addWeapon(id);
    if (w) { w.level = WEAPONS[id].maxLevel; computeSpec(w); }
  }
  for (const id in PASSIVES) G.passives[id] = PASSIVES[id].maxLevel;
  computeStats();
}

if (SMOKE) {
  setTimeout(() => {
    try {
      UI.hideAll();
      startRun('knight');
      // 1단계: 90초 일반 플레이 시뮬레이션
      for (let i = 0; i < 5400; i++) {
        if (i % 60 === 0) { const a = rand(0, 6.28); smokeInput = { x: Math.cos(a), y: Math.sin(a) }; }
        if (mode === 'play') update(1 / 60);
      }
      const midState = { time: G.time.toFixed(1), level: G.player.level, kills: G.kills, enemies: G.enemies.length, died: mode === 'over' };
      // 2단계: 부활(갓모드) + 전 무기 만렙 + 전 진화 경로 테스트
      mode = 'play';
      debugGrantAll();
      for (let i = 0; i < 9; i++) openChest({ dead: false }); // 상자당 진화 1개씩
      for (let i = 0; i < 3600; i++) {
        if (mode === 'play') { G.player.hp = G.stats.maxhp; update(1 / 60); }
      }
      // 3단계: 보스 강제 소환 및 전투
      mode = 'play';
      spawnEnemy('reaper', { boss: true });
      for (let i = 0; i < 1800; i++) {
        if (mode === 'play') { G.player.hp = G.stats.maxhp; update(1 / 60); }
      }
      render();
      const evolved = G.weapons.filter(w => w.evolved).length;
      console.log('SMOKE_OK ' + JSON.stringify({
        mid: midState, time: G.time.toFixed(1), level: G.player.level, kills: G.kills,
        enemies: G.enemies.length, weapons: G.weapons.length, evolved, hp: Math.round(G.player.hp), gold: G.gold,
      }));
    } catch (err) {
      console.log('SMOKE_FAIL ' + (err && err.stack || err));
    }
  }, 300);
}
