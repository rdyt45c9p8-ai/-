/**
 * 対戦の部屋。6けたの番号ごとに1つできて、届いた1通を部屋のほかの全員へ回す。
 * 中身（機体の位置や合図）は読まない。勝ち負けは、部屋を作った人の端末が決める。
 *
 * つなぐとき： /ws/<番号>?r=h|g&k=<合言葉>&v=<版>&re=1（切れたあとのつなぎ直し）
 * 1通のかたち： '{…}' は対戦の中身。回すときは、頭に送った人の番号（0〜3）を付ける。
 *   部屋を作った人 → サーバー： '!a1' 1番を入れる、'!n1' 満員で断る、'!k1' 1番を外す、'!x' 部屋を閉じる
 *   入った人       → サーバー： '!x' 出る
 *   サーバー → 端末： '!{…}'  h/g 部屋ができた、j 入りたい人、g 出た人、u あなたの番号、w 作った人を待っている、e 入れない理由、x 部屋が終わった
 */
import { DurableObject } from "cloudflare:workers";
import type { Env } from "./env";
import { saveBox } from "./save";

type Seat = { k: string; ok: boolean } | null;
interface State { key: string; v: string; lost: number; seats: Seat[] }
interface Att { i: number; k: string; ok: boolean }

const PING = "__ping", PONG = "__pong";
/** 部屋を作った人が、招待を送りに別のアプリへ移っても、この間は部屋を残す */
const HOLD = 10 * 60 * 1000;
const MAX_LEN = 9000, MAX_SOCKETS = 12, RATE = 60, BURST = 150;
const KEY = /^[a-z0-9]{8,40}$/;

export class Room extends DurableObject<Env> {
  private s: State | null = null;
  private meter = new WeakMap<WebSocket, { n: number; t: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    void ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get<State>("s")) ?? null; });
  }

  private att(ws: WebSocket): Att | null { return ws.deserializeAttachment() as Att | null; }
  private all(): WebSocket[] { return this.ctx.getWebSockets().filter((w) => w.readyState === WebSocket.OPEN && this.att(w)); }
  private of(i: number): WebSocket | undefined { return this.all().find((w) => this.att(w)?.i === i); }
  private tell(ws: WebSocket | undefined, o: unknown): void { try { ws?.send("!" + JSON.stringify(o)); } catch { /* もう切れている */ } }
  private cut(ws: WebSocket, o?: unknown): void { if (o) this.tell(ws, o); ws.serializeAttachment(null); try { ws.close(1000, "bye"); } catch { /* もう切れている */ } }
  private async save(): Promise<void> { if (this.s) await this.ctx.storage.put("s", this.s); }
  private async end(): Promise<void> { for (const w of this.all()) this.cut(w, { x: "left" }); this.s = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }

  override async fetch(request: Request): Promise<Response> {
    // 同じ入れ物を、クラウド保存（名前が save: と lim: で始まるもの）にも使う。外からの /ws/ がここに入ることはない
    if (new URL(request.url).host === "box") return saveBox(request, this.ctx.storage);
    const q = new URL(request.url).searchParams, host = q.get("r") === "h", k = q.get("k") ?? "", v = (q.get("v") ?? "").slice(0, 8), re = q.get("re") === "1";
    if (!KEY.test(k)) return new Response("bad key", { status: 400 });
    const pair = new WebSocketPair(), ws = pair[1], done = () => new Response(null, { status: 101, webSocket: pair[0] });
    const full = this.ctx.getWebSockets().length >= MAX_SOCKETS;
    this.ctx.acceptWebSocket(ws);
    const no = (e: string) => { this.cut(ws, { e }); return done(); };
    if (full) return no("full");

    if (host) {
      const s = this.s, old = this.of(0);
      if (s && s.key !== k && (old || Date.now() - s.lost < HOLD)) return no("taken");
      if (s && s.key !== k) await this.end();
      if (old && s?.key === k) this.cut(old);
      if (!this.s) this.s = { key: k, v, lost: 0, seats: [null, null, null, null, null, null] };
      this.s.lost = 0;
      ws.serializeAttachment({ i: 0, k, ok: true } satisfies Att);
      await this.ctx.storage.deleteAlarm(); await this.save();
      this.tell(ws, { h: 1, s: this.s.seats.flatMap((p, i) => (p?.ok ? [i] : [])) });
      this.s.seats.forEach((p, i) => { if (p && !p.ok) this.tell(ws, { j: i }); });
      return done();
    }

    const s = this.s;
    if (!s) return no(re ? "lost" : "none");
    if (s.v !== v) return no("ver");
    let i = s.seats.findIndex((p) => p?.k === k);
    if (i > 0) { const old = this.of(i); if (old) this.cut(old); }
    else {
      if (re) return no("lost");
      i = [1, 2, 3, 4, 5].find((n) => !s.seats[n]) ?? 0;
      if (!i) return no("full");
      s.seats[i] = { k, ok: false }; await this.save();
    }
    const ok = s.seats[i]?.ok === true;
    ws.serializeAttachment({ i, k, ok } satisfies Att);
    if (ok) this.tell(ws, { u: i });
    else { const h = this.of(0); if (h) this.tell(h, { j: i }); else this.tell(ws, { w: 1 }); }
    return done();
  }

  private allow(ws: WebSocket): boolean {
    const t = Date.now(), m = this.meter.get(ws) ?? { n: BURST, t }; m.n = Math.min(BURST, m.n + ((t - m.t) / 1000) * RATE); m.t = t; this.meter.set(ws, m);
    if (m.n < 1) return false; m.n--; return true;
  }

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const a = this.att(ws), s = this.s; if (!a || !s || typeof raw !== "string" || !this.allow(ws)) return;
    if (raw[0] === "{") {
      if (!a.ok || raw.length > MAX_LEN) return;
      const d = a.i + raw; for (const w of this.all()) if (w !== ws && this.att(w)?.ok) try { w.send(d); } catch { /* 切れる途中 */ }
      return;
    }
    const m = /^!([ankx])([1-5]?)$/.exec(raw); if (!m) return;
    if (m[1] === "x") { if (a.i === 0) await this.end(); else { this.cut(ws); await this.free(a.i, true); } return; }
    const i = Number(m[2]), p = s.seats[i]; if (a.i !== 0 || !i || !p) return; const g = this.of(i);
    if (m[1] === "a") { p.ok = true; await this.save(); if (g) { g.serializeAttachment({ ...(this.att(g) as Att), ok: true }); this.tell(g, { u: i }); } }
    else { if (g) this.cut(g, { e: m[1] === "n" ? "full" : "lost" }); await this.free(i, false); }
  }

  private async free(i: number, note: boolean): Promise<void> { if (!this.s) return; this.s.seats[i] = null; await this.save(); if (note) this.tell(this.of(0), { g: i }); }

  override async webSocketClose(ws: WebSocket): Promise<void> {
    try { ws.close(1000, "bye"); } catch { /* もう閉じている */ }
    const a = this.att(ws), s = this.s; if (!a || !s) return; ws.serializeAttachment(null);
    // つなぎ直した新しい線があれば、古い線が切れただけ
    if (this.of(a.i)) return;
    if (a.i === 0) { s.lost = Date.now(); await this.save(); await this.ctx.storage.setAlarm(s.lost + HOLD); return; }
    // まだ入る前の人は席を空ける。入ったあとの人は、戻ってくるかもしれないので席を残す（外すのは、部屋を作った人の端末）
    if (!s.seats[a.i]?.ok) await this.free(a.i, true);
  }
  override async webSocketError(ws: WebSocket): Promise<void> { await this.webSocketClose(ws); }
  override async alarm(): Promise<void> { if (await this.ctx.storage.get("lim")) { await this.ctx.storage.deleteAll(); return; } if (this.s && !this.of(0)) await this.end(); }
}
