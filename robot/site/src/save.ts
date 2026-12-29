/**
 * クラウド保存。1つの記録につき、部屋と同じ入れ物（Durable Object）を1つ使う。ログインはない。
 *
 * 記録を開く鍵は「引きつぎコード」（16文字、80ビットの乱数）だけ。サーバーに残すのはコードから作った名前で、コードそのものは残さない。
 * 同じページから使ったときは、コードをクッキーにも入れる。ブラウザの中の記録が消えても、同じブラウザなら自動で戻せる。
 *
 *   GET    /save  記録を読む          → { rev, d, adm, code? }   code は、クッキーで開いたときだけ
 *   POST   /save  新しく作る { d, adm }        → { code, rev }
 *   PUT    /save  上書き { base, d, adm }      → { rev }。ほかの端末が先に書いていたら 409 と、いまの記録
 *   DELETE /save  消す（コードを作り直したときの、古い記録）
 */
export const COOKIE = "arkaion_save";
/** 管理者の印。src/01b-admin.js の ADMIN_OK と同じ文字列（ちがうと make.mjs が止まる） */
const ADMIN_OK = "1e545d4f8bef7b0d975f247c3e067666510b2dd26c46f6a95d1fc84f0f97ddff";
const ABC = "0123456789ABCDEFGHJKMNPQRSTVWXYZ", CODE = /^[0-9A-HJKMNP-TV-Z]{16}$/, MAX = 40000, NEW_PER_DAY = 60, DAY = 86400000;

interface Rec { rev: number; d: string; adm: string; at: number }
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((v) => v.toString(16).padStart(2, "0")).join("");
const sha = async (t: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
const newCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map((v) => ABC[v & 31]).join("");
const json = (o: unknown, status = 200, h: Record<string, string> = {}) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...h } });
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** 入り口（worker.ts から）。だれの記録かを決めて、その入れ物へ渡す */
export async function saveGate(request: Request, rooms: DurableObjectNamespace): Promise<Response> {
  const url = new URL(request.url), origin = request.headers.get("Origin");
  let same = !origin; if (origin) try { same = new URL(origin).host === url.host; } catch { /* 送り元が読めない（保存したファイルなど） */ }
  // ほかの場所で開いたゲームからも、コードを持っていれば使える。クッキーは同じページだけ
  const cors: Record<string, string> = same ? {} : { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "86400" };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (!["GET", "POST", "PUT", "DELETE"].includes(request.method)) return json({ e: "method" }, 405, cors);
  const cookie = same ? new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9A-Z]{16})(?:;|$)`).exec(request.headers.get("Cookie") ?? "")?.[1] : undefined;
  const given = /^Bearer (\S+)$/.exec(request.headers.get("Authorization") ?? "")?.[1], jar = (c: string) => (same ? { "Set-Cookie": `${COOKIE}=${c}; Path=/save; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax` } : {}) as Record<string, string>;
  let body: Record<string, unknown> = {};
  if (request.method === "POST" || request.method === "PUT") {
    if (Number(request.headers.get("Content-Length") ?? 0) > MAX) return json({ e: "big" }, 413, cors);
    const t = await request.text(); if (t.length > MAX) return json({ e: "big" }, 413, cors);
    try { const v: unknown = JSON.parse(t); if (!isObj(v) || !isObj(v.d)) throw 0; body = v; } catch { return json({ e: "bad" }, 400, cors); }
    const a = typeof body.adm === "string" && /^[0-9a-f]{64}$/.test(body.adm) ? body.adm : ""; body.adm = a && (await sha("ok:" + a)) === ADMIN_OK ? a : "";
  }
  const box = async (c: string, method: string) => { const q = await rooms.get(rooms.idFromName("save:" + (await sha("arkaion-save:" + c)))).fetch(new Request(`https://box/save`, { method, ...(method === "GET" || method === "DELETE" ? {} : { body: JSON.stringify(body) }) })); return { status: q.status, o: (await q.json()) as Record<string, unknown> }; };
  if (request.method === "POST") {
    // 1つの回線から作れる数を、1日ごとに限る。数えるのは、読めない形にした番号だけで、1日で消す
    const ip = await sha("arkaion-lim:" + (request.headers.get("CF-Connecting-IP") ?? "")); if ((await rooms.get(rooms.idFromName("lim:" + ip)).fetch("https://box/lim")).status !== 200) return json({ e: "many" }, 429, cors);
    const code = newCode(), r = await box(code, "POST"); return r.status === 200 ? json({ ...r.o, code }, 200, { ...cors, ...jar(code) }) : json(r.o, r.status, cors);
  }
  const code = given ?? cookie; if (!code) return json({ e: "none" }, 404, cors); if (!CODE.test(code)) return json({ e: "code" }, 400, cors);
  const r = await box(code, request.method); if (r.status === 200 && !given) r.o.code = code;
  return json(r.o, r.status, { ...cors, ...(request.method === "DELETE" ? (cookie === code ? { "Set-Cookie": `${COOKIE}=; Path=/save; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } : {}) : r.status === 200 ? jar(code) : {}) });
}

/** 入れ物の中（room.ts から） */
const meter = new WeakMap<DurableObjectStorage, { n: number; t: number }>();
export async function saveBox(request: Request, st: DurableObjectStorage): Promise<Response> {
  if (new URL(request.url).pathname === "/lim") {
    const n = ((await st.get<number>("lim")) ?? 0) + 1; if (n === 1) await st.setAlarm(Date.now() + DAY); if (n > NEW_PER_DAY) return json({}, 429); await st.put("lim", n); return json({});
  }
  const t = Date.now(), m = meter.get(st) ?? { n: 40, t }; m.n = Math.min(40, m.n + (t - m.t) / 1500); m.t = t; meter.set(st, m); if (m.n < 1) return json({ e: "fast" }, 429); m.n--;
  const old = await st.get<Rec>("rec"), show = (r: Rec) => ({ rev: r.rev, adm: r.adm, at: r.at, d: JSON.parse(r.d) as unknown });
  if (request.method === "POST") { if (old) return json({ e: "taken" }, 409); const b = (await request.json()) as { d: unknown; adm: string }; await st.put("rec", { rev: 1, d: JSON.stringify(b.d), adm: b.adm, at: t } satisfies Rec); return json({ rev: 1, at: t }); }
  if (!old) return json({ e: "none" }, 404);
  if (request.method === "DELETE") { await st.deleteAll(); return json({}); }
  if (request.method === "GET") return json(show(old));
  const b = (await request.json()) as { base: unknown; d: unknown; adm: string }; if (b.base !== old.rev) return json(show(old), 409);
  await st.put("rec", { rev: old.rev + 1, d: JSON.stringify(b.d), adm: b.adm, at: t } satisfies Rec); return json({ rev: old.rev + 1, at: t });
}
