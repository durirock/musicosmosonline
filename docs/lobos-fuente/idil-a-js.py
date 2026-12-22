import re, html, json, collections
s=open('bb.html',encoding='utf-8').read()
pages=re.findall(r'<page[^>]*>(.*?)</page>',s,re.S)
lines=[]
for pi,p in enumerate(pages):
    for m in re.finditer(r'<line xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</line>',p,re.S):
        x0,y0,x1,y1=map(float,m.groups()[:4]); words=re.findall(r'<word[^>]*>(.*?)</word>',m.group(5)); t=html.unescape(' '.join(words)).strip()
        if not t: continue
        if y0<88 and t=='IDIL': continue
        if y0>725: continue
        lines.append((pi,x0,x1,t))
xs=collections.Counter(round(l[1]) for l in lines); L=min(k for k,v in xs.items() if v>40); R=max(round(l[2]) for l in lines if l[0]>1)
print('margen',L,R)
pars=[];cur='';dial=False;guion=False
for pi,x0,x1,t in lines:
    if pi==0: continue
    if t=='-' or t=='–': 
        if cur: pars.append(cur)
        cur='— ';dial=True;guion=True;continue
    if x0>150: 
        if cur.strip(): pars.append(cur)
        cur='';dial=False
    elif x0<130 and not cur: dial=False
    if cur.endswith('-') and not cur.endswith(' -'): cur=cur[:-1]+t
    else: cur=(cur+' '+t) if cur and not cur.endswith('— ') else cur+t
    if x1<R-60 and re.search(r'[.?!:»”"…)]$',t): pars.append(cur); cur=''
if cur: pars.append(cur)
pars=[re.sub(r'\s+',' ',p).strip() for p in pars if p.strip()]
# páginas de ~1900 caracteres sin cortar párrafos
pags=[];pg=[];n=0
for p in pars:
    e=html.escape(p)
    if n>1700 and pg: pags.append(pg);pg=[];n=0
    pg.append(['p',e]);n+=len(p)
if pg: pags.append(pg)
pags[0].insert(0,['h','IDIL'])
D={'titulo':'IDIL','autor':'Giorgio M. Tamburini','anio':None,'capitulos':[],'paginas':pags}
open('idil.js','w',encoding='utf-8').write('window.IDIL_DATA='+json.dumps(D,ensure_ascii=False)+';\n')
print(len(pars),'párrafos',len(pags),'páginas'); print(pars[:6]); print(pars[60:64])
