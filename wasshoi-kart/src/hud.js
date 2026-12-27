// レース中の表示
import { ASSETS } from "virtual:assets";
import { el, formatTime, clamp } from "./util.js";
import { ITEMS } from "./itemdefs.js";

const IDS = Object.keys(ITEMS);
export const itemIcon = (id) => ASSETS.items[ITEMS[id]?.geo ?? id] ?? "";
export const CANDY_SVG = `<svg viewBox="0 0 24 24"><path fill="#ff9ab8" d="M12 1.5 14.6 5l4-1.3.2 4.3 3.7 2-2.2 3.6 2.2 3.6-3.9 1.6-.3 4.2-4.1-.9L12 23l-2.8-3.1-4 .9-.4-4.2-3.9-1.6 2.3-3.6L1 8.8l3.8-2 .3-4.2 4 1.3z"/><circle cx="9.4" cy="9" r="2.4" fill="#fff" opacity=".85"/></svg>`;

export class Hud {
  constructor(root, race, o) {
    this.root = root;
    this.race = race;
    this.o = o;
    root.innerHTML = "";
    root.className = "";
    this.views = race.humans.map((r, i) => this.build(r, i, race.humans.length));
    if (race.humans.length > 1) {
      root.classList.add("two");
      this.div = el("div", "divide");
      root.append(this.div);
    }
    this.pauseB = el("button", "h-pause");
    this.pauseB.setAttribute("aria-label", "一時停止");
    this.pauseB.tabIndex = -1;
    this.pauseB.onclick = () => o.onPause();
    root.append(this.pauseB);
    this.t = 0;
    this.makeMap(race.course);
  }
  build(r, i, n) {
    const R = this.race, time = R.mode === "time";
    const e = el("div", "ph " + (n > 1 ? "half" : "full"), `
      <div class="h-smoke"></div>
      ${time ? "" : `<div class="h-rank"><b></b><i>位</i></div>`}
      <div class="h-sub" ${time ? `style="top:calc(14px + var(--st))"` : ""}><span class="tag lap"><b>1</b>/${R.laps}周</span><span class="tag cn">${CANDY_SVG}<b>0</b></span></div>
      <div class="h-time">0:00.00</div>
      <div class="h-items"><div class="slot s1"><img alt=""><em></em><kbd></kbd></div><div class="slot s2"><img alt=""></div></div>
      <canvas class="h-map" width="420" height="420"></canvas>
      ${!time && n === 1 && innerHeight > 620 ? `<div class="h-list">${R.racers.map(() => `<div><b></b><img alt=""><span></span></div>`).join("")}</div>` : ""}
      <div class="h-keys"></div><div class="h-msg"></div><div class="h-warn"></div><div class="h-wrong">逆走しています</div><div class="h-count"></div>`);
    this.root.append(e);
    const q = (s) => e.querySelector(s);
    return { r, e, tb: this.o.tb[i] ?? [], keys: q(".h-keys"), kbd: q(".s1 kbd"), rank: q(".h-rank"), rb: q(".h-rank b"), lap: q(".lap b"), cn: q(".cn b"), time: q(".h-time"), s1: q(".s1"), s2: q(".s2"), i1: q(".s1 img"), i2: q(".s2 img"), em: q(".s1 em"), map: q(".h-map"), msg: q(".h-msg"), warn: q(".h-warn"), wrong: q(".h-wrong"), count: q(".h-count"), smoke: q(".h-smoke"), list: [...e.querySelectorAll(".h-list div")], c: {} };
  }
  layout(rects) {
    // rects: [x, y, w, h] 左下原点（0〜1）
    this.views.forEach((v, i) => {
      const [x, y, w, h] = rects[i];
      Object.assign(v.e.style, { left: x * 100 + "%", bottom: y * 100 + "%", width: w * 100 + "%", height: h * 100 + "%" });
    });
    if (this.div) {
      const side = rects[0][2] < 0.9;
      Object.assign(this.div.style, side ? { left: "calc(50% - 3px)", top: 0, bottom: 0, width: "6px", height: "auto" } : { top: "calc(50% - 3px)", left: 0, right: 0, height: "6px", width: "auto" });
    }
  }
  // かんたん操作の案内。list: 1人ごとの { left, right, item }、タッチのときは null
  guide(list) {
    this.views.forEach((v, i) => {
      const g = list?.[i];
      v.kbd.textContent = g?.item ?? "";
      v.keys.innerHTML = !list ? "" : g ? `<div><span>${g.left ? `<kbd>${g.left}</kbd><kbd>${g.right}</kbd>` : `<kbd>${g.stick}</kbd>`}曲がる</span><span><kbd>${g.item}</kbd>アイテム</span></div><small>アクセルは自動です</small>` : `<div>左右のボタンで曲がる</div><small>アクセルは自動です</small>`;
    });
  }
  makeMap(c) {
    const m = c.main;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < m.n; i++) {
      x0 = Math.min(x0, m.px[i]);
      x1 = Math.max(x1, m.px[i]);
      z0 = Math.min(z0, m.pz[i]);
      z1 = Math.max(z1, m.pz[i]);
    }
    const S = 420, pad = 44, k = (S - pad * 2) / Math.max(x1 - x0, z1 - z0);
    // 地図は、画面の上が -z。左右はコースどおり
    const ox = S / 2 - ((x0 + x1) / 2) * k, oz = S / 2 - ((z0 + z1) / 2) * k;
    this.mp = (x, z) => [x * k + ox, z * k + oz];
    const cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const g = cv.getContext("2d");
    g.lineJoin = g.lineCap = "round";
    const line = (p, w, col) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      for (let i = 0; i < p.n; i += 2) g[i ? "lineTo" : "moveTo"](...this.mp(p.px[i], p.pz[i]));
      if (p.closed) g.closePath();
      g.stroke();
    };
    for (const b of c.branches) line(b, 15, "rgba(20,26,70,.75)");
    line(m, 28, "rgba(20,26,70,.8)");
    for (const b of c.branches) line(b, 6, "rgba(255,255,255,.55)");
    line(m, 14, "#fff");
    const f = m.frame(0, 0, {});
    const a = this.mp(f.x - f.hz * -9, f.z + f.hx * -9), b = this.mp(f.x - f.hz * 9, f.z + f.hx * 9);
    g.strokeStyle = "#e5352b";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.stroke();
    this.mapBg = cv;
    this.pic = {};
    for (const r of this.race.racers) {
      const im = new Image();
      im.src = ASSETS.chars[r.ch.id] ?? "";
      this.pic[r.ch.id] = im;
    }
  }
  drawMap(v) {
    const g = (v.g ??= v.map.getContext("2d")), S = 420;
    g.clearRect(0, 0, S, S);
    g.drawImage(this.mapBg, 0, 0);
    const L = [...this.race.order].reverse();
    for (const r of L) if (r !== v.r) this.dot(g, r, 21, r.human >= 0 ? "#ffc61a" : "#fff");
    if (this.race.ghost?.m.root.visible) {
      const p = this.race.ghost.m.root.position, [x, y] = this.mp(p.x, p.z);
      g.fillStyle = "rgba(120,200,255,.9)";
      g.beginPath();
      g.arc(x, y, 14, 0, 7);
      g.fill();
    }
    this.dot(g, v.r, 30, "#e5352b");
  }
  dot(g, r, R, col) {
    const [x, y] = this.mp(r.kart.x, r.kart.z), im = this.pic[r.ch.id];
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, R, 0, 7);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(x, y, R - 4, 0, 7);
    g.fillStyle = r.ch.ui;
    g.fill();
    g.clip();
    if (im?.complete && im.naturalWidth) g.drawImage(im, x - R, y - R, R * 2, R * 2);
    g.restore();
  }
  set(v, k, val, f) {
    if (v.c[k] === val) return;
    v.c[k] = val;
    f(val);
  }
  update(dt) {
    this.t += dt;
    const R = this.race;
    const tick = Math.floor(this.t * 13);
    for (const v of this.views) {
      const r = v.r, k = r.kart;
      if (v.rank) this.set(v, "rank", r.rank, (x) => {
        v.rb.textContent = x + 1;
        v.rank.className = "h-rank r" + (x + 1);
        void v.rank.offsetWidth;
        if (R.t > 1) v.rank.classList.add("pop");
      });
      this.set(v, "lap", Math.min(r.lap, R.laps), (x) => (v.lap.textContent = x));
      this.set(v, "cn", k.candy, (x) => (v.cn.textContent = x));
      const tm = formatTime(r.finished ? r.time : R.t);
      this.set(v, "tm", tm, (x) => (v.time.textContent = x));
      const a = r.roul ? IDS[(tick * 5 + r.i) % IDS.length] : k.item?.id ?? "";
      const n = r.roul ? 0 : k.item?.n ?? 0;
      const slot2 = r.roul && k.item ? "roul" : k.item2?.id ?? "";
      const s1 = r.roul && !k.item ? a : k.item?.id ?? "", s2 = slot2 === "roul" ? IDS[(tick * 5) % IDS.length] : slot2;
      this.set(v, "i1", s1, (x) => {
        this.icon([v.i1, ...v.tb.map((t) => t.i1)], x);
        for (const t of v.tb) t.b.classList.toggle("has", !!x);
      });
      this.set(v, "i2", s2, (x) => {
        this.icon([v.i2, ...v.tb.map((t) => t.i2)], x);
        v.s2.style.visibility = x ? "" : "hidden";
        for (const t of v.tb) t.r2.classList.toggle("hide", !x);
      });
      const nn = k.item && k.item.n > 1 && !(r.roul && !k.item) ? "×" + k.item.n : "";
      this.set(v, "n", nn, (x) => {
        v.em.textContent = x;
        for (const t of v.tb) t.em.textContent = x;
      });
      this.set(v, "ready", !!k.item, (x) => {
        v.s1.classList.toggle("got", x);
        for (const t of v.tb) t.b.classList.toggle("ready", x);
      });
      void n;
      this.set(v, "keys", !r.finished && R.state !== "over" && R.t < 6.5, (x) => v.keys.classList.toggle("on", x));
      this.set(v, "smoke", k.smoke > 0.35, (x) => v.smoke.classList.toggle("on", x));
      this.set(v, "wrong", k.wrongT > 0.9 && !r.finished && R.state === "race", (x) => v.wrong.classList.toggle("on", x));
      if (v.warnT > 0) {
        v.warnT -= dt;
        if (v.warnT <= 0) v.warn.classList.remove("on");
      }
      if (v.list.length && tick !== v.lt) {
        v.lt = tick;
        const key = R.order.map((q) => q.i).join();
        this.set(v, "list", key, () => R.order.forEach((q, i) => {
          const d = v.list[i];
          d.className = q === r ? "me" : "";
          d.children[0].textContent = i + 1;
          d.children[1].src = ASSETS.chars[q.ch.id] ?? "";
          d.children[2].textContent = q.ch.name;
        }));
      }
      this.drawMap(v);
    }
  }
  icon(list, id) {
    for (const e of list) {
      if (!e) continue;
      e.style.visibility = id ? "" : "hidden";
      if (id) e.src = itemIcon(id);
    }
  }
  view(r) {
    return this.views.find((v) => v.r === r);
  }
  say(r, html) {
    for (const v of r ? [this.view(r)] : this.views) {
      if (!v) continue;
      v.msg.innerHTML = html;
      v.msg.classList.remove("in");
      void v.msg.offsetWidth;
      v.msg.classList.add("in");
    }
  }
  warn(r, text, t = 2.6) {
    const v = this.view(r);
    if (!v) return;
    v.warn.textContent = text;
    v.warn.classList.add("on");
    v.warnT = t;
  }
  count(n) {
    for (const v of this.views) {
      v.count.className = "h-count" + (n ? "" : " go");
      v.count.innerHTML = `<span>${n || "わっしょい！"}</span>`;
      clearTimeout(v.ct);
      v.ct = setTimeout(() => (v.count.innerHTML = ""), 1000);
    }
  }
  clear() {
    this.root.innerHTML = "";
    this.root.classList.add("hide");
  }
}
export { clamp };
