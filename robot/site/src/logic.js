/**
 * このひな形が求める6つの関数。ゲームの決まりは端末の側（index.html）にあり、サーバーは room.ts で1通を回すだけなので、ここは使っていない。
 */
export const meta = { game: "銀河戦線 ALKALION", minPlayers: 1, maxPlayers: 4 };
export function setup(players) { return { players: [...players] }; }
export function validateAction() { return { ok: false, error: "not used" }; }
export function applyAction(state) { return state; }
export function isGameOver() { return { over: false }; }
export function viewFor() { return null; }
