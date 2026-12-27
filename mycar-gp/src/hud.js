// レース中の表示。道路標識の形を借りて、速さ、順位、周回、次のカーブを伝える
import { el, clamp, formatTime, damp } from "./util.js";
import { CARS } from "./car/roster.js";

const TAU = Math.PI * 2, R = 86, ARC = 0.76; // 回転計は輪の76%を使う
const CI = TAU * R;
// 国道の標識（角の丸い、下向きの三角）
const ROUTE = "M50 97C41 97 37 90 31 80L6 34C0 22 5 9 18 6C38 1 62 1 82 6C95 9 100 22 94 34L69 80C63 90 59 97 50 97Z";
const gauge = () => `<svg class="g" viewBox="0 0 220 220" aria-hidden="true">
<circle cx="110" cy="110" r="107" fill="#fff"/><circle cx="110" cy="110" r="${R}" fill="none" stroke="#d9dde0" stroke-width="29"/>
<circle class="gr" cx="110" cy="110" r="${R}" fill="none" stroke="#c8102e" stroke-width="29" stroke-dasharray="0 ${CI}" transform="rotate(133 110 110)"/>
<circle class="gz" cx="110" cy="110" r="${R}" fill="none" stroke="#7d0a1c" stroke-width="29" stroke-dasharray="${CI * ARC * 0.09} ${CI}" transform="rotate(${133 + 360 * ARC * 0.91} 110 110)" opacity=".28"/>
<circle cx="110" cy="110" r="71.5" fill="#fff"/></svg>`;
const ARROW = {
  soft: "M43 82V58C43 44 50 38 62 34L58 24L82 33L68 54L64 44C57 47 55 51 55 58V82Z",
  hard: "M38 82V50C38 38 45 32 56 32H64V21L85 38L64 55V44H57C52 44 50 47 50 51V82Z",
  hair: "M30 82V44C30 28 39 19 51 19C63 19 71 28 71 42V52H82L65 73L48 52H59V43C59 35 56 31 51 31C45 31 42 35 42 44V82Z",
};
const warnSign = () => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="16" y="16" width="68" height="68" rx="7" transform="rotate(45 50 50)" fill="#17191c"/><rect x="18.5" y="18.5" width="63" height="63" rx="5" transform="rotate(45 50 50)" fill="#ffd200"/><path class="wa" d="${ARROW.soft}" fill="#17191c" transform="translate(9 9) scale(.82)"/></svg>`;

export class Hud {
  constructor(root) {
    this.root = root;
    this.v = [];
  }
  // n: 画面を分ける数
  build(race, focus, { touch = false, easy = true, duo = false, mode = "race" } = {}) {
    this.root.innerHTML = "";
    this.race = race;
    this.mode = mode;
    this.easy = easy;
    this.v = focus.map((r, i) => {
      const e = el("div", `hv v${i} ${duo ? "duo" : "solo"} ${touch ? "tch" : ""} ${easy ? "ez" : ""} m-${mode}`);
      e.innerHTML = `
<div class="h-pos"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${ROUTE}" fill="#fff"/><path d="${ROUTE}" fill="#0b57a4" transform="translate(3.6 3.4) scale(.928)"/></svg><b>1</b><i>位</i><em></em></div>
<div class="h-lap"><div><b class="ln">1</b><s>/</s><b class="lt">${race.laps}</b><i>周${mode === "ta" ? "目" : ""}</i></div><p class="tm">0:00.000</p><p class="sub"></p></div>
<div class="h-spd">${gauge()}<b class="sp">0</b><span class="gear">N</span></div>
<div class="h-warn">${warnSign()}<span></span></div>
<canvas class="h-map" width="10" height="10"></canvas>
<ol class="h-list"></ol>
<div class="h-msg"></div><div class="h-wrong"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#c8102e"/><rect x="16" y="41" width="68" height="18" fill="#fff"/></svg><b>逆走しています</b></div>`;
      this.root.append(e);
      const q = (s) => e.querySelector(s);
      return { r, e, pos: q(".h-pos b"), of: q(".h-pos em"), ln: q(".ln"), tm: q(".tm"), sub: q(".sub"), ring: q(".gr"), zone: q(".gz"), sp: q(".sp"), gear: q(".gear"), spd: q(".h-spd"), warn: q(".h-warn"), wa: q(".wa"), wd: q(".h-warn span"), map: q(".h-map"), list: q(".h-list"), msg: q(".h-msg"), wrong: q(".h-wrong"), rp: 0, s: {}, mt: 0 };
    });
    this.path = null;
    this.lt = 0;
    for (const v of this.v) v.of.textContent = `${race.racers.filter((r) => !r.ghost).length}台中`;
    this.outline(race.course.main);
    this.resize();
  }
  outline(p) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    const pts = [];
    for (let i = 0; i < p.n; i += 4) {
      const x = -p.px[i], z = -p.pz[i];
      pts.push([x, z]);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    this.M = { pts, x0, z0, w: x1 - x0, h: z1 - z0 };
  }
  resize() {
    for (const v of this.v) {
      const b = v.map.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      if (!b.width) continue;
      v.map.width = b.width * d;
      v.map.height = b.height * d;
      const M = this.M, m = 13 * d, k = Math.min((v.map.width - m * 2) / M.w, (v.map.height - m * 2) / M.h);
      v.mk = { k, ox: (v.map.width - M.w * k) / 2 - M.x0 * k, oz: (v.map.height - M.h * k) / 2 - M.z0 * k, d };
      // 線は変わらないので、絵にしておく
      const c = (v.mb = document.createElement("canvas")), g = ((c.width = v.map.width), (c.height = v.map.height), c.getContext("2d"));
      g.lineJoin = "round";
      const path = new Path2D();
      M.pts.forEach(([x, z], i) => path[i ? "lineTo" : "moveTo"](x * k + v.mk.ox, z * k + v.mk.oz));
      path.closePath();
      for (const [w, s] of [[8.5, "rgba(12,22,18,.5)"], [5.6, "#fff"]]) (g.lineWidth = w * d), (g.strokeStyle = s), g.stroke(path);
      const [a, b2] = [M.pts[0], M.pts[1]], X = a[0] * k + v.mk.ox, Z = a[1] * k + v.mk.oz, l = Math.hypot(b2[0] - a[0], b2[1] - a[1]), nx = -(b2[1] - a[1]) / l, nz = (b2[0] - a[0]) / l;
      g.lineWidth = 3 * d;
      g.strokeStyle = "#17191c";
      g.beginPath();
      g.moveTo(X - nx * 6 * d, Z - nz * 6 * d);
      g.lineTo(X + nx * 6 * d, Z + nz * 6 * d);
      g.stroke();
    }
  }
  set(v, k, val, node = v[k]) {
    if (v.s[k] === val) return;
    v.s[k] = val;
    node.textContent = val;
  }
  tog(v, k, node, cls, on) {
    if (v.s[k] === on) return;
    v.s[k] = on;
    node.classList.toggle(cls, on);
  }
  update(dt, race, ghost) {
    this.lt -= dt;
    const slow = this.lt <= 0;
    if (slow) this.lt = 0.12;
    for (const v of this.v) {
      const r = v.r, c = r.car, T = c.t, ev = T.eng === "ev";
      // 速さと回転
      this.set(v, "sp", String(Math.round(c.kmh)));
      const k = clamp(ev ? c.kmh / (T.vmax * 3.6) : c.rpm / T.red, 0, 1.02);
      v.rp = damp(v.rp, k, 22, dt);
      v.ring.setAttribute("stroke-dasharray", `${(CI * ARC * clamp(v.rp, 0.001, 1)).toFixed(1)} ${CI}`);
      this.tog(v, "red", v.spd, "hot", !ev && k > 0.965);
      this.set(v, "gear", c.u < -0.5 ? "R" : ev ? "D" : race.state === "count" || race.state === "grid" ? "N" : `${c.gear}速`);
      this.tog(v, "aut", v.spd, "br", c.brk > 0.06);
      // 順位と周回
      if (this.mode !== "ta") {
        const p = String(r.rank + 1);
        if (v.s.pos !== p) {
          const up = v.s.pos && +p < +v.s.pos, dn = v.s.pos && +p > +v.s.pos;
          this.set(v, "pos", p);
          const n = v.pos.parentNode;
          n.classList.remove("up", "dn");
          if (up || dn) void n.offsetWidth, n.classList.add(up ? "up" : "dn");
        }
      }
      const lap = clamp(r.lap + 1, 1, this.mode === "ta" ? 99 : race.laps);
      this.set(v, "ln", String(lap));
      const t = r.done ? r.finish : race.state === "go" || race.state === "over" ? race.time : 0;
      v.tm.textContent = formatTime(this.mode === "ta" ? (r.lap < 0 ? 0 : r.lapT) : t);
      if (slow) {
        const s = r.best ? `ベスト ${formatTime(r.best)}` : "";
        this.set(v, "sub", s);
        this.list(v, race);
      }
      // 次のカーブ
      const n = r.assist?.next, on = !!n && !r.done && race.state === "go" && (n.v < c.t.vmax * 0.82 || n.ang > 0.9);
      this.tog(v, "wOn", v.warn, "on", on);
      if (on) {
        const a = Math.abs(n.ang), kind = a > 2.2 ? "hair" : a > 0.95 ? "hard" : "soft", key = kind + n.dir;
        if (v.s.wk !== key) {
          v.s.wk = key;
          v.wa.setAttribute("d", ARROW[kind]);
          v.wa.setAttribute("transform", n.dir > 0 ? "translate(9 9) scale(.82)" : "translate(91 9) scale(-.82 .82)");
        }
        this.set(v, "wd", n.dist > 6 ? `${Math.round(n.dist / 10) * 10}m` : "ここ");
        this.tog(v, "fast", v.warn, "fast", c.u > r.assist.vSafe + 1.5);
      }
      this.tog(v, "wrg", v.wrong, "on", r.wrong > 0.9 && !r.done);
      this.drawMap(v, race, ghost);
      if (v.mt > 0 && (v.mt -= dt) <= 0) v.msg.classList.remove("on");
    }
  }
  list(v, race) {
    if (this.mode === "ta" || getComputedStyle(v.list).display === "none") return;
    const R = race.order, me = v.r, n = R.length, max = +getComputedStyle(v.list).getPropertyValue("--n") || n;
    let a = 0;
    if (max < n) a = clamp(me.rank - Math.floor(max / 2), 0, n - max);
    let h = "";
    for (let i = a; i < Math.min(n, a + max); i++) {
      const r = R[i], g = (r.total - me.total) / Math.max(12, me.car.u, r.car.u);
      const gap = r === me ? "" : r.done && !me.done ? "ゴール" : r.done && me.done ? "" : `${g > 0 ? "−" : "+"}${Math.min(99, Math.abs(g)).toFixed(1)}`;
      h += `<li class="${r === me ? "me" : r.human >= 0 ? "hu" : ""}"><b>${i + 1}</b><i style="background:${r.color}"></i><span>${r.name}</span><em>${gap}</em></li>`;
    }
    if (v.s.lh !== h) (v.s.lh = h), (v.list.innerHTML = h);
  }
  drawMap(v, race, ghost) {
    if (!v.mk) return;
    const g = v.map.getContext("2d"), { k, ox, oz, d } = v.mk;
    g.clearRect(0, 0, v.map.width, v.map.height);
    g.drawImage(v.mb, 0, 0);
    const dot = (x, z, r, f, s, lw = 1.6) => {
      g.beginPath();
      g.arc(-x * k + ox, -z * k + oz, r * d, 0, TAU);
      g.fillStyle = f;
      g.fill();
      g.lineWidth = lw * d;
      g.strokeStyle = s;
      g.stroke();
    };
    if (ghost?.on) dot(ghost.x, ghost.z, 4, "#9fd7ff", "#0b57a4");
    for (let i = race.order.length - 1; i >= 0; i--) {
      const r = race.order[i];
      if (r !== v.r && !r.ghost) dot(r.car.x, r.car.z, 4, r.color, "#17191c");
    }
    dot(v.r.car.x, v.r.car.z, 6, "#c8102e", "#fff", 2.4);
  }
  // 大きな知らせ。i: 画面の番号（なければ全部）
  msg(i, title, sub = "", sec = 2.4, cls = "") {
    this.v.forEach((v, j) => {
      if (i !== null && i !== j) return;
      v.msg.className = "h-msg";
      void v.msg.offsetWidth;
      v.msg.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ""}`;
      v.msg.className = `h-msg on ${cls}`;
      v.mt = sec;
    });
  }
  clear() {
    this.root.innerHTML = "";
    this.v = [];
  }
}
export { CARS };
