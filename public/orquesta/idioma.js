/* ORQUESTA DEL SURGENTE · idioma
   La app nace en español. Aquí se vuelve inglés sin tocar nada más: cada texto que aparece en pantalla pasa por el
   diccionario (en.js). La visualización no necesita idioma. */
(function (G) {
'use strict';
const X = {}; G.Idioma = X; const D = G.EN_DIC || {}, NOTA = { Do: 'C', Re: 'D', Mi: 'E', Fa: 'F', Sol: 'G', La: 'A', Si: 'B' }, K = 'chamaln-idioma'; let en = false; try { en = (localStorage.getItem(K) || (/^es/i.test(navigator.language || 'es') ? 'es' : 'en')) === 'en'; } catch (e) { } X.en = () => en;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), PAT = Object.keys(D).filter(k => k.includes('{}') && k.replace(/\{\}|[^a-záéíóúñ]/gi, '').length > 2).sort((a, b) => b.length - a.length).map(k => [new RegExp('^' + k.split('{}').map(esc).join('(.*?)') + '$', 's'), D[k]]), MIN = {}; Object.keys(D).forEach(k => { MIN[k.toLowerCase()] = MIN[k.toLowerCase()] || k; });
const cache = new Map(); X.faltan = new Set();
const nota = s => { if (s.length > 28) return null; const m = s.match(/^(Do|Re|Mi|Fa|Sol|La|Si)([♭♯b#]?)(\d?)( .+)?$/); if (!m) return null; if (m[4] && !/^ (mayor|menor|[jd]ó|eól|lid|mixo|frig|\(|\d|♭|♯)/.test(m[4])) return null; const r = m[4] ? tr(m[4].trim(), 1) : ''; if (m[4] && r === m[4].trim() && !/^\(?[\d♭♯]/.test(r)) return null; return NOTA[m[1]] + m[2] + m[3] + (r ? ' ' + r : ''); };
function tr(s, hondo) {
  if (D[s] != null) return D[s]; const n = nota(s); if (n) return n; if (/^[▸‹] /.test(s)) return s.slice(0, 2) + tr(s.slice(2)); { const q = s.match(/^(\d+) de (\d+)$/); if (q) return q[1] + ' of ' + q[2]; } if (!/[a-záéíóúñ]{2}/i.test(s)) return s; const k = MIN[s.toLowerCase()]; if (k) { const t = D[k]; return s[0] === s[0].toLowerCase() ? t[0].toLowerCase() + t.slice(1) : t[0].toUpperCase() + t.slice(1); }
  /* varias frases seguidas: se reconoce la más larga posible y se sigue con el resto */
  if (!hondo || hondo === 1) { const f = s.split(/(?<=[.?!…:»])\s+/); if (f.length > 1) for (let k = f.length - 1; k > 0; k--) { const a = f.slice(0, k).join(' '), t = una(a); if (t) return t + ' ' + tr(f.slice(k).join(' '), hondo); } }
  { const t = una(s); if (t) return t; }
  if (hondo !== 2) { for (const sep of [' · ', ': ', '. ', ', ', ' (', ' y ', ' ']) if (s.includes(sep)) { const p = s.split(sep), q = p.map(x => x ? tr(x, sep === ' ' ? 2 : 1) : x); if (q.some((x, j) => x !== p[j])) { if (sep === ' ' && q.some((x, j) => x === p[j] && /^[a-záéíóúñ]{3,}$/i.test(x) && D[x] == null)) continue; return q.join(sep === ' y ' ? ' and ' : sep); } } }
  if (/[áéíóúñ¿¡]|\b(de|la|el|los|las|una?|con|que|por|para|tu|no)\b/i.test(s)) X.faltan.add(s); return s;
}
const una = s => { if (D[s] != null) return D[s]; for (const [r, t] of PAT) { const m = s.match(r); if (m && !m.slice(1).some(g => /[.?!] /.test(g))) { let i = 1; return t.replace(/\{\}/g, () => { const g = m[i++]; return g ? parte(g) : g; }); } } return null; }, parte = g => { const a = g.match(/^\s*/)[0], z = g.match(/\s*$/)[0], m = g.trim(); return m ? a + tr(m).replace(/^(.{1,90})$/, x => x.replace(/ y /g, ' and ')) + z : g; };
X.T = s => { if (!en || typeof s !== 'string' || s.length < 2) return s; let r = cache.get(s); if (r == null) { const m = s.replace(/\s+/g, ' ').trim(); r = m ? s.match(/^\s*/)[0] + tr(m) + s.match(/\s*$/)[0] : s; if (cache.size > 6000) cache.clear(); cache.set(s, r); } return r; };
if (!G.document) return;
/* ── La pantalla ── */
const doc = G.document, de = new WeakMap(), puesto = new WeakMap(), AT = ['aria-label', 'title', 'placeholder'], NO = /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/;
const texto = n => { const p = n.parentNode; if (!p || NO.test(p.nodeName) || p.closest && p.closest('[translate=no]')) return; const v = n.data; if (puesto.get(n) !== v) de.set(n, v); const o = de.get(n), t = en ? X.T(o) : o; puesto.set(n, t); if (t !== v) n.data = t; };
const attr = e => { if (!e.getAttribute) return; AT.forEach(a => { const v = e.getAttribute(a); if (v == null) return; const k = '_i' + a, q = e[k] || (e[k] = {}); if (q.p !== v) q.o = v; const t = en ? X.T(q.o) : q.o; q.p = t; if (t !== v) e.setAttribute(a, t); }); };
const anda = n => { if (n.nodeType === 3) return texto(n); if (n.nodeType !== 1 || NO.test(n.nodeName)) return; attr(n); const w = doc.createTreeWalker(n, 5, { acceptNode: x => NO.test(x.nodeName) ? 2 : 1 }); let q; while (q = w.nextNode()) q.nodeType === 3 ? texto(q) : attr(q); };
const ob = new MutationObserver(l => { if (!en) return; for (const m of l) { if (m.type === 'characterData') texto(m.target); else if (m.type === 'attributes') attr(m.target); else m.addedNodes.forEach(anda); } });
const nombres = () => { if (G.Motor) G.Motor.INST.forEach(x => { x.nEs = x.nEs || x.n; x.n = en ? X.T(x.nEs) : x.nEs; }); };
X.pon = v => { en = v === 'en'; cache.clear(); try { localStorage.setItem(K, v); } catch (e) { } doc.documentElement.lang = v; nombres(); anda(doc.body); doc.querySelectorAll('[data-idioma]').forEach(b => { b.textContent = en ? 'Español' : 'English'; }); };
/* lo que se dibuja en lienzos también */ const P = G.CanvasRenderingContext2D && G.CanvasRenderingContext2D.prototype; if (P) ['fillText', 'strokeText', 'measureText'].forEach(f => { const o = P[f]; P[f] = function (s, ...a) { return o.call(this, en ? X.T(s) : s, ...a); }; });
const parte1 = () => { ob.observe(doc.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: AT }); doc.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-idioma]'); if (b) X.pon(en ? 'es' : 'en'); }); X.pon(en ? 'en' : 'es'); try { if (!localStorage.getItem(K + '-e')) localStorage.setItem(K + '-e', '1'); } catch (e) { } };
nombres(); if (doc.body && doc.readyState !== 'loading') parte1(); else doc.addEventListener('DOMContentLoaded', parte1);
})(typeof window !== 'undefined' ? window : globalThis);
