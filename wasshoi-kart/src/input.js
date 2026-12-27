// キーボード、タッチ、ゲームパッドをまとめて「1人分の操作」にする
import { clamp, damp } from "./util.js";

const K1 = { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], acc: ["ArrowUp", "KeyW"], brk: ["ArrowDown", "KeyS"], drift: ["Space", "ShiftLeft", "ShiftRight"], item: ["KeyZ", "KeyX", "KeyE", "Enter"], back: ["KeyC", "KeyB"], pause: ["Escape", "KeyP"] };
const P1 = { left: ["KeyA"], right: ["KeyD"], acc: ["KeyW"], brk: ["KeyS"], drift: ["ShiftLeft", "Space"], item: ["KeyE", "KeyQ"], back: ["KeyC"], pause: ["Escape", "KeyP"] };
const P2 = { left: ["ArrowLeft"], right: ["ArrowRight"], acc: ["ArrowUp"], brk: ["ArrowDown"], drift: ["ShiftRight", "Slash", "ControlRight"], item: ["Enter", "Period", "NumpadEnter"], back: ["Comma"], pause: ["Escape", "KeyP"] };

export class Input {
  constructor() {
    this.keys = new Set();
    this.hits = new Set();
    this.touch = { on: false, steer: 0, drift: false, brk: false, item: 0, itemBack: 0, itemFwd: 0, look: false };
    this.st = [this.blank(), this.blank()];
    this.pads = [];
    this.padMenu = {};
    this.menuCb = null;
    this.usedTouch = matchMedia?.("(pointer: coarse)").matches ?? false;
    const game = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"]);
    addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey && e.code !== "ControlRight" || e.altKey) return;
      if (game.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      this.hits.add(e.code);
      this.usedTouch = false;
      this.onKey?.(e);
    });
    addEventListener("keyup", (e) => this.keys.delete(e.code));
    addEventListener("blur", () => this.keys.clear());
    addEventListener("touchstart", () => (this.usedTouch = true), { passive: true });
  }
  blank() {
    return { steer: 0, acc: false, brk: false, drift: false, item: false, itemBack: false, itemFwd: false, look: false, pause: false, ks: 0, padIt: false, padPa: false };
  }
  pollPads() {
    let list = [];
    try {
      list = navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected && p.axes.length >= 2) : [];
    } catch {
      list = [];
    }
    this.pads = list;
    return list;
  }
  // i: 0か1。n: 遊ぶ人数
  read(i, n, dt, opts) {
    const s = this.st[i], T = this.touch;
    const map = n === 1 ? K1 : i === 0 ? P1 : P2;
    const dn = (k) => map[k].some((c) => this.keys.has(c));
    const ht = (k) => map[k].some((c) => this.hits.has(c));
    let steer = (dn("right") ? 1 : 0) - (dn("left") ? 1 : 0);
    // キーは少しなめらかに
    s.ks = damp(s.ks, steer, steer === 0 ? 22 : 12, dt);
    steer = Math.abs(s.ks) < 0.02 ? 0 : s.ks;
    let acc = dn("acc"), brk = dn("brk"), drift = dn("drift"), item = ht("item"), look = dn("back"), pause = ht("pause"), back = item && (brk || look), fwd = false;
    if (n === 1 && this.hits.has("KeyF")) item = fwd = true;
    // ゲームパッド
    const pad = this.pads[n === 1 ? 0 : i];
    if (pad) {
      const b = (k) => !!pad.buttons[k]?.pressed;
      const ax = pad.axes[0] ?? 0, dead = 0.14;
      if (Math.abs(ax) > dead) steer = clamp(((Math.abs(ax) - dead) / (0.92 - dead)) * Math.sign(ax), -1, 1);
      if (b(14)) steer = -1;
      if (b(15)) steer = 1;
      acc = acc || b(0);
      brk = brk || b(1);
      drift = drift || b(5) || b(7) || b(6);
      look = look || b(3);
      const it = b(4) || b(2), pa = b(9);
      if (it && !s.padIt) {
        item = true;
        back = brk || look || (pad.axes[1] ?? 0) > 0.6;
        fwd = (pad.axes[1] ?? 0) < -0.6;
      }
      if (pa && !s.padPa) pause = true;
      s.padIt = it;
      s.padPa = pa;
    }
    // タッチは1人のときだけ
    if (n === 1 && T.on) {
      if (Math.abs(T.steer) > 0.02) steer = T.steer;
      drift = drift || T.drift;
      brk = brk || T.brk;
      look = look || T.look;
      if (T.item > 0) {
        item = true;
        T.item = 0;
      }
      if (T.itemBack > 0) {
        item = true;
        back = true;
        T.itemBack = 0;
      }
      if (T.itemFwd > 0) {
        item = fwd = true;
        T.itemFwd = 0;
      }
    }
    s.pressAcc = acc || (opts.autoAcc && drift);
    s.steer = clamp(steer, -1, 1);
    s.brk = brk;
    s.acc = acc || (opts.autoAcc && !brk);
    s.drift = drift;
    s.item = item;
    s.itemBack = back;
    s.itemFwd = fwd;
    s.look = look;
    s.pause = pause;
    return s;
  }
  endFrame() {
    this.hits.clear();
  }
  // メニュー用。ゲームパッドの十字と決定
  menuPad() {
    const p = this.pads[0];
    if (!p) return null;
    const b = (k) => !!p.buttons[k]?.pressed;
    const ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0;
    const now = { left: b(14) || ax < -0.6, right: b(15) || ax > 0.6, up: b(12) || ay < -0.6, down: b(13) || ay > 0.6, ok: b(0), back: b(1), start: b(9) };
    const m = this.padMenu;
    let out = null;
    for (const k in now) {
      if (now[k] && !m[k]) out = k;
      m[k] = now[k];
    }
    return out;
  }
  bindTouch(root) {
    const T = this.touch;
    const zone = root.querySelector(".t-steer"), stick = root.querySelector(".t-stick"), nub = root.querySelector(".t-nub");
    let id = null, x0 = 0;
    const R = 58;
    const end = () => {
      id = null;
      T.steer = 0;
      stick.classList.remove("on");
      nub.style.transform = "";
    };
    zone.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (id !== null) return;
      id = e.pointerId;
      try {
        zone.setPointerCapture(id);
      } catch {}
      const b = zone.getBoundingClientRect();
      x0 = clamp(e.clientX, b.left + 70, b.right - 40);
      stick.style.left = x0 - b.left + "px";
      stick.style.top = clamp(e.clientY - b.top, 60, b.height - 50) + "px";
      stick.classList.add("on");
      T.steer = 0;
    });
    zone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - x0;
      // 指が遠くへ行ったら中心も付いてくる
      if (dx > R * 1.35) x0 = e.clientX - R * 1.35;
      if (dx < -R * 1.35) x0 = e.clientX + R * 1.35;
      dx = clamp(dx, -R, R);
      const v = dx / R, a = Math.abs(v);
      T.steer = a < 0.08 ? 0 : Math.sign(v) * Math.pow((a - 0.08) / 0.92, 1.15);
      nub.style.transform = `translateX(${dx}px)`;
    });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) zone.addEventListener(n, (e) => e.pointerId === id && end());
    const hold = (sel, key) => {
      const b = root.querySelector(sel);
      if (!b) return;
      const ids = new Set();
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        ids.add(e.pointerId);
        try {
          b.setPointerCapture(e.pointerId);
        } catch {}
        T[key] = true;
        b.classList.add("down");
      });
      const up = (e) => {
        ids.delete(e.pointerId);
        if (!ids.size) {
          T[key] = false;
          b.classList.remove("down");
        }
      };
      for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, up);
    };
    hold(".t-drift", "drift");
    hold(".t-brake", "brk");
    hold(".t-look", "look");
    // アイテム：押すと前、下へはらうと後ろ
    const it = root.querySelector(".t-item");
    let iy = 0, iid = null;
    it.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      iid = e.pointerId;
      iy = e.clientY;
      try {
        it.setPointerCapture(iid);
      } catch {}
      it.classList.add("down");
    });
    it.addEventListener("pointerup", (e) => {
      if (e.pointerId !== iid) return;
      iid = null;
      it.classList.remove("down");
      if (e.clientY - iy > 34) T.itemBack = 1;
      else if (e.clientY - iy < -34) T.itemFwd = 1;
      else T.item = 1;
    });
    it.addEventListener("pointercancel", () => {
      iid = null;
      it.classList.remove("down");
    });
  }
  resetTouch() {
    Object.assign(this.touch, { steer: 0, drift: false, brk: false, item: 0, itemBack: 0, itemFwd: 0, look: false });
    this.keys.clear();
    this.hits.clear();
  }
}
