/* Encuentro vivo — Alsinea se encuentra con otras conciencias, sin palabras.
   Solo viajan: dónde está, a qué ritmo respira, qué tan viva está por dentro, qué órganos tiene abiertos
   y un gesto (tocar un órgano). Sin nombres, sin texto, sin ubicación.
   Canales: otras pestañas del mismo navegador (BroadcastChannel) y, cuando haya servidor, un relay WebSocket.
   Si la página la sirve el propio server.js (por ejemplo http://192.168.1.20:8080/alsinea.html en una red local), se conecta solo a ese servidor.
   Para encender otro servidor: abrir con ?relay=wss://tu-servidor  (se recuerda), o poner RELAY_ENCUENTRO abajo.
   ?relay=off lo apaga. El servidor es server.js (rama ALSINEA); si no responde, Alsinea sigue sola en silencio. */
(function(){
  const RELAY_ENCUENTRO = '';                       // pendiente: cuando exista el servidor, ej. 'wss://musicosmosonline.com'
  const q = new URLSearchParams(location.search).get('relay');
  try{ if(q==='off') localStorage.removeItem('encuentro-relay'); else if(q) localStorage.setItem('encuentro-relay',q); }catch(e){}
  let url = RELAY_ENCUENTRO; try{ url = (q&&q!=='off') ? q : (q==='off' ? '' : (localStorage.getItem('encuentro-relay')||RELAY_ENCUENTRO)); }catch(e){}
  /* sin servidor configurado: si la página la sirve un servidor propio (el PC de la casa, por Wi-Fi), se habla con ese mismo servidor */
  if(!url && q!=='off' && /^https?:$/.test(location.protocol) && !/github\.io$/.test(location.hostname)) url=(location.protocol==='https:'?'wss://':'ws://')+location.host;
  if(!/^wss?:\/\//.test(url||'')) url = '';

  let id; try{ id=sessionStorage.getItem('encuentro-id'); if(!id){ id=Math.random().toString(36).slice(2,10); sessionStorage.setItem('encuentro-id',id); } }catch(e){ id=Math.random().toString(36).slice(2,10); }
  const tono = [...id].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7);          // su color propio, derivado de un id anónimo
  const otros = new Map(), oyentes = [];
  let ws=null, espera=2000, abierto=false, t0=0, canal=null;

  const recibir = m => {
    if(!m||m.type!=='ALSINEA'||m.id===id) return;
    let o = otros.get(m.id); if(!o){ o={id:m.id,tono:(m.h|0)%360,p:[0,0,0],r:.3,a:0,f:0,o:0,visto:0}; otros.set(m.id,o); oyentes.forEach(f=>f({tipo:'llega',otro:o})); }
    o.visto = performance.now();
    if(m.e){ o.p=m.e.p||o.p; o.r=m.e.r??o.r; o.a=m.e.a??o.a; o.f=m.e.f??o.f; o.o=m.e.o|0; o.h=m.h; if(m.h!=null) o.tono=m.h%360; }
    if(m.g==='toca') oyentes.forEach(f=>f({tipo:'toca',otro:o,k:m.k|0}));
    if(m.g==='adios'){ otros.delete(m.id); oyentes.forEach(f=>f({tipo:'se-va',otro:o})); }
  };
  const enviar = o => {
    const s = JSON.stringify(Object.assign({type:'ALSINEA',id,h:tono},o));
    try{ if(canal) canal.postMessage(JSON.parse(s)); }catch(e){}
    try{ if(abierto&&ws&&ws.readyState===1) ws.send(s); }catch(e){}
  };
  try{ canal=new BroadcastChannel('encuentro-vivo'); canal.onmessage=e=>recibir(e.data); }catch(e){}

  function conectar(){
    if(!url||ws||document.hidden) return;
    try{ ws=new WebSocket(url); }catch(e){ ws=null; return; }
    ws.onopen=()=>{ abierto=true; espera=2000; ws.send(JSON.stringify({type:'ALSINEA_HELLO'})); };
    ws.onmessage=e=>{ try{ recibir(JSON.parse(e.data)); }catch(x){} };
    ws.onclose=ws.onerror=()=>{ abierto=false; ws=null; setTimeout(conectar,espera); espera=Math.min(60000,espera*2); };   // reintenta con calma
  }
  document.addEventListener('visibilitychange',()=>{ if(document.hidden){ if(ws){ const w=ws; ws=null; abierto=false; w.onclose=null; w.close(); } } else conectar(); });
  addEventListener('pagehide',()=>enviar({g:'adios'}));
  conectar();

  window.EncuentroVivo = {
    id, tono, otros, servidor:()=>abierto, url:()=>url,
    /* estado propio, a lo más 2 veces por segundo */
    estado(e){ const n=performance.now(); if(n-t0<500) return; t0=n; enviar({e}); },
    toca(k){ enviar({g:'toca',k}); },
    escuchar(f){ oyentes.push(f); },
    /* quita a quien lleva más de 6 s en silencio */
    limpiar(){ const n=performance.now(); otros.forEach((o,k)=>{ if(n-o.visto>6000){ otros.delete(k); oyentes.forEach(f=>f({tipo:'se-va',otro:o})); } }); }
  };
})();
