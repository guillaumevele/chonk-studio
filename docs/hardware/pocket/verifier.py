"""Contrôle du kit Pocket 01 centré, en mm. Exécuter près des STL extraits."""
from pathlib import Path
import math
from zipfile import ZipFile
from itertools import combinations
from hashlib import sha256
import numpy as np
from manifold3d import Mesh, Manifold as M, CrossSection as CS

folder = Path(__file__).resolve().parent
def check(ok, msg):
    if not ok:
        raise ValueError(msg)

def load(name):
    data = (folder/name).read_bytes()
    if (folder/'pocket.zip').is_file():
        with ZipFile(folder/'pocket.zip') as archive:
            check(data == archive.read(name), name+' différent du ZIP')
    n = int.from_bytes(data[80:84],'little')
    check(len(data) == 84 + 50*n, name+' format STL binaire inattendu')
    triangles = np.ndarray((n,3,3),'<f4',data,96,(50,12,4))
    points,tri = np.unique(triangles.reshape((-1,3)),axis=0,return_inverse=True)
    s = M(Mesh(points,tri.reshape((-1,3)).astype(np.uint32)))
    check(not s.is_empty() and s.volume() > 0 and len(s.decompose()) == 1, name+' maillage incorrect')
    print(name, n, 'triangles', np.round(s.bounding_box(),4), sha256(data).hexdigest()[:12])
    return s

names = "face chassis grille cross button pixel stand guide test-face test-rim".split()
parts = {n: load(n+'.stl') for n in names}
for name, dims in [('face',(184,112,5.1)),('chassis',(184,112,39.9)),('grille',(184,112,3.2))]:
    bb=parts[name].bounding_box()
    check(np.allclose(np.array(bb[3:])-bb[:3],dims, atol=1e-4, rtol=0),name+' dimensions inattendues')
def box(x,y,z,w,h,d):
    return M.cube((w,h,d),True).translate((x,y,z+d/2))
def move(part,x=0,y=0,z=0):
    return parts[part].translate((x,y,z))
shell={'face':parts['face'],'châssis':move('chassis',z=5.1),'grille':move('grille',z=45),
       'croix':move('cross',z=-2),'bas':move('button',z=-2),'haut':move('button',3.2,18.4,-2),
       'pixel':parts['pixel']}
c,s=math.cos(math.radians(16)),math.sin(math.radians(16))
for x in (-56,56):
    shell['pied'+str(x)]=parts['stand'].transform(((0,0,1,x-14),(s,c,0,-22*c-56),(c,-s,0,22*s-.6)))
for x in (-81,81):
    for y in (-40,40):
        shell[f'M3 {x} {y}']=M.cylinder(48.2,1.5,quality=48).translate((x,y,0))

def overlap(a,b):
    return max(0,(a ^ b).volume())
def separate(items):
    n=0
    for (a,A),(b,B) in combinations(items.items(),2):
        v=overlap(A,B)
        check(v<=0.001,f'Interférence {a} / {b} de {v:.5f} mm³')
        n+=1
    print(n, 'paires sans interférence > 0,001 mm³')

# Gabarits simplifiés, hypothèses de placement dans CONTROLE.md.
screen=CS.square((133.4,81.46),True).offset(5,quality=64).extrude(.7).translate((0,0,3.8))
assembly={'verre':screen,'dos-écran':box(0,0,4.5,122.74,72.96,15.2),
          'PCB':box(18.79,0,19.7,85,56,1.6),'refroidisseur':box(8,3,21.3,63.5,42.5,13.7),
          'USB et Ethernet':box(54,0,21.3,18,55,16.5)}
for x in (-68.5,68.5):
    for y in (-18,18):
        for z in (3.2,4.5):
            assembly[f'mousse {x} {y} {z}']=box(x,y,z,3,20,.6)
separate({**shell,**assembly})
for x,y,z,w,h,d in [(72,0,21,48,60,20),(-72,0,21,48,60,20),(0,56,21,90,48,16)]:
    path=box(x,y,z,w,h,d)
    occupied=sum(overlap(a,path) for a in shell.values())
    check(occupied<.001,'Passage obstrué')
    print('Passage',x,y,'volume occupé par coque',round(occupied,5),'mm³')
# Volumes balayés pendant la descente du châssis sur les composants.
# Ces boîtes ont une section constante. Le déplacement relatif se fait vers -Z.
for name in ['dos-écran','PCB','refroidisseur','USB et Ethernet']:
    x,y,z,X,Y,Z = assembly[name].bounding_box()
    sweep = box((x+X)/2,(y+Y)/2,-1,X-x,Y-y,Z+1)
    check(overlap(sweep,shell['châssis'])<.001,'Montage bloqué par '+name)
print('Descente du châssis vérifiée sur quatre gabarits rigides')
for name in ('refroidisseur','USB et Ethernet'):
    gap = shell['grille'].bounding_box()[2]-assembly[name].bounding_box()[5]
    check(gap>0,'Grille en appui sur '+name)
    print(name,'réserve nominale à la grille',round(gap,2),'mm')
# Contrôles négatifs. Chacun doit détecter une interférence matérielle.
for key,fixed,moving in [
    ('verre décentré de 1 mm',shell['face'],screen.translate((1,0,0))),
    ('grille avancée de 1 mm',shell['châssis'],move('grille',z=44)),
    ('pied déplacé de 1 mm',shell['face'],shell['pied56'].translate((0,0,1))),
    ('bouton décalé de 1 mm',shell['face'],shell['bas'].translate((1,0,0))),
    ('refroidisseur relevé de 11 mm',shell['grille'],assembly['refroidisseur'].translate((0,0,11)))
]:
    v=overlap(fixed,moving)
    check(v>.001,'Témoin non détecté '+key)
    print('Témoin détecté',key,round(v,3),'mm³')
print('Géométrie nominale uniquement. Montage réel à vérifier.')
