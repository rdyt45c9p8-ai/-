// ───────── パイロット：両軍に7人ずつ。得意、不得意、特技、養成 ─────────
// 能力は1〜5で、3がふつう。養成の1段で、得意なものほど大きく伸びる
const ABIL = [['射撃', '射撃の威力'], ['格闘', '格闘の威力'], ['機動', '速さ'], ['防御', '耐久力'], ['動力', 'エネルギーの戻り'], ['装備', '弾と肩の戻り']];
// like と hate は、得意な機体と苦手な機体の分け方（L 軽量、M 中量、H 重量、S 特殊車両）
const PILOT = [null,
  { s: 'レン', name: 'レン・アスター', note: '追いこまれるほど強い、若き主力。大切な人を守るために飛ぶ。', ab: [3, 4, 4, 3, 3, 2], like: 'M', hate: 'S', trait: ['不屈', '耐久が30%を切ると、攻撃が25%強くなる'], e: { fury: 0.25 } },
  { s: 'ユナ', name: 'ユナ・コルト', note: '共和国でいちばん速い。止まることを知らない切りこみ役。', ab: [4, 3, 5, 1, 4, 2], like: 'L', hate: 'H', trait: ['疾駆', 'ダッシュに使うエネルギーが40%減る'], e: { dashC: 0.6 } },
  { s: 'ガレス', name: 'ガレス・ボーン', note: '30年戦い続けた古参兵。何があってもあわてない。', ab: [4, 3, 2, 4, 3, 3], like: 'H', hate: 'L', trait: ['不動', 'よろけにくさが1.6倍になる'], e: { poise: 1.6 } },
  { s: 'ミオ', name: 'ミオ・リーフ', note: '管制官からの転身。敵の弱い所を見つけるのがうまい。', ab: [5, 1, 3, 2, 3, 5], like: 'M', hate: 'H', trait: ['解析', '射撃が10%の確率で、2倍の威力になる'], e: { crit: 0.1 } },
  { s: 'ティノ', name: 'ティノ・フレア', note: '早撃ちが自慢のお調子者。機械いじりも大好き。', ab: [5, 2, 4, 2, 2, 4], like: 'S', hate: 'H', trait: ['早撃ち', '弾の戻りが25%速くなる'], e: { reload: 1.25 } },
  { s: 'バルド', name: 'バルド・グラント', note: '口数の少ない大男。味方の前に立つのが仕事だと思っている。', ab: [2, 4, 1, 5, 3, 4], like: 'H', hate: 'L', trait: ['鉄壁', '前から受けるダメージが15%減る'], e: { front: 0.85 } },
  { s: 'シオン', name: 'シオン・ヴェイル', note: '味方を勝たせる若き指揮官。戦いの流れを読む。', ab: [3, 4, 3, 3, 3, 3], like: 'M', hate: 'S', trait: ['指揮', 'リミッターのゲージが25%早くたまる'], e: { gauge: 1.25 } },
  { s: 'セヴラン', name: 'セヴラン・クロウ', note: '素顔を見た者はいない、帝国の仮面のエース。', ab: [4, 5, 4, 2, 2, 2], like: 'M', hate: 'H', trait: ['見切り', 'ジャストガードの受付が長くなる'], e: { jg: 0.36 } },
  { s: 'ヘルガ', name: 'ヘルガ・ノルン', note: 'むだをきらう冷静な士官。最後まで息切れしない。', ab: [3, 2, 3, 3, 5, 3], like: 'M', hate: 'L', trait: ['冷徹', 'エネルギーの戻りが30%速くなる'], e: { regen: 1.3 } },
  { s: 'ダリオ', name: 'ダリオ・グレイブ', note: '戦いが好きでたまらない傭兵。どうやっても落ちない。', ab: [4, 4, 2, 5, 2, 2], like: 'H', hate: 'L', trait: ['悪運', '倒される攻撃を、一度の戦いで1回だけ耐える'], e: { guts: 1 } },
  { s: 'ルキウス', name: 'ルキウス・アーレン', note: '剣の名門に生まれた貴族。戦場を舞台だと思っている。', ab: [3, 5, 4, 2, 3, 2], like: 'L', hate: 'H', trait: ['剣舞', '格闘の届く距離がのびる'], e: { reach: 3 } },
  { s: 'ニクス', name: 'ニクス・シグマ', note: '数字の名前で呼ばれてきた少女。敵の動きが先に見える。', ab: [4, 2, 5, 1, 4, 3], like: 'L', hate: 'H', trait: ['先読み', '攻撃をダッシュでよけると、エネルギーが戻る'], e: { evade: 40 } },
  { s: 'ドレイク', name: 'ゲオルグ・ドレイク', note: '帝国軍の司令官。前線に出ることをためらわない。', ab: [4, 2, 1, 4, 3, 5], like: 'S', hate: 'L', trait: ['総攻撃', '肩の装備と大きな武器の戻りが早くなる'], e: { pod: 0.65, reload: 1.1 } },
  { s: 'サイファー', name: 'サイファー', note: '名前も過去も消された兵士。敵を倒すことだけを考える。', ab: [5, 3, 3, 3, 2, 3], like: 'M', hate: 'S', trait: ['吸収', '与えたダメージの5%だけ、耐久が戻る'], e: { leech: 0.05 } },
  // 管理者だけが選べる、ソブリンの専用パイロット
  { s: 'レグルス', name: 'レグルス・オルド', note: '王の機体に選ばれた、ただ一人の操縦士。戦場では王のようにふるまう。', ab: [5, 5, 5, 5, 5, 5], like: 'M', hate: '', trait: ['王威', '与えたダメージの4%だけ耐久が戻り、エネルギーの戻りが20%速くなる'], e: { leech: 0.04, regen: 1.2 } },
];
// gauge ゲージのたまり方、fury 追いこまれたときの攻撃、guts 耐える回数、evade よけたときに戻るエネルギー、leech 吸収
Object.assign(MOD0, { gauge: 1, fury: 0, guts: 0, evade: 0, leech: 0 });
const crewOf = (side) => (side === 'empire' ? [8, 9, 10, 11, 12, 13, 14] : [1, 2, 3, 4, 5, 6, 7]), crewOk = (side, p, all = true) => crewOf(side).includes(p) || p === KING && all, crewMine = (side) => (admin.on ? [KING] : []).concat(crewOf(side)), crewAny = (side) => pick(crewOf(side));
const TR0 = [0, 0, 0, 0, 0, 0], TR_KING = [-3, -3, -3, -3, -3, -3], /* 専用パイロットは能力が全部最高なので、対戦ではほかの人と同じくらいまで下げる */ TR_MAX = 5, trCost = (n) => [300, 600, 1000, 1500, 2200][n], growth = (p, i) => { const a = PILOT[p].ab[i]; return a > 3 ? 5 : a > 2 ? 4 : 3; };
// 能力の数字（10〜75）と、文字の評価
const abil = (p, i, T = TR0) => PILOT[p].ab[i] * 10 + (T[i] || 0) * growth(p, i), grade = (v) => 'EDCBAS'[clamp(Math.floor((v - 5) / 10), 0, 5)];
// 数字ごとの効き目。30 で 1 倍
const ABK = [0.06, 0.08, 0.035, 0.05, 0.08, 0.06], abk = (p, i, T) => 1 + ((abil(p, i, T) - 30) / 10) * ABK[i];
const fit = (p, cls) => (PILOT[p].like === cls ? 1 : PILOT[p].hate === cls ? -1 : 0);
// 機体の効果に、パイロットの力を重ねる
const piloted = (M, p, cls, T) => {
  if (!PILOT[p]) return M; const m = { ...M }, k = fit(p, cls), K = ABIL.map((_, i) => abk(p, i, T)); m.fire = (m.fire || 1) * K[0] * (1 + k * 0.08); m.slash = (m.slash || 1) * K[1] * (1 + k * 0.08); m.walk *= K[2] * (1 + k * 0.04); m.boost *= K[2] * (1 + k * 0.04); m.hp *= K[3]; m.poise *= K[3]; m.en *= 1 + (K[4] - 1) * 0.5; m.regen *= K[4]; m.reload *= K[5]; m.pod /= K[5]; return addMod(m, PILOT[p].e);
};
// この機体に乗せる人。決めていない機体には、最後に選んだ人が乗る
const riderOf = (side, veh) => { const a = save.crew[side + '-' + veh], b = save.crew[side]; return crewOk(side, a, admin.on) ? a : crewOk(side, b, admin.on) ? b : side === 'empire' ? 8 : 1; };
