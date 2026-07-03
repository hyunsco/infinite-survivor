/* ============================================================
 * INFINITE SURVIVOR — 게임 데이터
 * Vampire Survivors 벤치마크 (wiki 검증 수치 기반)
 * ============================================================ */
'use strict';

/* ================= 캐릭터 (6종, 고유 특성 — VS 캐릭터 구조 벤치마크) ================= */
const CHARACTERS = [
  {
    id: 'knight', name: '기사 가론', sprite: 'ch_knight', weapon: 'whip',
    desc: '왕국 최후의 성기사. 단단한 갑주로 전선을 지킨다.',
    bonusText: '최대 체력 +20 / 받는 피해 -1',
    mods: { maxhpFlat: 20, armor: 1 },
  },
  {
    id: 'witch', name: '마녀 루나', sprite: 'ch_witch', weapon: 'wand',
    desc: '별을 읽는 어린 마녀. 경험이 빠르게 쌓인다.',
    bonusText: '경험치 획득 +25%',
    mods: { growth: 0.25 },
  },
  {
    id: 'rogue', name: '도적 카이', sprite: 'ch_rogue', weapon: 'knife',
    desc: '그림자 길드의 배신자. 손이 하나 더 있는 것처럼 던진다.',
    bonusText: '투사체 +1',
    mods: { amount: 1 },
  },
  {
    id: 'cleric', name: '사제 미엘', sprite: 'ch_cleric', weapon: 'aura',
    desc: '빛의 수도원 견습 사제. 성역이 그녀를 감싼다.',
    bonusText: '획득 반경 +25% / 재생 +0.3/s',
    mods: { magnet: 0.25, regen: 0.3 },
  },
  {
    id: 'hunter', name: '사냥꾼 로빈', sprite: 'ch_hunter', weapon: 'bow',
    desc: '숲의 명사수. 시위를 놓는 순간이 보이지 않는다.',
    bonusText: '이동속도 +10% / 투사체 속도 +20%',
    mods: { speed: 0.10, projspeed: 0.20 },
  },
  {
    id: 'berserker', name: '광전사 브록', sprite: 'ch_berserker', weapon: 'axe',
    desc: '북방 부족의 전사. 분노가 곧 무기다.',
    bonusText: '공격력 +25% / 이동속도 -5%',
    mods: { might: 0.25, speed: -0.05 },
  },
];

/* ================= 무기 (9종) =================
 * VS wiki 검증 수치: Whip 10→40/cd1.35, Knife 6.5→16.5/6발/관통3,
 * Garlic 5→15/area x2/cd1.3→1.0, King Bible 10→30/4권, Santa Water 10→40/4병/cd4.5,
 * Lightning 15→65/2→6발/cd4.5, Wand 10→30/4발, Axe 20→80/3개/관통7
 */
const WEAPONS = {
  whip: {
    name: '섬광 채찍', icon: 'ic_whip', maxLevel: 8,
    desc: '전방을 수평으로 벤다. 2레벨부터 뒤도 벤다.',
    base: { dmg: 10, cd: 1.35, amount: 1, area: 1, knock: 14, crit: 0.2, critMul: 2 },
    up: [
      { amount: 1, text: '참격 +1 (후방)' },
      { dmg: 5, text: '공격력 +5' },
      { dmg: 5, area: 0.1, text: '공격력 +5 / 범위 +10%' },
      { dmg: 5, text: '공격력 +5' },
      { dmg: 5, area: 0.1, text: '공격력 +5 / 범위 +10%' },
      { dmg: 5, text: '공격력 +5' },
      { dmg: 5, text: '공격력 +5' },
    ],
    evolve: { with: 'hollowheart', name: '핏빛 눈물', evoDesc: '치명타가 터지며 적중 시 체력을 흡수한다.' },
  },
  wand: {
    name: '비전 마탄', icon: 'pj_bolt', maxLevel: 8,
    desc: '가장 가까운 적에게 마력탄을 쏜다.',
    base: { dmg: 10, cd: 1.2, amount: 1, speed: 340, pierce: 1 },
    up: [
      { amount: 1, text: '마탄 +1' },
      { cd: -0.2, text: '쿨다운 -0.2초' },
      { amount: 1, text: '마탄 +1' },
      { dmg: 10, text: '공격력 +10' },
      { amount: 1, text: '마탄 +1' },
      { pierce: 1, text: '관통 +1' },
      { dmg: 10, text: '공격력 +10' },
    ],
    evolve: { with: 'tome', name: '성스러운 지팡이', evoDesc: '쿨다운이 사라진 마탄 폭풍.' },
  },
  knife: {
    name: '그림자 단검', icon: 'pj_knife', maxLevel: 8,
    desc: '바라보는 방향으로 단검을 던진다.',
    base: { dmg: 6.5, cd: 1.0, amount: 1, speed: 480, pierce: 1, crit: 0.3, critMul: 3 },
    up: [
      { amount: 1, text: '단검 +1' },
      { amount: 1, dmg: 1, text: '단검 +1 / 공격력 +1' },
      { amount: 1, text: '단검 +1' },
      { pierce: 1, dmg: 3, text: '관통 +1 / 공격력 +3' },
      { amount: 1, text: '단검 +1' },
      { amount: 1, dmg: 2, text: '단검 +1 / 공격력 +2' },
      { pierce: 1, dmg: 4, text: '관통 +1 / 공격력 +4' },
    ],
    evolve: { with: 'bracer', name: '천 개의 칼날', evoDesc: '끊임없이 쏟아지는 단검의 폭풍.' },
  },
  axe: {
    name: '파쇄 도끼', icon: 'pj_axe', maxLevel: 8,
    desc: '높이 던져 올린 도끼가 포물선을 그리며 적을 관통한다.',
    base: { dmg: 20, cd: 4.0, amount: 1, speed: 320, pierce: 7, crit: 0.3, critMul: 2 },
    up: [
      { amount: 1, text: '도끼 +1' },
      { dmg: 20, text: '공격력 +20' },
      { dmg: 10, text: '공격력 +10' },
      { pierce: 2, dmg: 10, text: '관통 +2 / 공격력 +10' },
      { amount: 1, text: '도끼 +1' },
      { dmg: 10, text: '공격력 +10' },
      { pierce: 2, dmg: 10, text: '관통 +2 / 공격력 +10' },
    ],
    evolve: { with: 'candle', name: '죽음의 나선', evoDesc: '도끼가 나선을 그리며 사방을 갈아버린다.' },
  },
  aura: {
    name: '성역', icon: 'ic_aura', maxLevel: 8,
    desc: '주변에 신성한 영역을 펼쳐 닿는 적을 태운다.',
    base: { dmg: 5, cd: 1.3, amount: 1, area: 1, radius: 64, knock: 5 },
    up: [
      { area: 0.4, dmg: 2, text: '범위 +40% / 공격력 +2' },
      { cd: -0.1, dmg: 1, text: '주기 -0.1초 / 공격력 +1' },
      { area: 0.2, dmg: 1, text: '범위 +20% / 공격력 +1' },
      { cd: -0.1, dmg: 2, text: '주기 -0.1초 / 공격력 +2' },
      { area: 0.2, dmg: 1, text: '범위 +20% / 공격력 +1' },
      { cd: -0.1, dmg: 1, text: '주기 -0.1초 / 공격력 +1' },
      { area: 0.2, dmg: 2, text: '범위 +20% / 공격력 +2' },
    ],
    evolve: { with: 'potion', name: '영혼 포식자', evoDesc: '거대해진 성역이 적의 생명을 흡수한다.' },
  },
  bible: {
    name: '수호의 마도서', icon: 'pj_book', maxLevel: 8,
    desc: '마도서가 주위를 공전하며 적을 쳐낸다.',
    base: { dmg: 10, cd: 3.0, amount: 1, speed: 2.2, duration: 3.0, radius: 80, knock: 10, area: 1 },
    up: [
      { amount: 1, text: '마도서 +1' },
      { speed: 0.3, area: 0.25, text: '회전속도 +30% / 범위 +25%' },
      { dmg: 10, text: '공격력 +10' },
      { amount: 1, text: '마도서 +1' },
      { speed: 0.3, area: 0.25, text: '회전속도 +30% / 범위 +25%' },
      { dmg: 10, text: '공격력 +10' },
      { amount: 1, duration: 1.0, text: '마도서 +1 / 지속 +1초' },
    ],
    evolve: { with: 'hourglass', name: '금단의 성서', evoDesc: '마도서가 영원히 공전한다.' },
  },
  holywater: {
    name: '성수 병', icon: 'pj_bottle', maxLevel: 8,
    desc: '성수를 던져 바닥에 불타는 성역을 만든다.',
    base: { dmg: 10, cd: 4.5, amount: 1, duration: 2.0, radius: 54, area: 1 },
    up: [
      { amount: 1, text: '성수 +1' },
      { area: 0.4, dmg: 10, text: '범위 +40% / 공격력 +10' },
      { duration: 0.5, text: '지속 +0.5초' },
      { amount: 1, text: '성수 +1' },
      { area: 0.4, dmg: 10, text: '범위 +40% / 공격력 +10' },
      { duration: 0.5, text: '지속 +0.5초' },
      { amount: 1, dmg: 10, text: '성수 +1 / 공격력 +10' },
    ],
    evolve: { with: 'orb', name: '라 보라', evoDesc: '거대한 성수 웅덩이가 적을 따라 흐른다.' },
  },
  lightning: {
    name: '뇌전 반지', icon: 'ic_lightning', maxLevel: 8,
    desc: '무작위 적에게 번개를 내리꽂는다.',
    base: { dmg: 15, cd: 4.5, amount: 2, radius: 34, area: 1 },
    up: [
      { amount: 1, text: '낙뢰 +1' },
      { dmg: 10, text: '공격력 +10' },
      { amount: 1, text: '낙뢰 +1' },
      { area: 1, dmg: 10, text: '범위 +100% / 공격력 +10' },
      { amount: 1, text: '낙뢰 +1' },
      { dmg: 15, text: '공격력 +15' },
      { amount: 1, area: 2, dmg: 15, text: '낙뢰 +1 / 범위 +200% / 공격력 +15' },
    ],
    evolve: { with: 'ring', name: '천둥의 고리', evoDesc: '낙뢰가 메아리치며 두 번 내리친다.' },
  },
  bow: {
    name: '바람의 활', icon: 'pj_arrow', maxLevel: 8,
    desc: '바라보는 방향으로 관통 화살을 쏜다.',
    base: { dmg: 12, cd: 1.6, amount: 1, speed: 440, pierce: 3, crit: 0.2, critMul: 2 },
    up: [
      { amount: 1, text: '화살 +1' },
      { dmg: 6, text: '공격력 +6' },
      { amount: 1, text: '화살 +1' },
      { pierce: 2, dmg: 6, text: '관통 +2 / 공격력 +6' },
      { amount: 1, text: '화살 +1' },
      { dmg: 6, text: '공격력 +6' },
      { pierce: 3, dmg: 8, text: '관통 +3 / 공격력 +8' },
    ],
    evolve: { with: 'boots', name: '폭풍의 활', evoDesc: '전후방으로 무한 관통 화살 일제사격.' },
  },
};

/* ================= 패시브 (12종 — VS 검증 수치) ================= */
const PASSIVES = {
  spinach: { name: '기력의 시금치', icon: 'ic_spinach', maxLevel: 5, per: { might: 0.10 }, text: '공격력 +10%' },
  armor: { name: '수호의 갑주', icon: 'ic_armor', maxLevel: 5, per: { armor: 1 }, text: '받는 피해 -1' },
  hollowheart: { name: '고동치는 심장', icon: 'ic_heart', maxLevel: 5, per: { maxhp: 0.2 }, text: '최대 체력 +20%' },
  potion: { name: '생명의 물약', icon: 'ic_potion', maxLevel: 5, per: { regen: 0.2 }, text: '체력 재생 +0.2/s' },
  tome: { name: '공허의 마도서', icon: 'ic_tome', maxLevel: 5, per: { cooldown: -0.08 }, text: '쿨다운 -8%' },
  candle: { name: '촛대의 빛', icon: 'ic_candle', maxLevel: 5, per: { area: 0.10 }, text: '공격 범위 +10%' },
  bracer: { name: '강철 팔찌', icon: 'ic_bracer', maxLevel: 5, per: { projspeed: 0.10 }, text: '투사체 속도 +10%' },
  hourglass: { name: '영겁의 모래시계', icon: 'ic_hourglass', maxLevel: 5, per: { duration: 0.10 }, text: '지속시간 +10%' },
  ring: { name: '분신의 반지', icon: 'ic_ring', maxLevel: 2, per: { amount: 1 }, text: '투사체 +1' },
  orb: { name: '인력의 보주', icon: 'ic_orb', maxLevel: 5, per: { magnet: 0.25 }, text: '획득 범위 +25%' },
  crown: { name: '왕의 왕관', icon: 'ic_crown', maxLevel: 5, per: { growth: 0.08 }, text: '경험치 +8%' },
  boots: { name: '질풍의 장화', icon: 'ic_boots', maxLevel: 5, per: { speed: 0.10 }, text: '이동속도 +10%' },
};

const WEAPON_SLOTS = 6;
const PASSIVE_SLOTS = 6;

/* ================= 몬스터 ================= */
const ENEMIES = {
  bat:      { name: '핏빛 박쥐', sprite: 'en_bat', hp: 6, speed: 86, dmg: 4, xp: 1, scale: 2, r: 10 },
  slime:    { name: '초록 슬라임', sprite: 'en_slime', hp: 14, speed: 38, dmg: 6, xp: 1, scale: 2, r: 11 },
  zombie:   { name: '썩은 좀비', sprite: 'en_zombie', hp: 24, speed: 46, dmg: 8, xp: 2, scale: 2, r: 11 },
  skeleton: { name: '해골 병사', sprite: 'en_skeleton', hp: 32, speed: 60, dmg: 10, xp: 2, scale: 2, r: 11 },
  spider:   { name: '독거미', sprite: 'en_spider', hp: 24, speed: 92, dmg: 9, xp: 3, scale: 2, r: 12 },
  ghost:    { name: '원혼', sprite: 'en_ghost', hp: 44, speed: 68, dmg: 12, xp: 4, scale: 2, r: 11, ghost: true },
  orc:      { name: '오크 전사', sprite: 'en_orc', hp: 110, speed: 44, dmg: 16, xp: 6, scale: 2.4, r: 15 },
  eye:      { name: '마안', sprite: 'en_eye', hp: 60, speed: 105, dmg: 14, xp: 5, scale: 2, r: 10 },
  golemite: { name: '돌 정령', sprite: 'en_golemite', hp: 190, speed: 32, dmg: 20, xp: 8, scale: 2.6, r: 15 },
  imp:      { name: '임프', sprite: 'en_imp', hp: 80, speed: 112, dmg: 16, xp: 6, scale: 2, r: 10 },
};

const BOSSES = {
  reaper:    { name: '사신 모르스', sprite: 'boss_reaper', hp: 4200, speed: 62, dmg: 26, xp: 120, scale: 3.4, r: 26, gold: 60 },
  golemking: { name: '골렘왕 바위심장', sprite: 'boss_golemking', hp: 13000, speed: 40, dmg: 34, xp: 250, scale: 3.8, r: 32, gold: 120 },
  dragon:    { name: '마룡 드라코', sprite: 'boss_dragon', hp: 30000, speed: 66, dmg: 44, xp: 500, scale: 4.0, r: 36, gold: 300, final: true },
};

/* ================= 웨이브 (15분 = 900초, 분당 1웨이브 — VS 구조) =================
 * interval: 스폰 간격(초), batch: 한번에 스폰 수, max: 동시 존재 상한
 */
const WAVES = [
  { min: 0,  types: ['bat', 'slime'], interval: 1.7, batch: 2, max: 30 },
  { min: 1,  types: ['bat', 'slime', 'zombie'], interval: 1.4, batch: 3, max: 55 },
  { min: 2,  types: ['zombie', 'skeleton', 'bat'], interval: 1.2, batch: 4, max: 80 },
  { min: 3,  types: ['skeleton', 'spider', 'zombie'], interval: 1.1, batch: 5, max: 100 },
  { min: 4,  types: ['spider', 'ghost', 'skeleton'], interval: 1.0, batch: 5, max: 110 },
  { min: 5,  types: ['ghost', 'zombie', 'spider'], interval: 1.0, batch: 5, max: 120 },
  { min: 6,  types: ['orc', 'ghost', 'skeleton'], interval: 1.0, batch: 5, max: 130 },
  { min: 7,  types: ['orc', 'imp', 'spider'], interval: 0.9, batch: 6, max: 140 },
  { min: 8,  types: ['eye', 'orc', 'ghost'], interval: 0.9, batch: 6, max: 150 },
  { min: 9,  types: ['eye', 'imp', 'golemite'], interval: 0.9, batch: 6, max: 160 },
  { min: 10, types: ['golemite', 'orc', 'eye'], interval: 0.85, batch: 7, max: 170 },
  { min: 11, types: ['imp', 'eye', 'golemite'], interval: 0.8, batch: 7, max: 180 },
  { min: 12, types: ['golemite', 'imp', 'orc', 'eye'], interval: 0.75, batch: 8, max: 190 },
  { min: 13, types: ['imp', 'golemite', 'eye', 'ghost'], interval: 0.7, batch: 8, max: 200 },
  { min: 14, types: ['golemite', 'imp', 'eye', 'orc', 'ghost'], interval: 0.65, batch: 9, max: 210 },
  { min: 15, types: ['imp', 'golemite', 'eye'], interval: 0.8, batch: 6, max: 180 },
];

const ENEMY_HARD_CAP = 300; // VS 검증: 300마리 초과 시 일반 스폰 중단

// 시간 이벤트: 링 스폰(포위), 엘리트, 보스
const EVENTS = [
  { t: 150, type: 'ring', enemy: 'bat', count: 24 },          // 2:30 박쥐 포위망
  { t: 180, type: 'elite', enemy: 'bat' },                    // 3:00 엘리트
  { t: 300, type: 'boss', boss: 'reaper' },                   // 5:00 보스 1
  { t: 390, type: 'elite', enemy: 'zombie' },                 // 6:30
  { t: 420, type: 'ring', enemy: 'spider', count: 28 },       // 7:00 거미 포위망
  { t: 480, type: 'elite', enemy: 'ghost' },                  // 8:00
  { t: 570, type: 'elite', enemy: 'orc' },                    // 9:30
  { t: 600, type: 'boss', boss: 'golemking' },                // 10:00 보스 2
  { t: 690, type: 'ring', enemy: 'ghost', count: 30 },        // 11:30 원혼 포위망
  { t: 720, type: 'elite', enemy: 'golemite' },               // 12:00
  { t: 780, type: 'ring', enemy: 'imp', count: 26 },          // 13:00
  { t: 810, type: 'elite', enemy: 'golemite' },               // 13:30
  { t: 870, type: 'elite', enemy: 'orc' },                    // 14:30
  { t: 900, type: 'boss', boss: 'dragon' },                   // 15:00 최종 보스
];

// 시간에 따른 적 체력 배율 (분당 +14%)
function enemyHpMult(t) { return 1 + (t / 60) * 0.14; }

/* ================= 레벨 곡선 (VS 검증) =================
 * Lv1→2: 5 XP, 이후 레벨당 +10 (Lv20까지), Lv21~40: +13, Lv41+: +16
 */
function xpForNext(level) {
  if (level < 20) return 5 + (level - 1) * 10;
  if (level < 40) return 5 + 19 * 10 + (level - 20) * 13;
  return 5 + 19 * 10 + 20 * 13 + (level - 40) * 16;
}

/* ================= 보물상자 (VS 검증: 순차 롤 5개 3% → 3개 10% → 1개) ================= */
const CHEST_ODDS = [
  { count: 5, p: 0.03 },
  { count: 3, p: 0.10 },
  { count: 1, p: 1.0 },
];
// 상자 골드 (VS 검증: 1개 100~200 / 3개 300~600 / 5개 500~1000 — 1/10 스케일)
const CHEST_GOLD = { 1: [10, 20], 3: [30, 60], 5: [50, 100] };

/* ================= XP 보석 (VS 검증: 파랑 ≤2, 초록 ≤9, 빨강 그 이상) ================= */
function gemSpriteFor(v) {
  if (v <= 2) return 'gem_blue';
  if (v <= 9) return 'gem_green';
  if (v <= 60) return 'gem_red';
  return 'gem_purple';
}
const GEM_CAP = 400; // VS 검증: 400개 초과 시 병합

/* ================= 기본 스탯 ================= */
const BASE_STATS = {
  maxhp: 100, regen: 0, armor: 0, speed: 1, might: 1, area: 1,
  projspeed: 1, duration: 1, amount: 0, cooldown: 1, magnet: 56, growth: 1,
};
const PLAYER_SPEED = 132; // px/s
const RUN_TIME = 900;     // 15분
