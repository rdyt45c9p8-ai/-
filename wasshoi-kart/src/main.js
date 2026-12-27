// わっしょいカート：全体の流れ
import * as THREE from "three";
import { World } from "./world.js";
import { TRACKS, CUPS } from "./tracks/index.js";
import { CHARS } from "./characters.js";
import { Race, POINTS } from "./race.js";
import { FX } from "./fx.js";
import { Post } from "./post.js";
import { ChaseCam, ShowCam } from "./camera.js";
import { Input } from "./input.js";
import { Hud } from "./hud.js";
import { Stage } from "./stage.js";
import { Sound } from "./audio.js";
import { store, packGhost, unpackGhost } from "./store.js";
import { U } from "./materials.js";
import { setAniso } from "./textures.js";
import * as S from "./screens.js";
import { $, $$, clamp, damp, makeRng, formatTime, el } from "./util.js";
import { CLASSES } from "./kart.js";

const QUAL = {
  high: { shadow: true, shadowSize: 2048, shadowR: 46, sky: 1024, terrain: 5, fx: 1, dpr: 2, post: true },
  mid: { shadow: true, shadowSize: 1536, shadowR: 38, sky: 768, terrain: 5, fx: 0.8, dpr: 1.6, post: false },
  low: { shadow: false, shadowSize: 512, shadowR: 30, sky: 512, terrain: 7, fx: 0.45, dpr: 1, post: false },
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));

class App {
  constructor() {
    this.ui = $("#ui");
    this.hudRoot = $("#hud");
    this.touchRoot = $("#touch");
    this.curtainE = $("#curtain");
    this.scr = null;
    this.mode = "gp";
    const L = store.d.last;
    this.sel = { chars: [...L.chars], karts: [...L.karts], cls: L.cls, mirror: L.mirror, course: L.course, cup: L.cup };
    this.pick = 0;
    this.last = performance.now();
    this.ft = 16;
    this.paused = false;
    this.busy = false;
  }
  async boot() {
    const cv = $("#gl");
    try {
      this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance", stencil: false });
    } catch {
      $(".ld b").textContent = "3Dの表示ができません";
      $(".ld span").textContent = "ブラウザを新しくするか、別のブラウザ（Safari、Chrome、Edge）で開いてください。";
      return;
    }
    const r = this.r;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.info.autoReset = true;
    setAniso(Math.min(8, r.capabilities.getMaxAnisotropy()));
    cv.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.toast("画面を作り直しています");
    });
    cv.addEventListener("webglcontextrestored", () => location.reload());
    this.post = new Post(r);
    this.input = new Input();
    this.input.bindTouch(this.touchRoot);
    this.touchMode = this.input.usedTouch;
    this.snd = new Sound(store.d.set);
    this.applySettings();
    this.bind();
    addEventListener("resize", () => this.resize());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (this.kind === "race" && !this.paused && this.race?.state !== "over") this.pause();
        this.snd.sleep(true);
      } else {
        this.snd.sleep(false);
        this.last = performance.now();
      }
    });
    // 看板などに使うので、文字の形を先に読みこむ
    try {
      await Promise.race([Promise.all([document.fonts.load('40px "WK Display"', "わっしょい"), document.fonts.load('800 40px "WK Body"', "祭り")]), wait(2500)]);
    } catch {}
    this.resize();
    requestAnimationFrame((t) => this.loop(t));
    await frame();
    await frame();
    this.makeDemo();
    this.show(S.title(), "title");
    await wait(60);
    this.curtain(false);
    this.ready = true;
  }
  // ---- 設定 ----
  get opt() {
    const s = store.d.set;
    return { easy: s.easy ?? true, autoAcc: s.autoAcc ?? this.touchMode, assist: s.assist ?? this.touchMode };
  }
  get level() {
    const q = store.d.set.quality;
    if (q !== "auto") return q;
    if (this.autoLv) return this.autoLv;
    const mob = this.touchMode || Math.min(screen.width, screen.height) < 700;
    let soft = false;
    try {
      const g = this.r.getContext(), e = g.getExtension("WEBGL_debug_renderer_info");
      soft = /swiftshader|llvmpipe|software|basic render/i.test(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "");
    } catch {}
    return (this.autoLv = soft ? "low" : mob ? "mid" : "high");
  }
  applySettings() {
    const s = store.d.set;
    this.snd.volume(s.bgm, s.se);
    document.body.classList.toggle("swap", !!s.swap);
    const lv = this.level;
    this.Q = { ...QUAL[lv] };
    this.post.on = this.Q.post;
    this.scale = 1;
    this.resize();
  }
  resize() {
    if (!this.r) return;
    const w = innerWidth, h = innerHeight;
    if (!w || !h) return;
    const dpr = clamp(Math.min(devicePixelRatio || 1, this.Q.dpr) * (this.scale ?? 1), 0.6, 2);
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    this.post.setSize(Math.floor(w * dpr), Math.floor(h * dpr));
    this.aspect = w / h;
    this.layout();
  }
  // 重いときは画素数を下げ、軽ければ戻す
  adapt(ms) {
    if (store.d.set.quality !== "auto" || this.busy || document.hidden) return;
    this.ft += (ms - this.ft) * 0.05;
    this.adT = (this.adT ?? 0) + ms;
    if (this.adT < 2200) return;
    if (this.ft > 21.5) {
      this.adT = 0;
      if (this.scale > 0.62) this.scale = Math.max(0.6, this.scale * 0.84);
      else if (this.post.on) {
        this.post.on = this.Q.post = false;
        this.scale = 0.8;
      } else if (this.autoLv === "mid" && this.ft > 27) {
        this.autoLv = "low";
        this.Q = { ...QUAL.low };
        this.scale = 1;
        this.r.shadowMap.enabled = true;
        if (this.world) this.world.sun.castShadow = false;
      } else return;
      this.resize();
    } else if (this.ft < 13 && this.scale < 1 && this.adT > 9000) {
      this.adT = 0;
      this.scale = Math.min(1, this.scale * 1.1);
      this.resize();
    }
  }
  // ---- 画面の切りかえ ----
  show(html, name) {
    this.ui.innerHTML = html;
    this.scr = name;
    const a = $("[data-auto]", this.ui);
    if (a && !this.touchMode) a.focus({ preventScroll: true });
    this.layout();
  }
  addBox(html) {
    const d = el("div", "", html);
    d.className = "boxwrap";
    this.ui.append(d);
    const a = $("[data-auto]", d);
    if (a && !this.touchMode) a.focus({ preventScroll: true });
  }
  toast(t) {
    const e = $(".toast");
    e.textContent = t;
    e.classList.add("on");
    clearTimeout(this.tt);
    this.tt = setTimeout(() => e.classList.remove("on"), 2400);
  }
  async curtain(on, title, text) {
    const c = this.curtainE;
    if (on) {
      $(".ld b").textContent = title ?? "";
      $(".ld span").textContent = text ?? "";
      $(".ld span").style.visibility = text ? "" : "hidden";
      this.snd.play("cloth", { vol: 0.6 });
    }
    c.classList.toggle("on", on);
    await wait(on ? 480 : 420);
  }
  bind() {
    this.ui.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (b && !this.busy) this.act(b.dataset.act, b.dataset.v, b);
    });
    this.ui.addEventListener("input", (e) => {
      const k = e.target.dataset?.rng;
      if (!k) return;
      store.d.set[k] = +e.target.value;
      this.snd.volume(store.d.set.bgm, store.d.set.se);
      store.save();
    });
    this.ui.addEventListener("change", (e) => e.target.dataset?.rng === "se" && this.snd.play("candy", { vol: 1 }));
    // レーサーの向きを指で回す
    let px = null;
    addEventListener("pointerdown", (e) => {
      this.snd.unlock();
      if (e.pointerType === "touch") this.setTouch(true);
      if (this.kind === "stage" && !e.target.closest("button,.panel")) px = e.clientX;
      if (this.kind === "race" && this.intro) this.skipIntro();
    });
    addEventListener("pointermove", (e) => {
      if (px === null) return;
      this.spin = (this.spin ?? 0) + (e.clientX - px) * 0.011;
      px = e.clientX;
    });
    addEventListener("pointerup", () => (px = null));
    this.input.onKey = (e) => {
      this.snd.unlock();
      this.setTouch(false);
      if (this.kind === "race" && this.intro) return this.skipIntro();
      if (this.kind === "race" && !this.paused && !this.scr) return;
      const dir = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" }[e.code];
      if (dir && document.activeElement?.type !== "range") {
        e.preventDefault();
        this.nav(dir);
      } else if (dir && (dir === "up" || dir === "down")) {
        e.preventDefault();
        this.nav(dir);
      } else if (e.code === "Escape" || e.code === "Backspace") this.goBack();
      else if (e.code === "Space" && document.activeElement?.click) {
        e.preventDefault();
        document.activeElement.click();
      }
    };
    addEventListener("contextmenu", (e) => e.preventDefault());
  }
  setTouch(on) {
    if (this.touchMode === on) return;
    this.touchMode = on;
    if (this.kind === "race") this.layout();
  }
  get panes() {
    const b = $$(".boxwrap", this.ui);
    return b.length ? b[b.length - 1] : this.ui;
  }
  goBack() {
    if (this.busy) return;
    if (this.kind === "race" && this.paused && this.scr === "pause") return this.act("resume");
    const b = $("[data-act=back],[data-act=closeBox]", this.panes);
    if (b) b.click();
  }
  // 十字キーで近いボタンへ
  nav(dir) {
    const list = $$("button:not([tabindex='-1']):not(:disabled),input", this.panes).filter((b) => !b.classList.contains("dis") && b.offsetParent !== null);
    if (!list.length) return;
    const cur = document.activeElement;
    if (!list.includes(cur)) {
      list[0].focus();
      return;
    }
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bv = 1e9;
    for (const b of list) {
      if (b === cur) continue;
      const q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - ax, dy = q.top + q.height / 2 - ay;
      const [m, s] = dir === "left" ? [-dx, dy] : dir === "right" ? [dx, dy] : dir === "up" ? [-dy, dx] : [dy, dx];
      if (m < 6) continue;
      const v = m + Math.abs(s) * 2.4;
      if (v < bv) {
        bv = v;
        best = b;
      }
    }
    if (best) {
      best.focus({ preventScroll: true });
      best.scrollIntoView({ block: "nearest" });
      this.snd.play("move", { vol: 0.5 });
      if (["char", "kart"].includes(best.dataset.act)) this.act(best.dataset.act, best.dataset.v, best, true);
    }
  }
  rerender(html, name) {
    const f = document.activeElement?.dataset ?? {}, top = $(".scroll", this.ui)?.scrollTop ?? 0;
    this.ui.innerHTML = html;
    this.scr = name;
    const sc = $(".scroll", this.ui);
    if (sc) sc.scrollTop = top;
    if (f.act && !this.touchMode) $$(`[data-act="${f.act}"]`, this.ui).find((b) => b.dataset.v === f.v)?.focus({ preventScroll: true });
  }
  async act(a, v, b, quiet) {
    const s = this.sel, L = store.d.last;
    const ok = () => !quiet && this.snd.play("ok", { vol: 0.7 });
    const back = () => this.snd.play("back", { vol: 0.7 });
    const remember = () => {
      Object.assign(L, { chars: [...s.chars], karts: [...s.karts], cls: s.cls, mirror: s.mirror, course: s.course, cup: s.cup });
      store.save();
    };
    if (a === "start") {
      this.snd.unlock();
      this.snd.play("don", { vol: 1 });
      this.snd.music("menu");
      this.show(S.menu(), "menu");
    } else if (a === "mode") {
      ok();
      if (v === "how") return this.show(S.how(this.touchMode, this.opt.easy), "how");
      if (v === "set") return this.show(S.settings(this.opt), "set");
      this.mode = v;
      this.pick = 0;
      this.players = v === "duo" ? 2 : 1;
      if (this.players > 1 && s.chars[0] === s.chars[1]) s.chars[1] = CHARS.find((c) => c.id !== s.chars[0]).id;
      this.toStage();
    } else if (a === "back") {
      back();
      if (this.scr === "how") this.show(S.menu(), "menu");
      else if (this.scr === "set") this.kind === "race" ? this.showPause() : this.show(S.menu(), "menu");
      else if (this.scr === "racer") {
        if (this.pick > 0) {
          this.pick = 0;
          this.stage.show(s.chars[0], s.karts[0]);
          this.show(S.racer(s, 0, this.players), "racer");
        } else this.toMenu();
      } else if (this.scr === "setup") {
        this.pick = this.players - 1;
        this.toStage();
      }
    } else if (a === "char" || a === "kart") {
      const k = a === "char" ? "chars" : "karts";
      if (s[k][this.pick] === v) {
        if (!quiet && a === "char") this.stage.cheer = 0.8;
        return;
      }
      s[k][this.pick] = v;
      if (a === "char") s.karts[this.pick] = CHARS.find((c) => c.id === v).kart;
      this.snd.play("pick", { vol: 0.7, rate: a === "char" ? CHARS.find((c) => c.id === v).voice : 1 });
      this.stage.show(s.chars[this.pick], s.karts[this.pick]);
      this.rerender(S.racer(s, this.pick, this.players), "racer");
    } else if (a === "racerOk") {
      ok();
      this.stage.cheer = 1;
      remember();
      if (this.pick + 1 < this.players) {
        this.pick++;
        if (s.chars[1] === s.chars[0]) {
          s.chars[1] = CHARS.find((c) => c.id !== s.chars[0]).id;
          s.karts[1] = CHARS.find((c) => c.id === s.chars[1]).kart;
        }
        this.stage.show(s.chars[1], s.karts[1]);
        this.show(S.racer(s, 1, this.players), "racer");
      } else this.toSetup();
    } else if (a === "cls" || a === "mirror" || a === "cup" || a === "course") {
      if (a === "course" && s.course === v && !quiet && this.mode !== "gp") return this.act("goRace");
      ok();
      if (a === "cls") s.cls = +v;
      if (a === "mirror") s.mirror = !s.mirror;
      if (a === "cup") s.cup = v;
      if (a === "course") s.course = v;
      remember();
      this.rerender(this.mode === "gp" ? S.gp(s) : S.course(s, this.mode), "setup");
    } else if (a === "goRace") {
      ok();
      remember();
      if (this.mode === "gp") this.startGP();
      else this.startRace();
    } else if (a === "resume") this.resume();
    else if (a === "retry") {
      ok();
      this.startRace(true);
    } else if (a === "pset") {
      ok();
      this.show(S.settings(this.opt, true), "set");
    } else if (a === "quit") {
      back();
      if (this.gp) {
        this.addBox(S.confirmBox("グランプリをやめますか", "ここまでの得点は残りません。", "quit2", "やめる"));
      } else this.quitRace();
    } else if (a === "quit2") {
      this.gp = null;
      this.quitRace();
    } else if (a === "closeBox") {
      back();
      b.closest(".boxwrap")?.remove();
    } else if (a === "standings") {
      ok();
      this.showStandings();
    } else if (a === "gpNext") {
      ok();
      this.gp.idx++;
      if (this.gp.idx >= 4) this.toPodium();
      else this.startRace();
    } else if (a === "podiumEnd") {
      ok();
      this.toMenu();
    } else if (a === "quality") {
      ok();
      store.d.set.quality = v;
      this.autoLv = null;
      store.save();
      this.applySettings();
      this.rerender(S.settings(this.opt, this.kind === "race"), "set");
    } else if (a === "easy") {
      ok();
      store.d.set.easy = v === "1";
      store.save();
      this.rerender(S.settings(this.opt, this.kind === "race"), "set");
    } else if (a === "opt") {
      ok();
      const d = store.d.set;
      d[v] = v === "autoAcc" || v === "assist" ? !this.opt[v] : !d[v];
      store.save();
      document.body.classList.toggle("swap", !!d.swap);
      this.rerender(S.settings(this.opt, this.kind === "race"), "set");
    } else if (a === "wipe") {
      this.addBox(S.confirmBox("記録を消しますか", "ベストタイム、ゴースト、グランプリの成績がすべて消えます。", "wipe2", "消す"));
    } else if (a === "wipe2") {
      store.wipe();
      back();
      this.show(S.settings(this.opt), "set");
      this.toast("記録を消しました");
    }
  }
  // ---- 背景のデモ走行 ----
  makeDemo() {
    this.clearScene();
    const ids = ["harbor", "sunflower", "momiji", "festival", "castle", "thunder", "ryugu", "icelake"];
    const id = store.d.seen ? ids[Math.floor(Math.random() * ids.length)] : "harbor";
    store.d.seen = true;
    store.save();
    this.loadWorld(id, false);
    const list = makeRng((Math.random() * 1e9) | 0).shuffle([...CHARS]);
    this.race = new Race({ world: this.world, fx: this.fx, mode: "demo", cls: 1, entries: list.slice(0, 8).map((c, i) => ({ char: c.id, kart: c.kart, skill: 1 - i * 0.04 })), softShadow: !this.Q.shadow });
    this.showcam = new ShowCam(this.aspect, this.world.far);
    this.kind = "demo";
    this.layout();
  }
  loadWorld(id, mirror) {
    const def = TRACKS.find((t) => t.id === id);
    this.world = new World(this.r, def, { mirror, Q: this.Q });
    this.fx = new FX(this.world.scene, { density: this.Q.fx, max: this.Q.fx > 0.6 ? 1300 : 700 });
    this.floor = (x, z) => this.world.terrain.height(x, z);
  }
  clearScene() {
    this.hud?.clear();
    this.hud = null;
    this.touchRoot.classList.add("hide");
    this.race?.dispose();
    this.race = null;
    this.fx?.dispose();
    this.fx = null;
    this.world?.dispose();
    this.world = null;
    this.stage?.dispose();
    this.stage = null;
    this.kind = null;
    this.intro = null;
    this.snd?.engineOff();
  }
  async swap(fn, title, text) {
    if (this.busy) return;
    this.busy = true;
    await this.curtain(true, title, text);
    this.clearScene();
    await frame();
    try {
      await fn();
    } catch (e) {
      console.error(e);
      this.busy = false;
      $(".ld b").textContent = "読みこめませんでした";
      $(".ld span").style.visibility = "";
      $(".ld span").textContent = "ページを開き直してください。";
      return;
    }
    // 先に1回描いて、動き出しの引っかかりをなくす
    this.render(0.001);
    await frame();
    await frame();
    this.last = performance.now();
    this.busy = false;
    await this.curtain(false);
  }
  toMenu() {
    this.gp = null;
    this.paused = false;
    return this.swap(async () => {
      this.makeDemo();
      this.snd.music("menu");
      this.show(S.menu(), "menu");
    });
  }
  toStage() {
    const s = this.sel, go = () => {
      this.stage = new Stage(this.r, "select", this.Q);
      this.kind = "stage";
      this.stage.show(s.chars[this.pick], s.karts[this.pick]);
      this.show(S.racer(s, this.pick, this.players), "racer");
      this.snd.music("menu");
    };
    if (this.kind === "stage") {
      this.stage.show(s.chars[this.pick], s.karts[this.pick]);
      return this.show(S.racer(s, this.pick, this.players), "racer");
    }
    return this.swap(async () => go());
  }
  toSetup() {
    this.show(this.mode === "gp" ? S.gp(this.sel) : S.course(this.sel, this.mode), "setup");
  }
  // ---- レース ----
  entries(order) {
    const s = this.sel, R = makeRng((Math.random() * 1e9) | 0);
    const hum = s.chars.slice(0, this.players).map((c, i) => ({ char: c, kart: s.karts[i], human: i, two: this.players > 1 }));
    if (this.mode === "time") return [hum[0]];
    const rest = R.shuffle(CHARS.filter((c) => !hum.some((h) => h.char === c.id)));
    const ai = rest.map((c, i) => ({ char: c.id, kart: R() < 0.65 ? c.kart : R.pick(["hayate", "korori", "raiden", "tsubame"]), human: -1, skill: 1 - (i / Math.max(1, rest.length - 1)) * 0.5, rival: i < 2 }));
    if (order) return order;
    // 人は後ろのほうから始まる
    const mixd = R.shuffle([...ai]);
    mixd.splice(Math.min(mixd.length, 7), 0, ...hum);
    return mixd;
  }
  startGP() {
    const cup = CUPS.find((c) => c.id === this.sel.cup);
    const e = this.entries();
    e.forEach((q) => (q.pts = 0));
    this.gp = { cup, idx: 0, entries: e };
    return this.startRace();
  }
  startRace(again) {
    const s = this.sel, gp = this.gp, time = this.mode === "time";
    const id = gp ? gp.cup.tracks[gp.idx] : s.course;
    const def = TRACKS.find((t) => t.id === id);
    const mirror = time ? false : s.mirror;
    this.paused = false;
    this.snd.duck(false);
    this.snd.stop(0.4);
    this.snd.prepare(id);
    const tips = S.tips(this.opt.easy), tip = tips[Math.floor(Math.random() * tips.length)];
    return this.swap(async () => {
      this.loadWorld(id, mirror);
      const ents = gp ? gp.entries : again && this.lastEnts && !time ? this.lastEnts : this.entries();
      this.lastEnts = ents;
      const G = time ? store.d.ghost[id] : null;
      let ghost = null;
      if (G) {
        try {
          ghost = { char: G.char, kart: G.kart, data: unpackGhost(G.data) };
        } catch {}
      }
      this.race = new Race({ world: this.world, fx: this.fx, audio: this.snd, entries: ents, cls: time ? 1 : s.cls, laps: def.laps, mode: time ? "time" : "race", hud: (t, r, d) => this.onRace(t, r, d), ghost, softShadow: !this.Q.shadow });
      this.cams = this.race.humans.map(() => new ChaseCam(this.aspect, this.world.far));
      this.show("", null);
      const btn = (e) => ({ b: e, i1: $(".i1", e), i2: $(".i2", e), em: $("em", e), r2: $(".r2", e) });
      const [man, p1, p2] = $$(".t-item", this.touchRoot).map(btn);
      this.hud = new Hud(this.hudRoot, this.race, { tb: [[man, p1], [p2]], onPause: () => this.pause() });
      this.kind = "race";
      this.resultT = 0;
      this.input.resetTouch();
      this.introShots = this.world.theme.intro ?? [{ u: -0.9, d: 0, side: 13, h: 7, go: 30, look: 46 }, { u: 2.2, side: -15, h: 11, go: 26, look: 40 }, { u: 5.6, side: 14, h: 9, go: 24, look: 44 }];
      this.intro = { t: 0 };
      const t = el("div", "h-title", `<div><small>${gp ? `${gp.cup.name} ${gp.idx + 1}レース目` : time ? "タイムアタック" : CLASSES[s.cls].name}</small>${def.name}</div>`);
      this.hudRoot.append(t, el("div", "h-skip", this.touchMode ? "画面をさわると始まります" : "キーをおすと始まります"));
      this.hudRoot.classList.add("intro");
      this.layout();
      this.snd.music(id, { wait: true });
    }, def.name, tip);
  }
  skipIntro() {
    if (!this.intro || this.busy) return;
    this.intro = null;
    $$(".h-title,.h-skip", this.hudRoot).forEach((e) => e.remove());
    this.hudRoot.classList.remove("intro");
    this.race.start();
    this.layout();
  }
  layout() {
    if (this.kind === "race" && this.hud) {
      const n = this.race.humans.length;
      this.rects = n === 1 ? [[0, 0, 1, 1]] : this.aspect > 1.15 ? [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] : [[0, 0.5, 1, 0.5], [0, 0, 1, 0.5]];
      this.cams.forEach((c, i) => c.setAspect((this.aspect * this.rects[i][2]) / this.rects[i][3]));
      this.hud.layout(this.rects);
      const intro = !!this.intro;
      this.hudRoot.classList.toggle("hide", ["set", "result", "standings"].includes(this.scr));
      this.hud.views.forEach((v) => (v.e.style.visibility = intro ? "hidden" : ""));
      this.hud.pauseB.style.visibility = intro ? "hidden" : "";
      const easy = this.opt.easy, T = this.touchMode && (n === 1 || easy);
      document.body.classList.toggle("touch", T);
      document.body.classList.toggle("easy", easy);
      this.input.touch.on = T;
      $(".t-man").classList.toggle("hide", easy);
      $$(".t-pad").forEach((p, i) => {
        const r = this.rects[i];
        p.classList.toggle("hide", !easy || !r || this.race.humans[i].finished);
        if (!r) return;
        Object.assign(p.style, { left: r[0] * 100 + "%", bottom: r[1] * 100 + "%", width: r[2] * 100 + "%", height: r[3] * 100 + "%" });
        p.classList.toggle("wide", r[2] * innerWidth > 600);
        p.classList.toggle("half", n > 1);
      });
      const keys = (i) => (this.input.pads[i] ? { stick: "スティック", item: "Aボタン" } : n > 1 && i === 0 ? { left: "A", right: "D", item: "スペース" } : { left: "←", right: "→", item: n > 1 ? "Enter" : "スペース" });
      this.hud.guide(!easy ? null : T ? [null, null] : [keys(0), keys(1)]);
      this.touchRoot.classList.toggle("hide", !T || intro || this.paused || this.race.humans.every((h) => h.finished) || !!this.scr);
      $(".t-guide").classList.toggle("hide", this.race.t > 12);
    } else {
      this.touchRoot?.classList.add("hide");
      this.showcam?.c.setAspect(this.aspect);
    }
  }
  onRace(type, r, d) {
    const H = this.hud;
    if (!H) return;
    const i = r && r.human >= 0 ? r.human : -1;
    if (type === "count") H.count(d.n);
    else if (type === "go") H.count(0);
    else if (type === "rocket") H.say(r, "ロケットスタート！");
    else if (type === "stall") H.say(r, "はやすぎた！");
    else if (type === "lap" && i >= 0) {
      H.say(r, d.last ? `<small>${formatTime(d.time)}</small>最後の1周！` : `<small>${formatTime(d.time)}</small>${d.lap}周目`);
      if (d.last) {
        this.snd.jingle("final");
        this.snd.rate(1.09);
      } else this.snd.play("lap", { vol: 0.9 });
    } else if (type === "finish" && i >= 0) {
      const p = d.place;
      const all = this.race.humans.every((h) => h.finished);
      H.say(r, this.mode === "time" ? "ゴール！" : `ゴール！<small>${p + 1}位</small>`);
      if (all) {
        this.snd.stop(0.15);
        this.snd.jingle(this.mode === "time" || p < 3 ? "win" : p < 6 ? "ok" : "lose");
        this.touchRoot.classList.add("hide");
      } else {
        this.snd.play("lap");
        this.layout();
      }
    } else if (type === "shake" && i >= 0) {
      if (store.d.set.shake) this.cams[i]?.bump(d.k);
      if (d.k > 0.25) this.buzz(d.k * 60);
    } else if (type === "hit" && i >= 0) {
      if (store.d.set.shake) this.cams[i]?.bump(0.7);
      this.buzz(90);
    } else if (type === "warn") {
      H.warn(r, d.text);
      this.snd.play("alert", { vol: 0.8 });
    } else if (type === "fall" && i >= 0) this.buzz(60);
  }
  buzz(ms) {
    if (!store.d.set.shake) return;
    try {
      if (this.touchMode) navigator.vibrate?.(Math.round(ms));
      const p = this.input.pads[0];
      p?.vibrationActuator?.playEffect?.("dual-rumble", { duration: ms * 1.6, strongMagnitude: 0.5, weakMagnitude: 0.4 })?.catch?.(() => {});
    } catch {}
  }
  pause() {
    if (this.kind !== "race" || this.paused || this.intro || this.busy || this.scr) return;
    this.paused = true;
    this.snd.duck(true);
    this.snd.play("ok", { vol: 0.6 });
    this.showPause();
  }
  showPause() {
    this.show(S.pause(this.mode === "time"), "pause");
    this.layout();
  }
  resume() {
    this.paused = false;
    this.snd.duck(false);
    this.show("", null);
    this.input.resetTouch();
    this.last = performance.now();
    this.layout();
  }
  quitRace() {
    this.paused = false;
    this.snd.duck(false);
    return this.swap(async () => {
      this.stage = new Stage(this.r, "select", this.Q);
      this.kind = "stage";
      this.stage.show(this.sel.chars[0], this.sel.karts[0]);
      this.snd.music("menu");
      this.toSetup();
    });
  }
  // ---- 結果 ----
  finish() {
    const R = this.race, id = this.world.def.id;
    if (this.mode === "time") {
      const h = R.humans[0], key = `${id}|t`, b = store.d.best[key];
      const rec = !b || h.time < b.time - 1e-4;
      if (rec) {
        store.d.best[key] = { time: h.time, lap: Math.min(...h.lapT), char: h.ch.id, kart: h.kt.id };
        store.d.ghost[id] = { time: h.time, char: h.ch.id, kart: h.kt.id, data: packGhost(R.rec) };
        if (!store.save()) {
          delete store.d.ghost[id];
          store.save();
        }
      }
      this.show(S.timeResult({ name: this.world.def.name, time: h.time, laps: h.lapT, rec, best: rec ? h.time : b.time }), "result");
      if (rec) this.snd.play("fanfare", { vol: 0.8 });
      return;
    }
    const list = R.results();
    list.forEach((q) => (q.two = this.players > 1));
    for (const q of list) {
      if (q.human < 0) continue;
      const key = `${id}|${this.sel.cls}`, b = store.d.best[key];
      if (!this.sel.mirror && (!b || q.time < b.time)) store.d.best[key] = { time: q.time, char: q.ch.id, kart: q.kt.id };
    }
    store.save();
    const gp = this.gp;
    if (gp) {
      list.forEach((q, i) => (q.entry.pts += POINTS[i]));
      gp.entries = list.map((q) => q.entry);
    }
    this.show(S.result(list, { title: gp ? `${gp.idx + 1}レース目の結果` : "レースの結果", gp: !!gp, points: gp ? POINTS : null }), "result");
    this.snd.music("result");
  }
  showStandings() {
    const gp = this.gp;
    const list = [...gp.entries].sort((a, b) => b.pts - a.pts).map((e) => ({ ch: CHARS.find((c) => c.id === e.char), human: e.human, two: e.two, pts: e.pts }));
    this.show(S.standings(list, { title: gp.idx >= 3 ? "最終順位" : "総合順位", last: gp.idx >= 3, next: gp.idx + 2 }), "standings");
  }
  toPodium() {
    const gp = this.gp, s = this.sel;
    const list = [...gp.entries].sort((a, b) => b.pts - a.pts);
    const place = list.findIndex((e) => e.human === 0);
    const best = Math.min(...list.map((e, i) => (e.human >= 0 ? i : 99)));
    const key = `${gp.cup.id}|${s.cls}|${s.mirror ? 1 : 0}`;
    if (store.d.gp[key] === undefined || best < store.d.gp[key]) store.d.gp[key] = best;
    store.save();
    return this.swap(async () => {
      this.stage = new Stage(this.r, "podium", this.Q);
      this.stage.podium(list);
      this.stage.onBang = () => this.snd.play("bang", { vol: 0.28, rate: 0.7 + Math.random() * 0.5 });
      this.kind = "podium";
      this.show(S.podium({ cup: gp.cup.name, text: place === 0 ? "優勝おめでとう！" : place < 3 ? `${place + 1}位、表彰台！` : `${place + 1}位でした` }), "podium");
      this.snd.music("podium");
      this.gp = null;
    }, "表彰式", "");
  }
  // ---- 毎フレーム ----
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const raw = now - this.last;
    this.last = now;
    if (raw <= 0) return;
    const dt = Math.min(raw / 1000, 0.066);
    this.input.pollPads();
    this.menuInput();
    if (!this.busy && this.kind) {
      this.update(dt);
      this.render(dt);
      if (raw < 200) this.adapt(raw);
    }
    this.input.endFrame();
  }
  menuInput() {
    if (this.busy || !this.input.pads.length) return;
    if (this.kind === "race" && this.intro) {
      if (this.input.menuPad()) this.skipIntro();
      return;
    }
    if (this.kind === "race" && !this.scr) return void this.input.menuPad();
    const m = this.input.menuPad();
    if (!m) return;
    this.setTouch(false);
    if (["left", "right", "up", "down"].includes(m)) this.nav(m);
    else if (m === "ok") {
      this.snd.unlock();
      document.activeElement?.closest?.("#ui") ? document.activeElement.click() : this.nav("down");
    } else if (m === "back") this.goBack();
    else if (m === "start" && this.paused) this.resume();
  }
  update(dt) {
    if (this.kind === "race") {
      if (this.paused) return;
      U.time.value += dt;
      const R = this.race, n = R.humans.length;
      if (this.intro) {
        this.intro.t += dt;
        R.update(0.0001 + dt * 0, R.humans.map(() => IDLE), { assist: [] });
        for (const r of R.racers) R.pose(r, dt);
        this.fx.update(dt);
        this.world.update(dt, R);
        if (this.cams[0].intro(this.world.course, this.intro.t, this.introShots, this.floor)) this.skipIntro();
        return;
      }
      const o = this.opt;
      const inp = R.humans.map((h) => this.input.read(h.human, n, dt, o));
      if (inp.some((q) => q.pause)) return this.pause();
      R.update(dt, inp, { easy: o.easy, assist: [o.assist, o.assist] });
      this.fx.update(dt);
      this.world.update(dt, R);
      R.humans.forEach((h, i) => {
        const c = this.cams[i];
        h.finT = h.finished ? (h.finT ?? 0) + dt : 0;
        if (h.finished) c.orbit(h.kart, dt, h.finT);
        else c.follow(h.kart, dt, { back: inp[i].look, floor: this.floor });
        this.snd.engine(i, h, dt, n);
      });
      this.snd.others(R, dt);
      this.hud.update(dt);
      if (R.t > 11.5 && R.t < 13) $(".t-guide").classList.add("hide");
      if (R.state === "over" && !this.scr) {
        this.resultT += dt;
        if (this.resultT > 3.6) {
          this.snd.engineOff();
          this.finish();
        }
      }
    } else if (this.kind === "demo") {
      U.time.value += dt;
      this.race.update(dt, [], { assist: [] });
      this.fx.update(dt);
      this.world.update(dt, this.race);
      this.showcam.update(this.race, dt, this.floor);
    } else if (this.stage) {
      U.time.value += dt;
      const p = this.scr === "racer", tall = this.aspect < 1;
      this.off = damp(this.off ?? 0, p ? 1 : 0.0, 7, dt);
      this.stage.update(dt, this.aspect, { spin: this.spin ?? 0, ox: tall ? 0 : 0.56 * this.off, oy: tall ? 0.42 * this.off : 0.0 });
      this.spin = 0;
    }
  }
  render(dt) {
    const P = this.post;
    if (this.kind === "race") {
      const many = this.cams.length > 1 && !this.intro;
      const views = (many ? this.cams : [this.cams[0]]).map((c, i) => {
        const h = this.race.humans[i], k = h.kart;
        return { camera: c.cam, rect: many ? this.rects[i] : [0, 0, 1, 1], blur: this.intro || h.finished ? 0 : c.kick * 0.1, line: this.intro || h.finished ? 0 : c.kick * 0.85, c, k };
      });
      if (this.intro && this.cams.length > 1) this.cams[0].setAspect(this.aspect);
      const R = this.race.racers, H = this.world.hazards.filter((h) => h.me);
      for (const h of H) h.vis = h.me.visible;
      P.render(this.world.scene, views, dt, (v) => {
        // カメラのすぐ前に来た相手や障害物は、画面をふさがないように消す
        const c = v.camera.position;
        if (!this.intro) for (const r of R) r.model.root.visible = r.shown !== false && (r.kart === v.k || Math.hypot(r.kart.x - c.x, r.kart.y + 0.9 - c.y, r.kart.z - c.z) > 2.9);
        for (const h of H) h.me.visible = h.vis && (this.intro || Math.hypot(h.x - c.x, (h.y ?? 0) + 1.2 - c.y, h.z - c.z) > h.r + 2.6);
        this.world.aimShadow(this.intro ? v.c.look : v.k, v.c.fwd);
      });
      for (const r of R) r.model.root.visible = r.shown !== false;
      for (const h of H) h.me.visible = h.vis;
    } else if (this.kind === "demo") {
      const c = this.showcam.c;
      P.render(this.world.scene, [{ camera: c.cam }], dt, () => this.world.aimShadow(this.showcam.k ?? c.cam.position, c.fwd));
    } else if (this.stage) P.render(this.stage.scene, [{ camera: this.stage.cam }], dt);
  }
}
const IDLE = { steer: 0, acc: false, brk: false, drift: false, item: false, pressAcc: false };
const app = new App();
globalThis.__wk = app;
app.boot();
