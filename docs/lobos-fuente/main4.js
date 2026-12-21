/* ══════════════════════════════════════════════════════════════════════════
   4 · el día y la noche, las piedras que hablan, la bitácora, el sonido,
       la entrada y la salida del bosque, y el latido del mundo
   ══════════════════════════════════════════════════════════════════════════ */
const DIA = 420;                        // segundos de un día completo
const ENV = { night: 0, dusk: 0, moonY: 0, fase: '' };
const PAL = { zenD: C('#3f7fc0'), zenS: C('#4c5480'), zenN: C('#0a2232'), horD: C('#bcd8d0'), horS: C('#e3a070'), horN: C('#1c3a44'),
  solD: C('#fff3e0'), solS: C('#ffae6a'), luna: C('#a8c0e8'), cieloD: C('#a3c6d8'), cieloN: C('#4a6c8c'), tierraD: C('#465a32'), tierraN: C('#24382a') };
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function ambiente(dt) {
  const dtt = dt * (JUNTA.acel || 1); S.dayT = (S.dayT + dtt / DIA) % 1; relojLunar(dtt); UF.uFase.value = FASE.f; const th = S.dayT * 6.2832, thm = th - FASE.f * 6.2832, il = ilum(FASE.f);
  const sun = UF.uSun.value.set(Math.cos(th), Math.sin(th) * .84, -Math.abs(Math.sin(th)) * .45 - .1).normalize();
  const moon = UF.uMoon.value.set(Math.cos(thm), Math.sin(thm) * .84, -Math.abs(Math.sin(thm)) * .45 - .12).normalize();
  const e = sun.y, night = sst(.05, -.14, e), dusk = Math.exp(-(e * e) / (2 * .11 * .11)); ENV.night = night; ENV.dusk = dusk; ENV.moonY = moon.y;
  UF.uNight.value = night; UF.uDusk.value = dusk;
  const zen = UF.uZen.value.copy(PAL.zenD).lerp(PAL.zenS, dusk * (1 - night)).lerp(PAL.zenN, night);
  const hor = UF.uHor.value.copy(PAL.horD).lerp(PAL.horS, dusk * (1 - night * .7)).lerp(PAL.horN, night);
  const lunaManda = night > .5 && moon.y > 0 && il > .08, ld = lunaManda ? moon : sun;
  UF.uLDir.value.copy(ld.y > .02 ? ld : tv.set(ld.x, .02, ld.z).normalize());
  const lc = UF.uLCol.value; if (lunaManda) lc.copy(PAL.luna).multiplyScalar(1.35 * sst(0, .2, moon.y) * (.2 + .8 * il)); else lc.copy(PAL.solD).lerp(PAL.solS, dusk).multiplyScalar(2.3 * sst(-.04, .12, e));
  UF.uSunCol.value.copy(PAL.solD).lerp(PAL.solS, dusk).multiplyScalar(1 - night);
  const amb = UF.uAmb.value.copy(PAL.cieloD).multiplyScalar(.5).lerp(_c1.copy(PAL.cieloN).multiplyScalar(1.35 + .45 * il * sst(-.05, .2, moon.y)), night); if (dusk > .01) amb.lerp(_c2.set(.5, .38, .34), dusk * .3 * (1 - night));
  UF.uFogCol.value.copy(hor).lerp(zen, .2).multiplyScalar(1 - night * .1);
  scene.fog.color.copy(UF.uFogCol.value); scene.fog.density = UF.uFogD.value = QP.fog * (1 + night * .25 + dusk * .15);
  hemi.color.copy(PAL.cieloD).lerp(PAL.cieloN, night); hemi.groundColor.copy(PAL.tierraD).lerp(PAL.tierraN, night); hemi.intensity = lerp(.95, 1.25, night);
  sol.color.copy(lc).multiplyScalar(1 / Math.max(.001, Math.max(lc.r, lc.g, lc.b))); sol.intensity = Math.max(lc.r, lc.g, lc.b) * 1.2;
  sol.position.copy(LOBO.pos).addScaledVector(UF.uLDir.value, 150); sol.target.position.copy(LOBO.pos);
  renderer.toneMappingExposure = lerp(1.02, 1.75, night);
  AURA.value.setRGB(.18, .62, .55).multiplyScalar(night * .28);   // de noche los animales brillan: en el fondo son seres espirituales
  RIM.value.copy(lunaManda ? PAL.luna : PAL.solS).multiplyScalar(lunaManda ? .16 * (.3 + .7 * il) : .08 + dusk * .1);
  UF.uWind.value = .8 + .5 * Math.sin(S.T * .05) + .3 * Math.sin(S.T * .13);
  if (F.ventanas) F.ventanas.color.setRGB(1, .72, .38).multiplyScalar(.55 + night * 1.6);
  if (F.fogon) { F.fogon.visible = night > .25 || dusk > .6; if (F.luzFogon) F.luzFogon.intensity = F.fogon.visible ? (18 + Math.sin(S.T * 13) * 3 + Math.sin(S.T * 7.3) * 2) * Math.max(night, dusk * .5) : 0; F.llamas.forEach((l, i) => l.rotation.y = i * 1.047 + Math.sin(S.T * 2 + i) * .1); }
  let f = e > .14 ? 'dia' : e > -.06 ? (sun.x < 0 ? 'tarde' : 'alba') : 'noche';
  if (f !== ENV.fase) { if (ENV.fase) { if (f === 'tarde') toast(tt('dusk'), 4800); else if (f === 'noche') toast(tt('night', nombreFase(FASE.f), Math.abs(FASE.f - .5) < .07), 5200); else if (f === 'alba') toast(tt('dawn'), 3800); } ENV.fase = f; }
}

/* ====== piedras, cabaña y lo cercano ====== */
let CERCA = null;
function mirarCerca(dt) {
  let best = null, bd = 6.2; const P = LOBO.pos;
  for (const s of F.stones) { const d = Math.hypot(s.x - P.x, s.z - P.z); s.d = d; if (d < bd) { bd = d; best = { tipo: 'piedra', s }; } }
  const c = lugar.cabana; if (c && Math.hypot(c.x - P.x, c.z + 3.6 - P.z) < 8.5) best = { tipo: 'cabana' };
  if (c && Math.hypot(c.x - P.x, c.z - P.z) < 70 && !avisado.cabinNear) avisar('cabinNear', 5200);
  const jc = juntaCerca(P); if (jc) best = jc;
  if ((best && best.s) !== (CERCA && CERCA.s) || (best && best.tipo) !== (CERCA && CERCA.tipo)) { CERCA = best; const n = $('near');
    if (best) { $('nearB').textContent = best.tipo === 'cabana' ? '⌂' : best.tipo === 'damian' ? 'ᛞ' : best.tipo === 'fuego' ? '✶' : glifo(best.s.f); $('nearT').textContent = best.tipo === 'cabana' ? tt('cabin') : best.tipo === 'damian' ? 'Damián' : best.tipo === 'fuego' ? tt('fuego') : tt('read'); n.classList.add('show'); } else n.classList.remove('show'); }
  if (ACT) { ACT = false; if (S.card) cerrarCard(); else if (CERCA) { if (CERCA.tipo === 'cabana') entrarCasa(); else if (CERCA.tipo === 'damian') abrirDamian(); else if (CERCA.tipo === 'fuego') abrirJunta(); else abrirPiedra(CERCA.s.f); } }
  // las runas respiran; se encienden de oro cuando ya las leíste
  const night = ENV.night;
  for (const s of F.stones) { const v = s.d < 150; s.glifo.visible = v; s.halo.visible = v; if (!v) continue; const ok = S.found.has(s.f.id), pul = .6 + .4 * Math.sin(S.T * 1.6 + s.x);
    s.glifo.material.color.set(ok ? 0xffc46a : 0x7fe8c8); s.glifo.material.opacity = (ok ? .75 : .55 + .45 * pul) * (s.d < 9 ? 1.3 : 1);
    s.halo.material.opacity = (night * .32 + .08 + (s.d < 9 ? .2 : 0)) * pul; s.halo.material.color.set(ok ? 0xffc46a : 0x7fe8c8); if (s.d < 120) s.visto = true; }
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function abrirPiedra(f) { S.card = { f }; pintarCard(); $('card').classList.add('open');
  if (!S.found.has(f.id)) { S.found.add(f.id); save(); campanas(); const n = S.found.size; setTimeout(() => toast(n >= FRAG.length ? tt('allFound') : tt('found', n, FRAG.length), 4200), 400); badge(); } else chime(true); }
function abrirCabana() { S.card = { cabana: true }; pintarCard(); $('card').classList.add('open'); if (!S.found.has('cabana')) { S.found.add('cabana'); save(); campanas(); } else chime(true); }
function pintarCard() { const c = S.card; if (!c) return; let h; if (c.junta || c.damian) { $('cardC').innerHTML = cardJunta(c); return; }
  if (c.cabana) h = `<div class="k">${L(CABANA.cap)}</div><h2>${L(CABANA.t)}</h2><blockquote>«${esc(L(CABANA.q))}»</blockquote><h4>${tt('dedic')}</h4><p>${DEDICATORIA[LANG]}</p><p class="firma">${DEDICATORIA.firma}</p>
    <h4>${tt('links')}</h4><div class="links"><a href="${SITIOS.blog.url}" target="_blank" rel="noopener">${esc(L(SITIOS.blog.nombre))} ↗</a><a href="${SITIOS.canal.url}" target="_blank" rel="noopener">${esc(L(SITIOS.canal.nombre))} ↗</a><a href="${SITIOS.idil.url}" target="_blank" rel="noopener">${esc(L(SITIOS.idil.nombre))} ↓</a>${SITIOS.empresa && SITIOS.empresa.url ? `<a href="${SITIOS.empresa.url}" target="_blank" rel="noopener">${esc(L(SITIOS.empresa.nombre) || tt('moonEmpresa'))} ↗</a>` : ''}</div>`;
  else { const f = c.f; h = `<div class="k">${f.k === 'idea' ? tt('idea') : tt('herr')} · ${esc(L(f.cap))}</div><h2>${esc(L(f.t))}</h2><blockquote>«${esc(L(f.q))}»</blockquote><h4>${f.k === 'idea' ? tt('mirar') : tt('practica')}</h4><p>${esc(L(f.k === 'idea' ? f.n : f.p))}</p>`; }
  $('cardC').innerHTML = h; }
function cerrarCard() { S.card = null; $('card').classList.remove('open'); try { speechSynthesis.cancel(); } catch (_) {} }
$('cardX').onclick = cerrarCard; $('card').addEventListener('click', (e) => { if (e.target.id === 'card') cerrarCard(); });
$('cardV').onclick = () => { const c = S.card; if (!c || !window.speechSynthesis) return; speechSynthesis.cancel(); const f = c.f;
  const txt = c.junta ? `${tt('juntaT')}. ${tt('juntaQ')}. ${tt('juntaN')}` : c.damian ? `Damián. ${L(MANADA.find((x) => x.n === 'Damián').q)} ${tt('damianExtra')}` : c.cabana ? `${L(CABANA.t)}. ${L(CABANA.q)}` : `${L(f.t)}. ${L(f.q).replace(/\[…\]/g, '')}. ${L(f.k === 'idea' ? f.n : f.p)}`;
  const u = new SpeechSynthesisUtterance(txt); u.lang = LANG === 'es' ? 'es-CL' : 'en-US'; u.rate = .9; u.pitch = .92; const vs = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(LANG)); if (vs.length) u.voice = vs.find((v) => /cl|es-419|mx|us/i.test(v.lang)) || vs[0]; speechSynthesis.speak(u); duck(true); u.onend = () => duck(false); };
/* bitácora del lobo */
function badge() { const b = $('bBook').querySelector('b'); const n = [...S.found].filter((i) => FRAGI[i]).length; b.textContent = n; b.style.display = n ? '' : 'none'; }
function toggleBita(on) { const B = $('bita'), o = on ?? !B.classList.contains('open'); if (o) pintarBita(); B.classList.toggle('open', o); }
function pintarBita() { const n = [...S.found].filter((i) => FRAGI[i]).length; $('bitaT').textContent = tt('bitaT'); $('bitaC').textContent = tt('bitaC', n, FRAG.length);
  $('bitaL').innerHTML = FRAG.map((f) => { const ok = S.found.has(f.id); return `<div class="bi${ok ? ' on' : ''}" data-id="${f.id}"><i>${glifo(f)}</i><h3>${ok ? esc(L(f.t)) : '· · ·'}</h3><small>${ok ? esc(L(f.cap)) : esc(tt('locked', L(ZONAS[f.z])))}</small></div>`; }).join('')
    + `<div class="bi${S.found.has('junta') ? ' on' : ''}" data-id="junta"><i>✶</i><h3>${S.found.has('junta') ? esc(tt('juntaT')) : '· · ·'}</h3><small>${S.found.has('junta') ? esc(tt('juntaCap')) : esc(tt('juntaLocked'))}</small></div>`
    + `<div class="bi${S.found.has('cabana') ? ' on' : ''}" data-id="cabana"><i>⌂</i><h3>${S.found.has('cabana') ? esc(L(CABANA.t)) : '· · ·'}</h3><small>${S.found.has('cabana') ? esc(L(CABANA.cap)) : esc(tt('locked', L(ZONAS.sur)))}</small></div>`;
  $('bitaF').textContent = tt('foot') + ' ' + tt('credito'); }
$('bitaL').addEventListener('click', (e) => { const r = e.target.closest('.bi.on'); if (!r) return; if (r.dataset.id === 'cabana') abrirCabana(); else if (r.dataset.id === 'junta') abrirJunta(); else abrirPiedra(FRAGI[r.dataset.id]); });
$('bBook').onclick = () => toggleBita(); $('bitaX').onclick = () => toggleBita(false);
$('bHome').onclick = () => salirBosque();
$('bO').onclick = () => { const o = $('opts'); o.classList.toggle('open'); $('bO').setAttribute('aria-pressed', o.classList.contains('open')); };
$('bS').onclick = () => { S.sound = !S.sound; save(); pintarOpts(); if (AC) AU.m.gain.setTargetAtTime(S.sound ? .9 : 0, AC.currentTime, .3); };
$('bM').onclick = () => { S.music = !S.music; save(); pintarOpts(); if (AC) AU.mus.gain.setTargetAtTime(S.music ? .2 : 0, AC.currentTime, .6); };
$('bLang').onclick = () => setLang(LANG === 'es' ? 'en' : 'es');
$('bQ').onclick = () => { const seq = ['a', '0', '1', '2'], cur = Q.auto ? 'a' : String(Q.tier), nx = seq[(seq.indexOf(cur) + 1) % 4]; try { localStorage.setItem('lobos_q', nx); } catch (_) {} Q.auto = nx === 'a'; aplicarCalidad(nx === 'a' ? Q.detected : +nx); pintarOpts(); };
$('bH').onclick = () => { pintarAyuda(); $('help').classList.add('open'); }; $('help').addEventListener('click', (e) => { if (e.target.id === 'help' || e.target.closest('.x')) $('help').classList.remove('open'); });
function pintarOpts() { $('bSync').setAttribute('aria-pressed', FASE.sync); $('bBlues').style.display = BL.oido || LOBO.humano ? '' : 'none'; $('bBlues').setAttribute('aria-pressed', !!BL.canal); $('bS').setAttribute('aria-pressed', S.sound); $('bM').setAttribute('aria-pressed', S.music); $('bLang').textContent = LANG.toUpperCase(); $('bQ').textContent = Q.auto ? 'A' : ['1', '2', '3'][Q.tier]; $('bQ').title = tt('quality') + ' · ' + (Q.auto ? tt('qAuto') : tt('q' + Q.tier)); }
function pintarAyuda() { $('helpC').innerHTML = TX[LANG].helpRows.map(([k, v]) => `<kbd>${esc(k)}</kbd><span>${esc(v)}</span>`).join('') + `<button class="ib x" aria-label="${tt('close')}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`; }
/* calidad en vivo */
let QB = null;     // perfil con que se construyó el bosque
function aplicarCalidad(t) { Q.tier = t; QP = PERFIL[t]; PR = Math.min(devicePixelRatio, QP.pr); renderer.setPixelRatio(LUNA.eco ? Math.min(PR, .6) : PR); bloom.enabled = QP.bloom && !LUNA.eco; resize();
  if (F.pasto) F.pasto.geometry.instanceCount = Math.min(QB.grass, QP.grass); if (F.chunks.length) { const fr = Math.min(1, QP.trees / QB.trees); F.chunks.forEach((m) => { m.count = m.userData.t >= 4 ? Math.round(m.userData.n * Math.min(1, QP.bush / QB.bush)) : Math.round(m.userData.n * fr); }); } }

/* ====== radar y reloj ====== */
const RAD = { c: $('radar'), x: $('radar').getContext('2d'), t: 0 }, CLK = $('clockC').getContext('2d');
function dibujarRadar(dt) { RAD.t += dt; if (RAD.t < 1 / 24) return; RAD.t = 0; const cvs = RAD.c, dpr = Math.min(2, devicePixelRatio), s = cvs.clientWidth * dpr; if (s < 8) return; if (cvs.width !== s) { cvs.width = cvs.height = s; } const x = RAD.x, R = s / 2, K = R / 190;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, s, s); x.save(); x.beginPath(); x.arc(R, R, R - 1, 0, 6.2832); x.clip(); x.fillStyle = '#0a1c14'; x.fillRect(0, 0, s, s);
  x.translate(R, R); x.scale(K, K); x.translate(-LOBO.pos.x, -LOBO.pos.z); x.globalAlpha = .85; x.drawImage(F.mapa, -500, -500, 1000, 1000); x.globalAlpha = 1;
  const pt = (px, pz, r, col, a = 1) => { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.arc(px, pz, r / K, 0, 6.2832); x.fill(); x.globalAlpha = 1; };
  for (const st of F.stones) { if (S.found.has(st.f.id)) pt(st.x, st.z, 3.2 * dpr, '#ffc46a'); else if (st.visto) pt(st.x, st.z, 2.6 * dpr, '#7fe8c8', .55 + .45 * Math.sin(S.T * 3)); }
  const c = lugar.cabana; x.fillStyle = '#ffcf7a'; x.fillRect(c.x - 4 * dpr / K, c.z - 4 * dpr / K, 8 * dpr / K, 8 * dpr / K);
  for (const a of FAUNA.animales) if (a.A.root.visible) pt(a.pos.x, a.pos.z, 1.6 * dpr, '#e8dcc0', .7);
  for (const w of JA.m) if (w.st !== 'lejos') pt(w.pos.x, w.pos.z, 2.2 * dpr, '#cfd8e8');
  VECINOS.pulsos = VECINOS.pulsos.filter((p) => (p.t += 1 / 24) < 5); for (const p of VECINOS.pulsos) { x.strokeStyle = `rgba(180,210,255,${1 - p.t / 5})`; x.lineWidth = 2 * dpr / K; x.beginPath(); x.arc(p.f.x, p.f.z, (6 + p.t * 22) * dpr / K * K / 2.2, 0, 6.2832); x.stroke(); }
  x.restore();
  if (JUNTA.construida && JUNTA.activa && (JUNTA.oido || JUNTA.vista)) { const J = JUNTA.sitio, dx = (J.x - LOBO.pos.x) * K, dz = (J.z - LOBO.pos.z) * K, dd = Math.hypot(dx, dz), pul = .6 + .4 * Math.sin(S.T * 4);
    x.save(); x.translate(R, R); if (dd < R - 10 * dpr) { x.fillStyle = `rgba(255,190,90,${pul})`; x.shadowColor = '#ffb050'; x.shadowBlur = 12 * dpr; x.beginPath(); x.arc(dx, dz, 4.2 * dpr, 0, 6.2832); x.fill(); }
    else { const a = Math.atan2(dz, dx), rr = R - 9 * dpr; x.rotate(a); x.fillStyle = `rgba(255,190,90,${pul})`; x.shadowColor = '#ffb050'; x.shadowBlur = 10 * dpr; x.beginPath(); x.moveTo(rr + 6 * dpr, 0); x.lineTo(rr - 4 * dpr, -5 * dpr); x.lineTo(rr - 4 * dpr, 5 * dpr); x.closePath(); x.fill(); }
    x.restore(); }
  const flecha = (wx, wz, col, r0 = 1) => { const dx = (wx - LOBO.pos.x) * K, dz = (wz - LOBO.pos.z) * K; if (Math.hypot(dx, dz) < R - 12 * dpr) return; const a = Math.atan2(dz, dx), rr = R - 8 * dpr;
    x.save(); x.translate(R, R); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(rr + 5 * dpr * r0, 0); x.lineTo(rr - 4 * dpr * r0, -4 * dpr * r0); x.lineTo(rr - 4 * dpr * r0, 4 * dpr * r0); x.closePath(); x.fill(); x.restore(); };
  F.stones.filter((s) => !S.found.has(s.f.id)).sort((a, b) => Math.hypot(a.x - LOBO.pos.x, a.z - LOBO.pos.z) - Math.hypot(b.x - LOBO.pos.x, b.z - LOBO.pos.z)).slice(0, 3).forEach((s, i) => flecha(s.x, s.z, `rgba(127,232,200,${.95 - i * .25})`, 1 - i * .18));
  flecha(lugar.cabana.x, lugar.cabana.z, 'rgba(255,207,122,.85)', .9);
  x.save(); x.translate(R, R); x.rotate(Math.PI - LOBO.yaw); x.fillStyle = '#f4f8ea'; x.shadowColor = '#bfe8a0'; x.shadowBlur = 10 * dpr; x.beginPath(); x.moveTo(0, -9 * dpr); x.lineTo(6 * dpr, 7 * dpr); x.lineTo(0, 3 * dpr); x.lineTo(-6 * dpr, 7 * dpr); x.closePath(); x.fill(); x.restore();
  x.font = `600 ${10 * dpr}px Jost, sans-serif`; x.textAlign = 'center'; x.fillStyle = 'rgba(235,245,220,.75)'; x.fillText('N', R, 12 * dpr); x.fillStyle = '#ffcf7a'; x.fillText('S', R, s - 5 * dpr);
  // el reloj: el sol o la luna llena en su arco
  const q = CLK.canvas, qs = 30 * dpr; if (q.width !== qs) q.width = q.height = qs; CLK.setTransform(1, 0, 0, 1, 0, 0); CLK.clearRect(0, 0, qs, qs); const h = qs / 2, a = S.dayT * 6.2832;
  CLK.strokeStyle = 'rgba(230,240,215,.35)'; CLK.lineWidth = 1.2 * dpr; CLK.beginPath(); CLK.arc(h, h, h - 3 * dpr, 0, 6.2832); CLK.stroke();
  const ux = h + Math.cos(Math.PI - a) * (h - 5 * dpr) * -1, uy = h - Math.sin(a) * (h - 5 * dpr); CLK.fillStyle = '#ffd58a'; CLK.beginPath(); CLK.arc(h - Math.cos(a) * (h - 6 * dpr), h - Math.sin(a) * (h - 6 * dpr), 3.4 * dpr, 0, 6.2832); CLK.fill();
  { const am = a - FASE.f * 6.2832, mx = h - Math.cos(am) * (h - 6 * dpr), my = h - Math.sin(am) * (h - 6 * dpr), r = 3.6 * dpr, il = ilum(FASE.f);
    CLK.fillStyle = 'rgba(40,50,70,.9)'; CLK.beginPath(); CLK.arc(mx, my, r, 0, 6.2832); CLK.fill(); CLK.save(); CLK.beginPath(); CLK.arc(mx, my, r, 0, 6.2832); CLK.clip();
    CLK.fillStyle = '#dfe9ff'; const cr = FASE.f < .5; CLK.beginPath(); CLK.arc(mx, my, r, -Math.PI / 2, Math.PI / 2, !cr); CLK.ellipse(mx, my, Math.abs(1 - 2 * il) * r, r, 0, Math.PI / 2, -Math.PI / 2, il > .5 ? !cr : cr); CLK.fill(); CLK.restore(); }
  $('clockT').textContent = tt('lunaLabel', nombreFase(FASE.f)); }

/* ====== avisos ====== */
const TQ = { q: [], t: 0, cur: null };
function toast(msg, ms = 4200) { if (!msg) return; if (TQ.cur === msg || TQ.q.some((m) => m.msg === msg)) return; TQ.q.push({ msg, ms }); }
function avisos(dt) { TQ.t -= dt; if (TQ.t > 0) return; const el = $('toast'); if (TQ.cur) { el.classList.remove('show'); TQ.cur = null; TQ.t = .9; return; } const n = TQ.q.shift(); if (!n) return; el.textContent = n.msg; el.classList.add('show'); TQ.cur = n.msg; TQ.t = n.ms / 1000; }

/* ====== sonido: viento, agua, aves, la música de las esferas y los aullidos ====== */
let AC = null; const AU = {};
function impulso(seg) { const n = Math.floor(AC.sampleRate * seg), b = AC.createBuffer(2, n, AC.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); } return b; }
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return; }
  const m = AC.createGain(); m.gain.value = S.sound ? .9 : 0; const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; m.connect(comp).connect(AC.destination);
  const rv = AC.createConvolver(); rv.buffer = impulso(3.6); const rvG = AC.createGain(); rvG.gain.value = .55; rv.connect(rvG).connect(m);
  const mus = AC.createGain(); mus.gain.value = S.music ? .2 : 0; mus.connect(m); const mr = AC.createGain(); mr.gain.value = .7; mus.connect(mr).connect(rv);
  const sfx = AC.createGain(); sfx.gain.value = 1; sfx.connect(m);
  const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), nd = nb.getChannelData(0); let b0 = 0; for (let i = 0; i < nd.length; i++) { const w = Math.random() * 2 - 1; b0 = .985 * b0 + .015 * w; nd[i] = w * .5 + b0 * 4; }
  const loop = (fType, f, q) => { const s = AC.createBufferSource(); s.buffer = nb; s.loop = true; s.playbackRate.value = .7 + Math.random() * .2; const fl = AC.createBiquadFilter(); fl.type = fType; fl.frequency.value = f; fl.Q.value = q; const g = AC.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(m); s.start(); return { g, fl }; };
  const wind = loop('bandpass', 520, .6), water = loop('lowpass', 900, .5);
  Object.assign(AU, { m, rv, mus, sfx, wind, water, duck: 1 });
  musica(); setInterval(vidaSonora, 900);
}
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function pad(notas, t0, dur) { notas.forEach((n, i) => { const g = AC.createGain(), f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700 + i * 120; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.06, t0 + 3.2); g.gain.setValueAtTime(.06, t0 + dur - 3); g.gain.linearRampToValueAtTime(0, t0 + dur + 2.5); f.connect(g).connect(AU.mus);
  [-6, 6].forEach((dt) => { const o = AC.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(n); o.detune.value = dt + (Math.random() - .5) * 4; o.connect(f); o.start(t0); o.stop(t0 + dur + 2.6); }); }); }
function pulso(m, t0, gain = .07, dec = 2.4) { const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), g2 = AC.createGain(); o.type = 'sine'; o2.type = 'sine'; o.frequency.value = hz(m); o2.frequency.value = hz(m) * 2.01; g2.gain.value = .28;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + .012); g.gain.exponentialRampToValueAtTime(.0008, t0 + dec); o.connect(g); o2.connect(g2).connect(g); g.connect(AU.mus); o.start(t0); o2.start(t0); o.stop(t0 + dec + .1); o2.stop(t0 + dec + .1); }
const ACORDES = [[50, 57, 62, 65, 69], [46, 53, 58, 62, 65], [53, 57, 60, 64, 69], [48, 55, 60, 62, 67], [50, 57, 62, 64, 69], [43, 50, 55, 58, 62]], ESCALA = [62, 65, 67, 69, 72, 74, 77, 79, 81];
function musica() { let tc = AC.currentTime + .5, tn = tc + 2, i = 0, nota = 4;
  setInterval(() => { if (!AC || AC.state !== 'running') return; const now = AC.currentTime, lento = 1 + ENV.night * .5;
    while (tc < now + 1) { const dur = 9 * lento; pad(ACORDES[i % ACORDES.length].slice(0, ENV.night > .5 ? 4 : 5), tc, dur); tc += dur; i++; }
    while (tn < now + 1) { nota = clamp(nota + Math.round(rand(-2.4, 2.4)), 0, ESCALA.length - 1); if (Math.random() < .82) pulso(ESCALA[nota] - (ENV.night > .5 ? 12 : 0), tn, .055 + Math.random() * .03, 2.6 + ENV.night * 1.5); if (Math.random() < .2) pulso(ESCALA[clamp(nota + 2, 0, 8)], tn + .18, .035); tn += rand(1.3, 4) * lento; } }, 250); }
function duck(on) { if (!AC) return; AU.duck = on ? .2 : 1; AU.mus.gain.setTargetAtTime((S.music ? .2 : 0) * AU.duck, AC.currentTime, .5); }
function vidaSonora() { if (!AC || S.phase !== 'forest' || !W) return; const t = AC.currentTime, P = LOBO.pos;
  // el viento sube con la altura y la velocidad; el agua, cerca de cascadas y orillas
  const alto = sst(10, 110, hGrid(W, P.x, P.z)); AU.wind.g.gain.setTargetAtTime((.05 + alto * .18 + LOBO.v * .006) * (1 - ENV.night * .3), t, 1); AU.wind.fl.frequency.setTargetAtTime(380 + alto * 500 + Math.sin(S.T * .3) * 120, t, 1.5);
  let dc = 1e9; for (const c of F.cascadas) dc = Math.min(dc, Math.hypot(c.x - P.x, c.z - P.z) / (.6 + c.f)); const orilla = hayAgua(P.x, P.z, 10) ? .05 : 0;
  AU.water.g.gain.setTargetAtTime(Math.min(.42, Math.pow(clamp(1 - dc / 70, 0, 1), 2) * .42 + orilla), t, .8); if (dc < 26 && !avisado.cascade) avisar('cascade');
  // aves de día; de noche, un chuncho
  if (ENV.night < .4 && Math.random() < .55) trino(); else if (ENV.night > .7 && Math.random() < .08) chuncho(); }
function tono(f0, f1, t0, dur, g, tipo = 'sine', pan = 0, dest = AU.sfx) { const o = AC.createOscillator(), gg = AC.createGain(), p = AC.createStereoPanner ? AC.createStereoPanner() : null; o.type = tipo; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  gg.gain.setValueAtTime(0, t0); gg.gain.linearRampToValueAtTime(g, t0 + Math.min(.02, dur * .3)); gg.gain.exponentialRampToValueAtTime(.0005, t0 + dur); o.connect(gg); if (p) { p.pan.value = pan; gg.connect(p).connect(dest); } else gg.connect(dest); o.start(t0); o.stop(t0 + dur + .05); return gg; }
function trino() { const t = AC.currentTime + Math.random() * .6, pan = rand(-.8, .8), k = Math.random(), g = .018 * (.4 + campo(W, W.dens, LOBO.pos.x, LOBO.pos.z));
  if (k < .45) { const n = 3 + Math.floor(rand(0, 4)); for (let i = 0; i < n; i++) tono(rand(3800, 5200), rand(2600, 3400), t + i * .09, .07, g, 'sine', pan); }        // rayadito
  else if (k < .75) { for (let i = 0; i < 5; i++) tono(760 - i * 55, 640 - i * 55, t + i * .16, .13, g * 1.6, 'triangle', pan); }                            // chucao
  else { tono(2400, 3600, t, .22, g * .9, 'sine', pan); tono(3600, 2200, t + .25, .3, g * .9, 'sine', pan); } }                                             // un silbido
function chuncho() { const t = AC.currentTime, pan = rand(-.7, .7); tono(520, 500, t, .4, .03, 'sine', pan); tono(520, 490, t + .55, .5, .03, 'sine', pan); }
function bandurria(pan) { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 3; i++) { const g = tono(900, 760, t + i * .22, .12, .02, 'square', pan); } }
function sonidoSalto() { if (!AC) return; tono(180, 90, AC.currentTime, .18, .05, 'sine'); }
function ruido(t0, dur, f, q, g, pan = 0) { const n = Math.floor(AC.sampleRate * dur), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.5);
  const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), gg = AC.createGain(); s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; gg.gain.value = g; s.connect(fl).connect(gg); if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; gg.connect(p).connect(AU.sfx); } else gg.connect(AU.sfx); s.start(t0); }
function chapoteo(p, k = 1) { if (!AC) return; const t = AC.currentTime; ruido(t, .5 * k, 900, .7, .16 * k); ruido(t + .06, .35, 2400, 1.2, .06 * k); tono(420, 160, t, .25, .03 * k, 'sine'); }
function sonidoSacude() { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 9; i++) ruido(t + i * .07, .09, 1800 + Math.random() * 1600, 1.4, .05, (i % 2 ? .35 : -.35)); }
function lamer() { if (!AC) return; const t = AC.currentTime; ruido(t, .07, 1300, 3, .05); tono(380, 520, t, .06, .012, 'sine'); }
function olfateo() { if (!AC) return; const t = AC.currentTime; for (let i = 0; i < 4; i++) ruido(t + i * .16, .1, 3200, 2.5, .05); }
function chime(up) { if (!AC) initAudio(); if (!AC) return; const t = AC.currentTime + .02; [0, 1].forEach((i) => { const m = up ? [74, 81][i] : [81, 74][i]; pulso(m, t + i * .12, .06, 2.2); }); }
function bellNote(i) { if (!AC) return; pulso(ESCALA[(i % ESCALA.length + ESCALA.length) % ESCALA.length] + 12, AC.currentTime + .01, .045, 1.8); }
function campanas() { if (!AC) return; const t = AC.currentTime + .05; [62, 69, 74, 77, 81].forEach((m, i) => pulso(m + 12, t + i * .16, .06, 3)); }
/* el aullido: fundamental entre 270 y 900 Hz, armónicos paralelos, vibrato propio; cada voz tiene su forma */
function aullido(v, o = {}) { if (!AC || !S.sound) return; const t0 = AC.currentTime + (o.delay || 0) + .02, dur = v.dur || 3.4, f0 = v.f0;
  const out = AC.createGain(); out.gain.value = o.gain ?? .5; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(o.lp || 3600, 3600);
  const pan = AC.createStereoPanner ? AC.createStereoPanner() : null; if (pan) pan.pan.value = o.pan || 0; out.connect(lp); if (pan) lp.connect(pan).connect(AU.sfx); else lp.connect(AU.sfx);
  const wet = AC.createGain(); wet.gain.value = o.wet ?? .6; lp.connect(wet).connect(AU.rv);
  const env = AC.createGain(); env.connect(out); env.gain.setValueAtTime(0, t0); env.gain.linearRampToValueAtTime(.55, t0 + .45); env.gain.linearRampToValueAtTime(.95, t0 + 1.1); env.gain.setValueAtTime(.9, t0 + dur * .7); env.gain.linearRampToValueAtTime(0, t0 + dur);
  const oscs = [['sine', 1, .62], ['sine', 1.004, .14], ['sine', 2, .085], ['sine', 3, .022]].map(([ty, mul, g]) => { const os = AC.createOscillator(), gg = AC.createGain(); os.type = ty; gg.gain.value = g; os.connect(gg).connect(env); os.mul = mul; return os; });
  const br = AC.createBufferSource(), brf = AC.createBiquadFilter(), brg = AC.createGain(); br.buffer = AU.wind && AU.wind.g ? (() => { const b = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })() : null; br.loop = true; brf.type = 'bandpass'; brf.frequency.value = f0 * 1.6; brf.Q.value = 3; brg.gain.value = .012; br.connect(brf).connect(brg).connect(env);
  const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = (v.vib || 5.2) * .9; lg.gain.value = f0 * .005; lfo.connect(lg);
  const der = AC.createOscillator(), dg = AC.createGain(); der.frequency.value = .22 + Math.random() * .2; dg.gain.value = f0 * .018; der.connect(dg).connect(lg); der.start(t0); der.stop(t0 + dur + .1);
  const curva = (f, k) => { f.setValueAtTime(f0 * .7 * k, t0); f.linearRampToValueAtTime(f0 * .93 * k, t0 + .55); f.linearRampToValueAtTime(f0 * k, t0 + 1.0);
    if (v.forma === 'sube') { f.linearRampToValueAtTime(f0 * 1.12 * k, t0 + dur * .6); f.linearRampToValueAtTime(f0 * 1.05 * k, t0 + dur - .6); }
    else if (v.forma === 'quiebre') { f.linearRampToValueAtTime(f0 * 1.02 * k, t0 + dur * .35); f.linearRampToValueAtTime(f0 * 1.3 * k, t0 + dur * .42); f.linearRampToValueAtTime(f0 * 1.22 * k, t0 + dur - .5); }
    else if (v.forma === 'blues') { f.linearRampToValueAtTime(f0 * .943 * k, t0 + dur * .28); f.linearRampToValueAtTime(f0 * 1.19 * k, t0 + dur * .42); f.setValueAtTime(f0 * 1.19 * k, t0 + dur * .6);
      f.linearRampToValueAtTime(f0 * 1.122 * k, t0 + dur * .72); f.linearRampToValueAtTime(f0 * 1.19 * k, t0 + dur * .8); f.linearRampToValueAtTime(f0 * k, t0 + dur - .45); }
    else { f.linearRampToValueAtTime(f0 * 1.015 * k, t0 + dur * .5); f.linearRampToValueAtTime(f0 * .99 * k, t0 + dur - .6); }
    f.exponentialRampToValueAtTime(f0 * .78 * k, t0 + dur); };
  oscs.forEach((os) => { curva(os.frequency, os.mul); const lm = AC.createGain(); lm.gain.value = os.mul; lg.connect(lm).connect(os.frequency); os.start(t0); os.stop(t0 + dur + .1); });
  lfo.start(t0); lfo.stop(t0 + dur + .1); if (br.buffer) { br.start(t0); br.stop(t0 + dur + .1); }
  if (AU.mus) { AU.mus.gain.setTargetAtTime((S.music ? .2 : 0) * .45, t0, .4); setTimeout(() => AU.mus.gain.setTargetAtTime((S.music ? .2 : 0) * AU.duck, AC.currentTime, 1.2), (dur + .5) * 1000); } }

/* ====== entrar y salir del bosque ====== */
QB = QP;
function entrar() { if (S.phase !== 'space' || LUNA.mode) return; initAudio(); chime(true); S.phase = 'dive'; S.diveT = 0; S.diving = false; orbitCamPos(enterFrom); enterLook.set(0, innerWidth < innerHeight ? 2.5 : 1.5, 0); $('intro').classList.add('gone'); if (FOCO.tip) { $('moonTip').classList.remove('show'); FOCO.tip = false; } }
$('goF').onclick = entrar;
function startForest() {
  const primera = !W;
  if (primera) { QB = QP; construirBosque(); crearFauna(); crearJauria(); crearGotas(); crearRastro(); LOBO.A = cuadrupedo('lobo', PELAJES.sigma); scene.add(LOBO.A.root);
    LOBO.pos.set(INICIO.x, 0, INICIO.z); LOBO.yaw = 0; LOBO.y = suelo(INICIO.x, INICIO.z); CAM.yaw = 0; camera.position.set(INICIO.x, LOBO.y + 3, INICIO.z - 7); aplicarCalidad(Q.tier); }
  $('load').classList.remove('show'); S.phase = 'forest'; S.inT = 0; S.exitT = -1; document.body.classList.add('on'); resize(); badge(); pintarOpts();
  if (primera) { TX[LANG].start.forEach((m, i) => toast(m, i === 1 ? 5600 : 4600)); }
}
function salirBosque() { if (S.phase !== 'forest' || S.exitT >= 0) return; S.exitT = 0; if (BL.g) BL.g.gain.setTargetAtTime(0, AC.currentTime, .3); TQ.q.length = 0; TQ.cur = null; TQ.t = 0; $('toast').classList.remove('show'); cerrarCard(); toggleBita(false); $('opts').classList.remove('open'); $('near').classList.remove('show'); CERCA = null; chime(false); }
function bosqueUpdate(dt) { vientoUpdate(dt); humitoUpdate(dt);
  ambiente(dt); moverLobo(dt); jackUpdate(dt); moverCamara(dt); juntaUpdate(dt); aguaUpdate(); cieloUpdate(dt); moverJauria(dt); moverFauna(dt); moverAves(dt); moverGotas(dt); moverRastro(dt); mirarCerca(dt);
  F.cielo.position.copy(camera.position); F.pasto.material.uniforms.uCenter.value.copy(LOBO.pos); F.pasto.material.uniforms.uWolf.value.copy(LOBO.pos); F.aire.material.uniforms.uC.value.copy(camera.position);
  // cuadrantes lejanos se apagan
  for (const m of F.chunks) { const d = Math.hypot(m.userData.cx - camera.position.x, m.userData.cz - camera.position.z); m.visible = d < QP.cull + 180; }
  F.fogatas.forEach((f) => { f.k = Math.max(0, (f.k || 0) - dt * .25); f.spr.material.opacity = f.k * .5; f.core.material.opacity = f.k * .35; f.spr.scale.setScalar(9 + (1 - f.k) * 30); });
  dibujarRadar(dt); avisos(dt); idleT += dt; if (idleT > 7 && !S.card) document.body.classList.add('idle');
  if (S.inT < 1) { S.inT = Math.min(1, S.inT + dt / 2.2); $('fade').style.opacity = 1 - sst(0, 1, S.inT); }
  if (S.exitT >= 0) { S.exitT += dt / .9; $('fade').style.opacity = Math.min(1, S.exitT); if (S.exitT >= 1) { S.exitT = -1; document.body.classList.remove('on'); S.phase = 'rise'; S.riseT = 0; if (AU.wind) { AU.wind.g.gain.setTargetAtTime(0, AC.currentTime, .4); AU.water.g.gain.setTargetAtTime(0, AC.currentTime, .4); } } }
}

/* ====== idioma ====== */
function setLang(l) { LANG = l; try { localStorage.setItem('lobos_lang', l); } catch (_) {} aplicarIdioma(); }
function aplicarIdioma() { document.documentElement.lang = LANG; $$('[data-l]').forEach((e) => { const v = tt(e.dataset.l); e.setAttribute('aria-label', v); e.title = v; }); $$('[data-t]').forEach((e) => { e.textContent = tt(e.dataset.t); });
  $('lES').setAttribute('aria-pressed', LANG === 'es'); $('lEN').setAttribute('aria-pressed', LANG === 'en'); ARCH.forEach((A) => A.built && A.refresh()); if (ARCH_ACTIVO && ARCH_ACTIVO.opened) { $('aT').textContent = tt(ARCH_ACTIVO.cfg.title); $('aS').textContent = tt(ARCH_ACTIVO.cfg.sub); }
  if (S.card) pintarCard(); if ($('bita').classList.contains('open')) pintarBita(); pintarOpts(); if ($('help').classList.contains('open')) pintarAyuda(); }
$('lES').onclick = () => setLang('es'); $('lEN').onclick = () => setLang('en');

/* ====== la puerta hacia Chamalnquimyst (salto hiperespacial por la clara) ====== */
{ const B = $('byChml'), CHML = /(^|\.)chamalnquimyst\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) ? location.origin + '/?en=lobos' : 'https://chamalnquimyst.com/?en=lobos'; B.href = CHML;
  let t = setTimeout(() => B.classList.add('faded'), 5000); const wake = () => { B.classList.remove('faded'); clearTimeout(t); t = setTimeout(() => B.classList.add('faded'), 5000); };
  B.addEventListener('pointerenter', wake); addEventListener('pointerdown', (e) => { const r = B.getBoundingClientRect(); if (e.clientX < r.right + 40 && e.clientY > r.top - 40 && e.clientY < r.bottom + 40) wake(); }, true);
  B.addEventListener('click', (e) => { e.preventDefault(); if (B.classList.contains('faded')) { wake(); return; } try { if (AC) AU.m.gain.setTargetAtTime(0, AC.currentTime, .5); } catch (_) {}
    if (!window.Salto) { location.href = B.href; return; } const k0 = CAMK, p0 = SPD.pit;
    Salto.partir(CHML, { color: '#7FD38A', color2: '#2F8FB8', desde: 'lobos', dur: 1500, preparar: (e) => { CAMK = k0 + 1.6 * e * e; SPD.pit = p0 + (.55 - p0) * e; } }); });
  B.addEventListener('pointerenter', () => window.Salto && Salto.precargar(CHML, { desde: 'lobos' })); }

/* ====== el latido ====== */
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); bloom.resolution.set(w * .5, h * .5); if (cssR) cssR.setSize(w, h); camera.aspect = pCam.aspect = w / h; if (window._CASA && window._CASA.cam) { window._CASA.cam.aspect = w / h; window._CASA.cam.updateProjectionMatrix(); } camera.updateProjectionMatrix(); pCam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
addEventListener('visibilitychange', () => { if (document.hidden) { for (const k in K) K[k] = false; } else if (AC && AC.state !== 'running') AC.resume().catch(() => {}); });
const PERF = { t: 0, n: 0, bajo: 0, alto: 0 };
function rendimiento(dt) { PERF.t += dt; PERF.n++; if (PERF.t < 2.5) return; const fps = PERF.n / PERF.t; PERF.t = 0; PERF.n = 0; PERF.fps = fps; if (!Q.auto || S.phase !== 'forest' || LUNA.eco) return;
  if (fps < 40) { PERF.alto = 0; if (PR > .62) { PR = Math.max(.6, PR - .15); renderer.setPixelRatio(PR); resize(); } else if (F.pasto && F.pasto.geometry.instanceCount > 4000) { F.pasto.geometry.instanceCount = Math.round(F.pasto.geometry.instanceCount * .72); }
    else if (QP.cull > 170) { QP = { ...QP, cull: QP.cull * .85, fog: QP.fog * 1.1 }; } }
  else if (fps > 57) { if (++PERF.alto >= 3) { PERF.alto = 0; if (PR < PRMAX) { PR = Math.min(PRMAX, PR + .1); renderer.setPixelRatio(PR); resize(); } else if (F.pasto && F.pasto.geometry.instanceCount < Math.min(QB.grass, QP.grass)) F.pasto.geometry.instanceCount = Math.min(Math.min(QB.grass, QP.grass), Math.round(F.pasto.geometry.instanceCount * 1.25)); } } }
let last = performance.now(); LUNA.fc = 0;
function latido(now) { requestAnimationFrame(latido); if (document.hidden) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000); last = now; S.T += dt; U.uTime.value = S.T;
  if (S.phase === 'forest') { bosqueUpdate(dt); renderer.render(scene, camera); }
  else if (S.phase === 'casa') { casaUpdate(dt); renderer.render(CASA.scene, CASA.cam); }
  else { spaceUpdate(dt); if (!LUNA.eco || (++LUNA.fc % 8) === 0) { if (bloom.enabled) composer.render(); else renderer.render(pScene, pCam); } const A = ARCH_ACTIVO; if (cssR && A && A.k > .01) cssR.render(A.scene, pCam); }
  rendimiento(dt); }
/* la luna del oficio: cuando SITIOS.empresa tenga dirección, aparece un cuarto satélite */
if (SITIOS.empresa && SITIOS.empresa.url) { const b = document.createElement('button'); b.className = 'ib'; b.id = 'sEmpresa'; b.dataset.l = 'moonEmpresa';
  b.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3.5" y="7.5" width="17" height="11.5" rx="2"/><path d="M9 7.5V5.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3.5 12.5h17"/></svg>'; b.onclick = () => abrir(SITIOS.empresa.url); document.querySelector('.sats').appendChild(b); }
aplicarIdioma(); badge(); requestAnimationFrame(latido);
window.LOBOS = { version: 'planeta-bosque-1', entrar, salir: salirBosque, olfatear: () => { SNIFF = true; }, saltar: () => { JUMP = true; },
  dbg: !/[?&]debug\b/.test(location.search) ? null : { JUNTA, FASE, BL, S, LOBO, CAM, JA, FAUNA, ENV, K, F, RASTRO, TQ, llegaJauria, h: (x, z) => hGrid(W, x, z), dia: (t) => { S.dayT = t; }, ir: (x, z) => { LOBO.pos.set(x, 0, z); LOBO.y = suelo(x, z); LOBO.trail.length = 0; } }, estado: () => ({ fase: S.phase, x: LOBO.pos.x, z: LOBO.pos.z, noche: ENV.night, piedras: [...S.found], jauria: JA.m.filter((w) => w.st !== 'lejos').map((w) => w.n), fps: PERF.fps, calidad: Q.tier }), aullar: () => { HOWL = true; } };
