/* ============================================================
 * INFINITE SURVIVOR — 픽셀 스프라이트 (전부 코드로 창작한 도트)
 * 문자 그리드 → 오프스크린 캔버스로 베이크
 * ============================================================ */
'use strict';

const SPRITE_DEFS = {};
const SPRITES = {};

// 공통 아웃라인 색
const OUT = '#1a1024';

function def(name, palette, rows) {
  SPRITE_DEFS[name] = { palette, rows };
}

function bake(name) {
  const { palette, rows } = SPRITE_DEFS[name];
  const h = rows.length;
  const w = Math.max(...rows.map(r => r.length));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      g.fillStyle = palette[ch] || '#ff00ff';
      g.fillRect(x, y, 1, 1);
    }
  }
  SPRITES[name] = { c, w, h };
}

// 색조 변형 스프라이트 생성 (엘리트 등)
function tintSprite(src, name, color, strength) {
  const s = SPRITES[src];
  const c = document.createElement('canvas');
  c.width = s.w; c.height = s.h;
  const g = c.getContext('2d');
  g.drawImage(s.c, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = strength;
  g.fillStyle = color;
  g.fillRect(0, 0, s.w, s.h);
  SPRITES[name] = { c, w: s.w, h: s.h };
}

function drawSprite(g, name, x, y, scale, flip, alpha) {
  const s = SPRITES[name];
  if (!s) return;
  g.save();
  if (alpha !== undefined) g.globalAlpha = alpha;
  g.translate(Math.round(x), Math.round(y));
  if (flip) g.scale(-1, 1);
  g.drawImage(s.c, Math.round(-s.w * scale / 2), Math.round(-s.h * scale / 2), s.w * scale, s.h * scale);
  g.restore();
}

function drawSpriteRot(g, name, x, y, scale, rot, alpha) {
  const s = SPRITES[name];
  if (!s) return;
  g.save();
  if (alpha !== undefined) g.globalAlpha = alpha;
  g.translate(Math.round(x), Math.round(y));
  g.rotate(rot);
  g.drawImage(s.c, -s.w * scale / 2, -s.h * scale / 2, s.w * scale, s.h * scale);
  g.restore();
}

/* ================= 플레이어 캐릭터 (창작 디자인) ================= */

// 기사 가론 — 은빛 갑주 + 붉은 투구깃
def('ch_knight', { k: OUT, r: '#e04848', s: '#c8ced8', d: '#7a8494', v: '#20d8e8', g: '#ffd75e', b: '#6b4423' }, [
  '.....rr.....',
  '....rrrr....',
  '...kssssk...',
  '..kssssssk..',
  '..ksvvvvsk..',
  '..kssssssk..',
  '..kddddddk..',
  '.kdssssssdk.',
  '.kdssggssdk.',
  '.kdssggssdk.',
  '..kbbbbbbk..',
  '..kdd..ddk..',
  '..kdd..ddk..',
  '..kk....kk..',
]);

// 마녀 루나 — 보라 고깔모자 + 분홍 머리
def('ch_witch', { k: OUT, p: '#9a5fe0', P: '#6b3fae', h: '#ff9de1', f: '#ffdcb8', e: '#3a2555', r: '#453074', g: '#ffd75e' }, [
  '.....pp.....',
  '....pppp....',
  '...pppppp...',
  '.PPPPPPPPPP.',
  '..khhffhhk..',
  '..khfeefhk..',
  '..khffffhk..',
  '..krrrrrrk..',
  '.krrrggrrrk.',
  '.krrrggrrrk.',
  '.krrrrrrrrk.',
  '..krrrrrrk..',
  '..krrrrrrk..',
  '...kk..kk...',
]);

// 도적 카이 — 어둠 속 두건과 호박빛 눈
def('ch_rogue', { k: OUT, h: '#3f7a72', d: '#26504a', e: '#ffd75e', s: '#c04848', c: '#2a3844', w: '#c8ced8' }, [
  '....khhk....',
  '...khhhhk...',
  '..khhhhhhk..',
  '..khddddhk..',
  '..kdeddedk..',
  '..kssssssk..',
  '..kcccccck..',
  '.kcccccccck.',
  '.kwccccccwk.',
  '..kcccccck..',
  '..kcc..cck..',
  '..kcc..cck..',
  '..kk....kk..',
]);

// 사제 미엘 — 백금 성의와 황금 십자
def('ch_cleric', { k: OUT, h: '#e8b84f', f: '#ffdcb8', e: '#4a3568', w: '#f2ead8', g: '#ffd75e' }, [
  '....khhk....',
  '...khhhhk...',
  '..khhhhhhk..',
  '..khffffhk..',
  '..khfeefhk..',
  '..khffffhk..',
  '..kwwwwwwk..',
  '.kwwwggwwwk.',
  '.kwwggggwwk.',
  '.kwwwggwwwk.',
  '.kwwwwwwwwk.',
  '..kwwwwwwk..',
  '..kwwwwwwk..',
  '...kk..kk...',
]);

// 사냥꾼 로빈 — 초록 후드와 붉은 깃털
def('ch_hunter', { k: OUT, F: '#e04848', g: '#4f8f3f', d: '#2f5e28', f: '#e8c49a', e: '#2a1c10', l: '#8a6238', s: '#5c4228' }, [
  '...Fkggk....',
  '..FFkggggk..',
  '..kggggggk..',
  '..kgffffgk..',
  '..kgfeefgk..',
  '..kggggggk..',
  '..kllllllk..',
  '.klllsllllk.',
  '.kllslllllk.',
  '..klsllllk..',
  '..kdd..ddk..',
  '..kdd..ddk..',
  '..kk....kk..',
]);

// 광전사 브록 — 불꽃 머리와 전투 문신
def('ch_berserker', { k: OUT, h: '#e07830', s: '#d89a68', d: '#a8643c', e: '#2a1c10', w: '#4f9fd0', f: '#6b4423' }, [
  '.....hh.....',
  '....hhhh....',
  '...khhhhk...',
  '..kssssssk..',
  '..ksessesk..',
  '..kswsswsk..',
  '.kssssssssk.',
  '.ksdssssdsk.',
  '.kssssssssk.',
  '.kssddddssk.',
  '..kffffffk..',
  '..kff..ffk..',
  '..kss..ssk..',
  '..kk....kk..',
]);

/* ================= 몬스터 (창작 디자인) ================= */

// 핏빛 박쥐
def('en_bat', { k: OUT, p: '#8a5fc0', w: '#5c3f96', e: '#ff5050' }, [
  '.k...kk...k.',
  'kwk.kppk.kwk',
  'kwwkppppkwwk',
  '.kwwpeepwwk.',
  '..kwppppwk..',
  '...kpkkpk...',
  '....k..k....',
]);

// 초록 슬라임
def('en_slime', { g: '#5ed17a', d: '#2f9e4f', e: '#1a3a24', m: '#1a3a24', s: '#c8f0d0' }, [
  '....gggg....',
  '..gggggggg..',
  '.gsgggggggg.',
  '.ggeggggegg.',
  '.ggggmmgggg.',
  '.dggggggggd.',
  '.dddddddddd.',
  '..dddddddd..',
]);

// 썩은 좀비
def('en_zombie', { k: OUT, h: '#2f4a28', z: '#7aa05f', e: '#c03030', c: '#6b5a3f', C: '#4a3d28' }, [
  '...khhhhk...',
  '..khzzzzhk..',
  '..kzzzzzzk..',
  '..kzezzezk..',
  '..kzzCCzzk..',
  '..kcccccck..',
  '.kzcccccczk.',
  '.kzcCccCczk.',
  '..kcccccck..',
  '..kzz..zzk..',
  '..kzz..zzk..',
  '..kk....kk..',
]);

// 해골 병사
def('en_skeleton', { k: OUT, b: '#e8e4d8', d: '#b0a890', e: '#1a1024' }, [
  '...kbbbbk...',
  '..kbbbbbbk..',
  '.kbeebbeebk.',
  '..kbbbbbbk..',
  '...kdbdbk...',
  '....kbbk....',
  '..kbbbbbbk..',
  '.kbkbddbkbk.',
  '.kbkbbbbkbk.',
  '....kbbk....',
  '...kb..bk...',
  '...kb..bk...',
  '..kbk..kbk..',
]);

// 독거미
def('en_spider', { k: '#241812', s: '#4a3428', d: '#2a1c14', e: '#ff5050', m: '#c03030' }, [
  'k...k....k...k',
  '.k..k....k..k.',
  '..k.kssssk.k..',
  '...kssssssk...',
  '.kkksmssmskkk.',
  '..ksssmmsssk..',
  '...kssssssk...',
  '....kdeedk....',
  '....kddddk....',
  '.....k..k.....',
]);

// 원혼
def('en_ghost', { w: '#cfd8f0', d: '#8a98c8', e: '#2a3050' }, [
  '....wwww....',
  '..wwwwwwww..',
  '.wwwwwwwwww.',
  '.wweewweeww.',
  '.wwwwwwwwww.',
  '.wwwddddwww.',
  '.wwwwwwwwww.',
  '.wwwwwwwwww.',
  '.wwwwwwwwww.',
  '.ww.ww.ww.w.',
  '..w..ww..w..',
]);

// 오크 전사
def('en_orc', { k: OUT, g: '#5f9f3f', d: '#3f6b28', t: '#f2ead8', e: '#ff5050', c: '#6b4423', m: '#7a8494' }, [
  '..kggggggggk..',
  '.kggggggggggk.',
  '.kggeggggeggk.',
  '.kggggggggggk.',
  '.kgtggggggtgk.',
  '.kggddddddggk.',
  '.kmmggggggmmk.',
  'kgmmggggggmmgk',
  'kggkggggggkggk',
  'kggkgddddgkggk',
  '.kk.kcccck.kk.',
  '...kgg..ggk...',
  '...kgg..ggk...',
  '...kk....kk...',
]);

// 마안(魔眼)
def('en_eye', { k: OUT, w: '#e8e4d8', i: '#c03030', p: '#1a1024', v: '#e08a8a' }, [
  '...kkkk...',
  '..kwwwwk..',
  '.kwwvwwwk.',
  'kwwiiiiwwk',
  'kwiippiiwk',
  'kwiippiiwk',
  'kwwiiiiwwk',
  '.kwwwvwwk.',
  '..kwwwwk..',
  '...kkkk...',
]);

// 돌 정령
def('en_golemite', { k: OUT, r: '#8a8494', d: '#5a5564', m: '#4f8f3f', e: '#7ae0f0' }, [
  '..kmmrrrrk..',
  '.krmrrrrrrk.',
  '.krrerrerrk.',
  '.krrrrrrrrk.',
  '.kdrrddrrdk.',
  'krrkrrrrkrrk',
  'krdkrrrrkdrk',
  'kk.krrrrk.kk',
  '..krrddrrk..',
  '..krr..rrk..',
  '..krr..rrk..',
  '..kk....kk..',
]);

// 임프
def('en_imp', { k: OUT, r: '#d05848', d: '#962f28', h: '#f2ead8', e: '#ffd75e', w: '#7a2828' }, [
  '..h....h..',
  '..khrrhk..',
  '.krrrrrrk.',
  '.krerrerk.',
  '.krrddrrk.',
  '..krrrrk..',
  '.wkrrrrkw.',
  'wwkrddrkww',
  '..krrrrk..',
  '..kr..rk..',
  '..kr..rk..',
  '..kk..kk..',
]);

/* ================= 보스 ================= */

// 보스: 사신 모르스
def('boss_reaper', { k: OUT, r: '#2a1a3e', R: '#171026', s: '#e8e4d8', e: '#ff3050' }, [
  '......kkkk......',
  '.....krrrrk.....',
  '....krrrrrrk....',
  '....krssssrk....',
  '...krsseessrk...',
  '...krssssssrk...',
  '....krrrrrrk....',
  '...krrrrrrrrk...',
  '..krrrrrrrrrrk..',
  '..krrRrrrrRrrk..',
  '..krrrrrrrrrrk..',
  '..krrRrrrrRrrk..',
  '..krrrrrrrrrrk..',
  '...krrrrrrrrk...',
  '....krrrrrrk....',
  '....kr.rr.rk....',
  '....r..rr..r....',
]);

// 보스: 골렘왕 바위심장
def('boss_golemking', { k: OUT, r: '#9a94a4', d: '#6a6474', l: '#ff8a30', e: '#ff8a30', g: '#ffd75e' }, [
  '.....g..gg..g.....',
  '.....gggggggg.....',
  '....krrrrrrrrk....',
  '...krrrrrrrrrrk...',
  '...krrerrrrerrk...',
  '...krrrrddrrrrk...',
  '..krrlrrrrrrlrrk..',
  '.krrkrrrrrrrrkrrk.',
  '.krdkrrlrrlrrkdrk.',
  '.krrkrrrrrrrrkrrk.',
  '.kkk.krrrrrrk.kkk.',
  '....krrrrrrrrk....',
  '....krrlrrrlrrk...',
  '...krrk....krrk...',
  '...krrk....krrk...',
  '...kkkk....kkkk...',
]);

// 최종 보스: 마룡 드라코
def('boss_dragon', { k: OUT, W: '#6b2020', r: '#c04040', d: '#8a2828', w: '#e8a030', h: '#f2ead8', e: '#ffd75e' }, [
  'k..................k',
  'kk................kk',
  'kWWk............kWWk',
  'kWWk...khrrhk...kWWk',
  'kWWWk..krrrrk..kWWWk',
  '.kWWWkkrreerrkkWWWk.',
  '.kWWWkrrrrrrrrkWWWk.',
  '..kWWkrwwwwwwrkWWk..',
  '..kWkrrwwwwwwrrkWk..',
  '...kkrrrwwwwrrrkk...',
  '....krrrrrrrrrrk....',
  '....krrk....krrk....',
  '....kkkk....kkkk....',
  '......krr..rrk......',
  '.......krrrrk.......',
  '........kddk........',
]);

/* ================= 픽업 아이템 ================= */

function defGem(name, A, B, C) {
  def(name, { A, B, C }, [
    '..AAAA..',
    '.ABBBBA.',
    'ABBBBBBA',
    'ABBCCBBA',
    '.ABCCBA.',
    '.ABBBBA.',
    '..ABBA..',
    '...AA...',
  ]);
}
defGem('gem_blue', '#9af0ff', '#30a8d0', '#1a6890');
defGem('gem_green', '#b0ffb0', '#3fbf5f', '#1f7a38');
defGem('gem_red', '#ffb0b0', '#d04848', '#8a2020');
defGem('gem_purple', '#e8b0ff', '#a04fd0', '#5c2f96');

def('coin', { g: '#ffd75e', s: '#fff0b0', d: '#d0a030' }, [
  '..gggg..',
  '.gsgggd.',
  'gsgggggd',
  'gggggggd',
  'gggggggd',
  'gggggggd',
  '.ggggdd.',
  '..dddd..',
]);

def('chicken', { m: '#c87838', s: '#e8a058', b: '#f2ead8' }, [
  '..mmmm......',
  '.mmmmmmm....',
  '.msmmmmmm...',
  '.msmmmmmmbb.',
  '.mmmmmmmm.bb',
  '..mmmmmm....',
  '...mmmm.....',
]);

def('chest', { k: OUT, w: '#8a5a30', W: '#6b4423', g: '#ffd75e' }, [
  '..kkkkkkkkkk..',
  '.kwwwwwwwwwwk.',
  'kwwwwwwwwwwwwk',
  'kggggggggggggk',
  'kwwwwwggwwwwwk',
  'kWWWWWggWWWWWk',
  'kWWWWWWWWWWWWk',
  'kWWWWWWWWWWWWk',
  'kggggggggggggk',
  '.kkkkkkkkkkkk.',
]);

def('chest_open', { k: OUT, w: '#8a5a30', W: '#6b4423', g: '#ffd75e', s: '#fff0b0' }, [
  '.kkkkkkkkkkkk.',
  'kwwwwwwwwwwwwk',
  'kggggggggggggk',
  '.kssssssssssk.',
  'kggsggggsggggk',
  'kWWWWWWWWWWWWk',
  'kWWWWWWWWWWWWk',
  'kggggggggggggk',
  '.kkkkkkkkkkkk.',
]);

def('magnet_item', { r: '#e04848', b: '#4f9fd0', s: '#c8ced8' }, [
  '.ss....ss.',
  '.rr....bb.',
  '.rr....bb.',
  '.rr....bb.',
  '.rrr..bbb.',
  '..rrrrbb..',
  '...rrrb...',
]);

def('moneybag', { k: OUT, b: '#a07038', d: '#7a5228', g: '#ffd75e' }, [
  '....gg....',
  '...kddk...',
  '..kbbbbk..',
  '.kbbbbbbk.',
  '.kbbggbbk.',
  '.kbbggbbk.',
  '.kbbbbbbk.',
  '..kbbbbk..',
  '...kkkk...',
]);

/* ================= 무기 투사체 ================= */

def('pj_knife', { k: OUT, b: '#6b4423', s: '#c8ced8', w: '#f2ead8' }, [
  '..ssssssw.',
  'bbksssssww',
  '..ssssssw.',
]);

def('pj_axe', { b: '#6b4423', s: '#c8ced8' }, [
  '.....bb...',
  '.ssssbb...',
  'sssssbb...',
  'sssssbb...',
  '.ssssbb...',
  '..ss.bb...',
  '.....bb...',
  '.....bb...',
  '.....bb...',
]);

def('pj_bolt', { p: '#ff8de1', P: '#c04fd0', w: '#ffffff' }, [
  '..ppp..',
  '.pPPPp.',
  'pPPwPPp',
  'pPwwwPp',
  'pPPwPPp',
  '.pPPPp.',
  '..ppp..',
]);

def('pj_arrow', { s: '#8a6238', h: '#c8ced8', f: '#5ed17a' }, [
  'ff.......hh.',
  'ffsssssssshh',
  'ff.......hh.',
]);

def('pj_bottle', { c: '#8a6238', g: '#c8dce8', b: '#4f9fd0', w: '#ffffff' }, [
  '...cc...',
  '...cc...',
  '..gggg..',
  '.gggggg.',
  '.gbwbbg.',
  '.gbbbbg.',
  '.gbbbbg.',
  '..gggg..',
]);

def('pj_book', { c: '#30a8d0', d: '#1a6890', p: '#f2ead8' }, [
  '.cccccccc.',
  'cppppppppc',
  'cppppppppc',
  'cppppppppc',
  'cccccccccc',
  'dddddddddd',
]);

def('pj_spark', { y: '#fff0b0', Y: '#ffd75e' }, [
  '..y..',
  '.yYy.',
  'yYYYy',
  '.yYy.',
  '..y..',
]);

/* ================= UI 아이콘 ================= */

def('ic_whip', { w: '#f2ead8', s: '#c8ced8', g: '#ffd75e' }, [
  '........ww',
  '......www.',
  '....wwww..',
  '..swwww...',
  '.sswww....',
  '.ssww.....',
  'gss.......',
  'gg........',
]);

def('ic_aura', { g: '#ffd75e', y: '#fff0b0' }, [
  '...gggg...',
  '..g....g..',
  '.g..yy..g.',
  'g..yyyy..g',
  'g..yyyy..g',
  '.g..yy..g.',
  '..g....g..',
  '...gggg...',
]);

def('ic_lightning', { y: '#ffd75e', Y: '#fff0b0' }, [
  '....yyyy',
  '...yyyy.',
  '..yyyy..',
  '.yyyyyyy',
  '....yyy.',
  '...yyy..',
  '..yYy...',
  '.yyy....',
  'yy......',
]);

def('ic_spinach', { g: '#3fbf5f', d: '#1f7a38', s: '#8a6238' }, [
  '..gg..gg..',
  '.ggggggggg',
  '.gggddggg.',
  '..ggggggg.',
  '...gdggg..',
  '....ss....',
  '....ss....',
]);

def('ic_armor', { k: OUT, s: '#c8ced8', d: '#7a8494' }, [
  '.ss.....ss.',
  'sssskkssss.',
  'ssssssssss.',
  '.ssssssss..',
  '.ssdssdss..',
  '.sssssss...',
  '..ssssss...',
  '..sdssds...',
  '...ssss....',
]);

def('ic_heart', { r: '#e04848', s: '#ff9d9d', d: '#8a2020' }, [
  '..rr..rr..',
  '.rsrrrrrr.',
  'rssrrrrrrr',
  'rsrrrrrrrr',
  '.rrrrrrrd.',
  '..rrrrrd..',
  '...rrrd...',
  '....rr....',
]);

def('ic_potion', { c: '#8a6238', w: '#c8dce8', r: '#e04848' }, [
  '...cc...',
  '...ww...',
  '...ww...',
  '..wrrw..',
  '.wrrrrw.',
  'wrrrrrrw',
  'wrrrrrrw',
  '.wrrrrw.',
  '..wwww..',
]);

def('ic_tome', { c: '#30a8d0', d: '#1a6890', p: '#f2ead8', g: '#ffd75e' }, [
  '.cccccccc.',
  'cppppppppc',
  'cpgppppgpc',
  'cppppppppc',
  'cppppppppc',
  'cccccccccc',
  'dddddddddd',
]);

def('ic_candle', { y: '#ffd75e', Y: '#fff0b0', w: '#f2ead8', g: '#d0a030' }, [
  '....y...',
  '...yYy..',
  '...yYy..',
  '....w...',
  '..wwww..',
  '..wwww..',
  '..wwww..',
  '..wwww..',
  '.gggggg.',
  'gggggggg',
]);

def('ic_bracer', { k: OUT, s: '#c8ced8', d: '#7a8494', b: '#6b4423' }, [
  '.kssssk.',
  'kssssssk',
  'ksbbbbsk',
  'kssssssk',
  'kssssssk',
  'ksbbbbsk',
  'kssssssk',
  '.kssssk.',
]);

def('ic_hourglass', { g: '#d0a030', w: '#f2ead8', y: '#ffd75e' }, [
  'ggggggggg',
  '.wyyyyyw.',
  '..wyyyw..',
  '...wyw...',
  '....w....',
  '...w.w...',
  '..w.y.w..',
  '.wyyyyyw.',
  'ggggggggg',
]);

def('ic_ring', { g: '#ffd75e', s: '#c8ced8' }, [
  '..ggg.....',
  '.g...g....',
  'g..sssg...',
  'g.s...s...',
  'g.s...s...',
  '.gs...s...',
  '..gsss....',
  '...sss....',
]);

def('ic_orb', { b: '#4f9fd0', B: '#2a6898', w: '#ffffff' }, [
  '..bbbb..',
  '.bwwbbb.',
  'bwwbbbbB',
  'bwbbbbbB',
  'bbbbbbBB',
  'bbbbbBBB',
  '.bbBBBB.',
  '..BBBB..',
]);

def('ic_crown', { g: '#ffd75e', d: '#d0a030', r: '#e04848' }, [
  'g...gg...g',
  'g..gggg..g',
  'gg.gggg.gg',
  'gggggggggg',
  'ggrggrggrg',
  'gggggggggg',
  'dddddddddd',
]);

def('ic_boots', { k: OUT, b: '#8a6238', d: '#6b4423', w: '#f2ead8' }, [
  '.kbb..kbb.',
  '.kbb..kbb.',
  '.kbb..kbb.',
  '.kbbk.kbbk',
  'kbbbk.kbbb',
  'kdddk.kddd',
  'kkkkk.kkkk',
]);

def('shadow', { d: 'rgba(0,0,0,0.35)' }, [
  '..dddddd..',
  '.dddddddd.',
  '..dddddd..',
]);

/* ================= 베이크 ================= */
function bakeAllSprites() {
  for (const name in SPRITE_DEFS) bake(name);
  // 엘리트/피격 변형
  tintSprite('en_bat', 'en_bat_elite', '#ffd75e', 0.35);
  tintSprite('en_ghost', 'en_ghost_elite', '#ffd75e', 0.35);
  tintSprite('en_orc', 'en_orc_elite', '#ffd75e', 0.35);
  tintSprite('en_golemite', 'en_golemite_elite', '#ffd75e', 0.35);
  tintSprite('en_zombie', 'en_zombie_elite', '#ffd75e', 0.35);
  tintSprite('en_spider', 'en_spider_elite', '#ffd75e', 0.35);
}

if (typeof document !== 'undefined') bakeAllSprites();
