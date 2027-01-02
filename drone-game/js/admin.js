'use strict';
/* 管理者: このページの持ち主だけ。持ち主かどうかは Claude のログインが決める(isOwner)。
   1つのファイルで開いたとき、ログインしていないとき、ほかの人が開いたときは、何も出ず、効かない */
{
  const S = AK.save, MAXMONEY = 999999999; let on = false;
  const A = AK.admin = { get on() { return on; }, onchange: null };
  AK.adm = k => on && !!(S.d.adm && S.d.adm[k]);

  /* はじめて使う前の進み具合をとっておく。あとでもどせる */
  const PROG = ['money', 'own', 'cur', 'wing', 'clear', 'best', 'kills', 'earned'];
  const mark = () => { if (S.d.pre) return; const p = { v: 1, at: Date.now() }; for (const k of PROG) p[k] = S.d[k]; S.d.pre = JSON.parse(JSON.stringify(p)); };
  const act = f => (...a) => { if (!on) return false; mark(); f(...a); S.put(); return true; };

  A.set = act((k, v) => { S.d.adm = { ...(S.d.adm || {}), [k]: !!v }; });
  A.money = act(n => { S.d.money = Math.min(MAXMONEY, S.d.money + n); });
  A.give = act(id => { if (!S.d.own[id]) S.d.own[id] = { up: {}, paint: 'base' }; });
  A.all = act(() => { for (const s of AK.LIST) if (!S.d.own[s.id]) S.d.own[s.id] = { up: {}, paint: 'base' }; });
  A.carrier = act(() => { if (!S.d.own.X01) S.d.own.X01 = { up: {}, paint: 'base' }; if (S.d.cur !== 'X01') { S.d.home = S.d.cur; S.d.cur = 'X01'; } });
  A.max = act(() => { for (const id in S.d.own) for (const k of Object.keys(AK.UPG)) S.d.own[id].up[k] = AK.UPMAX; });
  A.before = () => (on && S.d.pre ? S.d.pre : null);
  A.undo = () => on && !!S.d.pre && S.replace(S.d.pre);

  (async () => { try { const u = window.claude && window.claude.use ? await window.claude.use('user') : null; on = !!(u && await u.isOwner()); } catch (e) { on = false; } if (on && A.onchange) A.onchange(); })();
}
