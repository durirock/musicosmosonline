/* Hifas: filamentos finos por los que viaja la luz de cada nota hasta un órgano.
   crearHifas(n, {colores, anchos, brillo}) → {mesh, fijar(i, puntos), lanzar(i, fuerza, alLlegar), actualizar(dt, energia)} */
import * as THREE from 'three/webgpu';
import { Fn, attribute, uniform, uniformArray, int, float, vec4, exp, sin } from 'three/tsl';

export function crearHifas(n, {colores=[], anchos=[], brillo=1, seg=56, velocidad=1.25}={}){
  const V = seg+1, pos = new Float32Array(n*V*2*3), s = new Float32Array(n*V*2), id = new Float32Array(n*V*2), lado = new Float32Array(n*V*2), col = new Float32Array(n*V*2*3), idx = [];
  for(let i=0;i<n;i++){
    const c = new THREE.Color(colores[i] ?? colores[0] ?? 0xdfefff);
    for(let k=0;k<V;k++) for(let l=0;l<2;l++){
      const v=(i*V+k)*2+l; s[v]=k/seg; id[v]=i; lado[v]=l?1:-1; col.set([c.r,c.g,c.b],v*3);
    }
    for(let k=0;k<seg;k++){ const a=(i*V+k)*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); }
  }
  const g = new THREE.BufferGeometry(), aPos = new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',aPos); g.setAttribute('aS',new THREE.BufferAttribute(s,1)); g.setAttribute('aId',new THREE.BufferAttribute(id,1));
  g.setAttribute('aL',new THREE.BufferAttribute(lado,1)); g.setAttribute('aC',new THREE.BufferAttribute(col,3)); g.setIndex(idx);
  const pulsos = Array.from({length:n},()=>new THREE.Vector4(9,9,9,9)), fuerzas = Array.from({length:n},()=>new THREE.Vector4());
  const uP = uniformArray(pulsos,'vec4'), uF = uniformArray(fuerzas,'vec4'), energia = uniform(0), tiempo = uniform(0);
  const m = new THREE.MeshBasicNodeMaterial({transparent:true, depthWrite:false, depthTest:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide});
  m.colorNode = Fn(()=>{
    const sv = attribute('aS','float'), k = int(attribute('aId','float').add(.5)), p = uP.element(k), f = uF.element(k);
    const d = vec4(sv).sub(p), nucleo = exp(d.mul(d).mul(-900)).mul(f), halo = exp(d.mul(d).mul(-60)).mul(f);
    const luz = nucleo.x.add(nucleo.y).add(nucleo.z).add(nucleo.w).mul(3.2).add(halo.x.add(halo.y).add(halo.z).add(halo.w).mul(.55));
    const borde = float(1).sub(attribute('aL','float').abs().mul(.8));
    const reposo = float(.2).add(energia.mul(.5)).mul(sin(sv.mul(23).sub(tiempo.mul(3)).add(attribute('aId','float').mul(1.7))).mul(.25).add(.85));
    return vec4(attribute('aC','vec3').mul(reposo.add(luz)).mul(borde).mul(brillo), 1);
  })();
  const mesh = new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.renderOrder=5;
  const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3()]), p = new THREE.Vector3(), t = new THREE.Vector3();
  const vivos = [];
  return {
    mesh,
    fijar(i, puntos){
      curva.points = puntos;
      const w = anchos[i] ?? anchos[0] ?? .03;
      for(let k=0;k<V;k++){
        const u=k/seg; curva.getPoint(u,p); curva.getTangent(u,t);
        const l=Math.hypot(t.x,t.y)||1, a=w*(1-u*.65), nx=-t.y/l*a, ny=t.x/l*a, v=(i*V+k)*6;
        pos[v]=p.x-nx; pos[v+1]=p.y-ny; pos[v+2]=p.z; pos[v+3]=p.x+nx; pos[v+4]=p.y+ny; pos[v+5]=p.z;
      }
      aPos.needsUpdate=true;
    },
    lanzar(i, fuerza=1, alLlegar){
      const libres=[0,1,2,3].filter(c=>!vivos.some(v=>v.i===i&&v.c===c));
      if(!libres.length){ if(alLlegar) alLlegar(); return; }
      vivos.push({i, c:libres[0], u:0, f:fuerza, alLlegar});
    },
    actualizar(dt, e=0){
      tiempo.value+=dt; energia.value=e;
      for(let j=vivos.length-1;j>=0;j--){
        const v=vivos[j]; v.u+=dt*velocidad*(.8+v.f*.5);
        pulsos[v.i].setComponent(v.c, v.u); fuerzas[v.i].setComponent(v.c, v.f);
        if(v.u>=1){ pulsos[v.i].setComponent(v.c,9); fuerzas[v.i].setComponent(v.c,0); vivos.splice(j,1); if(v.alLlegar) v.alLlegar(); }
      }
    }
  };
}
