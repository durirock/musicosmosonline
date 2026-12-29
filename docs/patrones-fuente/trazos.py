# De la tinta al trazo: limpia el papel, halla la línea central, y mide por dónde correría la energía.
import sys,glob,struct,heapq,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from skimage.morphology import skeletonize
R=lambda a,b,c,d:[(a,b),(c,b),(c,d),(a,d)]
FUERA={2:[[(0,.945),(.6,.982),(.6,1),(0,1)]],3:[R(.972,0,1,1),R(0,0,.46,1),R(0,.972,1,1)],4:[R(.985,0,1,1),R(0,.962,1,1),R(.35,0,.72,1),R(0,.8,.7,1)],
5:[R(.90,.42,1,1),R(0,0,1,.012),R(0,.85,.04,1),R(.97,0,1,1)],6:[R(0,.965,1,1),R(0,.83,.075,1),R(0,0,.45,.02),R(.17,.88,.27,1)],7:[R(.982,0,1,1),R(0,.972,1,1)],
8:[R(.6,.6,1,1),R(.85,0,1,1)],9:[R(0,0,1,.088),R(0,.982,1,1),R(0,.8,.012,1),R(.985,0,1,1)],10:[R(.6,.85,1,1),R(.9,0,1,1),[(0,.93),(.05,.968),(.6,.95),(.6,1),(0,1)],R(0,.88,.018,1)],
11:[R(.965,0,1,1),R(0,0,.008,1)],12:[R(.93,0,1,1),R(0,.968,1,1),R(0,.8,.02,1)],13:[R(.968,0,1,1),R(0,0,.05,.37),R(0,.972,1,1)],
14:[R(.62,0,1,.04),[(0,.955),(1,.99),(1,1),(0,1)],R(0,0,.02,.4)],15:[[(0,.38),(.03,.5),(.13,.66),(.14,1),(0,1)],R(.76,0,1,1)],
16:[R(0,0,.13,.085),R(.66,0,1,.1),R(0,.972,1,1),R(.8,.9,1,1),R(0,.92,.09,1)],0:[],1:[]}
for k,v in {0:[R(0,0,.012,1)],2:[R(0,0,.3,.026),R(.985,0,1,1)],3:[R(0,0,.72,.022)],8:[R(.7,0,1,.02)],9:[R(.68,.962,1,1)],10:[R(.38,.935,.62,1)],12:[R(.905,0,1,.1),R(.6,.952,1,1)],13:[R(0,.3,.04,.47),R(.38,.955,.72,1)],14:[R(0,0,.62,.028)],16:[R(0,.38,.014,.93)]}.items():FUERA[k]=FUERA[k]+v
FS=sorted(glob.glob('2026*.png'))
V8=[(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]
def rdp(P,e):
    keep=np.zeros(len(P),bool);keep[[0,-1]]=1;st=[(0,len(P)-1)]
    while st:
        a,b=st.pop()
        if b-a<2:continue
        p,q=P[a],P[b];d=q-p;L=np.hypot(*d);S=P[a+1:b]-p
        h=np.abs(S[:,0]*d[1]-S[:,1]*d[0])/L if L>1e-6 else np.hypot(S[:,0],S[:,1])
        i=int(h.argmax())
        if h[i]>e:keep[a+1+i]=1;st+=[(a,a+1+i),(a+1+i,b)]
    return np.where(keep)[0]
def hace(n):
    im=Image.open(FS[n]).convert('L');W,H=im.size;m=Image.new('L',(W,H),0);g=ImageDraw.Draw(m)
    for p in FUERA[n]:g.polygon([(x*W,y*H) for x,y in p],fill=255)
    a=(np.array(im)<135)&(np.array(m)==0)
    a=nd.binary_closing(np.pad(a,4),iterations=1)[4:-4,4:-4]
    l,k=nd.label(nd.binary_dilation(a,iterations=3));l=l*a
    ob=nd.find_objects(l);s=nd.sum(a,l,range(1,k+1))
    ok=np.zeros(k+1,bool)
    for i in range(k):
        if ob[i] is None:continue
        d=max(ob[i][0].stop-ob[i][0].start,ob[i][1].stop-ob[i][1].start);ok[i+1]=s[i]>150 and d>34
    a=ok[l]
    # poros de papel diminutos dentro de la tinta: se cierran
    q,kk=nd.label(~a);sq=nd.sum(~a,q,range(1,kk+1));a|=np.concatenate([[False],sq<10])[q]
    dt=nd.distance_transform_edt(a);sk=skeletonize(a)
    ys,xs=np.where(sk);N=len(ys);id=-np.ones((H+2,W+2),int);id[ys+1,xs+1]=np.arange(N)
    nb=[[] for _ in range(N)]
    for i in range(N):
        y,x=ys[i]+1,xs[i]+1
        for dy,dx in V8:
            j=id[y+dy,x+dx]
            if j<0:continue
            if dy and dx and (id[y+dy,x]>=0 or id[y,x+dx]>=0):continue   # evita triángulos en las esquinas
            nb[i].append(j)
    deg=np.array([len(b) for b in nb]);vis=set();L=[]
    def sigue(i,j):
        c=[i,j];vis.add((i,j));vis.add((j,i))
        while deg[j]==2:
            t=nb[j][0] if nb[j][0]!=c[-2] else nb[j][1]
            if (j,t) in vis:break
            vis.add((j,t));vis.add((t,j));c.append(t);j=t
        return c
    for i in np.where(deg!=2)[0]:
        for j in nb[i]:
            if (i,j) not in vis:L.append(sigue(i,j))
    for i in np.where(deg==2)[0]:
        for j in nb[i]:
            if (i,j) not in vis:L.append(sigue(i,j))
    # poda: puntas cortísimas que inventa el esqueleto
    L=[c for c in L if not(len(c)<9 and (deg[c[0]]==1)!=(deg[c[-1]]==1))]
    P=np.stack([xs,ys],1).astype(float)
    # la energía entra por el nudo donde más trazos se juntan y corre por la tinta; salta el papel si hace falta
    jun=(deg>2).astype(float);jm=np.zeros((H,W));jm[ys,xs]=jun;j=nd.gaussian_filter(jm,28)[ys,xs]
    cx,cy=xs.mean(),ys.mean();root=int((j*np.exp(-((xs-cx)**2+(ys-cy)**2)/(.5*max(W,H))**2)).argmax())
    D=np.full(N,1e18);D[root]=0;h=[(0.,root)]
    lc,kc=nd.label(sk,np.ones((3,3)));comp=lc[ys,xs]
    from scipy.spatial import cKDTree
    hecho=np.zeros(kc+1,bool)
    def corre(h):
        while h:
            d,i=heapq.heappop(h)
            if d>D[i]:continue
            for j in nb[i]:
                e=d+np.hypot(xs[i]-xs[j],ys[i]-ys[j])
                if e<D[j]:D[j]=e;heapq.heappush(h,(e,j))
    corre(h);hecho[comp[root]]=1
    while True:
        falta=np.where(~hecho[comp])[0]
        if not len(falta):break
        si=np.where(hecho[comp])[0];t=cKDTree(P[si]);dd,ii=t.query(P[falta]);lim=max(dd.min()*1.6,14)
        hs=[]
        for c in np.unique(comp[falta[dd<=lim]]):
            z=np.where((comp[falta]==c))[0];b=z[dd[z].argmin()];v=D[si[ii[b]]]+dd[b]*2.2;D[falta[b]]=v;hs.append((v,falta[b]));hecho[c]=1
        heapq.heapify(hs);corre(hs)
    out=[]
    for c in L:
        c=np.array(c);p=P[c].copy()
        if len(c)>6:   # suaviza el escalón del píxel sin mover las puntas
            q=p.copy()
            for _ in range(2):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
            p=q
        k=rdp(p,.95);out.append((p[k],D[c][k],dt[ys[c],xs[c]][k]))
    return W,H,out,D.max(),P[root]
if __name__=='__main__':
    n=int(sys.argv[1]);W,H,L,dm,root=hace(n)
    allp=np.concatenate([p for p,_,_ in L]);lo,hi=allp.min(0),allp.max(0);c=(lo+hi)/2;esc=(hi-lo).max()/2
    L.sort(key=lambda t:-np.hypot(*np.diff(t[0],axis=0).T).sum())   # primero los trazos largos: así se puede dibujar solo una parte de lejos
    nP=sum(len(p) for p,_,_ in L)
    allp=np.concatenate([p for p,_,_ in L]);q=(allp-c)/esc;q[:,1]*=-1;d=np.concatenate([d for _,d,_ in L]);w=np.concatenate([w for _,_,w in L]);fin=np.concatenate([np.r_[np.zeros(len(p)-1),1] for p,_,_ in L])
    A=np.stack([(q[:,0]*.5+.5)*65535,(q[:,1]*.5+.5)*65535,d/dm*65535,np.clip(w/esc*4000,1,255).round()+256*fin],1).round().astype('<u2')
    np.savez(f't{n:02d}.npz',A=A,ext=[(hi-lo)[0]/2/esc,(hi-lo)[1]/2/esc,(root[0]-c[0])/esc,-(root[1]-c[1])/esc]);B=A.tobytes()
    im=Image.new('RGB',(int(W*.5),int(H*.5)),(4,6,18));g=ImageDraw.Draw(im)
    for p,d,_ in L:
        for i in range(len(p)-1):
            t=d[i]/dm;g.line([*(p[i]/2),*(p[i+1]/2)],fill=(int(30+120*t),int(235*(1-t)+40),255),width=1)
    im.thumbnail((420,520));im.save(f'v{n:02d}.png');print(n,'trazos',len(L),'puntos',nP,'KB',len(B)//1024)
