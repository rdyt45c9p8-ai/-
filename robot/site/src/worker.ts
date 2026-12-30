/** 部屋の入り口。ページの本体（dist/client）は、これより先に配られる。 */
import type { Env } from "./env";
import { Room } from "./room";
import { saveGate } from "./save";

export { Room };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url), room = /^\/ws\/(\d{6})$/.exec(url.pathname)?.[1];
    if (room) {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("expected a websocket upgrade", { status: 426 });
      // ほかのページからは使えない
      let from = ""; try { from = new URL(request.headers.get("Origin") ?? "").host; } catch { /* 送り元なし */ }
      if (from !== url.host) return new Response("forbidden", { status: 403 });
      return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(request);
    }
    if (url.pathname === "/save") return saveGate(request, env.ROOMS);
    if (request.method === "GET" && request.headers.get("Accept")?.includes("text/html")) return env.ASSETS.fetch(new Request(new URL("/", url), request));
    return new Response("not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
