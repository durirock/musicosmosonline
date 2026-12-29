import numpy as np,struct,glob
F=sorted(glob.glob('t[0-9][0-9].npz'));Z=[np.load(f) for f in F];h=4+24*len(F);o=h;B=struct.pack('<I',len(F))
for z in Z:B+=struct.pack('<IIffff',o,len(z['A']),*z['ext']);o+=z['A'].nbytes
for z in Z:B+=z['A'].tobytes()
open('../../public/patrones-vivos.bin','wb').write(B);print(len(B))
