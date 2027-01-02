// ───────── 設計図の機体の武器と部品（1機につき主武装5種、頭・腕・肩・背中も5種ずつ） ─────────
// 効果の書き方：1が基準のものは掛け算、0が基準のものは大きいほうをとる
const MOD0 = { hp: 1, en: 1, regen: 1, walk: 1, boost: 1, air: 1, jump: 1, jumpC: 1, dashC: 1, dashV: 1, spread: 1, spd: 1, reload: 1, pod: 1, guardC: 1, front: 1, melee: 1, mst: 1, poise: 1, still: 1, crit: 0, jg: 0, reach: 0, ecm: 0, barrier: 0, glide: 0, cloak: 0, gwalk: 0, mmark: 0, smark: 0, pm: 0, ram: 0, thorn: 0, winch: 0 };
// 頭
const HEADS = [
  { m: ['visor'], n: 'バイザーヘルメット', t: '頭を守る厚い装甲。耐久力が10%増える', e: { hp: 1.1 } },
  { m: ['scope'], n: '照準カメラ', t: '15%の確率で、撃った弾の威力が2倍になる', e: { crit: 0.15 } },
  { m: ['range'], n: 'レーザー測距器', t: '弾が30%速く飛び、ばらつきが半分になる', e: { spd: 1.3, spread: 0.5 } },
  { m: ['comms'], n: '長距離通信アンテナ', t: '肩の装備が30%早く使えるようになる', e: { pod: 0.7 } },
  { m: ['jam'], n: '電子妨害装置', t: '敵の弾とミサイルが、曲がって追ってこなくなる', e: { ecm: 1 } },
];
// 腕。u があるものは、射撃と同時に自動で撃つ
const AK = {
  light: { t: '前からの傷を12%減らす。シールドを張っても足が遅くならない', e: { front: 0.88, gwalk: 1 } },
  heavy: { t: '前からの傷を25%減らす。そのぶん足は6%遅い', e: { front: 0.75, guardC: 0.6, walk: 0.94, boost: 0.94 } },
  gen: { t: 'シールドで受けても、エネルギーがほとんど減らない', e: { guardC: 0.12, front: 0.94 } },
  buck: { t: '弾をはね返せる時間が2倍に伸びる', e: { jg: 0.48 } },
  blade: { t: '左腕の格闘が35%強くなり、遠くまで届く', e: { melee: 1.35, reach: 4 } },
  lblade: { t: '左腕から光の刃が伸びる。格闘の威力が55%増える', e: { melee: 1.55, reach: 3.5 } },
  gaunt: { t: '格闘の威力が25%、よろけさせる力が60%増える', e: { melee: 1.25, mst: 1.6 } },
  scan: { t: '殴った敵に8秒のあいだ印をつける。印の敵は受ける傷が30%増える', e: { mmark: 8 } },
  tune: { t: '照準を細かく直す。弾が25%速く、ほとんどばらつかない', e: { spd: 1.25, spread: 0.2 } },
  calm: { t: '反動を打ち消す。弾のばらつきが半分になり、よろけにくい', e: { spread: 0.5, poise: 1.4 } },
  ram: { t: '格闘の威力が35%増え、敵を大きく吹き飛ばす', e: { melee: 1.35, ram: 1 } },
  claw: { t: '敵のシールドを貫いて切り裂く。格闘の威力が45%増える', e: { melee: 1.45, pm: 1, reach: 1 } },
  spike: { t: '格闘の威力が45%増える。殴ってきた敵も、とげで傷つく', e: { melee: 1.45, thorn: 90 } },
  plate: { t: '耐久力が18%増える', e: { hp: 1.18 } },
  winch: { t: '離れた敵への格闘が、ワイヤーで引き寄せる攻撃に変わる', e: { winch: 1 } },
  bipod: { t: '足を止めて撃つと、威力が25%増える', e: { still: 1.25 } },
  desig: { t: '撃って当てた敵に印をつける。印の敵は受ける傷が30%増える', e: { smark: 1 } },
  burner: { t: '近づいた敵を、射撃と同時に自動で焼く', e: {}, u: { k: 'flame', cd: 0.09, dmg: 11, st: 4, near: 36 } },
  laser: { t: '射撃と同時に、細いレーザーを自動で撃ち足す', e: {}, u: { k: 'gun', cd: 0.55, spd: 420, dmg: 44, st: 14, w: 0.9, len: 13, turn: 0.6, sfx: 'pew' } },
  cannon: { t: '射撃と同時に、1.5秒ごとに砲弾を撃ち足す', e: {}, u: { k: 'gun', cd: 1.5, spd: 300, dmg: 118, st: 60, w: 2, len: 9, splash: 9, turn: 0.4, sfx: 'thump' } },
  shcan: { t: '前からの傷を12%減らし、2秒ごとに砲弾も撃ち足す', e: { front: 0.88 }, u: { k: 'gun', cd: 2, spd: 300, dmg: 105, st: 55, w: 1.8, len: 9, splash: 8, turn: 0.4, sfx: 'thump' } },
  rpod: { t: '射撃と同時に、2.4秒ごとにロケットを3発撃ち足す', e: {}, u: { k: 'gun', cd: 2.4, burst: 3, gap: 0.09, spd: 200, dmg: 58, st: 30, w: 1.5, len: 6, spread: 0.03, splash: 8, sfx: 'missile', rkt: 1 } },
  gl: { t: '射撃と同時に、1.8秒ごとに榴弾を山なりに投げる', e: {}, u: { k: 'lob', cd: 1.8, n: 1, gap: 0, T: 0.8, sp: 3, dmg: 135, st: 70, splash: 14, sfx: 'thump' } },
  dart: { t: '射撃と同時に、プラズマの矢を2本ずつ撃ち足す', e: {}, u: { k: 'gun', cd: 0.8, burst: 2, gap: 0.1, spd: 400, dmg: 40, st: 16, w: 1, len: 10, turn: 1.4, sfx: 'pew' } },
  flash: { t: '射撃と同時に、3.2秒ごとに敵の動きを一瞬止める閃光を撃つ', e: {}, u: { k: 'gun', cd: 3.2, spd: 330, dmg: 40, st: 260, w: 2.6, len: 6, splash: 12, turn: 1.2, sfx: 'zap' } },
  salvo: { t: '射撃と同時に、小さな弾を3発ずつ撃ち足す', e: {}, u: { k: 'gun', cd: 0.9, burst: 3, gap: 0.06, spd: 340, dmg: 24, st: 10, w: 0.8, len: 9, spread: 0.01, turn: 0.4, sfx: 'pew' } },
};
// 肩。「肩」ボタンで使う
const SK = {
  missile: { cd: 9, s: 'ミサイル', t: '8発のミサイルが敵を追いかける', k: 'missile', n: 8, gap: 0.06, dmg: 50, ai: 1 },
  micro: { cd: 10, s: 'マイクロ', t: '小型ミサイル16発を一度に放つ', k: 'missile', n: 16, gap: 0.04, dmg: 27, splash: 6, ai: 1 },
  siege: { cd: 10, s: 'ロケット', t: '大型ロケット6発を続けて撃ちこむ', k: 'gun', burst: 6, gap: 0.12, spd: 205, dmg: 92, st: 50, w: 2.2, len: 7, spread: 0.018, splash: 13, rkt: 1, turn: 0.5, sfx: 'bazooka', ai: 1 },
  mortar: { cd: 9, s: '迫撃砲', t: '山なりに4発。建物の向こうにも落ちる', k: 'lob', n: 4, gap: 0.14, T: 1.25, sp: 8, dmg: 115, st: 70, splash: 17, sfx: 'thump', ai: 1 },
  drone: { cd: 14, s: 'ドローン', t: 'ドローン4機が敵を囲み、撃ち続ける', k: 'drone', N: 4, dmg: 28, ai: 1 },
  nest: { cd: 14, s: 'ドローン', t: '小型ドローン6機が敵に群がる', k: 'drone', N: 6, dmg: 20, ai: 1 },
  strike: { cd: 17, s: '砲撃要請', t: '狙った敵の上に、空から光の柱を落とす', k: 'orbit', dmg: 40, st: 26, r: 12 },
  flash: { cd: 12, s: '閃光', t: 'まわりの敵の動きを止め、飛んでくる弾も消す', k: 'emp', dmg: 35, r: 46 },
  ciws: { cd: 16, s: '迎撃砲', t: '10秒のあいだ、敵の弾を撃ち落とし、近い敵も撃つ', k: 'ciws', T: 10, dmg: 10, ai: 1 },
  flak: { cd: 9, s: '対空砲', t: '狙った敵のまわりで12発が炸裂する。飛ぶ敵にも当たる', k: 'flak', n: 12, dmg: 42, st: 26, ai: 1 },
  mark: { cd: 15, s: '索敵', t: 'まわりの敵すべてに8秒のあいだ印をつけ、受ける傷を30%増やす', k: 'mark', T: 8 },
  hack: { cd: 16, s: '傍受', t: '敵の通信に割りこみ、4.5秒のあいだ攻撃をやめさせる。巨大兵器には効かない', k: 'hack', T: 4.5 },
  jam: { cd: 15, s: '妨害', t: '8秒のあいだ、敵の狙いを大きく外させる', k: 'jam', T: 8, ai: 1 },
  chaff: { cd: 11, s: 'チャフ', t: 'まわりの弾をすべて消し、4秒のあいだ敵の狙いを外させる', k: 'chaff', T: 4 },
  decoy: { cd: 15, s: 'おとり', t: '7秒のあいだ、敵がおとりを狙うようになる', k: 'decoy', T: 7 },
  camo: { cd: 16, s: '迷彩', t: '7秒のあいだ姿を消す。撃っても見つからない', k: 'camo', T: 7 },
  leap: { cd: 6, s: '大跳躍', t: '高く跳び上がる。飛び出す炎で、近くの敵を吹き飛ばす', k: 'leap', dmg: 130 },
};
// 背中
const BK = {
  mob: { t: '歩く速さが12%、エネルギーの戻りが20%増える', e: { walk: 1.12, boost: 1.05, regen: 1.2 } },
  jump: { t: '高く速く飛び上がる。上昇に使うエネルギーは半分', e: { jump: 1.4, jumpC: 0.5 } },
  core: { t: '4秒のあいだ傷つかなければ、耐久力の20%を受け止める膜が張り直る', e: { barrier: 0.2 } },
  cargo: { t: '弾の戻りが35%速くなる', e: { reload: 1.35 } },
  wing: { t: '空を走る速さが30%増え、落ちるときは滑空する', e: { glide: 1, air: 1.3 } },
  cloak: { t: '2.5秒のあいだ攻撃しないと姿が消え、敵に狙われなくなる', e: { cloak: 1 } },
  batt: { t: '肩の装備が25%早く戻り、エネルギーの量が15%増える', e: { pod: 0.75, en: 1.15 } },
  reactor: { t: 'エネルギーの量が40%増える', e: { en: 1.4 } },
  genw: { t: 'エネルギーの量が25%増え、落ちるときは滑空する', e: { en: 1.25, glide: 1 } },
  dash: { t: 'ダッシュが20%速くなり、使うエネルギーは半分になる', e: { dashC: 0.5, dashV: 1.2 } },
  dashw: { t: 'ブーストの速さが18%増える', e: { boost: 1.18 } },
  armor: { t: '耐久力が12%、エネルギーの量が12%増える', e: { hp: 1.12, en: 1.12 } },
  stab: { t: '撃ってもぶれない。弾が15%速く、ほとんどばらつかない', e: { spread: 0.1, spd: 1.15 } },
  after: { t: '上昇とダッシュに使うエネルギーが40%減る', e: { jumpC: 0.6, dashC: 0.6 } },
};
// ── 主武装のもとになる性能 ──
const WB = {
  rotary: { k: 'gun', ammo: 100, rt: 0.068, cd: 0.06, spd: 340, dmg: 17, st: 8, w: 0.62, len: 9, spread: 0.022, turn: 0.35, sfx: 'gat', shell: 1, auto: 1, rng: [0, 135], ai: 1.8 },
  scatter: { k: 'gun', n: 9, ammo: 6, rt: 1.05, cd: 0.58, spd: 320, dmg: 27, st: 18, w: 0.95, len: 9, spread: 0.072, life: 0.32, push: 9, sfx: 'scatter', rng: [0, 52], ai: 2.4 },
  beam: { k: 'beam', ammo: 60, rt: 0.085, cd: 0.1, dmg: 24, st: 8, auto: 1, rng: [0, 170], ai: 1.6 },
  rail: { k: 'rail', ammo: 3, rt: 2.4, cd: 0.95, dmg: 260, st: 110, sfx: 'rail', kick: 14, rng: [20, 260], ai: 2 },
  auto: { k: 'gun', ammo: 42, rt: 0.15, cd: 0.13, spd: 350, dmg: 34, st: 16, w: 1.05, len: 10, spread: 0.014, turn: 0.4, sfx: 'pew', auto: 1, rng: [0, 170], ai: 1.9 },
  carb: { k: 'gun', ammo: 12, rt: 0.6, cd: 0.42, burst: 3, gap: 0.065, spd: 420, dmg: 32, st: 13, w: 0.95, len: 13, spread: 0.006, turn: 0.7, sfx: 'pew', rng: [0, 190], ai: 2 },
  canon: { k: 'gun', ammo: 5, rt: 1.5, cd: 0.85, spd: 330, dmg: 185, st: 95, w: 2.4, len: 12, splash: 10, turn: 0.4, sfx: 'bazooka', kick: 15, rng: [0, 200], ai: 1.8 },
  rocket: { k: 'gun', burst: 8, gap: 0.07, ammo: 2, rt: 4.2, cd: 0.9, spd: 195, dmg: 48, st: 28, w: 1.6, len: 6, spread: 0.032, splash: 9, sfx: 'missile', rkt: 1, turn: 0.3, rng: [15, 150], ai: 1.4 },
  charge: { k: 'charge', ammo: 6, rt: 1, cd: 0.34, spd: 460, dmg: 80, st: 36, w: 1.5, len: 18, sfx: 'beam', rng: [0, 210], ai: 1.9 },
  melee: { k: 'melee', ammo: 1, rt: 0.01, cd: 0.12, dmg: 165, set: 'slash', reach: 3, sp: 1, rng: [0, 62], ai: 1.7 },
};
const wp = (m, o, base, name, s, t, x) => ({ ...WB[base], m: [m, o], name, s, note: t, ...x }), pt = (K, k, n, m, o) => ({ ...K[k], num: K[k].n, kind: k, n, m: [m, o] });
const aP = (...a) => pt(AK, ...a), sP = (...a) => pt(SK, ...a), bP = (...a) => pt(BK, ...a);
const MODS = {
  u1: {
    w: [
      wp('rotary', {}, 'rotary', '重ガトリング砲', 'ガトリング', '弾をばらまいて足を止める', { dmg: 18 }),
      wp('shotgun', {}, 'scatter', 'プラズマショットガン', '散弾', '9発を扇のように撃つ。近いほど効く'),
      wp('laser', {}, 'beam', '高出力レーザー砲', 'レーザー', '押している間、焼き切る光を当て続ける'),
      wp('pods', { rail: 1 }, 'rail', '二連リニアレールガン', 'レールガン', '左右から2発続けて、敵も壁も貫く弾を撃つ', { twin: 1, dmg: 150, st: 70, kick: 9 }),
      wp('dual', { c: 'b' }, 'auto', '二連オートキャノン', '機関砲', '2本の砲で同時に撃ち続ける', { all: 1, dmg: 20, st: 11 }),
    ],
    a: [aP('light', '軽量シールド', 'shieldS'), aP('heavy', '重防爆シールド', 'shieldL'), aP('blade', '近接ブレード', 'blade'), aP('gaunt', '強化ガントレット', 'gaunt', { c: 'b' }), aP('burner', '下部プラズマバーナー', 'burner')],
    s: [sP('missile', '多連装ミサイルポッド', 'box6', { c: 'b' }), sP('drone', '偵察ドローン発射機', 'box4', { c: 'b' }), sP('micro', 'マイクロミサイルラック', 'bundle'), sP('mortar', '支援迫撃砲', 'mortar'), sP('ciws', 'ミサイル迎撃砲', 'turret')],
    b: [bP('mob', '標準機動パック', 'mob'), bP('jump', '高出力ジャンプスラスター', 'jump'), bP('core', 'シールド発生コア', 'core'), bP('cargo', '補助燃料・弾薬パック', 'cargo'), bP('wing', '重飛行ウイング', 'wing')],
  },
  u2: {
    w: [
      wp('shotgun', { c: 's' }, 'scatter', '戦術プラズマショットガン', '散弾', '走りながら撃てる軽い散弾。すばやく連射できる', { n: 7, cd: 0.4, dmg: 24, ammo: 7, rt: 0.85 }),
      wp('smg', {}, 'rotary', '消音サブマシンガン', '機銃', '音が小さい。姿を消したまま撃てる', { ammo: 60, dmg: 15, cd: 0.055, rt: 0.07, spread: 0.018, quiet: 1, sfx: 'talk' }),
      wp('pistol', {}, 'carb', '偵察レーザーピストル', 'ピストル', '当てた敵に印をつける。印の敵は受ける傷が30%増える', { burst: 0, ammo: 10, rt: 0.55, cd: 0.26, dmg: 58, st: 22, mark: 6, turn: 1.1 }),
      wp('carbine', {}, 'carb', '高速カービン', 'カービン', '3発ずつ速い弾を撃つ。遠くでもよく当たる', { spd: 470 }),
      wp('armblade', {}, 'melee', 'アームブレード', '腕刀', '前腕の刃で、とても速く3段まで斬る', { dmg: 125, sp: 1.35, reach: 1.5 }),
    ],
    a: [aP('light', '軽量シールド', 'shieldS'), aP('scan', '解析ガントレット', 'gaunt', { scan: 1 }), aP('blade', '熱感知ブレード', 'blade'), aP('winch', 'ワイヤーウインチ', 'winch'), aP('laser', '下部レーザー', 'lgun')],
    s: [sP('drone', '偵察ドローン発射機', 'box6', { c: 'a' }), sP('strike', '戦術レーザー指示器', 'eye'), sP('mark', 'センサーアンテナ', 'dish'), sP('jam', '妨害アンテナ', 'jam'), sP('micro', 'マイクロミサイル', 'box9', { c: 'a' })],
    b: [bP('mob', '標準機動パック', 'mob', { c: 'a' }), bP('jump', '高機動ジャンプ', 'jump'), bP('cloak', 'ステルス発生機', 'core'), bP('batt', '補助センサー電源', 'cargo'), bP('wing', '軽量飛行ウイング', 'wing', { c: 'a' })],
  },
  u3: {
    w: [
      wp('rail', { c: 'a', L: 6.6, w: 0.95 }, 'rail', '重リニアレールガン', 'レールガン', '一発が重い。並んだ敵をまとめて貫く', { dmg: 330, st: 150, kick: 20, rt: 2.8 }),
      wp('shotgun', { c: 's', c2: 'b' }, 'scatter', '高出力プラズマショットガン', '散弾', '太いプラズマを5発。当たると小さく爆発する', { n: 5, dmg: 34, splash: 6, w: 1.5, ammo: 5, rt: 1.2, spread: 0.06 }),
      wp('quad', {}, 'canon', '四連装キャノン', '四連砲', '4本の砲を一度に撃つ。建物ごと吹き飛ばす', { all: 1, dmg: 62, st: 34, w: 1.7, splash: 9, ammo: 4, rt: 1.9, cd: 0.95 }),
      wp('drum', {}, 'auto', '重オートキャノン', '機関砲', '重い弾を撃ち続ける。小さな爆発で周りも削る', { ammo: 34, rt: 0.2, cd: 0.17, dmg: 40, st: 22, splash: 6, sfx: 'gat', shell: 1, w: 1.2 }),
      wp('antiarmor', {}, 'charge', '対装甲レーザー砲', '対装甲砲', '押し続けてため、離すと撃つ。最大で敵を貫く', { dmg: 100, w: 2, ammo: 5, rt: 1.3 }),
    ],
    a: [aP('shcan', '副砲つき強化シールド', 'shieldS', { c: 'b', c2: 'b', mark: 1, gun: 1 }), aP('heavy', '重防爆シールド', 'shieldL', { c: 'b', c2: 'b' }), aP('cannon', '補助アームキャノン', 'acannon'), aP('calm', 'カウンターウェイト', 'gaunt', { c: 'b' }), aP('rpod', '下部ロケットポッド', 'rpod')],
    s: [sP('mortar', '重迫撃砲', 'mortar', { c: 'b' }), sP('missile', '多連装ミサイル', 'box6', { c: 'a', tip: 'c' }), sP('mark', '光学照準センサー', 'eye'), sP('flak', '対空砲塔', 'turret', { twin: 1 }), sP('drone', '偵察ドローン基地', 'quadcopter')],
    b: [bP('reactor', '大容量電源パック', 'mob', { c: 'b' }), bP('jump', '高出力安定ジャンプ', 'jump'), bP('core', 'シールド発生コア', 'core'), bP('cargo', '弾薬補給パック', 'cargo'), bP('wing', '飛行スラスター', 'wing')],
  },
  u4: {
    w: [
      wp('sniper', {}, 'charge', '高出力ビームスナイパー', '狙撃ビーム', '押し続けて狙いを絞り、離すと撃つ。最大で敵を貫く', { dmg: 118, spd: 640, ammo: 4, rt: 1.6, len: 30, w: 1.7, zoom: 1, rng: [40, 320] }),
      wp('sniper', { heavy: 1 }, 'rail', '対物レールライフル', '対物銃', '一瞬で届く弾が、敵も壁も貫く', { dmg: 300, zoom: 1, rt: 2.6, rng: [40, 320] }),
      wp('marksman', {}, 'carb', 'マークスマンプラズマライフル', '選抜銃', '1発ずつ正確に撃つ。連射もできる', { burst: 0, ammo: 10, rt: 0.8, cd: 0.34, dmg: 98, st: 36, w: 1.5, len: 17, sfx: 'beam' }),
      wp('carbine', { c: 'a', st: 'b', c2: 'b' }, 'auto', '高速レーザーカービン', 'カービン', '速いレーザーを撃ち続ける', { spd: 480, dmg: 27, cd: 0.11, rt: 0.13, ammo: 44, len: 14, w: 0.8, turn: 0.6 }),
      wp('scout', {}, 'canon', '精密スカウトキャノン', 'スカウト砲', '当てた敵に印をつける砲弾。印の敵は受ける傷が30%増える', { dmg: 140, mark: 7, ammo: 5, rt: 1.4, cd: 0.7, kick: 8 }),
    ],
    a: [aP('light', '軽量シールド', 'shieldS', { c2: 'a' }), aP('tune', 'センサー調整ガントレット', 'gaunt', { scan: 1 }), aP('blade', '格納式ブレード', 'blade'), aP('bipod', '前腕バイポッド', 'bipod'), aP('desig', '下部レーザー指示器', 'lgun')],
    s: [sP('mark', '偵察・照準センサー', 'eye', { two: 1 }), sP('missile', '予備戦術ミサイル', 'box6', { c: 'a' }), sP('hack', '信号傍受アンテナ', 'dish'), sP('nest', '小型ドローンの巣', 'nest'), sP('camo', '光学迷彩ポッド', 'camo')],
    b: [bP('mob', '軽量機動パック', 'mob', { c: 'a' }), bP('jump', '高高度ジャンプ', 'jump'), bP('cloak', '熱かくしステルスパック', 'core'), bP('stab', '精密姿勢安定機', 'stab'), bP('genw', '滑空ウイング', 'wing', { c: 'a' })],
  },
  u5: {
    w: [
      wp('sword', { L: 8, w: 0.8 }, 'melee', '灼熱プラズマブレード', '灼熱剣', '斬った敵が燃え上がり、しばらく傷つき続ける', { dmg: 170, reach: 3.5, burn: 3, rib: '#ff9a2e' }),
      wp('shotgun', { c: 's', c2: 'b', st: 'b' }, 'scatter', '重突入ショットガン', '突入散弾', '敵を後ろへ吹き飛ばす。壁も壊しやすい', { n: 11, dmg: 26, push: 22, st: 26, ammo: 5, rt: 1.25, cd: 0.7 }),
      wp('halberd', {}, 'melee', 'エナジーハルバード', '光斧', '長い柄で広くなぎ払う。遠くの敵まで届く', { dmg: 190, reach: 7, sp: 0.88, rib: '#7fd0ff' }),
      wp('cutter', {}, 'melee', '双プラズマカッター', '双刃', '左右の光の刃で、休まず斬り続ける', { dmg: 128, sp: 1.3, reach: 1.5, set: 'dual', both: 1, rib: '#7fd0ff' }),
      wp('rotary', {}, 'rotary', '突撃ガトリング砲', 'ガトリング', '走りながらでも狙いがぶれない', { ammo: 85, spread: 0.012, dmg: 16.5 }),
    ],
    a: [aP('heavy', '大型タワーシールド', 'shieldL', { shape: 'tower', c: 'a' }), aP('gen', '戦術シールド発生機', 'shieldE'), aP('blade', '補助リストカッター', 'blade'), aP('gaunt', '衝撃ガントレット', 'gaunt', { c: 'b' }), aP('burner', '下部火炎放射器', 'burner')],
    s: [sP('micro', 'マイクロミサイル群', 'box6', { c: 'a' }), sP('leap', '肩部ジャンプスラスター', 'leap'), sP('flash', '閃光弾発射機', 'bundle'), sP('ciws', '飛翔体迎撃砲', 'turret'), sP('mark', '偵察照準器', 'eye')],
    b: [bP('jump', '高出力ジャンプブースター', 'mob', { c: 'a' }), bP('dash', '重突進スラスター', 'jump'), bP('core', 'シールド発生コア', 'core'), bP('armor', '燃料・装甲パック', 'cargo'), bP('dashw', '高速ダッシュウイング', 'wing', { c: 'a', trim: 'b' })],
  },
  u6: {
    w: [
      wp('dual', { c: 's', tip: 'c' }, 'auto', '二連プラズマ機関砲', 'プラズマ砲', '両腕に構えた4本の砲で押しつぶす', { both: 1, all: 1, dmg: 12.5, st: 7, ammo: 60, rt: 0.12, cd: 0.12, w: 1.1 }),
      wp('siege', {}, 'canon', '重攻城砲', '攻城砲', 'とても重い一発。着弾で大きく爆発する', { dmg: 290, st: 170, w: 3.4, splash: 20, ammo: 3, rt: 2.4, cd: 1.15, kick: 24, spd: 270 }),
      wp('rotary', { L: 5 }, 'rotary', 'ガトリングブラスト', 'ガトリング', '弾が当たるたびに小さく爆発する', { dmg: 15, splash: 5, cd: 0.075, rt: 0.09, ammo: 80 }),
      wp('pods', {}, 'rocket', '四連ロケットランチャー', 'ロケット', '左右の箱から8発を撃ちこむ', { dmg: 52 }),
      wp('demolaser', {}, 'beam', '破砕レーザー', '破砕光', '太い光を当て続ける。建物も溶かす', { dmg: 29, st: 14, ammo: 50, rt: 0.1, bw: 2.4, rng: [0, 150] }),
    ],
    a: [aP('light', '軽量シールド', 'shieldS'), aP('heavy', '重攻城防爆シールド', 'shieldL'), aP('ram', '強化衝角ガントレット', 'claw', { c: 'c' }), aP('plate', '増加装甲板', 'plate'), aP('burner', '下部プラズマ放射器', 'burner')],
    s: [sP('missile', '重多連装ミサイル', 'box6'), sP('siege', '二連攻城ロケット', 'box4'), sP('mortar', '迫撃砲群', 'bundle', { tilt: 0.6, tip: 'k' }), sP('ciws', '重対空迎撃砲', 'turret', { twin: 1 }), sP('mark', '偵察照準器', 'dish')],
    b: [bP('reactor', '二連動力炉', 'mob'), bP('jump', '重補強ジャンプ', 'jump'), bP('core', 'シールド発生コア', 'core'), bP('cargo', '重弾薬ドラム', 'cargo'), bP('genw', '補助発電ウイング', 'wing')],
  },
  u7: {
    w: [
      wp('sword', { L: 7.8, w: 0.62 }, 'melee', '紅蓮レーザーブレード', '紅蓮剣', '軽い光の剣。すばやく3段まで斬る', { dmg: 150, sp: 1.2, reach: 3 }),
      wp('drum', { c: 'a', lens: 1 }, 'rotary', '速射マシンガン', '機銃', '弾の切れ目がないほど速く撃つ', { cd: 0.05, dmg: 14, ammo: 110, rt: 0.06 }),
      wp('twincarbine', {}, 'auto', '双プラズマカービン', 'カービン', '上下2本の銃身から同時に撃つ', { all: 1, dmg: 21, st: 11, cd: 0.14, ammo: 40, spd: 390 }),
      wp('lance', {}, 'melee', '高速レーザーランス', '光槍', '遠くから一気に突き刺す。突きは敵の盾を貫く', { dmg: 185, set: 'thrust', reach: 7.5, pm: 1, dash: 1.35, sp: 1.05 }),
      wp('rail', { c: 'a', L: 5.6 }, 'rail', '軽オートレールガン', 'レールガン', '軽くて連射がきく。敵も壁も貫く', { ammo: 6, rt: 1.3, cd: 0.42, dmg: 135, st: 55, kick: 6 }),
    ],
    a: [aP('lblade', '前腕レーザーブレード', 'lblade'), aP('light', '軽量シールド', 'shieldS', { c: 's', c2: 'b' }), aP('buck', '受け流しバックラー', 'buckler'), aP('claw', 'バイブロクロー', 'claw', { c: 'b' }), aP('dart', '下部プラズマダート', 'burner')],
    s: [sP('nest', '群体ドローン発射機', 'box6'), sP('micro', 'マイクロミサイル', 'box4', { tip: 'r' }), sP('jam', '高周波ジャマー', 'eye', { two: 1, c: 's' }), sP('ciws', '飛翔体迎撃機', 'turret'), sP('mark', '照準器', 'eye', { c: 's' })],
    b: [bP('wing', '空力スラスターウイング', 'wing', { trim: 'b' }), bP('jump', '高出力飛行パック', 'wing', { up: 1, trim: 'b' }), bP('after', 'アフターバーナー', 'jump'), bP('reactor', 'エネルギー炉心', 'core'), bP('dash', '推力偏向パック', 'mob')],
  },
  u8: {
    w: [
      wp('silenced', {}, 'scatter', '消音エナジーショットガン', '消音散弾', '音が小さい。姿を消したまま撃てる', { quiet: 1, dmg: 26, cd: 0.52 }),
      wp('silenced', { fat: 1 }, 'carb', 'サプレスドプラズマライフル', '消音銃', '姿を消したまま撃てる、威力の高いライフル', { quiet: 1, burst: 0, ammo: 9, rt: 0.8, cd: 0.38, dmg: 92, st: 34, w: 1.5, len: 16, sfx: 'beam' }),
      wp('carbine', { c: 'a', st: 's' }, 'carb', 'ステルスレーザーカービン', 'カービン', '姿を消したまま3発ずつ撃てる', { quiet: 1, dmg: 29 }),
      wp('sword', { L: 6.8, w: 0.55, steel: 1 }, 'melee', '高周波ブレード', '高周波刀', '姿を消して斬りかかると、最初の一撃の威力が2倍になる', { dmg: 150, sp: 1.22, reach: 2.5, back: 2 }),
      wp('dart', {}, 'carb', 'アームダート射出機', 'ダート', '刺さった敵の動きをしばらくにぶらせる矢', { burst: 0, ammo: 5, rt: 1.4, cd: 0.5, dmg: 105, st: 60, snare: 1.1, turn: 1.6, sfx: 'hook', w: 1.2 }),
    ],
    a: [aP('lblade', '妨害前腕ブレード', 'lblade', { steel: 1 }), aP('light', '軽量シールド', 'shieldS', { c: 's', c2: 'a' }), aP('scan', 'センサー走査ガントレット', 'gaunt', { scan: 1 }), aP('winch', 'ウインチフック', 'winch'), aP('flash', '下部閃光ブラスター', 'lgun')],
    s: [sP('jam', '電子妨害ポッド', 'jam', { c: 'c' }), sP('decoy', 'おとりドローン発射機', 'box4', { c: 's' }), sP('hack', '信号傍受アンテナ', 'dish', { ant: 1 }), sP('chaff', '電波吸収チャフ', 'grid'), sP('micro', 'マイクロミサイル', 'box6', { c: 'c' })],
    b: [bP('cloak', '熱かくしステルスパック', 'mob'), bP('dash', '高機動パック', 'jump'), bP('core', '光学迷彩シールドコア', 'core'), bP('batt', '補助バッテリー', 'cargo'), bP('wing', '低視認滑空ウイング', 'wing')],
  },
  u9: {
    w: [
      wp('rotary', { L: 5.4 }, 'rotary', '重ガトリングキャノン', 'ガトリング', '大きな弾で、敵の装甲をけずり続ける', { dmg: 22, st: 12, cd: 0.068, rt: 0.08, ammo: 110 }),
      wp('breaker', {}, 'canon', '攻城プラズマキャノン', '攻城砲', '足を止めて、極太のプラズマを撃つ', { k: 'cannon', ammo: 2, rt: 5, cd: 0.7, wind: 0.6, spd: 430, dmg: 330, st: 200, w: 6, len: 44, splash: 14, free: 1, rng: [20, 200] }),
      wp('laser', { c: 's' }, 'auto', '重レーザーオートキャノン', 'レーザー砲', '太いレーザーを続けて撃つ', { dmg: 47, cd: 0.19, rt: 0.23, ammo: 26, w: 1.6, len: 15 }),
      wp('pods', { L: 3.8 }, 'rocket', '多連装ロケットポッド', 'ロケット', '12発を撃ちこみ、あたり一面を焼く', { burst: 12, gap: 0.055, dmg: 44, rt: 5 }),
      wp('hammer', {}, 'melee', '破砕ハンマー', 'ハンマー', '振りおろすと地面が割れ、まわりの敵も吹き飛ぶ', { dmg: 235, set: 'hammer', reach: 3.5, sp: 0.86, shock: 1 }),
    ],
    a: [aP('heavy', '重防爆シールド', 'shieldL'), aP('ram', '要塞衝角ガントレット', 'gaunt', { c: 'b' }), aP('cannon', '補助アームキャノン', 'acannon'), aP('calm', 'カウンターウェイト腕甲', 'plate'), aP('burner', '下部プラズマバーナー', 'burner')],
    s: [sP('siege', '重ロケット発射機', 'box6'), sP('mortar', '二連迫撃砲', 'mortar'), sP('micro', 'マイクロミサイル砲台', 'bundle'), sP('ciws', '重ミサイル迎撃砲', 'turret', { twin: 1 }), sP('mark', '偵察レーダー', 'dish')],
    b: [bP('reactor', '重二連動力炉', 'mob'), bP('jump', '重補強ジャンプ', 'jump'), bP('core', '高出力シールド発生機', 'core'), bP('cargo', '重弾薬ドラム', 'cargo'), bP('genw', '補助発電ウイング', 'wing')],
  },
  u10: {
    w: [
      wp('twinshot', {}, 'scatter', '双連プラズマショットガン', '双連散弾', '2本の銃身から、12発をまとめて撃つ', { n: 12, dmg: 25, ammo: 6, rt: 1.1, cd: 0.6 }),
      wp('drum', { c: 'a', lens: 1 }, 'auto', '重レーザーオートキャノン', 'レーザー砲', '重いレーザーを続けて撃つ', { dmg: 40, cd: 0.16, rt: 0.19, ammo: 32, w: 1.4, len: 13 }),
      wp('sword', { L: 9, w: 0.95, guard: 'horn', core: 's' }, 'melee', 'プラズマバスターブレード', '大剣', '重い大剣。3段目で地面ごと叩き割る', { dmg: 205, sp: 0.95, reach: 5, shock: 1 }),
      wp('energy', {}, 'auto', '二連エナジーキャノン', '四連光砲', '4本の砲から同時に光の弾を撃つ', { all: 1, dmg: 13.5, st: 7, cd: 0.14, rt: 0.17, ammo: 38, w: 1 }),
      wp('rotary', {}, 'rotary', '重ガトリングキャノン', 'ガトリング', '弾をばらまいて足を止める', { dmg: 18.5, st: 9 }),
    ],
    a: [aP('lblade', '手首プラズマブレード', 'lblade'), aP('heavy', '指揮官の大盾', 'shieldL', { shape: 'kite', c: 'c' }), aP('laser', '補助リストブラスター', 'lgun'), aP('spike', 'とげ付きガントレット', 'spike'), aP('gl', '下部グレネード砲', 'gl')],
    s: [sP('missile', '重ミサイル砲台', 'box6'), sP('nest', '指揮ドローン群', 'box4'), sP('micro', 'マイクロミサイル', 'bundle'), sP('ciws', '重対空迎撃砲', 'turret'), sP('strike', '戦術照準アレイ', 'dish')],
    b: [bP('mob', '指揮官スラスター', 'mob'), bP('wing', '高出力飛行パック', 'wing', { up: 1, trim: 'c' }), bP('core', 'エネルギーシールド発生機', 'core'), bP('cargo', '補助燃料・弾薬パック', 'cargo'), bP('dashw', '高速ダッシュブースター', 'wing', { trim: 'c' })],
  },
  u0: {
    w: [
      wp('rotary', {}, 'rotary', '重ガトリング砲', 'ガトリング', '弾をばらまいて足を止める'),
      wp('shotgun', { st: 's' }, 'scatter', 'プラズマショットガン', '散弾', '9発を扇のように撃つ。近いほど効く'),
      wp('laser', {}, 'beam', '高出力レーザー砲', 'レーザー', '押している間、焼き切る光を当て続ける'),
      wp('pods', {}, 'rocket', '二連ロケットポッド', 'ロケット', '左右の箱から8発を撃ちこむ'),
      wp('rail', {}, 'rail', '重リニアレールガン', 'レールガン', '目にも止まらない弾が、敵も壁も貫く'),
    ],
    a: [aP('light', '軽量シールド', 'shieldS'), aP('heavy', '重防爆シールド', 'shieldL'), aP('blade', '近接カッター', 'blade'), aP('gaunt', '強化ガントレット', 'gaunt'), aP('salvo', '下部連装砲', 'lgun')],
    s: [sP('missile', '多連装ミサイルポッド', 'box6'), sP('drone', '偵察ドローン発射機', 'box4'), sP('micro', 'マイクロミサイルラック', 'bundle'), sP('mark', '戦術レーダー', 'dish'), sP('ciws', '飛翔体迎撃砲', 'turret')],
    b: [bP('mob', '標準機動パック', 'mob'), bP('jump', '高出力ジャンプスラスター', 'jump'), bP('core', 'シールド発生コア', 'core'), bP('cargo', '補助燃料・弾薬パック', 'cargo'), bP('wing', '重飛行ウイング', 'wing')],
  },
};
// 11号機からの4台は、ほかの機体の武器と部品から選んで組む。src は絵の場所。x で少しだけ変える
const cp = (v, g, i, x) => ({ ...MODS[v][g][i], src: [v, g, i], ...x }), cps = (g, L) => L.map(([v, i, x]) => cp(v, g, i, x));
MODS.u11 = {
  w: cps('w', [['u6', 1], ['u0', 0], ['u0', 4], ['u9', 3], ['u9', 2]]), a: cps('a', [['u3', 2], ['u6', 3], ['u3', 4], ['u10', 4], ['u9', 0]]),
  s: cps('s', [['u6', 0], ['u9', 1], ['u6', 1], ['u9', 2], ['u3', 3]]), b: cps('b', [['u6', 3], ['u6', 0], ['u9', 2], ['u6', 1], ['u6', 4]]),
};
MODS.u12 = {
  w: cps('w', [['u4', 3, { name: '電光カービン', s: '電光銃', note: 'たった1つの武器。走りながらでもよく当たり、重くて速い', dmg: 46, st: 17, ammo: 16, rt: 0.42, cd: 0.34 }], ['u2', 1], ['u2', 0], ['u7', 2], ['u2', 4]]), a: cps('a', [['u7', 0], ['u2', 0], ['u7', 2], ['u8', 0], ['u2', 3]]),
  s: cps('s', [['u7', 1], ['u8', 0], ['u8', 1], ['u7', 2], ['u8', 4]]), b: cps('b', [['u7', 2], ['u7', 4], ['u2', 1], ['u8', 0], ['u7', 0]]),
};
MODS.u13 = {
  w: cps('w', [['u3', 3], ['u9', 1], ['u1', 1], ['u9', 4], ['u5', 4]]), a: cps('a', [['u5', 0], ['u5', 1], ['u9', 0], ['u6', 3], ['u9', 1]]),
  s: cps('s', [['u9', 3], ['u5', 2], ['u9', 1], ['u6', 4], ['u5', 3]]), b: cps('b', [['u9', 2], ['u9', 0], ['u5', 3], ['u9', 1], ['u9', 4]]),
};
MODS.u14 = {
  w: cps('w', [['u5', 2], ['u8', 3], ['u10', 2], ['u9', 4], ['u7', 3]]), a: cps('a', [['u10', 3], ['u7', 3], ['u8', 3], ['u5', 3], ['u7', 0]]),
  s: cps('s', [['u5', 1], ['u8', 3], ['u5', 2], ['u7', 1], ['u8', 4]]), b: cps('b', [['u5', 1], ['u7', 2], ['u5', 0], ['u10', 4], ['u5', 4]]),
};
for (const v in MODS) MODS[v].o = HEADS;
// 選んだ部品の効果をまとめる
const addMod = (m, e) => { for (const k in e) m[k] = MOD0[k] === 1 ? m[k] * e[k] : Math.max(m[k], e[k]); return m; };
function modOf(v, kit) {
  const m = { ...MOD0 }, M = MODS[v]; if (VEH[v].e) addMod(m, VEH[v].e); if (M) for (const g of ['o', 'a', 'b']) addMod(m, M[g][kit[g] || 0].e); return m;
}
// 設計図の機体を乗れる機体の表に加える
const uv = (no, name, en, side, type, note, ult, o, K, bar, x) => { const D = UNIT['u' + no], s = (D.H / 24) * 1.04; VEH['u' + no] = { name, en, side, type, note, ult, unit: 1, gun: o.w === undefined, ultW: o.w, K: { r: 3.7 * s * lerp(1, D.W / D.H / 0.625, 0.7), h: 15.4 * s, turn: 7, scale: s, cam: [33.5 * s + 1.5, 15 * s], eye: 10.6 * s, ...K }, bar, ...x }; };
// cls：L 軽量、M 中量、H 重量、S 特殊車両。fk は1つ1つの武器の威力（たくさん積むほど下げてある）、e は機体がはじめから持つ効果
uv(1, 'アサルト', 'ASSAULT', 'republic', '1号機・突撃', '攻守のつり合いがよい。どの距離でも戦える', 'フルアサルト', {}, { hp: 1100, walk: 26, boost: 68, poise: 150 }, [3, 3, 3], { cls: 'M' });
uv(2, 'リーコン', 'RECON', 'republic', '2号機・偵察', '武器は1つだけ。そのぶん身軽で、敵に印をつけて弱らせる', '疾風一閃', { w: 4 }, { hp: 780, walk: 40, boost: 106, poise: 100, turn: 9 }, [2, 5, 2], { cls: 'L', fk: 1.35, e: { dashC: 0.8 } });
uv(3, 'ファイアサポート', 'FIRE SUPPORT', 'republic', '3号機・火力支援', 'メインの大砲を2つ積んで、後ろから支える。足は遅い', '全門斉射', {}, { hp: 1420, walk: 18, boost: 46, poise: 260, turn: 5 }, [4, 2, 5], { cls: 'H', fk: 0.86 });
uv(4, 'スナイパー', 'SNIPER', 'republic', '4号機・狙撃', '遠くから一発でしとめる。装甲はとてもうすい', '千里眼', {}, { hp: 760, walk: 27, boost: 70, poise: 100 }, [1, 3, 5], { cls: 'M', fk: 1.25, e: { spd: 1.15 } });
uv(5, 'ヴァンガード', 'VANGUARD', 'republic', '5号機・前衛', '大盾と剣で斬りこむ。格闘がとても強い', '灼熱一閃', { w: 0 }, { hp: 1320, walk: 29, boost: 82, poise: 210 }, [4, 4, 4], { cls: 'M' });
uv(6, 'シージデストロイヤー', 'SIEGE DESTROYER', 'empire', '6号機・攻城', 'メインもサブも2つずつ。街ごと壊すが、とても遅い', '攻城一斉射', {}, { hp: 1720, walk: 14, boost: 37, poise: 380, heavy: true, turn: 4 }, [5, 1, 5], { cls: 'H', fk: 0.72 });
uv(7, 'インターセプター', 'INTERCEPTOR', 'empire', '7号機・迎撃', '肩の装備を捨てて、翼で空を駆ける', '紅蓮一閃', { w: 0 }, { hp: 820, walk: 37, boost: 114, poise: 110, turn: 9 }, [2, 5, 3], { cls: 'L', e: { air: 1.15, jumpC: 0.7 } });
uv(8, 'ステルス', 'STEALTH', 'empire', '8号機・電子戦', '姿を消し、敵の狙いを狂わせる。不意打ちが得意', '影縫い', { w: 3 }, { hp: 880, walk: 33, boost: 88, poise: 120, turn: 8 }, [2, 4, 4], { cls: 'M' });
uv(9, 'ジャガーノート', 'JUGGERNAUT', 'empire', '9号機・重装', '重くて硬く、倒れない。ハンマーで地面ごと叩き割る', '最後の砦', {}, { hp: 2150, walk: 15, boost: 39, poise: 480, heavy: true, turn: 4 }, [5, 1, 4], { cls: 'H' });
uv(10, 'エリートストライカー', 'ELITE STRIKER', 'empire', '10号機・指揮官', '親衛隊の隊長機。肩の装備を2回続けて使える', '終の一太刀', { w: 2 }, { hp: 1260, walk: 28, boost: 78, poise: 220 }, [4, 4, 4], { cls: 'M' });
uv(0, 'スタンダード', 'STANDARD', 'both', '標準機', 'すべての元になった機体。部品を付け替えて育てる', '全門斉射', {}, { hp: 1040, walk: 25, boost: 65, poise: 150 }, [3, 3, 3], { cls: 'M' });
uv(11, 'アーセナル', 'ARSENAL', 'both', '11号機・重武装', '武器を8つも積んだ動く火薬庫。火力はすさまじいが、いちばん遅い', '全門斉射', {}, { hp: 1580, walk: 10, boost: 27, poise: 420, heavy: true, turn: 3 }, [4, 1, 5], { cls: 'H', fk: 0.6, e: { dashC: 1.35 } });
uv(12, 'スプリンター', 'SPRINTER', 'both', '12号機・高速', '武器は1つ、装甲は紙。そのかわり、だれも追いつけない', '疾風一閃', { w: 4 }, { hp: 560, walk: 48, boost: 136, dash: 190, poise: 80, turn: 11 }, [1, 5, 2], { cls: 'L', fk: 1.6, e: { dashC: 0.55, regen: 1.3 } });
uv(13, 'バスティオン', 'BASTION', 'both', '13号機・要塞', 'いちばん硬い、歩く城壁。前からの攻撃はほとんど通さない', '最後の砦', {}, { hp: 2700, walk: 16, boost: 36, poise: 620, heavy: true, turn: 3.8 }, [5, 1, 2], { cls: 'H', fk: 0.78, e: { front: 0.86, guardC: 0.5 } });
uv(14, 'ベルセルク', 'BERSERK', 'both', '14号機・格闘', '撃つ武器を持たない。飛びこんで、斬って、斬り続ける', '終の一太刀', { w: 0 }, { hp: 1400, walk: 33, boost: 96, poise: 260, turn: 9 }, [4, 4, 5], { cls: 'M', cut: 1, e: { winch: 1, reach: 2.5, dashC: 0.7, melee: 1.15 } });
// 物語のエース機（相手の陣営の隊長が乗る）
const RIVAL = { republic: 'u5', empire: 'u10' };
// 陣営で選べる機体の順番（中量、軽量、重量、特殊車両）
const CLS = { M: ['中量機', 'つり合いがよく、扱いやすい'], L: ['軽量機', '速いが、もろい。武器は少ない'], H: ['重量機', '硬くて武器が多いが、遅い'], S: ['特殊車両', 'その車両の武器5種から選ぶ'] };
// 管理者用の機体。all：true は全部、false はなし、書かなければ使える物だけ
const LORDS = ['u15', 'u27', 'u38', 'u43', 'x01', 'x03', 'x02'], KING = 15, vehsOf = (side, all) => (all === undefined ? LORDS.filter((v) => lordV(v)) : all ? LORDS : []).concat(side === 'republic' ? ['u30', 'u40', 'u46', 'u34', 'u39', 'u16', 'u26', 'u1', 'u21', 'u18', 'u0', 'u14', 'u4', 'u5', 'u29', 'u44', 'u35', 'u25', 'u19', 'u2', 'u12', 'u47', 'u3', 'u13', 'u11'] : ['u37', 'u41', 'u17', 'u23', 'u10', 'u8', 'u18', 'u0', 'u14', 'u36', 'u33', 'u7', 'u12', 'u28', 'u31', 'u32', 'u42', 'u45', 'u20', 'u22', 'u24', 'u6', 'u9', 'u13', 'u11'], 'ace', 'wheel', 'jet', 'spider', 'tank', 'titan');
const paintsOf = (side, v) => (UNIT[v] ? UNIT[v].pals ? [...UNIT[v].pals, ...(PAINTS[side] || [])] : [UNIT[v].name ? { ...UNIT[v].pal, name: UNIT[v].name } : UNIT[v].pal, ...(PAINTS[side] || [])] : VEH[v] && VEH[v].pals ? [...VEH[v].pals, ...PAINTS[side]] : PAINTS[side]);
// 自分で決めた色を、選んだ塗装に重ねる。関節の色は暗い部分にも、目の色は噴射口にも使う
const dyed = (pal, l) => { const o = { ...pal, ...l.c }; if (l.c.f) o.d = '#' + col(l.c.f).multiplyScalar(0.28).getHexString(); if (l.c.g) o.h = l.c.g; return o; };
const vehModel = (side, v, paint = 0, kit = {}, look = null) => {
  const L = paintsOf(side, v), i = L[paint] ? paint : 0, t = lookTag(look); if (!t) return UNIT[v] ? unitModel(v, L[i], kit, side + i) : aceModel(side, i, v);
  const pal = dyed(L[i], look); if (UNIT[v]) return unitModel(v, pal, kit, side + i + t); const id = [v, side + i + t].join(); let m = unitCache.get(id); if (m) { unitCache.delete(id); unitCache.set(id, m); return m; } m = (VEH[v].build || ACE_BUILD[side])(pal, side); unitCache.set(id, m); return m;
};
// 調整の効果を、部品の効果に重ねる（1つ上げるごとに、よくなる所と悪くなる所がある）
const tuned = (M, t) => { if (!t || !t.some(Boolean)) return M; const [w, f, e] = t, m = { ...M }; m.hp *= 1 + w * 0.07; m.poise *= 1 + w * 0.08; m.walk *= 1 - w * 0.06; m.boost *= 1 - w * 0.06; m.dashV *= 1 - w * 0.03; m.fire = 1 + f * 0.06; m.slash = 1 - f * 0.1; m.en *= 1 + e * 0.12; m.regen *= 1 - e * 0.13; return m; };
const KIT0 = { o: 0, a: 0, s: 0, b: 0, e: 0, w: null };
// 武器の数と、それぞれを撃つ引き金（TRIG0：0=メイン、1=サブ、2=肩）は機体ごとに違う。設計図の機体は、1つめを右手、2つめを左手に持ち、3つめからは背中と腰に積む
const TRIG0 = { u0: [0, 1], u1: [0, 1], u2: [0], u3: [0, 1, 0], u4: [0, 1], u5: [0, 1], u6: [0, 1, 0, 1], u7: [0, 1], u8: [0, 1], u9: [0, 1], u10: [0, 1], u11: [0, 1, 0, 1, 0, 1], u12: [0], u13: [0], u14: [0, 1], ace: [0, 1, 2], tank: [0, 0, 1, 2], jet: [0, 1], spider: [0, 1, 2], wheel: [0, 1], titan: [0, 1, 1, 2, 2] };
// 設計図の機体が、続けて使える肩の装備の数
const PODN = { u7: 0, u10: 2, u11: 2, u12: 0 }, podsOf = (v) => (MODS[v] ? PODN[v] ?? 1 : 0);
const armN = (v) => TRIG0[v].length + podsOf(v);
const GUN0 = { u0: [0, 3], u1: [0, 3], u2: [3], u3: [0, 3, 2], u4: [0, 3], u5: [0, 1], u6: [1, 4, 2, 3], u7: [0, 4], u8: [1, 3], u9: [0, 1], u10: [0, 2], u11: [0, 1, 2, 3, 4, 7], u12: [0], u13: [0], u14: [0, 1], ace: [0, 1, 4], tank: [0, 1, 3, 2], jet: [0, 1], spider: [0, 3, 4], wheel: [0, 1], titan: [0, 1, 4, 3, 2] };
// 背中と腰には、剣と、両手で使う武器は積めない
const okAt = (v, at, i) => !MODS[v] || at < 2 || !(WPN[wId(v, i)].both || WPN[wId(v, i)].k === 'melee');
// その機体で使える番号だけでできていれば、選んだ武器を返す
const gunsOf = (v, kit) => { const D = GUN0[v], N = kitN(v, 'w'), w = kit && kit.w; return w && w.length === D.length && w.every((i, at) => i < N && okAt(v, at, i)) ? w : D; };
// 敵と味方の部品はでたらめに選ぶ。武器は、もとの武器とカタログの武器をまぜる。近くでしか使えない武器だけにはしない
const randKit = (v) => {
  const r = (n) => (Math.random() * n) | 0, g = () => (Math.random() < 0.4 ? 5 + r(kitN(v, 'w') - 5) : r(5)), far = (i) => { const W = WPN[wId(v, i)]; return W.k !== 'melee' && W.rng[1] >= 100; }, w = []; if (!MODS[v]) return KIT0;
  // 格闘だけの機体は、もとの剣のまま
  const n = GUN0[v].length, own = VEH[v].cut; for (let k = 0; k < 60 && !own; k++) { w.length = 0; for (let at = 0; at < n; at++) { let i = g(); for (let q = 0; q < 40 && (w.includes(i) || !okAt(v, at, i)); q++) i = g(); w.push(i); } if (w.some(far)) break; }
  return { o: r(kitN(v, 'o')), a: r(kitN(v, 'a')), s: r(kitN(v, 's') - 1), b: r(kitN(v, 'b')), e: 1 + r(14), w: own ? null : w };
};
