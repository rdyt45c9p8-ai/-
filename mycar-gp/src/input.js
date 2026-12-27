// キーボード、タッチ、ゲームパッドをまとめて「1人分の操作」にする
import { clamp } from "./util.js";

const PA = ["Escape", "KeyP"];
// かんたん：左右とブレーキ。ふつう：アクセルとサイドブレーキ、変速が加わる
const ONE = { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], thr: ["ArrowUp", "KeyW"], brk: ["ArrowDown", "KeyS"], hand: ["Space"], up: ["KeyX", "KeyE"], down: ["KeyZ", "KeyQ"], view: ["KeyC", "KeyV"], back: ["KeyB"], pause: PA };
const TWO = [
  { left: ["KeyA"], right: ["KeyD"], thr: ["KeyW"], brk: ["KeyS"], hand: ["Space", "ShiftLeft"], up: ["KeyE"], down: ["KeyQ"], view: ["KeyC"], back: [], pause: PA },
  { left: ["ArrowLeft"], right: ["ArrowRight"], thr: ["ArrowUp"], brk: ["ArrowDown"], hand: ["Enter", "NumpadEnter", "ShiftRight"], up: ["Period"], down: ["Comma"], view: ["Slash"], back: [], pause: PA },
];
const NO_SCROLL = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"]);

export class Input {
  constructor() {
    this.keys = new Set();
    this.hits = new Set();
    this.touch = [{ dirs: [], thr: false, brk: false, hand: false, up: 0, down: 0 }, { dirs: [], thr: false, brk: false, hand: false, up: 0, down: 0 }];
    this.touchOn = false;
    this.st = [this.blank(), this.blank()];
    this.pads = [];
    this.padMenu = {};
    addEventListener("keydown", (e) => {
      if (e.metaKey || (e.ctrlKey && e.code !== "ControlRight") || e.altKey) return;
      if (NO_SCROLL.has(e.code) && e.target?.type !== "range") e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      this.hits.add(e.code);
      this.onKey?.(e);
    });
    addEventListener("keyup", (e) => this.keys.delete(e.code));
    addEventListener("blur", () => this.keys.clear());
  }
  blank() {
    return { steer: 0, thr: 0, brk: 0, hand: false, up: false, down: false, analog: false, view: false, back: false, pause: false, any: false, p: {} };
  }
  pollPads() {
    let l = [];
    try {
      l = navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected && p.axes.length >= 2) : [];
    } catch {}
    return (this.pads = l);
  }
  // i: 0か1。n: 遊ぶ人数
  read(i, n, easy) {
    const s = this.st[i], map = n === 1 ? ONE : TWO[i];
    const dn = (k) => map[k].some((c) => this.keys.has(c)), ht = (k) => map[k].some((c) => this.hits.has(c));
    s.steer = (dn("right") ? 1 : 0) - (dn("left") ? 1 : 0);
    s.analog = false;
    s.thr = dn("thr") ? 1 : 0;
    // かんたん操作では、スペースもブレーキ
    s.brk = dn("brk") || (easy && dn("hand")) ? 1 : 0;
    s.hand = !easy && dn("hand");
    s.up = ht("up");
    s.down = ht("down");
    s.view = ht("view");
    s.back = dn("back");
    s.pause = ht("pause");
    const T = this.touch[i];
    if (this.touchOn) {
      if (T.dirs.length) s.steer = T.dirs[T.dirs.length - 1].d;
      if (T.thr) s.thr = 1;
      if (T.brk) s.brk = 1;
      if (T.hand) s.hand = true;
      if (T.up) (s.up = true), (T.up = 0);
      if (T.down) (s.down = true), (T.down = 0);
    }
    const pad = this.pads[n === 1 ? 0 : i];
    if (pad) {
      const b = (k) => !!pad.buttons[k]?.pressed, v = (k) => pad.buttons[k]?.value ?? 0, p = s.p, ax = pad.axes[0] ?? 0, a = Math.abs(ax);
      if (a > 0.1) {
        s.steer = Math.sign(ax) * Math.pow(clamp((a - 0.1) / 0.85, 0, 1), 1.35);
        s.analog = true;
      }
      if (b(14)) (s.steer = -1), (s.analog = false);
      if (b(15)) (s.steer = 1), (s.analog = false);
      s.thr = Math.max(s.thr, v(7) > 0.06 ? v(7) : 0, b(0) ? 1 : 0);
      s.brk = Math.max(s.brk, v(6) > 0.06 ? v(6) : 0, b(2) ? 1 : 0);
      if (!easy && b(1)) s.hand = true;
      const e = (k, name) => {
        const on = b(k), hit = on && !p[name];
        p[name] = on;
        return hit;
      };
      if (e(5, "up")) s.up = true;
      if (e(4, "dn")) s.down = true;
      if (e(3, "vw")) s.view = true;
      if (e(9, "pa")) s.pause = true;
      if (b(11) || b(10)) s.back = true;
    }
    s.any = s.steer !== 0 || s.thr > 0 || s.brk > 0;
    return s;
  }
  endFrame() {
    this.hits.clear();
  }
  // メニュー用。ゲームパッドの十字と決定
  menuPad() {
    const p = this.pads[0];
    if (!p) return null;
    const b = (k) => !!p.buttons[k]?.pressed, ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0;
    const now = { left: b(14) || ax < -0.6, right: b(15) || ax > 0.6, up: b(12) || ay < -0.6, down: b(13) || ay > 0.6, ok: b(0), back: b(1), start: b(9) };
    let out = null;
    for (const k in now) {
      if (now[k] && !this.padMenu[k]) out = k;
      this.padMenu[k] = now[k];
    }
    return out;
  }
  // 画面のボタン。左右は、指をすべらせても切りかわる
  bindTouch(root) {
    this.show = [];
    root.querySelectorAll(".pad").forEach((pad, i) => {
      const T = this.touch[i], ar = [...pad.querySelectorAll(".arw")], box = pad.querySelector(".arws");
      const show = (this.show[i] = () => {
        const d = T.dirs.length ? T.dirs[T.dirs.length - 1].d : 0;
        ar.forEach((a) => a.classList.toggle("on", +a.dataset.d === d));
      });
      const side = (e) => {
        const b = box.getBoundingClientRect();
        return e.clientX < b.left + b.width / 2 ? -1 : 1;
      };
      box.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        try {
          box.setPointerCapture(e.pointerId);
        } catch {}
        T.dirs = T.dirs.filter((q) => q.id !== e.pointerId);
        T.dirs.push({ id: e.pointerId, d: side(e) });
        show();
      });
      box.addEventListener("pointermove", (e) => {
        const q = T.dirs.find((o) => o.id === e.pointerId);
        if (!q) return;
        const d = side(e);
        if (d !== q.d) (q.d = d), show();
      });
      for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) box.addEventListener(n, (e) => {
        T.dirs = T.dirs.filter((q) => q.id !== e.pointerId);
        show();
      });
      pad.querySelectorAll("[data-hold]").forEach((b) => {
        const k = b.dataset.hold, ids = new Set();
        b.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          try {
            b.setPointerCapture(e.pointerId);
          } catch {}
          ids.add(e.pointerId);
          T[k] = true;
          b.classList.add("on");
        });
        for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, (e) => {
          ids.delete(e.pointerId);
          if (!ids.size) (T[k] = false), b.classList.remove("on");
        });
      });
      pad.querySelectorAll("[data-tap]").forEach((b) => {
        b.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          T[b.dataset.tap] = 1;
          b.classList.add("on");
        });
        for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, () => b.classList.remove("on"));
      });
    });
  }
  reset() {
    this.touch.forEach((T, i) => {
      Object.assign(T, { dirs: [], thr: false, brk: false, hand: false, up: 0, down: 0 });
      this.show?.[i]?.();
    });
    document.querySelectorAll("#touch .on").forEach((b) => b.classList.remove("on"));
    this.keys.clear();
    this.hits.clear();
  }
}
