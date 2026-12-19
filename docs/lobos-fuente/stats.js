const T=require('./terreno.js');
const t0=Date.now(); const m=T.construirMundo(224); const t1=Date.now();
let water=0,land=0,hmin=1e9,hmax=-1e9,steppe=0,forest=0,rock=0,snow=0,lakes=0;
for(let j=0;j<m.W;j++)for(let i=0;i<m.W;i++){const k=j*m.W+i,h=m.H[k];hmin=Math.min(hmin,h);hmax=Math.max(hmax,h);
 const x=-500+i*m.step,z=-500+j*m.step;const M=T.mascaras(x,z);
 if(h<0){water++; if(M.sea<.5)lakes++;} else land++; if(m.dry[k]>.5)steppe++; if(m.dens[k]>.5)forest++; if(m.roca[k]>.5)rock++; if(m.nieve[k]>.5)snow++;}
const n=m.W*m.W;
console.log('ms',t1-t0,'h',hmin.toFixed(1),hmax.toFixed(1),'water%',(100*water/n).toFixed(1),'lakes%',(100*lakes/n).toFixed(1),'steppe%',(100*steppe/n).toFixed(1),'forest%',(100*forest/n).toFixed(1),'rock%',(100*rock/n).toFixed(1),'snow%',(100*snow/n).toFixed(1));
console.log('rios',m.rios.length,m.rios.map(r=>r.pts.length).join(','),'cascadas',m.cascadas.length,'pozas',m.pozas.length);
console.log('inicio h',T.hGrid(m,T.INICIO.x,T.INICIO.z).toFixed(1),'cerro h',T.hGrid(m,T.CERRO.x,T.CERRO.z).toFixed(1));
// ascii map
const C=' .:-=+*#%@'; let out='';
for(let j=0;j<m.W;j+=6){let row='';for(let i=0;i<m.W;i+=3){const k=j*m.W+i,h=m.H[k];
 let ch; if(h<0) ch='~'; else if(m.nieve[k]>.5) ch='^'; else if(m.roca[k]>.5) ch='#'; else if(m.dry[k]>.5) ch=':'; else if(m.dens[k]>.5) ch='T'; else ch='.';
 row+=ch;} out+=row+'\n';}
// mark rivers
console.log(out);
