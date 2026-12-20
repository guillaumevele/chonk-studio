"""Chonk microSD case. Millimetres, X across, Y along insertion, Z up."""
from collections import Counter, defaultdict
from itertools import product
from math import isclose
from pathlib import Path
from struct import Struct, pack, unpack

# Edit these nominal dimensions, then run python3 chonk.py.
CARD_W, CARD_L, CARD_H = 11, 15, 1
CARD_GAP = 0.4       # per edge
HEADROOM = 0.4
SLIDE = 0.3          # per side
LIFT = 0.4           # total vertical slide play
BASE, LID = 1.6, 1.6
BORDER, WALL, LIP = 4, 1.6, 1.4
NOTCH = 8
LABEL_W, LABEL_L = 12, 14

PW, PL = CARD_W + 2*CARD_GAP, CARD_L + 2*CARD_GAP
W = PW + 2*(BORDER + WALL)
D = PL + 2*BORDER
SEAT = BASE + CARD_H + HEADROOM
TOP = SEAT + LID + LIFT
X = WALL + SLIDE
OUT = Path(__file__).resolve().parent
FACET = Struct('<12fH')


def parts():
    # Rectangular solids in (xmin, xmax, ymin, ymax, zmin, zmax) order.
    left = WALL + BORDER
    a, b = (W-NOTCH)/2, (W+NOTCH)/2
    tray = [(0,W,0,D,0,BASE),
            (0,W,D-BORDER,D,BASE,SEAT),
            (0,a,0,BORDER,BASE,SEAT), (b,W,0,BORDER,BASE,SEAT),
            (0,W,D,D+WALL,0,TOP+WALL)]
    for mirror in (False, True):
        for x0,x1,y0,y1,z0,z1 in [
                (0,left,BORDER,D-BORDER,BASE,SEAT),
                (0,WALL,0,D,SEAT,TOP),
                (0,WALL+LIP,0,D,TOP,TOP+WALL)]:
            if mirror:
                x0,x1 = W-x1,W-x0
            tray.append((x0,x1,y0,y1,z0,z1))

    # Flat underside. Raised grip stays outside the rail overhangs.
    l,r = (W-LABEL_W)/2,(W+LABEL_W)/2
    f,t = 6,6+LABEL_L
    skin = LID-0.4
    lid = [(X,W-X,0,D,0,skin),
           (X,W-X,0,f,skin,LID), (X,W-X,t,D,skin,LID),
           (X,l,f,t,skin,LID), (r,W-X,f,t,skin,LID),
           (left,W-left,1,4,LID,LID+1.6)]
    return tray,[(a-X,b-X,c,d,e,f) for a,b,c,d,e,f in lid]


def surface(boxes):
    # Split on every box boundary so adjacent faces share identical edges.
    axes = [sorted({round(box[i+j],5) for box in boxes for j in (0,1)})
            for i in (0,2,4)]
    cells = set()
    for box in boxes:
        spans = []
        for axis,lo,hi in zip(axes,box[::2],box[1::2]):
            assert hi > lo, box
            spans.append(range(axis.index(round(lo,5)),axis.index(round(hi,5))))
        cells.update(product(*spans))
    for cell in sorted(cells):
        for i,sign in product(range(3),(-1,1)):
            other = list(cell)
            other[i] += sign
            if tuple(other) in cells:
                continue
            corners = []
            for u,v in ((0,0),(1,0),(1,1),(0,1)):
                idx = list(cell)
                idx[i] += int(sign > 0)
                idx[(i+1)%3] += u
                idx[(i+2)%3] += v
                corners.append(tuple(axis[j] for axis,j in zip(axes,idx)))
            normal = tuple(sign if k == i else 0 for k in range(3))
            if sign < 0:
                corners.reverse()
            for j in (1,2):
                yield normal,corners[0],corners[j],corners[j+1]


def verify(path, expected):
    data = path.read_bytes()
    count, = unpack('<I',data[80:84])
    assert len(data) == 84 + count*FACET.size
    edges = Counter()
    links = defaultdict(dict)
    volume = 0
    for row in FACET.iter_unpack(data[84:]):
        n,a,b,c = (row[i:i+3] for i in (0,3,6,9))
        i = next(k for k in range(3) if n[k])
        j,k = (i+1)%3,(i+2)%3
        area = ((b[j]-a[j])*(c[k]-a[k])-(b[k]-a[k])*(c[j]-a[j]))/2
        assert a[i] == b[i] == c[i] and area*n[i] > 0
        volume += area*a[i]/3
        for p,q,r in ((a,b,c),(b,c,a),(c,a,b)):
            edges[p,q] += 1
            links[p][q] = r
    assert all(v == 1 and edges[q,p] == 1 for (p,q),v in edges.items())
    # One cycle around every vertex and one connected shell.
    for ring in links.values():
        start = cur = next(iter(ring))
        seen = set()
        while cur not in seen:
            seen.add(cur)
            cur = ring[cur]
        assert cur == start and len(seen) == len(ring)
    stack,seen = [next(iter(links))],set()
    while stack:
        p = stack.pop()
        if p not in seen:
            seen.add(p)
            stack.extend(links[p])
    assert len(seen) == len(links) and volume > 0
    bounds = [(min(axis),max(axis)) for axis in zip(*links)]
    assert all(lo == 0 and isclose(hi,size,abs_tol=1e-5)
               for (lo,hi),size in zip(bounds,expected))
    print(path.name,count,'triangles, closed manifold, mm',
          tuple(round(hi,4) for _,hi in bounds),round(volume,2),'mm3')
    return list(FACET.iter_unpack(data[84:]))


def section(rows, axis, point):
    # Axis-aligned faces comprise pairs of triangles forming one rectangle.
    hits = set()
    for row in rows[::2]:
        if not row[axis]:
            continue
        coords = list(zip(row[3:6],row[6:9],row[9:12]))
        if all(i == axis or min(v) < point[i] < max(v) for i,v in enumerate(coords)):
            hits.add(row[3+axis])
    return sorted(hits)


def main():
    if not __debug__:
        raise RuntimeError('Run without -O')
    assert min(CARD_GAP,HEADROOM,SLIDE,LIFT) > 0
    assert HEADROOM+LIFT < CARD_H and 2*SLIDE < LIP < BORDER-SLIDE
    assert 0 < NOTCH < CARD_W and LABEL_W < W-2*(WALL+LIP+SLIDE)
    meshes = []
    for name,boxes,size in zip(('tray','lid'),parts(),
                              ((W,D+WALL,TOP+WALL),(W-2*X,D,LID+1.6))):
        path = OUT / ('chonk_'+name+'.stl')
        facets = list(surface(boxes))
        with path.open('wb') as stream:
            stream.write(pack('<80sI',b'Chonk microSD',len(facets)))
            for n,a,b,c in facets:
                stream.write(FACET.pack(*n,*a,*b,*c,0))
        meshes.append(verify(path,size))
    tray,lid = meshes
    px = section(tray,0,(0,D/2,BASE+0.5))
    py = section(tray,1,(W/2-NOTCH/2-0.2,0,BASE+0.5))
    rail = section(tray,0,(0,D/2,SEAT+0.5))
    lip = section(tray,0,(0,D/2,TOP+0.5))
    z = section(tray,2,(WALL+LIP/2,D/2,0))
    floor = section(tray,2,(W/2,D/2,0))[-1]
    thickness = section(lid,2,(X+0.2,D/2,0))[-1]
    width = section(lid,0,(0,D/2,0.5))[-1]
    free = rail[2]-rail[1]-width
    for name,value,target in [
            ('card X/side',(px[2]-px[1]-CARD_W)/2,CARD_GAP),
            ('card Y/side',(py[2]-py[1]-CARD_L)/2,CARD_GAP),
            ('headroom',z[1]-floor-CARD_H,HEADROOM),
            ('slide/side',free/2,SLIDE),('lift',z[2]-z[1]-thickness,LIFT),
            ('minimum rail overlap',lip[1]-rail[1]-free,LIP-2*SLIDE)]:
        assert value > 0 and isclose(value,target,abs_tol=1e-5), (name,value)
        print(name,round(value,4),'mm')


if __name__ == '__main__':
    main()
