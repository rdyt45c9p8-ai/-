// メニューの画面。高速道路の案内板の形でまとめる
import { GROUPS, CARS, byId } from "./car/roster.js";
import { TRACKS, trackById } from "./tracks/index.js";
import { LEVELS, POINTS } from "./race.js";
import { ASSETS } from "virtual:assets";
import { formatTime } from "./util.js";

export const TITLE = "マイカーグランプリ";
export const carNo = (id) => CARS.findIndex((c) => c.id === id) + 1;
const ROUTE = "M50 97C41 97 37 90 31 80L6 34C0 22 5 9 18 6C38 1 62 1 82 6C95 9 100 22 94 34L69 80C63 90 59 97 50 97Z";
export const shield = (n, cls = "") => `<span class="shield ${cls}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${ROUTE}" fill="#fff"/><path d="${ROUTE}" fill="#0b57a4" transform="translate(3.6 3.4) scale(.928)"/></svg><b>${n}</b></span>`;
// 案内板の矢印
const AR = {
  up: "M24 45V20H15L28 3l13 17h-9v25z",
  ur: "M17 45V29c0-9 5-14 14-14V7l14 12-14 12v-8c-4 0-6 2-6 6v16z",
  ul: "M39 45V29c0-9-5-14-14-14V7L11 19l14 12v-8c4 0 6 2 6 6v16z",
  two: "M19 45V18h-7L22 4l10 14h-7v27zM34 45V18h-7L37 4l10 14h-7v27z",
  right: "M8 20h22v-9l18 15-18 15v-9H8z",
};
const arrow = (k) => `<svg class="ar" viewBox="0 0 56 48" aria-hidden="true"><path d="${AR[k]}" fill="currentColor"/></svg>`;
const btn = (act, label, { v = "", cls = "", auto = false } = {}) => `<button class="${cls}" data-act="${act}" data-v="${v}"${auto ? " data-auto" : ""}>${label}</button>`;
const back = () => `<button class="sq back" data-act="back" aria-label="もどる"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M40 28H22v9L6 24l16-13v9h18z" fill="currentColor"/></svg><span>もどる</span></button>`;

const MODES = [
  ["gp", "up", "選手権", "Championship", "6コース"],
  ["race", "ur", "フリーレース", "Free race", "1レース"],
  ["ta", "ul", "タイムアタック", "Time attack", "ひとりで"],
  ["duo", "two", "ふたりで対戦", "Two players", "2人"],
];
export const title = () => `
<div class="ttl"><div class="beam" aria-hidden="true"></div>
<section class="board"><h1>${TITLE}</h1>
<nav>${MODES.map(([v, a, n, en, km], i) => `<button data-act="mode" data-v="${v}"${i ? "" : " data-auto"}>${arrow(a)}<span class="nm"><b>${n}</b><i lang="en">${en}</i></span><em>${km}</em></button>`).join("")}</nav></section>
<div class="subs">${[["garage", "ガレージ", "Garage"], ["how", "あそびかた", "How to play"], ["set", "せってい", "Settings"]].map(([v, n, en]) => `<button class="blue" data-act="mode" data-v="${v}"><b>${n}</b><i lang="en">${en}</i></button>`).join("")}</div></div>`;

const ST = ["最高速", "加速", "コーナー", "ブレーキ"], DRV = { FF: "前輪駆動", FR: "後輪駆動", MR: "後輪駆動", "4WD": "4輪駆動" };
const meter = (n) => `<span class="lane" role="img" aria-label="10のうち${n}">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
export const spec = (id) => {
  const c = byId(id);
  return `<div class="plate"><small>マイカー ${300 + carNo(id)}</small><b>${c.name}</b></div>
<p class="kind">${c.kind}<span>${DRV[c.drive]}</span><span>${c.kg.toLocaleString("ja-JP")}kg</span></p><p class="note">${c.note}</p>
<dl>${ST.map((s, i) => `<dt>${s}</dt><dd>${meter(c.p[i])}<b>${c.p[i]}</b></dd>`).join("")}</dl>`;
};
// who: null（1人） / 0 / 1
export const cars = (sel, who, mode) => `
<div class="cars"><header>${back()}<h2>${mode === "garage" ? "ガレージ" : who === null ? "車をえらぶ" : `${who + 1}人目の車をえらぶ`}</h2></header>
<nav class="jump" aria-label="車の種類">${GROUPS.map(([n, t], i) => { const on = carNo(sel) >= n && carNo(sel) < (GROUPS[i + 1]?.[0] ?? 999); return `<button data-act="jump" data-v="${CARS[n - 1].id}" aria-pressed="${on}">${t}</button>`; }).join("")}</nav>
<section class="spec" aria-live="polite">${spec(sel)}</section>
<div class="strip" role="listbox" aria-label="車の一覧">${CARS.map((c, i) => `<button data-act="car" data-v="${c.id}" role="option" aria-selected="${c.id === sel}"${c.id === sel ? " data-auto" : ""}><i>${i + 1}</i><img src="${ASSETS.thumbs[c.id] ?? ""}" alt="${c.name}" draggable="false"></button>`).join("")}</div>
${mode === "garage" ? "" : `<button class="go" data-act="carOk">${arrow("right")}この車にする</button>`}</div>`;

const seg = (act, list, cur) => `<div class="seg" role="group">${list.map(([v, n]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${n}</button>`).join("")}</div>`;
export const levels = (cur) => seg("level", LEVELS.map((l) => [l.id, l.name]), cur);
export const outline = (course, cls = "") => {
  const p = course.main, a = [];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < p.n; i += 6) {
    const x = -p.px[i], y = -p.pz[i];
    a.push([x, y]);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const k = 100 / Math.max(x1 - x0, y1 - y0), w = (x1 - x0) * k, h = (y1 - y0) * k, d = a.map(([x, y], i) => `${i ? "L" : "M"}${((x - x0) * k).toFixed(1)} ${((y - y0) * k).toFixed(1)}`).join("") + "Z";
  const [sx, sy] = [(a[0][0] - x0) * k, (a[0][1] - y0) * k];
  return `<svg class="${cls}" viewBox="-6 -6 ${(w + 12).toFixed(1)} ${(h + 12).toFixed(1)}" aria-hidden="true"><path d="${d}" fill="none" stroke="#fff" stroke-width="4.6" stroke-linejoin="round"/><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4.6" fill="#c8102e" stroke="#fff" stroke-width="1.8"/></svg>`;
};
export const courses = (s, mode, maps, d) => {
  const t = trackById(s.course), m = maps[t.id], k = `${t.id}|${+s.mirror}`, b = d.best[k], laps = s.laps || t.laps;
  return `
<div class="crs"><header>${back()}<h2>コースをえらぶ</h2></header>
<nav class="list">${TRACKS.map((c) => `<button data-act="course" data-v="${c.id}" aria-pressed="${c.id === t.id}"${c.id === t.id ? " data-auto" : ""}>${shield(c.no)}<span><b>${c.name}</b><i>${c.place}</i></span></button>`).join("")}</nav>
<section class="det"><div class="pic" style="background-image:url(${ASSETS.courses[t.id] ?? ""})">${m.svg}<p>${t.when}</p></div>
<h3>${t.name}</h3><p class="note">${t.note}</p>
<ul class="fact"><li>1周<b>${(m.L / 1000).toFixed(2)}km</b></li><li>カーブ<b>${m.corners}</b></li><li>高低差<b>${m.climb}m</b></li><li>ベスト<b>${b ? formatTime(b.lap) : "まだ"}</b></li></ul>
<div class="opts">${mode === "ta" ? "" : `<label>相手の強さ</label>${levels(s.level)}<label>周回</label>${seg("laps", [1, 2, 3, 5].map((n) => [n, `${n}周`]), laps)}`}<label>向き</label>${seg("mirror", [[0, "ふつう"], [1, "左右反対"]], +s.mirror)}</div></section>
<button class="go" data-act="goRace">${arrow("right")}${mode === "ta" ? "走りはじめる" : "レースへ"}</button></div>`;
};
export const gpSetup = (s, d) => `
<div class="crs gp"><header>${back()}<h2>選手権</h2></header>
<nav class="list six">${TRACKS.map((c) => `<div>${shield(c.no)}<span><b>${c.name}</b><i>${c.laps}周</i></span><u style="background-image:url(${ASSETS.courses[c.id] ?? ""})"></u></div>`).join("")}</nav>
<section class="det"><p class="note">6つのコースを順番に走り、得点の合計で優勝を決めます。1位は${POINTS[0]}点、2位は${POINTS[1]}点、3位は${POINTS[2]}点です。</p>
<div class="opts"><label>相手の強さ</label>${levels(s.level)}</div>
<ul class="fact">${LEVELS.map((l) => `<li>${l.name}<b>${d.cup[l.id] === undefined ? "まだ" : `${d.cup[l.id] + 1}位`}</b></li>`).join("")}</ul></section>
<button class="go" data-act="goRace" data-auto>${arrow("right")}第1戦へ</button></div>`;

export const pause = (mode, gp) => `
<div class="mid"><section class="stopbox"><svg class="stop" viewBox="0 0 120 106" aria-hidden="true"><path d="M8 3h104c6 0 9 6 6 11L66 101c-3 5-9 5-12 0L2 14C-1 9 2 3 8 3z" fill="#fff"/><path d="M12 8h96c4 0 5 3 3 6L63 95c-2 3-4 3-6 0L9 14c-2-3-1-6 3-6z" fill="#c8102e"/></svg><h2>ひと休み</h2>
${btn("resume", "つづける", { cls: "wide pri", auto: true })}${gp ? "" : btn("retry", "はじめからやりなおす", { cls: "wide" })}${btn("pset", "せってい", { cls: "wide" })}${btn("quit", mode === "ta" ? "走るのをやめる" : gp ? "選手権をやめる" : "レースをやめる", { cls: "wide" })}</section></div>`;
export const ask = (t, text, act, yes) => `<div class="mid over"><section class="stopbox ask"><h2>${t}</h2><p>${text}</p>${btn("closeBox", "やめておく", { cls: "wide pri", auto: true })}${btn(act, yes, { cls: "wide" })}</section></div>`;

// 結果：道路の電光掲示板
export const result = (rows, { t, mode, gp = false, lapBest = 0, isBest = false, laps = 0 }) => `
<div class="res"><section class="led"><header>${shield(t.no)}<h2>${t.name}</h2><span>${mode === "ta" ? "タイムアタック" : `${laps}周の結果`}</span></header>
<ol>${rows.map((r, i) => `<li class="${r.me ? "me" : ""}" style="--i:${i}"><b>${i + 1}</b><img src="${ASSETS.thumbs[r.id] ?? ""}" alt=""><span>${r.name}</span><em>${r.time}</em>${gp ? `<u>+${r.pt}</u>` : ""}</li>`).join("")}</ol>
${lapBest ? `<p class="lb">いちばん速い周 <b>${formatTime(lapBest)}</b>${isBest ? "<i>自己ベスト更新</i>" : ""}</p>` : ""}</section>
<div class="acts">${gp ? btn("standings", "得点を見る", { cls: "go", auto: true }) : `${btn("retry", "もう一度走る", { cls: "wide" })}${btn("pick", "コースをえらぶ", { cls: "wide" })}${btn("menu", "メニューへ", { cls: "wide" })}`}</div></div>`;
export const taResult = (laps, best, { t, isBest, prev }) => `
<div class="res"><section class="led"><header>${shield(t.no)}<h2>${t.name}</h2><span>タイムアタック</span></header>
${laps.length ? `<ol class="laps">${laps.map((q, i) => `<li class="${q === best ? "me" : ""}" style="--i:${i}"><b>${i + 1}</b><span>周目</span><em>${formatTime(q)}</em></li>`).join("")}</ol><p class="lb">きょうのいちばん <b>${formatTime(best)}</b>${isBest ? "<i>自己ベスト更新</i>" : prev ? `<span>自己ベスト ${formatTime(prev)}</span>` : ""}</p>` : `<p class="note">1周を走りきると、ここにタイムがのこります。</p>`}</section>
<div class="acts">${btn("retry", "もう一度走る", { cls: "wide", auto: true })}${btn("pick", "コースをえらぶ", { cls: "wide" })}${btn("menu", "メニューへ", { cls: "wide" })}</div></div>`;
export const standings = (rows, idx, last) => `
<div class="res"><section class="led"><header><h2>${last ? "最終成績" : "得点表"}</h2><span>${last ? "全6戦" : `第${idx + 1}戦まで`}</span></header>
<ol>${rows.map((r, i) => `<li class="${r.me ? "me" : ""}" style="--i:${i}"><b>${i + 1}</b><img src="${ASSETS.thumbs[r.id] ?? ""}" alt=""><span>${r.name}</span><u>${r.add ? `+${r.add}` : ""}</u><em>${r.pt}点</em></li>`).join("")}</ol></section>
<div class="acts">${last ? btn("podium", "表彰へ", { cls: "go", auto: true }) : btn("gpNext", `${arrow("right")}第${idx + 2}戦へ`, { cls: "go", auto: true })}</div></div>`;
export const podium = (rank, name, pts, lv) => `
<div class="pod"><section class="board"><h1>${rank === 0 ? "優勝" : `${rank + 1}位`}</h1><p>${name}　${pts}点<br>強さ「${LEVELS[lv].name}」の選手権</p></section><div class="acts">${btn("menu", "メニューへ", { cls: "go", auto: true })}</div></div>`;

const tog = (k, on, a, b) => seg("opt:" + k, [[1, a], [0, b]], on ? 1 : 0);
export const settings = (o, race) => `
<div class="page"><header>${back()}<h2>せってい</h2></header><section class="sheet"><dl class="form">
<dt>操作<small>${o.easy ? "左右とブレーキだけ。アクセルは自動で、カーブ前の減速も手伝います。" : "アクセル、ブレーキ、サイドブレーキも自分で操作します。"}</small></dt><dd>${tog("easy", o.easy, "かんたん", "ふつう")}</dd>
<dt class="${o.easy ? "dim" : ""}">変速<small>${o.easy ? "かんたん操作では、いつも自動です。" : o.manual ? "XとZで、または画面の＋と−で変えます。" : "自動で変わります。"}</small></dt><dd class="${o.easy ? "dim" : ""}">${seg("opt:manual", [[0, "オート"], [1, "マニュアル"]], +o.manual)}</dd>
<dt>走る線<small>道の上に、おすすめの線を出します。赤い所は減速。</small></dt><dd>${tog("line", o.line, "出す", "出さない")}</dd>
<dt>カメラ</dt><dd>${seg("view", [[0, "うしろ"], [1, "近く"], [2, "前"]], o.view)}</dd>
<dt>画質<small>動きがカクカクするときは「かるい」に。${race ? "変えた画質は、次に走るコースから効きます。" : ""}</small></dt><dd>${seg("quality", [["auto", "自動"], ["high", "きれい"], ["mid", "ふつう"], ["low", "かるい"]], o.quality)}</dd>
<dt><label for="rb">音楽</label></dt><dd><input id="rb" type="range" min="0" max="1" step="0.05" value="${o.bgm}" data-rng="bgm"></dd>
<dt><label for="rs">エンジンと効果音</label></dt><dd><input id="rs" type="range" min="0" max="1" step="0.05" value="${o.se}" data-rng="se"></dd>
${race ? "" : `<dt>記録<small>ベストタイム、ゴースト、選手権の成績</small></dt><dd>${btn("wipe", "消す", { cls: "mini" })}</dd>`}</dl></section></div>`;

const key = (t) => t.split(" ").map((k) => `<kbd>${k}</kbd>`).join("");
export const how = (touch, easy, tall) => `
<div class="page"><header>${back()}<h2>あそびかた</h2></header><section class="sheet howto">
<div><h3>${easy ? "かんたん操作" : "ふつうの操作"}</h3><table>${(touch
    ? easy
      ? [["曲がる", "左下の ◀ と ▶"], ["ブレーキ", "右下の「ブレーキ」"], ["アクセル", "自動"]]
      : [["曲がる", "左下の ◀ と ▶"], ["アクセル", "右下の「アクセル」"], ["ブレーキ", "その左の「ブレーキ」"], ["サイドブレーキ", "上の「サイド」"]]
    : easy
      ? [["曲がる", key("← →")], ["ブレーキ", key("↓") + "または" + key("スペース")], ["アクセル", "自動"], ["カメラ", key("C")], ["休む", key("Esc")]]
      : [["アクセル", key("↑")], ["ブレーキ、後退", key("↓")], ["曲がる", key("← →")], ["サイドブレーキ", key("スペース")], ["変速（マニュアル）", key("X Z")], ["カメラ、うしろを見る", key("C B")], ["休む", key("Esc")]]
  ).map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</table>
<p>${easy ? "カーブでは、曲がる方向をおし続けてください。はなすと、道にそってまっすぐ走ります。アクセルやサイドブレーキも自分で操作したいときは、せっていの「操作」を「ふつう」にしてください。" : "せっていの「操作」を「かんたん」にすると、左右とブレーキだけで走れます。"}</p></div>
<div><h3>速く走るこつ</h3><ol>
<li>黄色い標識が出たら、カーブが近い合図です。線が赤い所で速さを落とします。</li>
<li>カーブは外から入り、内がわをかすめて、外へぬけます。</li>
<li>前の車のすぐうしろは風が弱く、速さがのびます。直線で横へ出て追いぬきます。</li>
<li>草や砂利、雪の上はすべって遅くなります。道の中を走りましょう。</li></ol></div>
<div><h3>ふたりで対戦</h3><table>${touch ? `<tr><th>1人目</th><td>${tall ? "上" : "左"}の画面のボタン</td></tr><tr><th>2人目</th><td>${tall ? "下" : "右"}の画面のボタン</td></tr>` : `<tr><th>1人目</th><td>${easy ? key("A D") + "ブレーキ" + key("S") : key("W S A D") + "サイド" + key("スペース")}</td></tr><tr><th>2人目</th><td>${easy ? key("← →") + "ブレーキ" + key("↓") : key("↑ ↓ ← →") + "サイド" + key("Enter")}</td></tr>`}</table></div></section></div>`;
