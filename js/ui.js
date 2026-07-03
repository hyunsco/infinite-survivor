/* ============================================================
 * INFINITE SURVIVOR — DOM UI (타이틀/캐릭터선택/레벨업/상자/결과)
 * ============================================================ */
'use strict';

const UI = (() => {
  const $ = (id) => document.getElementById(id);
  const screens = ['screen-title', 'screen-select', 'screen-levelup', 'screen-chest', 'screen-pause', 'screen-over'];
  let handlers = {};
  let selectedChar = 0;
  let levelupCb = null;
  let chestCb = null;
  let chestReady = false;

  function hideAll() { screens.forEach(s => $(s).classList.add('hidden')); }
  function show(name) { $(name).classList.remove('hidden'); }

  // 스프라이트 → 미니 캔버스
  function iconCanvas(spriteName, px) {
    const s = SPRITES[spriteName];
    const c = document.createElement('canvas');
    const scale = Math.max(1, Math.floor(px / Math.max(s.w, s.h)));
    c.width = s.w * scale; c.height = s.h * scale;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(s.c, 0, 0, c.width, c.height);
    return c;
  }

  /* ============ 타이틀 ============ */
  function initTitle() {
    const start = () => {
      if ($('screen-title').classList.contains('hidden')) return;
      hideAll(); show('screen-select');
      renderCharDetail();
    };
    window.addEventListener('keydown', (e) => {
      if (!$('screen-title').classList.contains('hidden')) { e.preventDefault(); start(); }
    });
    $('screen-title').addEventListener('click', start);
  }

  /* ============ 캐릭터 선택 ============ */
  function initSelect() {
    const grid = $('char-grid');
    CHARACTERS.forEach((ch, i) => {
      const cell = document.createElement('div');
      cell.className = 'char-cell' + (i === 0 ? ' sel' : '');
      cell.appendChild(iconCanvas(ch.sprite, 44));
      const nm = document.createElement('div');
      nm.className = 'cname';
      nm.textContent = ch.name;
      cell.appendChild(nm);
      cell.addEventListener('click', () => {
        selectedChar = i;
        grid.querySelectorAll('.char-cell').forEach((c, j) => c.classList.toggle('sel', j === i));
        renderCharDetail();
      });
      grid.appendChild(cell);
    });
    $('btn-start').addEventListener('click', () => {
      hideAll();
      handlers.onStart(CHARACTERS[selectedChar].id);
    });
  }

  function renderCharDetail() {
    const ch = CHARACTERS[selectedChar];
    const w = WEAPONS[ch.weapon];
    const best = localStorage.getItem('is_best') || '-';
    $('char-detail').innerHTML =
      `<div class="dname">${ch.name}</div>` +
      `<div class="dweapon">시작 무기: ${w.name} — ${w.desc}</div>` +
      `<div class="dbonus">특성: ${ch.bonusText}</div>` +
      `<div class="ddesc">${ch.desc}</div>` +
      `<div class="ddesc" style="margin-top:4px;color:#7a6b94">최고 기록: ${best}</div>`;
  }

  /* ============ 레벨업 ============ */
  function showLevelUp(choices, cb) {
    levelupCb = cb;
    const box = $('levelup-choices');
    box.innerHTML = '';
    choices.forEach((c, i) => {
      const el = document.createElement('div');
      el.className = 'choice';
      el.appendChild(iconCanvas(c.icon, 40));
      const body = document.createElement('div');
      body.className = 'c-body';
      let tag = '';
      if (c.isEvo) tag = '<span class="c-evo">진화!</span>';
      else if (c.isNew) tag = '<span class="c-new">NEW!</span>';
      else if (c.lvl) tag = `<span class="c-lv">Lv.${c.lvl}</span>`;
      body.innerHTML = `<div class="c-name">${c.name} ${tag}</div><div class="c-desc">${c.desc}</div>`;
      el.appendChild(body);
      const key = document.createElement('div');
      key.className = 'c-key';
      key.textContent = `[${i + 1}]`;
      el.appendChild(key);
      el.addEventListener('click', () => pickLevelUp(i, choices));
      box.appendChild(el);
    });
    show('screen-levelup');
  }

  function pickLevelUp(i, choices) {
    if (!levelupCb) return;
    const cb = levelupCb; levelupCb = null;
    $('screen-levelup').classList.add('hidden');
    cb(choices[i]);
  }

  /* ============ 보물상자 ============ */
  function showChest(result, cb) {
    chestCb = cb; chestReady = false;
    const anim = $('chest-anim');
    const items = $('chest-items');
    const goldEl = $('chest-gold');
    const ok = $('btn-chest-ok');
    anim.innerHTML = ''; items.innerHTML = ''; goldEl.textContent = ''; ok.classList.add('hidden');
    anim.appendChild(iconCanvas('chest', 64));
    show('screen-chest');

    // 순차 공개 연출
    setTimeout(() => {
      anim.innerHTML = '';
      anim.appendChild(iconCanvas('chest_open', 64));
      result.items.forEach((it, i) => {
        setTimeout(() => {
          const row = document.createElement('div');
          row.className = 'chest-item';
          row.appendChild(iconCanvas(it.icon, 32));
          const body = document.createElement('div');
          body.innerHTML = `<div class="ci-name">${it.name}</div><div class="ci-sub">${it.sub}</div>`;
          row.appendChild(body);
          items.appendChild(row);
          if (typeof sfx === 'function') sfx('chestItem');
        }, 350 + i * 420);
      });
      setTimeout(() => {
        goldEl.textContent = `+ ${result.gold} 골드`;
        ok.classList.remove('hidden');
        chestReady = true;
      }, 350 + result.items.length * 420 + 200);
    }, 650);
  }

  function closeChest() {
    if (!chestReady || !chestCb) return;
    const cb = chestCb; chestCb = null;
    $('screen-chest').classList.add('hidden');
    cb();
  }

  /* ============ 일시정지 ============ */
  function showPause(info) {
    $('pause-stats').innerHTML = info;
    show('screen-pause');
  }

  /* ============ 게임오버 / 승리 ============ */
  function showOver(win, statsHtml) {
    const t = $('over-title');
    t.textContent = win ? '승리!' : '게임 오버';
    t.className = win ? 'win' : 'lose';
    $('over-stats').innerHTML = statsHtml;
    show('screen-over');
  }

  /* ============ 초기화 ============ */
  function init(h) {
    handlers = h;
    initTitle();
    initSelect();
    $('btn-resume').addEventListener('click', () => { $('screen-pause').classList.add('hidden'); handlers.onResume(); });
    $('btn-quit').addEventListener('click', () => { $('screen-pause').classList.add('hidden'); handlers.onQuit(); });
    $('btn-retry').addEventListener('click', () => { hideAll(); handlers.onStart(CHARACTERS[selectedChar].id); });
    $('btn-title').addEventListener('click', () => { hideAll(); show('screen-title'); });
    $('btn-chest-ok').addEventListener('click', closeChest);

    window.addEventListener('keydown', (e) => {
      // 레벨업 단축키 1~4
      if (!$('screen-levelup').classList.contains('hidden') && levelupCb) {
        const n = parseInt(e.key, 10);
        const els = $('levelup-choices').children.length;
        if (n >= 1 && n <= els) {
          els && document.querySelectorAll('#levelup-choices .choice')[n - 1].click();
        }
      }
      // 상자 확인
      if (!$('screen-chest').classList.contains('hidden') && (e.key === 'Enter' || e.key === ' ')) closeChest();
    });
  }

  function toTitle() { hideAll(); show('screen-title'); }

  return { init, hideAll, show, showLevelUp, showChest, showPause, showOver, toTitle, iconCanvas };
})();
