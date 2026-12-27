// アプリ全体の流れ：メニュー、ガレージ、レース、結果
import * as THREE from "three";
import { $, $$, clamp, damp, el, formatTime, lerp, wrapAngle } from "./util.js";
import { World } from "./world.js";
import { Course } from "./path.js";
import { Race, POINTS } from "./race.js";
import { CARS, byId } from "./car/roster.js";
import { CarView, loadCar, dropCars } from "./car/model.js";
import { TRACKS, trackById } from "./tracks/index.js";
import { Post } from "./post.js";
import { FX, Weather } from "./fx.js";
import { ChaseCam, ShowCam, VIEWS } from "./camera.js";
import { Garage } from "./garage.js";
import { Guide } from "./line.js";
import { Hud } from "./hud.js";
import { Input } from "./input.js";
import { Sound } from "./audio.js";
import { store, packGhost, unpackGhost } from "./store.js";
import { setAniso } from "./textures.js";
import * as S from "./screens.js";

const QUAL = {
  high: { shadow: true, shadowSize: 2048, shadowR: 52, sky: 1024, terrain: 8, trees: 1, fx: 1, dpr: 2, post: true, half: false },
  mid: { shadow: true, shadowSize: 1536, shadowR: 40, sky: 768, terrain: 10, trees: 0.7, fx: 0.7, dpr: 1.6, post: false, half: true },
  low: { shadow: false, sky: 512, terrain: 14, trees: 0.42, fx: 0.4, dpr: 1, post: false, half: true },
};
const SONG = { shiokaze: "circuit", inaho: "circuit", momiji: "touge", yukimi: "touge", wangan: "night", misaki: "coast" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
const shuffle = (a, r = Math.random) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

class App {
  constructor() {
    this.canvas = $("#gl");
    this.ui = $("#ui");
    this.set = store.d.set;
    const L = store.d.last;
    this.sel = { cars: [byId(L.cars[0]).id, byId(L.cars[1]).id], level: L.level, course: trackById(L.course).id, mirror: !!L.mirror, laps: L.laps ?? 0 };
    this.mode = "race";
    this.kind = "";
    this.scr = "";
    this.scale = 1;
    this.ft = 16;
    this.adT = 0;
    this.touchMode = matchMedia?.("(pointer: coarse)").matches ?? false;
    this.maps = {};
    this.snd = new Sound(this.set);
    this.input = new Input();
    this.hud = new Hud($("#hud"));
    this.input.bindTouch($("#touch"));
    this.drag = 0;
    this.aim_ = new THREE.Vector3();
  }
  // ---- はじまり ----
  async boot() {
    try {
      await Promise.race([Promise.all(['900 20px "MG Sign"', '800 20px "MG Sign"', '900 20px "MG Num"', '800 20px "MG Num"'].map((f) => document.fonts.load(f, "走0"))), wait(4000)]);
    } catch {}
    let r;
    try {
      r = this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: "high-performance", stencil: false });
    } catch {
      $(".ld span").textContent = "この端末では立体の画面を出せませんでした。ブラウザの設定で「ハードウェア アクセラレーション」を有効にして、開きなおしてください。";
      return;
    }
    const gl = r.getContext(), ex = gl.getExtension("WEBGL_debug_renderer_info"), name = String(ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL) : "");
    this.soft = /swiftshader|llvmpipe|software|basic render/i.test(name);
    this.mob = matchMedia?.("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 900;
    r.toneMapping = THREE.CustomToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.info.autoReset = false;
    setAniso(Math.min(8, r.capabilities.getMaxAnisotropy()));
    this.post = new Post(r);
    this.applySettings();
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.lost = true;
      this.toast("画面が止まりました。ページを開きなおしてください。");
    });
    for (const t of TRACKS) {
      const c = new Course(t, {}), p = c.main;
      let a = 1e9, b = -1e9;
      for (const y of p.py) (a = Math.min(a, y)), (b = Math.max(b, y));
      this.maps[t.id] = { svg: S.outline(c, "omap"), L: p.L, corners: p.corners.length, climb: Math.round(b - a) };
    }
    this.bind();
    this.fit = () => this.resize();
    addEventListener("resize", this.fit);
    addEventListener("orientationchange", () => setTimeout(this.fit, 250));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (this.kind === "race" && !this.scr) this.pause();
        this.snd.sleep(true);
      } else this.snd.sleep(false);
    });
    await this.toTitle(true);
    this.last = performance.now();
    r.setAnimationLoop(() => this.tick());
    this.ready = true;
  }
  autoLevel() {
    return this.soft ? "low" : this.mob ? "mid" : "high";
  }
  applySettings() {
    const q = this.set.quality, lv = q === "auto" ? (this.autoLv ??= this.autoLevel()) : q;
    this.lv = lv;
    this.Q = { ...QUAL[lv] };
    this.scale = 1;
    this.post.on = this.Q.post;
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    if (!w || !h) return;
    this.W = w;
    this.H = h;
    const d = Math.min(devicePixelRatio || 1, this.Q.dpr) * this.scale;
    this.r.setPixelRatio(d);
    this.r.setSize(w, h, false);
    this.post.setSize(Math.floor(w * d), Math.floor(h * d));
    document.body.classList.toggle("tall", h > w);
    this.layout();
    this.hud.resize?.();
  }
  // 画面の分け方。指で遊ぶときと縦長のときは、それぞれの手もとにボタンが来るようにする
  rects(n) {
    if (n < 2) return [[0, 0, 1, 1]];
    const tall = this.H > this.W;
    return tall || !this.touchMode ? [[0, 0.5, 1, 0.5], [0, 0, 1, 0.5]] : [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];
  }
  layout() {
    const race = this.kind === "race", n = race ? this.players : 1, R = this.rects(n), tr = $("#touch");
    if (race) this.cams?.forEach((c, i) => R[i] && c.setAspect((this.W * R[i][2]) / (this.H * R[i][3])));
    this.show_?.setAspect(this.W / this.H);
    document.body.classList.toggle("split-h", n > 1 && R[0][2] === 1);
    document.body.classList.toggle("split-v", n > 1 && R[0][2] < 1);
    document.body.classList.toggle("touch", this.touchMode);
    const on = race && this.touchMode && !this.scr && !this.over;
    this.input.touchOn = on;
    tr.classList.toggle("hide", !on);
    if (on) {
      $$(".pad", tr).forEach((p, i) => {
        p.classList.toggle("hide", i >= n);
        p.classList.toggle("ez", this.set.easy);
        p.classList.toggle("mt", !this.set.easy && this.set.manual);
        const q = R[i] ?? [0, 0, 1, 1];
        Object.assign(p.style, { left: q[0] * 100 + "%", bottom: q[1] * 100 + "%", width: q[2] * 100 + "%", height: q[3] * 100 + "%" });
      });
    }
    $$("#hud .hv").forEach((e, i) => {
      const q = R[i] ?? [0, 0, 1, 1];
      e.classList.toggle("tch", this.touchMode);
      Object.assign(e.style, { left: q[0] * 100 + "%", bottom: q[1] * 100 + "%", width: q[2] * 100 + "%", height: q[3] * 100 + "%" });
    });
  }
  adapt(ms) {
    this.ft = damp(this.ft, clamp(ms, 4, 120), 0.8, ms / 1000);
    this.adT += ms;
    if (this.set.quality !== "auto" || this.adT < 2400 || this.busy) return;
    if (this.ft > 22) {
      this.adT = 0;
      if (this.scale > 0.6) this.scale = Math.max(0.56, this.scale * 0.84);
      else if (this.post.on) {
        this.post.on = this.Q.post = false;
        this.scale = 0.8;
      } else if (this.autoLv !== "low" && this.ft > 27) {
        this.autoLv = "low";
        this.Q = { ...QUAL.low };
        this.scale = 1;
        if (this.world) this.world.sun.castShadow = false;
      } else return;
      this.resize();
    } else if (this.ft < 13 && this.scale < 1 && this.adT > 9000) {
      this.adT = 0;
      this.scale = Math.min(1, this.scale * 1.12);
      this.resize();
    }
  }
  // ---- 画面の切りかえ ----
  show(html, name) {
    this.ui.innerHTML = html;
    this.scr = name;
    this.input.reset();
    const a = $("[data-auto]", this.ui);
    if (a && !this.touchMode) a.focus({ preventScroll: true });
    if (a?.parentNode?.classList.contains("strip")) a.scrollIntoView({ block: "nearest", inline: "center" });
    this.layout();
  }
  rerender(html, name) {
    const f = document.activeElement?.dataset ?? {}, y = $$(".sheet,.list,.det,.strip", this.ui).map((e) => [e.scrollTop, e.scrollLeft]);
    this.ui.innerHTML = html;
    this.scr = name;
    $$(".sheet,.list,.det,.strip", this.ui).forEach((e, i) => y[i] && ((e.scrollTop = y[i][0]), (e.scrollLeft = y[i][1])));
    if (f.act && !this.touchMode) $$(`[data-act="${f.act}"]`, this.ui).find((b) => b.dataset.v === f.v)?.focus({ preventScroll: true });
  }
  addBox(html) {
    const d = el("div", "boxwrap", html);
    this.ui.append(d);
    const a = $("[data-auto]", d);
    if (a && !this.touchMode) a.focus({ preventScroll: true });
  }
  toast(t) {
    const e = $(".toast");
    e.textContent = t;
    e.classList.add("on");
    clearTimeout(this.tt);
    this.tt = setTimeout(() => e.classList.remove("on"), 2600);
  }
  async curtain(on, title = "", text = "") {
    const c = $("#curtain");
    if (on) {
      $(".ld b", c).textContent = title;
      $(".ld span", c).textContent = text;
      if (!c.classList.contains("on")) this.snd.play("pass", { vol: 0.6 });
    }
    c.classList.toggle("on", on);
    await wait(on ? 330 : 300);
    if (on) await frame();
  }
  get pane() {
    const b = $$(".boxwrap", this.ui);
    return b.length ? b[b.length - 1] : this.ui;
  }
  goBack() {
    if (this.busy) return;
    if (this.kind === "race" && this.scr === "pause") return this.act("resume");
    $("[data-act=back],[data-act=closeBox]", this.pane)?.click();
  }
  // 矢印キーで近いボタンへ
  nav(dir) {
    const list = $$("button:not([tabindex='-1']):not(:disabled),input", this.pane).filter((b) => b.offsetParent !== null);
    if (!list.length) return;
    const cur = document.activeElement;
    if (!list.includes(cur)) return list[0].focus();
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bv = 1e9;
    for (const b of list) {
      if (b === cur) continue;
      const q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - ax, dy = q.top + q.height / 2 - ay;
      const [m, s] = dir === "left" ? [-dx, dy] : dir === "right" ? [dx, dy] : dir === "up" ? [-dy, dx] : [dy, dx];
      if (m < 6) continue;
      const v = m + Math.abs(s) * 2.4;
      if (v < bv) (bv = v), (best = b);
    }
    if (!best) return;
    best.focus({ preventScroll: true });
    best.scrollIntoView({ block: "nearest", inline: "nearest" });
    this.snd.play("move");
    if (best.dataset.act === "car") this.act("car", best.dataset.v, best, true);
  }
  bind() {
    this.ui.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (b && !this.busy) this.act(b.dataset.act, b.dataset.v, b);
    });
    this.ui.addEventListener("input", (e) => {
      const k = e.target.dataset?.rng;
      if (!k) return;
      this.set[k] = +e.target.value;
      this.snd.volume(this.set.bgm, this.set.se);
      store.save();
    });
    this.ui.addEventListener("change", (e) => e.target.dataset?.rng === "se" && this.snd.play("ok"));
    let px = null;
    addEventListener("pointerdown", (e) => {
      this.snd.unlock();
      if (e.pointerType === "touch") this.setTouch(true);
      if (this.kind === "garage" && !e.target.closest("button,.spec,.strip")) px = e.clientX;
      if (this.kind === "race" && this.intro > 0 && !this.scr) this.skipIntro();
    });
    addEventListener("pointermove", (e) => {
      if (px === null) return;
      this.drag -= (e.clientX - px) * 0.0085;
      px = e.clientX;
    });
    addEventListener("pointerup", () => (px = null));
    this.input.onKey = (e) => {
      this.snd.unlock();
      this.setTouch(false);
      if (this.kind === "race" && this.intro > 0 && !this.scr) return this.skipIntro();
      if (this.kind === "race" && !this.scr) return;
      const dir = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[e.code], rng = document.activeElement?.type === "range";
      if (dir && !(rng && (dir === "left" || dir === "right"))) {
        e.preventDefault();
        this.nav(dir);
      } else if (e.code === "Escape" || e.code === "Backspace") this.goBack();
      else if (e.code === "Space" && document.activeElement?.click) {
        e.preventDefault();
        document.activeElement.click();
      }
    };
    $("#touch .hold").addEventListener("click", () => this.pause());
    addEventListener("contextmenu", (e) => e.preventDefault());
  }
  setTouch(on) {
    if (this.touchMode === on) return;
    this.touchMode = on;
    this.layout();
    this.hud.resize();
  }
  remember() {
    Object.assign(store.d.last, { cars: [...this.sel.cars], level: this.sel.level, course: this.sel.course, mirror: this.sel.mirror, laps: this.sel.laps });
    store.save();
  }
  // ---- ボタンの働き ----
  async act(a, v, b, quiet) {
    const s = this.sel, ok = () => !quiet && this.snd.play("ok"), back = () => this.snd.play("back"), race = this.kind === "race";
    if (a === "mode") {
      ok();
      if (v === "how") return this.show(S.how(this.touchMode, this.set.easy, this.H > this.W), "how");
      if (v === "set") return this.show(S.settings(this.set, false), "set");
      this.mode = v;
      this.players = v === "duo" ? 2 : 1;
      this.pick = 0;
      this.gp = null;
      return this.toGarage();
    }
    if (a === "back") {
      back();
      if (this.scr === "how") return this.show(S.title(), "title");
      if (this.scr === "set") return race ? this.showPause() : this.show(S.title(), "title");
      if (this.scr === "cars") {
        if (this.pick > 0) return (this.pick = 0), this.toGarage();
        return this.toTitle();
      }
      if (this.scr === "course" || this.scr === "gpset") {
        this.pick = this.players - 1;
        return this.toGarage();
      }
      return;
    }
    if (a === "car") {
      if (s.cars[this.pick] === v) return quiet || (this.snd.blip(byId(v).eng), this.flash());
      s.cars[this.pick] = v;
      this.snd.play("move");
      this.rerender(S.cars(v, this.players > 1 ? this.pick : null, this.mode), "cars");
      $(`.strip [data-v="${v}"]`, this.ui)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
      this.remember();
      return this.showCar();
    }
    if (a === "carOk") {
      this.snd.play("pick");
      this.remember();
      if (this.pick + 1 < this.players) {
        this.pick++;
        if (s.cars[1] === s.cars[0]) s.cars[1] = CARS.find((c) => c.id !== s.cars[0]).id;
        return this.toGarage();
      }
      return this.showSetup();
    }
    if (a === "course" || a === "level" || a === "laps" || a === "mirror") {
      ok();
      if (a === "course") {
        if (s.course === v && !quiet && !this.touchMode) return this.act("goRace");
        s.course = v;
        s.laps = 0;
      } else if (a === "mirror") s.mirror = v === "1";
      else s[a] = +v;
      this.remember();
      return this.showSetup(true);
    }
    if (a === "goRace") {
      this.snd.play("pick");
      this.remember();
      if (this.mode === "gp") return this.startGP();
      return this.startRace();
    }
    if (a === "resume") return this.resume();
    if (a === "retry") {
      ok();
      return this.startRace(true);
    }
    if (a === "pick") {
      back();
      await this.toGarage(true);
      return this.showSetup();
    }
    if (a === "menu") {
      ok();
      this.gp = null;
      return this.toTitle();
    }
    if (a === "pset") {
      ok();
      return this.show(S.settings(this.set, true), "set");
    }
    if (a === "quit") {
      back();
      if (this.gp) return this.addBox(S.ask("選手権をやめますか", "ここまでの得点は残りません。", "menu", "やめる"));
      if (this.mode === "ta") return this.finishTA();
      return this.toTitle();
    }
    if (a === "closeBox") {
      back();
      return b.closest(".boxwrap")?.remove();
    }
    if (a === "standings") {
      ok();
      return this.showStandings();
    }
    if (a === "gpNext") {
      ok();
      this.gp.idx++;
      return this.startRace();
    }
    if (a === "podium") {
      ok();
      return this.toPodium();
    }
    if (a === "quality") {
      ok();
      this.set.quality = v;
      this.autoLv = null;
      store.save();
      const Q0 = this.Q;
      this.applySettings();
      if (this.kind === "title" && Q0.trees !== this.Q.trees) this.stale = true;
      return this.rerender(S.settings(this.set, race), "set");
    }
    if (a === "view") {
      ok();
      this.set.view = +v;
      store.save();
      return this.rerender(S.settings(this.set, race), "set");
    }
    if (a?.startsWith("opt:")) {
      ok();
      this.set[a.slice(4)] = v === "1";
      store.save();
      if (race) this.applyDrive();
      return this.rerender(S.settings(this.set, race), "set");
    }
    if (a === "wipe") return this.addBox(S.ask("記録を消しますか", "ベストタイム、ゴースト、選手権の成績がすべて消えます。", "wipe2", "消す"));
    if (a === "wipe2") {
      store.wipe();
      back();
      this.show(S.settings(this.set, false), "set");
      return this.toast("記録を消しました");
    }
  }
  // ---- メニューとガレージ ----
  async toTitle(first) {
    this.busy = true;
    if (!first) await this.curtain(true, S.TITLE);
    this.endRace();
    this.garage?.dispose();
    this.garage = null;
    this.gp = null;
    this.kind = "title";
    this.over = false;
    this.show(S.title(), "title");
    this.snd.music("menu");
    await this.demo();
    this.busy = false;
    await this.curtain(false);
  }
  // メニューのうしろで流すレース
  async demo() {
    const def = trackById("wangan");
    await this.loadWorld(def, false);
    const ids = shuffle(CARS.filter((c) => !["hakobune", "shirokuma"].includes(c.id)).map((c) => c.id)).slice(0, this.lv === "low" ? 4 : 6);
    const cars = await Promise.all(ids.map((id) => loadCar(id, this.Q.half)));
    dropCars(new Set(ids));
    this.race = new Race({ course: this.world.course, entries: ids.map((id, i) => ({ info: byId(id), dims: cars[i].dims, human: -1 })), laps: 99, mode: "demo", seed: Date.now() % 1e5 });
    this.players = 1;
    this.addCars(cars, []);
    this.show_ = new ShowCam(this.W / this.H, this.world.far);
    this.race.start();
    // 走っている所から始める
    this.race.t = 99;
    for (let i = 0; i < 420; i++) this.race.step(1 / 60);
    this.race.ev.length = 0;
  }
  async loadWorld(def, mirror) {
    const key = def.id + (mirror ? "|m" : "") + "|" + this.Q.trees;
    if (this.worldKey === key && !this.stale) return;
    this.world?.dispose();
    this.world = null;
    await frame();
    this.world = new World(this.r, def, { mirror, Q: this.Q });
    this.worldKey = key;
    this.stale = false;
  }
  flash() {
    this.garage?.lamp(true);
    clearTimeout(this.flT);
    this.flT = setTimeout(() => this.garage?.lamp(false), 420);
  }
  async showCar() {
    const id = this.sel.cars[this.pick], v = await this.garage?.show(id, S.carNo(id));
    if (!v) return;
    this.snd.blip(byId(id).eng);
    this.flash();
  }
  async toGarage(quick) {
    if (this.kind !== "garage") {
      this.busy = true;
      await this.curtain(true, "ガレージ");
      this.endRace();
      this.garage ??= new Garage(this.r, this.Q);
      this.kind = "garage";
      this.over = false;
      this.snd.music("menu");
      if (quick) await this.garage.show(this.sel.cars[0], S.carNo(this.sel.cars[0]));
      this.busy = false;
    }
    if (quick) return this.curtain(false);
    this.show(S.cars(this.sel.cars[this.pick], this.players > 1 ? this.pick : null, this.mode), "cars");
    await this.showCar();
    return this.curtain(false);
  }
  showSetup(again) {
    const gp = this.mode === "gp", h = gp ? S.gpSetup(this.sel, store.d) : S.courses(this.sel, this.mode, this.maps, store.d), n = gp ? "gpset" : "course";
    again ? this.rerender(h, n) : this.show(h, n);
  }
  // ---- レースの用意 ----
  startGP() {
    const me = this.sel.cars[0], others = shuffle(CARS.filter((c) => c.id !== me).map((c) => c.id)).slice(0, 7);
    this.gp = { idx: 0, level: this.sel.level, ids: [me, ...others], pts: Object.fromEntries([me, ...others].map((i) => [i, 0])), add: {}, wins: {} };
    return this.startRace();
  }
  async startRace(again) {
    this.busy = true;
    const gp = this.gp, def = gp ? TRACKS[gp.idx] : trackById(this.sel.course), ta = this.mode === "ta", mir = gp ? false : this.sel.mirror, laps = ta ? 99 : gp ? def.laps : this.sel.laps || def.laps;
    await this.curtain(true, def.name, gp ? `第${gp.idx + 1}戦` : ta ? "タイムアタック" : `${laps}周`);
    this.endRace(again);
    this.garage?.dispose();
    this.garage = null;
    this.show("", "");
    // 出場する車
    const hum = this.sel.cars.slice(0, this.players);
    let ids;
    if (again && this.entry && !ta) ids = this.entry;
    else if (ta) ids = [hum[0]];
    else {
      const n = this.players > 1 && (this.mob || this.lv === "low") ? 4 : 6 + (this.players > 1 ? 0 : 1);
      const cpu = gp ? shuffle(gp.ids.filter((i) => i !== hum[0])) : shuffle(CARS.filter((c) => !hum.includes(c.id)).map((c) => c.id)).slice(0, n);
      ids = [...cpu];
      // 人は、うしろのほうから追い上げる
      hum.forEach((h, i) => ids.splice(Math.max(0, cpu.length - 1 + i), 0, h));
    }
    this.entry = ids;
    const k = `${def.id}|${+mir}`, gh = ta ? store.d.ghost[k] : null, need = new Set([...ids, ...(gh ? [gh.car] : [])]);
    dropCars(need);
    const list = [...need], A = Object.fromEntries((await Promise.all(list.map((id) => loadCar(id, this.Q.half)))).map((a, i) => [list[i], a]));
    await this.loadWorld(def, mir);
    const seen = {};
    const entries = ids.map((id) => {
      const h = hum.indexOf(id) >= 0 && !seen[id] ? hum.indexOf(id) : hum.length > 1 && hum[1] === id && seen[id] ? 1 : -1;
      seen[id] = 1;
      return { info: byId(id), dims: A[id].dims, human: h, name: h < 0 ? byId(id).name : this.players > 1 ? `${h + 1}人目` : "あなた" };
    });
    this.race = new Race({ course: this.world.course, entries, laps, mode: ta ? "ta" : "race", easy: [this.set.easy, this.set.easy], manual: [this.set.manual, this.set.manual], level: gp ? gp.level : this.sel.level, seed: Math.floor(Math.random() * 1e5) });
    this.def = def;
    this.key = k;
    this.kind = "race";
    this.over = false;
    this.addCars(ids.map((id) => A[id]), this.race.humans);
    this.setGhost(gh, gh && A[gh.car]);
    const R = this.rects(this.players);
    this.cams = this.race.humans.map((_, i) => new ChaseCam((this.W * R[i][2]) / (this.H * R[i][3]), this.world.far));
    this.show_ = new ShowCam(this.W / this.H, this.world.far);
    this.guide = this.players === 1 ? new Guide(this.world.scene) : null;
    this.hud.build(this.race, this.race.humans, { touch: this.touchMode, easy: this.set.easy, duo: this.players > 1, mode: ta ? "ta" : "race" });
    this.input.reset();
    this.layout();
    this.hud.resize();
    this.intro = again ? 0 : 5.4;
    this.introT = 0;
    this.lampN = 0;
    this.world.gate?.set(0);
    $("#hud").classList.toggle("hide", this.intro > 0);
    this.snd.music(SONG[def.id]);
    // 最初の1こまで、必要な計算をすませておく
    this.view(0.016);
    this.busy = false;
    await this.curtain(false);
    if (again) this.go();
    else {
      this.introCard(def, laps, gp, ta);
    }
  }
  introCard(def, laps, gp, ta) {
    const e = (this.cardE = el("div", "intro", `<section class="board">${S.shield(def.no)}<div><h1>${def.name}</h1><p>${def.place}</p></div><em>${gp ? `第${gp.idx + 1}戦　` : ""}${ta ? "タイムアタック" : `${laps}周`}</em></section><small>${this.touchMode ? "さわると" : "キーをおすと"}、すぐに始まります</small>`));
    $("#app").append(e);
  }
  skipIntro() {
    if (this.intro > 0 && !this.busy) this.intro = 0.0001;
  }
  go() {
    this.cardE?.remove();
    this.cardE = null;
    this.intro = 0;
    $("#hud").classList.remove("hide");
    for (const c of this.cams) c.first = true;
    this.hud.resize();
    if (this.mode === "ta") {
      // すぐに走り出せるように、ランプは短く
      this.race.start();
      this.race.t = 1.8;
    } else this.race.start();
    if (!store.d.seen) {
      store.d.seen = true;
      store.save();
      const t = this.set.easy ? (this.touchMode ? "◀ ▶ で曲がる。アクセルは自動です" : "← → で曲がる。アクセルは自動です") : "↑ アクセル　↓ ブレーキ　← → で曲がる";
      this.hud.msg(null, t, "", 5, "tip");
    }
  }
  applyDrive() {
    for (const r of this.race?.humans ?? []) {
      r.assist.easy = this.set.easy;
      r.car.stab = this.set.easy ? 1.6 : 1;
      r.car.help = this.set.easy ? 0.95 : 0.75;
      r.car.manual = !this.set.easy && this.set.manual;
    }
    for (const v of this.hud.v) v.e.classList.toggle("ez", this.set.easy);
  }
  addCars(list, humans) {
    const th = this.world.theme, night = th.night ? 1 : th.lamps ?? 0;
    this.views = this.race.racers.map((r, i) => {
      const v = new CarView(list[i], { night, spot: night > 0 && humans.length === 1 && r === humans[0], shadow: true });
      r.color = this.tint(list[i].json);
      this.world.scene.add(v.g);
      v.sync(r.car);
      return v;
    });
    this.fx = new FX(this.world.scene, { density: this.Q.fx, night: !!th.night, max: this.lv === "low" ? 420 : 900 });
    this.wx = this.world.petals ? new Weather(this.world.scene, this.world.petals, this.lv === "low" ? 0.45 : 1) : null;
  }
  // 地図や順位表に出す車の色。黒い車も見分けられる明るさにする
  tint(j) {
    const c = new THREE.Color(j.hood ?? "#888"), h = {};
    c.getHSL(h, THREE.SRGBColorSpace);
    return "#" + c.setHSL(h.h, Math.min(0.9, h.s * 1.15), clamp(h.l * 1.25 + 0.06, 0.26, 0.92), THREE.SRGBColorSpace).getHexString();
  }
  setGhost(g, a) {
    this.ghost = null;
    this.rec = this.mode === "ta" ? { d: [], t: 0, best: null } : null;
    if (!g || !a) return;
    try {
      const v = new CarView(a, { ghost: true, shadow: false });
      this.world.scene.add(v.g);
      this.ghost = { v, d: unpackGhost(g.data), lap: g.lap, on: false, wa: 0 };
      v.g.visible = false;
    } catch {
      this.ghost = null;
    }
  }
  endRace() {
    this.snd.engineOff();
    this.snd.duck(false);
    this.cardE?.remove();
    this.cardE = null;
    for (const v of this.views ?? []) v.dispose();
    this.views = [];
    this.ghost?.v.dispose();
    this.ghost = null;
    for (const m of [this.fx?.mesh, this.fx?.skid.mesh, this.wx?.mesh, this.guide?.m]) if (m) {
      m.removeFromParent();
      m.geometry.dispose();
      m.material.dispose();
    }
    this.fx = this.wx = this.guide = null;
    this.race = null;
    this.cams = null;
    this.hud.clear();
    this.paused = false;
  }
  // ---- 休む ----
  pause() {
    if (this.kind !== "race" || this.paused || this.busy || this.over || this.intro > 0) return;
    this.paused = true;
    this.snd.duck(true);
    this.showPause();
  }
  showPause() {
    this.show(S.pause(this.mode, !!this.gp), "pause");
  }
  resume() {
    this.paused = false;
    this.snd.play("ok");
    this.snd.duck(false);
    this.show("", "");
    this.hud.resize();
  }
  // ---- 毎フレーム ----
  tick() {
    if (this.lost) return;
    const now = performance.now(), ms = now - this.last;
    this.last = now;
    const dt = Math.min(0.05, ms / 1000);
    this.input.pollPads();
    if (this.scr && !this.busy) this.padNav();
    if (!this.busy) this.adapt(ms);
    if (this.kind === "race" && this.race) {
      if (!this.busy) this.raceTick(dt);
      this.view(this.paused ? 0 : dt);
    } else if (this.kind === "garage" && this.garage) this.garageTick(dt);
    else if (this.kind === "title" && this.race && !this.busy) {
      this.race.step(dt);
      this.race.ev.length = 0;
      this.view(dt);
    }
    this.input.endFrame();
  }
  padNav() {
    const m = this.input.menuPad();
    if (!m) return;
    this.snd.unlock();
    if (m === "ok") (document.activeElement?.closest?.("#ui") ? document.activeElement : $("[data-auto]", this.pane))?.click();
    else if (m === "back" || (m === "start" && this.scr === "pause")) this.goBack();
    else if (m !== "start") this.nav(m);
  }
  garageTick(dt) {
    const g = this.garage, tall = this.H > this.W, on = this.scr === "cars";
    g.shift = on ? (tall ? [0, -0.17] : [this.W / this.H > 1.5 ? 0.15 : 0.13, -0.06]) : this.scr === "podium" ? [0, 0.08] : [0, 0];
    g.update(dt, this.W, this.H, this.drag);
    this.drag = 0;
    this.r.toneMappingExposure = 1;
    this.r.info.reset();
    this.post.render(g.scene, [{ camera: g.cam }], dt, null, 0.12);
    this.snd.garage(dt, 850, byId(this.sel.cars[this.pick] ?? this.sel.cars[0]).red);
  }
  raceTick(dt) {
    const R = this.race, n = this.players, ins = [];
    if (this.intro > 0) {
      this.introT += dt;
      if (this.introT > this.intro) this.go();
      return;
    }
    for (let i = 0; i < n; i++) {
      const q = this.input.read(i, n, this.set.easy);
      if (q.pause) return this.scr ? 0 : this.over ? 0 : this.pause();
      if (q.view && !this.scr) {
        this.set.view = (this.set.view + 1) % VIEWS.length;
        store.save();
        this.toast(`カメラ：${VIEWS[this.set.view]}`);
      }
      ins.push(q);
    }
    if (this.paused) return;
    R.step(dt, ins);
    if (R.lamps !== this.lampN) {
      this.lampN = R.lamps;
      this.world.gate?.set(R.lamps);
      this.lampUI(R.lamps);
    }
    this.events();
    if (this.rec) this.recTick(dt);
    if (this.over) {
      this.overT += dt;
      if (this.overT > 3.6 && !this.scr) this.showResult();
    }
    this.hud.update(dt, R, this.ghost);
    for (const [i, r] of R.humans.entries()) {
      for (const h of r.car.hits) {
        this.cams[i].bump(clamp(h.v / 14, 0.05, 0.6));
        this.snd.play(h.v > 8 ? "crash" : h.wall ? "wall" : "bump", { vol: clamp(h.v / 9, 0.2, 1), rate: 0.92 + Math.random() * 0.16 });
        if (h.v > 5 && this.touchMode && navigator.vibrate) navigator.vibrate(clamp(h.v * 5, 20, 80));
      }
      if (r.car.cut > 0 && !r.cutS) this.snd.play("shift");
      r.cutS = r.car.cut > 0;
      if (r.wrong > 0.9 && !r.wrS) this.snd.play("wrong");
      r.wrS = r.wrong > 0.9;
    }
    this.snd.cars(R, R.humans.length ? R.humans : [R.racers[0]], dt, { solo: this.mode === "ta", level: this.over ? 0.7 : 1 });
  }
  lampUI(n) {
    const e = $("#lamps");
    e.classList.toggle("on", n > 0);
    $$("i", e).forEach((q, i) => q.classList.toggle("on", i < n));
  }
  events() {
    const R = this.race, P = this.snd;
    for (const e of R.ev) {
      if (e.k === "lamp") P.play("lamp");
      else if (e.k === "go") {
        P.play("go");
        this.hud.msg(null, "スタート", "", 1.1, "big");
      } else if (e.k === "lap" && e.r.human >= 0) {
        const left = R.laps - e.n, i = e.r.human;
        if (e.n > 0 && !e.r.done) {
          if (this.mode === "ta") this.lapTA(e);
          else if (left === 1) (P.jingle("final"), this.hud.msg(i, "最後の1周", formatTime(e.t), 2.6));
          else (P.play("lap"), this.hud.msg(i, `${e.n}周目 ${formatTime(e.t)}`, `残り${left}周`, 2.4));
        }
      } else if (e.k === "finish" && e.r.human >= 0) {
        const i = e.r.human;
        this.hud.msg(i, "ゴール", `${e.r.rank + 1}位　${formatTime(e.r.finish)}`, 9, "goal");
        P.jingle(e.r.rank === 0 ? "win" : "goal");
        if (e.r.rank < 3) P.play("cheer");
        this.saveBest(e.r);
        if (R.humans.every((r) => r.done)) {
          this.over = true;
          this.overT = 0;
          this.layout();
        }
      }
    }
    R.ev.length = 0;
  }
  saveBest(r) {
    if (r.human !== 0 || this.players > 1 || !r.best) return;
    const o = store.d.best[this.key];
    r.newBest = !o || r.best < o.lap;
    if (r.newBest) store.d.best[this.key] = { lap: r.best, car: r.info.id };
    store.save();
  }
  // ---- タイムアタック ----
  recTick(dt) {
    const c = this.race.humans[0].car, q = this.rec;
    if (this.race.state !== "go") return;
    q.t += dt;
    while (q.t >= q.d.length * 0.025) q.d.push(Math.round(c.x * 40), Math.round(c.z * 40), Math.round(c.y * 100), Math.round(wrapAngle(c.yaw) * 10000));
    const g = this.ghost;
    if (!g) return;
    const lt = this.race.humans[0].lapT, f = lt / 0.1, i = Math.floor(f), k = f - i, d = g.d;
    g.on = i * 4 + 7 < d.length && this.race.time > 0;
    g.v.g.visible = g.on;
    if (!g.on) return;
    const a = i * 4, b = a + 4, y0 = d[a + 3] / 10000;
    const x = lerp(d[a], d[b], k) / 40, z = lerp(d[a + 1], d[b + 1], k) / 40;
    g.wa += Math.hypot(x - (g.x ?? x), z - (g.z ?? z)) / 0.34;
    g.x = x;
    g.z = z;
    const run = Math.hypot(d[b] - d[a], d[b + 1] - d[a + 1]) / 40;
    g.gp = damp(g.gp ?? 0, run > 0.4 ? Math.atan2((d[b + 2] - d[a + 2]) / 100, run) : 0, 8, dt);
    g.v.pose(x, lerp(d[a + 2], d[b + 2], k) / 100, z, y0 + wrapAngle(d[b + 3] / 10000 - y0) * k, g.wa, g.gp);
  }
  lapTA(e) {
    const o = store.d.best[this.key], nb = !o || e.t < o.lap, q = this.rec, gh = store.d.ghost[this.key];
    this.snd.play(nb ? "best" : "lap");
    this.hud.msg(0, formatTime(e.t), nb ? "自己ベスト更新" : `ベストまで +${(e.t - o.lap).toFixed(3)}`, 3, nb ? "gold" : "");
    this.taPrev ??= o?.lap ?? null;
    if (nb) store.d.best[this.key] = { lap: e.t, car: e.r.info.id };
    if (!gh || e.t < gh.lap) {
      store.d.ghost[this.key] = { lap: e.t, car: e.r.info.id, data: packGhost(q.d) };
      if (!store.save()) delete store.d.ghost[this.key];
      // 次の周から、いまの走りを追いかける
      const a = loadCar(e.r.info.id, this.Q.half);
      const d = Int32Array.from(q.d);
      a.then((m) => {
        if (this.mode !== "ta" || !this.race) return;
        this.ghost?.v.dispose();
        const v = new CarView(m, { ghost: true, shadow: false });
        this.world.scene.add(v.g);
        this.ghost = { v, d, lap: e.t, on: false, wa: 0 };
      });
    }
    store.save();
    this.rec = { d: [], t: e.r.lapT };
  }
  finishTA() {
    const r = this.race.humans[0], best = r.best, prev = this.taPrev ?? store.d.best[this.key]?.lap ?? null;
    this.paused = false;
    this.over = true;
    this.overT = -1e9;
    this.snd.duck(false);
    this.snd.engineOff();
    r.auto = true;
    r.done = true;
    $("#hud").classList.add("hide");
    this.show(S.taResult(r.laps.slice(-8), best, { t: this.def, isBest: !!best && best === store.d.best[this.key]?.lap && (prev === null || best < prev || this.taPrev === null), prev }), "result");
    this.taPrev = undefined;
    this.snd.music("result");
  }
  // ---- 結果 ----
  showResult() {
    const R = this.race, rows = R.results(), me = R.humans[0], gp = this.gp;
    if (gp) {
      gp.add = {};
      rows.forEach((q, i) => {
        gp.add[q.r.info.id] = POINTS[i] ?? 0;
        gp.pts[q.r.info.id] += POINTS[i] ?? 0;
      });
      if (rows[0].r === me) gp.wins[gp.idx] = 1;
    }
    $("#hud").classList.add("hide");
    this.show(S.result(rows.map((q, i) => ({ id: q.r.info.id, name: q.r.human >= 0 ? `${q.r.name}<small>${q.r.info.name}</small>` : q.r.name, me: q.r.human >= 0, time: i === 0 ? formatTime(q.t) : `+${(q.t - rows[0].t).toFixed(3)}`, pt: POINTS[i] ?? 0 })), { t: this.def, mode: this.mode, gp: !!gp, lapBest: me.best, isBest: me.newBest, laps: R.laps }), "result");
    this.snd.music("result");
  }
  rowsGP() {
    const g = this.gp, me = this.sel.cars[0];
    return g.ids.map((id) => ({ id, name: id === me ? `あなた<small>${byId(id).name}</small>` : byId(id).name, me: id === me, pt: g.pts[id], add: g.add[id] ?? 0 })).sort((a, b) => b.pt - a.pt || b.add - a.add || (a.me ? -1 : 1));
  }
  showStandings() {
    const last = this.gp.idx >= TRACKS.length - 1;
    this.show(S.standings(this.rowsGP(), this.gp.idx, last), "standings");
  }
  async toPodium() {
    const rows = this.rowsGP(), rank = rows.findIndex((r) => r.me), lv = this.gp.level, o = store.d.cup[lv];
    if (o === undefined || rank < o) store.d.cup[lv] = rank;
    store.save();
    const pts = rows[rank].pt;
    this.gp = null;
    this.pick = 0;
    await this.toGarage(true);
    this.show(S.podium(rank, byId(this.sel.cars[0]).name, pts, lv), "podium");
    this.garage.lamp(true);
    this.snd.jingle(rank === 0 ? "win" : "goal");
    if (rank < 3) this.snd.play("cheer");
  }
  // ---- 描く ----
  view(dt) {
    const R = this.race, W = this.world;
    if (!R || !W) return;
    const demo = this.kind === "title", floor = this.floor ??= (x, z) => this.world.terrain.height(x, z);
    W.update(dt, R);
    R.racers.forEach((r, i) => this.views[i].sync(r.car));
    let list;
    if (demo || this.over) {
      const c = demo ? this.demoCar(dt) : R.humans[0].car;
      this.show_.update(c, dt, W.def.id === "wangan" ? null : floor);
      list = [{ camera: this.show_.cam, blur: 0, fwd: this.show_.fwd, car: c }];
    } else if (this.intro > 0) {
      const p = W.course.main, k = this.introT, two = k > this.intro * 0.5, h = this.intro * 0.5;
      if (two) this.show_.fly(p, k - h, h, floor, -70, 10, 6.5, -5);
      else this.show_.fly(p, k, h, floor, p.L * 0.42, p.L * 0.42 + 90, 26, 14);
      list = [{ camera: this.show_.cam, blur: 0, fwd: this.show_.fwd, car: R.humans[0].car }];
    } else {
      const rc = this.rects(this.players);
      list = R.humans.map((r, i) => {
        const c = this.cams[i], sp = clamp(r.car.u / 70, 0, 1);
        const back = this.input.st[i].back;
        c.follow(r.car, dt, { view: this.set.view, back, floor: r.car.q.elev || W.def.id === "wangan" ? null : floor });
        return { camera: c.cam, rect: rc[i], blur: this.set.view === 2 ? sp * sp * 0.16 : sp * sp * 0.12, fwd: c.fwd, car: r.car, chase: this.set.view !== 2 || back };
      });
    }
    this.far ??= [];
    R.racers.forEach((r, i) => {
      const d = Math.min(...list.map((v) => v.camera.position.distanceTo(this.views[i].g.position)));
      // 見えないほど遠い車は描かない
      this.views[i].g.visible = !(this.far[i] = d > 900);
      if (dt > 0) this.fx.car(r, dt, d);
    });
    for (const r of R.racers) r.car.hits.length = 0;
    this.fx.update(dt);
    this.guide?.update(R.humans[0], !!this.set.line && !this.over && !(this.intro > 0) && !R.humans[0].done);
    if (this.wx) this.wx.aim(list[0].camera, list[0].car.vx * 0.6, list[0].car.vz * 0.6);
    this.r.toneMappingExposure = W.theme.exp ?? 1;
    this.r.info.reset();
    if (list.length === 1) W.aimShadow(demo || this.over ? list[0].car : list[0].camera.position, demo || this.over ? null : list[0].fwd);
    this.post.render(W.scene, list, dt, (v) => {
      R.racers.forEach((r, i) => {
        if (this.far[i]) return;
        const own = r.car === v.car;
        this.views[i].fade(v.camera.position, own || !v.chase ? null : this.aim_.set(v.car.x, v.car.y + 0.7, v.car.z));
      });
      if (list.length < 2) return;
      W.aimShadow(v.camera.position, v.fwd);
      this.wx?.aim(v.camera, v.car.vx * 0.6, v.car.vz * 0.6);
      this.r.shadowMap.needsUpdate = true;
    });
  }
  demoCar(dt) {
    this.dT = (this.dT ?? 0) - dt;
    if (this.dT <= 0 || !this.dC) {
      this.dT = 14;
      this.dC = this.race.order[Math.floor(Math.random() * Math.min(4, this.race.order.length))].car;
    }
    if (!this.race.racers.some((r) => r.car === this.dC)) this.dC = this.race.racers[0].car;
    return this.dC;
  }
}
const app = new App();
globalThis.__app = app;
app.boot();
