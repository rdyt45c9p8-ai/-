// メニューの中身（HTML）
import { ASSETS } from "virtual:assets";
import { CHARS, KARTS, STAT_NAMES, charById, kartById, totalStats } from "./characters.js";
import { CLASSES } from "./kart.js";
import { TRACKS, CUPS } from "./tracks/index.js";
import { ITEMS } from "./itemdefs.js";
import { itemIcon } from "./hud.js";
import { store } from "./store.js";
import { formatTime } from "./util.js";

const IC = {
  gp: `<svg viewBox="0 0 48 48"><path d="M14 7h20v13a10 10 0 0 1-20 0zM14 11H6v4a8 8 0 0 0 8 8M34 11h8v4a8 8 0 0 1-8 8M24 30v7M15 41h18"/></svg>`,
  free: `<svg viewBox="0 0 48 48"><path d="M10 43V6M10 8h28l-5 9 5 9H10M19 8v9M29 8v9M10 17h24M19 17v9M29 17v9"/></svg>`,
  time: `<svg viewBox="0 0 48 48"><circle cx="24" cy="28" r="15"/><path d="M24 28v-8M19 5h10M24 5v8M36 14l3-3"/></svg>`,
  duo: `<svg viewBox="0 0 48 48"><circle cx="16" cy="17" r="7"/><circle cx="33" cy="17" r="7"/><path d="M4 41c0-8 5-13 12-13s8 4 8 4 2-4 9-4 11 5 11 13"/></svg>`,
  how: `<svg viewBox="0 0 48 48"><path d="M24 12c-5-5-12-5-18-4v30c6-1 13-1 18 4 5-5 12-5 18-4V8c-6-1-13-1-18 4zM24 12v30"/></svg>`,
  set: `<svg viewBox="0 0 48 48"><path d="M8 13h14M32 13h8M8 24h4M22 24h18M8 35h18M36 35h4"/><circle cx="27" cy="13" r="5"/><circle cx="17" cy="24" r="5"/><circle cx="31" cy="35" r="5"/></svg>`,
  back: `<svg viewBox="0 0 24 24"><path d="M14.5 4.5 7 12l7.5 7.5"/></svg>`,
};
const pole = `<div class="pole"></div>`;
const head = (t, extra = "") => `<div class="bar"><button class="back" data-act="back" aria-label="もどる">${IC.back}</button><h1>${t}</h1>${extra}</div>`;
const seg = (act, list, cur) => `<div class="seg" role="group">${list.map(([v, n]) => `<button data-act="${act}" data-v="${v}" class="${String(v) === String(cur) ? "on" : ""}" aria-pressed="${String(v) === String(cur)}">${n}</button>`).join("")}</div>`;
const MEDAL = ["優勝", "2位", "3位"];

export const title = () => `<div class="scr" id="title">
  <div class="logo noren" role="img" aria-label="わっしょいカート">${pole}<div class="strips">${[..."わっしょい"].map((c) => `<div class="cloth"><span>${c}</span></div>`).join("")}</div><div class="sub"><b>カート</b></div></div>
  <button class="lantern" data-act="start" data-auto>はじめる</button>
  <p class="foot">音が出ます</p></div>`;

export const menu = () => `<div class="scr" id="menu"><div class="noren">${pole}<div class="strips">${[["gp", "グランプリ"], ["free", "フリーレース"], ["time", "タイムアタック"], ["duo", "ふたりで対戦"], ["how", "あそびかた"], ["set", "せってい"]].map(([k, n], i) => `<button class="cloth mstrip" data-act="mode" data-v="${k}" ${i ? "" : "data-auto"}>${IC[k]}<span>${n}</span></button>`).join("")}</div></div></div>`;

const bars = (st) => STAT_NAMES.map(([k, n]) => `<i>${n}</i><u role="img" aria-label="${st[k]}">${[1, 2, 3, 4, 5, 6].map((v) => `<b class="${st[k] >= v ? "on" : st[k] >= v - 0.5 ? "half" : ""}"></b>`).join("")}</u>`).join("");
export function racerInfo(char, kart) {
  const c = charById(char), k = kartById(kart);
  return `<div class="nm">${c.name}<small>${c.kind}</small></div><p class="ln">${c.line}</p><div class="stats">${bars(totalStats(c, k))}</div>`;
}
export function racer(s, p, n) {
  const other = p === 1 ? s.chars[0] : null;
  return `<div class="scr" id="racer">${head(n > 1 ? `${p + 1}人目のレーサーを選ぶ` : "レーサーを選ぶ")}
  <div class="mid"><div class="info">${racerInfo(s.chars[p], s.karts[p])}</div>
  <div class="pick"><div class="noren">${pole}</div><div class="panel">
  <div class="cgrid">${CHARS.map((c, i) => `<button class="cell ${c.id === s.chars[p] ? "sel" : ""} ${c.id === other ? "dis" : ""}" data-act="char" data-v="${c.id}" ${c.id === s.chars[p] ? "data-auto" : ""}><img src="${ASSETS.chars[c.id] ?? ""}" alt=""><i class="no">${i + 1}</i><span>${c.name}</span></button>`).join("")}</div>
  <div class="kgrid">${KARTS.map((k) => `<button class="cell ${k.id === s.karts[p] ? "sel" : ""}" data-act="kart" data-v="${k.id}"><img src="${ASSETS.karts[k.id] ?? ""}" alt=""><span>${k.name}</span></button>`).join("")}</div>
  <p class="kline">${kartById(s.karts[p]).line}</p>
  <div class="go"><button class="btn main" data-act="racerOk">${n > 1 && p === 0 ? "次は2人目" : "これで決まり"}</button></div></div></div></div></div>`;
}
const cls = (s) => seg("cls", CLASSES.map((c) => [c.id, c.name]), s.cls);
export function gp(s) {
  const D = store.d;
  return `<div class="scr" id="setup">${head("グランプリ")}<div class="body scroll">
  <div class="opts">${cls(s)}<button class="tog ${s.mirror ? "on" : ""}" data-act="mirror" aria-pressed="${s.mirror}">左右さかさま</button></div>
  <div class="cups">${CUPS.map((c) => {
    const r = D.gp[`${c.id}|${s.cls}|${s.mirror ? 1 : 0}`];
    return `<div class="noren">${pole}<button class="cloth cup ${c.id === s.cup ? "sel" : ""}" data-act="cup" data-v="${c.id}" ${c.id === s.cup ? "data-auto" : ""} style="width:96%;margin:0 2%"><h2>${c.name}</h2><div class="g4">${c.tracks.map((t) => `<div><img src="${ASSETS.thumbs[t] ?? ""}" alt=""><span>${TRACKS.find((q) => q.id === t).name}</span></div>`).join("")}</div><div class="rec">${r === undefined ? "まだ走っていません" : "最高成績 " + (MEDAL[r] ?? `${r + 1}位`)}</div></button></div>`;
  }).join("")}</div></div>
  <div class="gofoot"><button class="btn main" data-act="goRace">4レース走る</button></div></div>`;
}
export function course(s, mode) {
  const D = store.d, time = mode === "time";
  return `<div class="scr" id="setup">${head(time ? "タイムアタック" : mode === "duo" ? "ふたりで対戦" : "フリーレース")}<div class="body scroll">
  ${time ? "" : `<div class="opts">${cls(s)}<button class="tog ${s.mirror ? "on" : ""}" data-act="mirror" aria-pressed="${s.mirror}">左右さかさま</button></div>`}
  <div class="courses">${TRACKS.map((t, i) => {
    const b = D.best[`${t.id}|${time ? "t" : s.cls}`];
    return `<button class="course ${t.id === s.course ? "sel" : ""}" data-act="course" data-v="${t.id}" ${t.id === s.course ? "data-auto" : ""}><img src="${ASSETS.thumbs[t.id] ?? ""}" alt=""><i class="n" style="font-style:normal">${i + 1}</i><span class="t">${t.name}<small>${b ? "ベスト " + formatTime(b.time) : "記録なし"}</small></span></button>`;
  }).join("")}</div></div>
  <div class="gofoot"><button class="btn main" data-act="goRace">このコースで走る</button></div></div>`;
}
const itemTable = () => `<h2>アイテム</h2><div class="itab">${Object.entries(ITEMS).filter(([k]) => k !== "chili3").map(([k, v]) => `<div><img src="${itemIcon(k)}" alt=""><span><b>${v.name}</b>${v.desc}</span></div>`).join("")}</div>`;
const sheet = (body) => `<div class="scr" id="how">${head("あそびかた")}<div class="sheet"><div class="noren">${pole}</div><div class="panel scroll">${body}</div></div></div>`;
const ARROW = [`<i class="tb"><svg viewBox="0 0 48 48"><path d="M31 8v32L11 24z"/></svg></i>`, `<i class="tb"><svg viewBox="0 0 48 48"><path d="M17 8l20 16-20 16z"/></svg></i>`];
// かんたん操作の説明
const howEasy = (touch) => sheet(`
  <h2>使うのはこれだけ</h2>
  <div class="ez2"><div><div class="pic">${touch ? ARROW.join("") : "<kbd>←</kbd><kbd>→</kbd>"}</div>曲がる</div><div><div class="pic">${touch ? `<i class="tb"><img src="${itemIcon("suika")}" alt=""></i>` : "<kbd>スペース</kbd>"}</div>アイテムを使う</div></div>
  <h2>自動でしてくれること</h2>
  <div class="ktab"><b>アクセル</b><span>いつも前へ進みます</span><b>ドリフト</b><span>カーブの方向をおしつづけると始まり、終わると「ためダッシュ」で加速します</span><b>ジャンプ技</b><span>ジャンプ台で技がきまり、着地で加速します</span><b>はみ出し防止</b><span>道のはしに近づくと、内がわへもどします</span><b>投げる向き</b><span>アイテムは、前か後ろの当たりやすいほうへ投げます</span></div>
  <h2>速く走るこつ</h2>
  <div class="ktab"><b>カーブ</b><span>曲がる方向を、カーブの終わりまでおしつづけます。火花が 緑、金、紅 と変わるほど、長く加速します</span><b>こんぺいとう</b><span>10個まで集まり、集めるほど最高速が上がります</span><b>すいつき走行</b><span>相手の真後ろを走り続けると、追いぬく勢いがつきます</span><b>近道</b><span>加速しているときに、わき道のほうをおすと入れます</span></div>
  ${itemTable()}
  <h2>ふたりで対戦</h2>
  <div class="ktab">${touch ? `<b>ボタン</b><span>画面を半分ずつ使います。それぞれに左右とアイテムのボタンが出ます</span>` : `<b>1人目</b><span>A D で曲がる、スペースでアイテム</span><b>2人目</b><span>← → で曲がる、Enter でアイテム</span>`}</div>
  <h2>ほかの遊び方</h2>
  <div class="ktab"><b>ゲームパッド</b><span>スティックで曲がり、どのボタンでもアイテムを使います</span><b>くわしい操作</b><span>アクセルやドリフトも自分でしたいときは、「せってい」の「操作」を「くわしい」にします</span></div>`);
export function how(touch, easy) {
  if (easy) return howEasy(touch);
  return sheet(`
  <h2>${touch ? "タッチの操作" : "キーボードの操作"}</h2>
  <div class="ktab">${touch ? `<b>左側をすべらせる</b><span>ハンドル</span><b>ドリフト</b><span>おすとジャンプ。おしたまま曲がるとドリフト</span><b>アイテム</b><span>おすと使う。下へはらうと後ろ、上へはらうと前に投げる</span><b>アクセル</b><span>自動。「せってい」で変えられます</span>` : `<b>↑ / W</b><span>アクセル</span><b>← → / A D</b><span>ハンドル</span><b>↓ / S</b><span>ブレーキ、バック</span><b>スペース / Shift</b><span>ジャンプ。おしたまま曲がるとドリフト</span><b>Z / X / E</b><span>アイテムを使う。↓ をおしながらだと後ろへ</span><b>F</b><span>アイテムを前へ投げる</span><b>C</b><span>後ろを見る</span><b>Esc / P</b><span>一時停止</span>`}<b>ゲームパッド</b><span>A アクセル、B ブレーキ、R ドリフト、L アイテム、Y 後ろを見る</span></div>
  <h2>速く走るこつ</h2>
  <div class="ktab"><b>ためダッシュ</b><span>ドリフトを続けると火花が 緑、金、紅 と変わります。はなすと、色に合わせて長く加速します</span><b>ロケットスタート</b><span>3つ目のちょうちんが光ったあと、少し待ってから${touch ? "ドリフトボタン" : "アクセル"}をおします</span><b>ジャンプ技</b><span>ジャンプ台から飛んだ瞬間にドリフトボタンをおすと、着地で加速します</span><b>こんぺいとう</b><span>10個まで集まり、集めるほど最高速が上がります</span><b>すいつき走行</b><span>相手の真後ろを走り続けると、追いぬく勢いがつきます</span><b>近道</b><span>砂や草の道は、加速中なら遅くなりません</span></div>
  ${itemTable()}
  <h2>ふたりで対戦のキー</h2>
  <div class="ktab"><b>1人目</b><span>W A S D で運転、左Shift でドリフト、E でアイテム</span><b>2人目</b><span>矢印キーで運転、右Shift でドリフト、Enter でアイテム</span></div>`);
}
const rng = (k, v) => `<input type="range" min="0" max="1" step="0.05" value="${v}" data-rng="${k}" aria-label="${k === "bgm" ? "音楽" : "効果音"}の大きさ">`;
const tog = (k, v) => `<button class="tog ${v ? "on" : ""}" data-act="opt" data-v="${k}" aria-pressed="${v}" aria-label="切りかえ"></button>`;
export function settings(o, inRace) {
  const s = store.d.set;
  return `<div class="scr" id="set">${head("せってい")}<div class="sheet"><div class="noren">${pole}</div><div class="panel scroll">
  <div class="row wrap"><span>操作<small>${o.easy ? "左右とアイテムだけ。ほかは自動です" : "アクセル、ブレーキ、ドリフトも自分でします"}</small></span>${seg("easy", [["1", "かんたん"], ["0", "くわしい"]], o.easy ? "1" : "0")}</div>
  <label class="row"><span>音楽</span>${rng("bgm", s.bgm)}</label><label class="row"><span>効果音</span>${rng("se", s.se)}</label>
  <div class="row wrap"><span>画質<small>カクカクするときは「かるい」に${inRace ? "。次のレースから変わります" : ""}</small></span>${seg("quality", [["auto", "自動"], ["high", "きれい"], ["mid", "ふつう"], ["low", "かるい"]], s.quality)}</div>
  ${o.easy ? "" : `<div class="row"><span>自動アクセル<small>ずっと前へ進みます</small></span>${tog("autoAcc", o.autoAcc)}</div>
  <div class="row"><span>ハンドル補助<small>コースから落ちにくくなります</small></span>${tog("assist", o.assist)}</div>`}
  <div class="row"><span>画面のゆれ</span>${tog("shake", s.shake)}</div>
  <div class="row"><span>${o.easy ? "アイテムボタンを左に置く<small>スマホを横にしたとき</small>" : "タッチのボタンを左右入れかえ"}</span>${tog("swap", s.swap)}</div>
  ${inRace ? "" : `<div class="row" style="border:0"><span>記録と成績を消す<small>元にはもどせません</small></span><button class="btn sm" data-act="wipe">消す</button></div>`}
  </div></div></div>`;
}
export const pause = (time) => `<div class="over"><div class="box"><div class="noren">${pole}</div><div class="panel"><h1>一時停止</h1><button class="btn main" data-act="resume" data-auto>つづける</button><button class="btn" data-act="retry">はじめからやり直す</button><button class="btn" data-act="pset">せってい</button><button class="btn" data-act="quit">${time ? "コース選びにもどる" : "レースをやめる"}</button></div></div></div>`;
export const confirmBox = (t, p, act, yes) => `<div class="over"><div class="box"><div class="noren">${pole}</div><div class="panel"><h1>${t}</h1><p>${p}</p><div class="acts"><button class="btn" data-act="closeBox" data-auto>やめておく</button><button class="btn main" data-act="${act}">${yes}</button></div></div></div></div>`;
const row = (q, i, tm, pt) => `<div class="rrow ${q.human >= 0 ? "me" : ""}" style="--i:${i}"><b>${i + 1}</b><img src="${ASSETS.chars[q.ch.id] ?? ""}" alt=""><span>${q.ch.name}${q.two && q.human >= 0 ? `（${q.human + 1}人目）` : ""}</span><span class="tm">${tm}</span><span class="pt">${pt}</span></div>`;
export function result(list, o) {
  return `<div class="over" id="result"><div class="box"><div class="noren">${pole}</div><div class="panel"><h1>${o.title}</h1><div class="rlist two scroll">${list.map((q, i) => row(q, i, formatTime(q.time), o.points ? "+" + o.points[i] : "")).join("")}</div>
  <div class="acts">${o.gp ? `<button class="btn main" data-act="standings" data-auto>総合順位を見る</button>` : `<button class="btn" data-act="quit">コース選びへ</button><button class="btn main" data-act="retry" data-auto>もう一度走る</button>`}</div></div></div></div>`;
}
export function standings(list, o) {
  return `<div class="over" id="result"><div class="box"><div class="noren">${pole}</div><div class="panel"><h1>${o.title}</h1><div class="rlist two scroll">${list.map((q, i) => row(q, i, "", q.pts + "点")).join("")}</div>
  <div class="acts"><button class="btn main" data-act="gpNext" data-auto>${o.last ? "表彰式へ" : `${o.next}レース目へ`}</button></div></div></div></div>`;
}
export function timeResult(o) {
  return `<div class="over" id="result"><div class="box"><div class="noren">${pole}</div><div class="panel"><h1>${o.name}</h1><div class="big">${formatTime(o.time)}</div>${o.rec ? `<p style="color:var(--yama)">新記録です</p>` : `<p>ベスト ${formatTime(o.best)}</p>`}
  <div class="tline">${o.laps.map((t, i) => `<span class="${t === Math.min(...o.laps) ? "new" : ""}">${i + 1}周目 ${formatTime(t)}</span>`).join("")}</div>
  <div class="acts"><button class="btn" data-act="quit">コース選びへ</button><button class="btn main" data-act="retry" data-auto>もう一度走る</button></div></div></div></div>`;
}
export const podium = (o) => `<div class="scr" id="podium"><div class="ttl">${o.cup}<small>${o.text}</small></div><div class="acts"><button class="btn main" data-act="podiumEnd" data-auto>メニューへもどる</button></div></div>`;
const TIPS = [
  "こんぺいとうは10個まで。転ぶといくつか落としてしまいます。",
  "シャボンバリアは、大玉花火もふせぎます。",
  "どどん太鼓は、近づいてきたアイテムも消せます。",
  "軽いカートは曲がりやすく、重いカートはぶつかり合いに強くなります。",
  "1位を走っているときは、大玉花火の警告に気をつけて。",
];
const EASY_TIPS = [
  "アクセルは自動です。左右とアイテムだけで走れます。",
  "カーブの方向をおしつづけると、ドリフトして加速します。",
  "ジャンプ台では自動で技がきまり、着地で加速します。",
  "加速しているときに、わき道のほうをおすと近道に入れます。",
  "アイテムは、前か後ろの当たりやすいほうへ自動で投げます。",
];
const FULL_TIPS = [
  "ドリフトの火花が紅色になるまでためると、いちばん長く加速します。",
  "とりもちは後ろに置くだけでなく、前にも投げられます。",
  "ジャンプ台の先でドリフトボタンをおすと、着地で加速します。",
  "3つ目のちょうちんが光ったら、ひと呼吸おいてアクセル。",
  "砂や草の近道は、加速アイテムがあるときが使いどころです。",
];
export const tips = (easy) => [...TIPS, ...(easy ? EASY_TIPS : FULL_TIPS)];
