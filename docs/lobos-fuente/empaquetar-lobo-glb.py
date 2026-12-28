import json, struct, io, sys
from PIL import Image
SRC='/home/claude/modelos/977fb322-gltf-Wolf/gltf/'
g=json.load(open(SRC+'Wolf-Blender-2.82a.gltf')); binb=open(SRC+'Wolf-Blender-2.82a.bin','rb').read()
# quitar el disco "Circle" de la escena
ci=[i for i,n in enumerate(g['nodes']) if n.get('name')=='Circle'][0]
for sc in g['scenes']:
    sc['nodes']=[n for n in sc['nodes'] if n!=ci]
for n in g['nodes']:
    if 'children' in n: n['children']=[c for c in n['children'] if c!=ci]
# el idle dura 41 s: me quedo con los primeros 12 s (y compacto el buffer)
import struct as st
A=g['accessors'];BV=g['bufferViews']
idle=[a for a in g['animations'] if a['name'].startswith('04')][0]
CS={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
CT={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}
for smp in idle['samplers']:
    ai=A[smp['input']]; v=BV[ai['bufferView']]; o=v.get('byteOffset',0)+ai.get('byteOffset',0)
    ts=st.unpack_from('<%df'%ai['count'],binb,o); k=sum(1 for t in ts if t<=12.0)
    ai['count']=k; ai['max']=[ts[k-1]]
    A[smp['output']]['count']=k
newb=bytearray()
for v in BV:
    # bytes que de verdad se usan en este bufferView
    use=0
    for a in A:
        if a.get('bufferView') is None or BV[a['bufferView']] is not v: continue
        use=max(use,a.get('byteOffset',0)+(a['count']*(v.get('byteStride') or CS[a['type']]*CT[a['componentType']])))
    if use==0: use=v['byteLength']
    off=len(newb); newb+=binb[v.get('byteOffset',0):v.get('byteOffset',0)+use]
    while len(newb)%4: newb.append(0)
    v['byteOffset']=off; v['byteLength']=use
binb=bytes(newb)
# imágenes nuevas: cuerpo 2048x1024, pelo (tarjetas) 512, ojos 128
def jpg(path,size,q=84):
    b=io.BytesIO(); Image.open(path).convert('RGB').resize(size,Image.LANCZOS).save(b,'JPEG',quality=q,optimize=True); return b.getvalue(),'image/jpeg'
def png(path,size):
    b=io.BytesIO(); Image.open(path).convert('RGBA').resize(size,Image.LANCZOS).save(b,'PNG'); return b.getvalue(),'image/png'
imgs=[jpg(SRC+'Material__wolf_col_tga_diffuse.jpeg',(2048,1024)), jpg(SRC+'eyes_diffuse.jpeg',(128,128)), png(SRC+'fur__fella3_jpg_001_diffuse.png',(512,512))]
g['images']=[]; g['textures']=[{'source':0},{'source':1},{'source':2}]
# el pelo (tarjetas) con su textura
for m in g['materials']:
    if m['name']=='Wolf_Fur': m['pbrMetallicRoughness']['baseColorTexture']={'index':2}; m['alphaMode']='MASK'; m['alphaCutoff']=.4
# empaquetar en un solo buffer
out=bytearray(binb); 
while len(out)%4: out.append(0)
for i,(data,mime) in enumerate(imgs):
    off=len(out); out+=data
    while len(out)%4: out.append(0)
    g['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(data)}); g['images'].append({'bufferView':len(g['bufferViews'])-1,'mimeType':mime})
g['buffers']=[{'byteLength':len(out)}]
js=json.dumps(g,separators=(',',':')).encode()
while len(js)%4: js+=b' '
glb=struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(out))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(out),0x004E4942)+bytes(out)
open('lobo.glb','wb').write(glb); print(len(glb))
