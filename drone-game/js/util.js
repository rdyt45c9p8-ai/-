'use strict';
var AK = window.AK || (window.AK = {});
// 毎回同じ並びになる乱数
AK.rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
AK.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
AK.lerp = (a, b, t) => a + (b - a) * t;
AK.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
AK.rand = (a, b) => a + Math.random() * (b - a);
AK.pick = a => a[Math.floor(Math.random() * a.length)];
AK.yen = n => '¥' + Math.round(n).toLocaleString('ja-JP');
