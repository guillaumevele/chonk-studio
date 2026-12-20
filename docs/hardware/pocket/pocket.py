"""Chonk Pocket 01 | mm | X right, Y up, Z into screen. Run with Python 3.13."""
from pathlib import Path
import math
from manifold3d import CrossSection as CS
import trimesh

OUT = Path(__file__).resolve().parent
W, H, R = 184, 112, 16
LCD_W, LCD_H, LCD_R = 143.4, 91.46, 5
SIDE = .6                     # allowance per side
GLASS, PAD = .7, .6           # measure actual glass edge and fitted foam
FACE, RING, COVER = 3.2, 3.2, 3.2
SEAT = FACE + GLASS + PAD*2
BACK = 45                     # inside surface of grille
DEPTH = BACK + COVER
HOLE, GAP, LEAN = 3.5, .25, 16
BOLTS = [(x,y) for x in (-81,81) for y in (-40,40)]

def box(w,h,r=0,x=0,y=0):
    p = CS.square((w-2*r,h-2*r),True)
    return (p.offset(r,quality=64) if r else p).translate((x,y))

def dot(d,x,y):
    return CS.circle(d/2,48).translate((x,y))

def thick(p,z,t):
    return p.extrude(t).translate((0,0,z))

outline = box(W,H,R) - box(9,4,1.9,-66,50.7)
for x,y in BOLTS:
    outline = outline - dot(HOLE,x,y)
# Glue-in decorative keys. Pocket floor is the chassis, never the lens.
# The keyed square peg has a flat across the upper left corner.
cross = CS([[(-78.8,-2.5),(-73.8,-2.5),(-73.8,2.5),(-77.5,2.5),(-78.8,1.2)]])
dots = [dot(6,77.65,-9.2),dot(6,80.85,9.2)]
# Decorative caps print face down. Use the matching centred front.
RISE, BEVEL = 2., .55
CENTRE = (74.15,-9.2)
def bevelled(p):
    # Take the hull of two convex profiles, without beveling the mating face.
    return (thick(p.offset(-BEVEL),0,.01) + thick(p,BEVEL,RISE-BEVEL)).hull()

cross_trim = (bevelled(box(20,6.8,1.1,-75.75)) + bevelled(box(6.8,20,1.1,-75.75))
              + thick(cross,RISE,SEAT))
button_trim = bevelled(dot(14,*CENTRE)) + thick(dots[0],RISE,SEAT)
# Duplicate button, same orientation for the upper hole.
button_upper = button_trim.translate((3.2,18.4,0))
# Stepped mark
mark = box(16,2,0,0,-53) + box(12,2,0,0,-51) + box(6,2,0,0,-49)
face = outline
for key in [cross,*dots,mark]:
    outline_key = key.offset(GAP,quality=32)
    face = face - outline_key
lens = box(LCD_W+2*SIDE,LCD_H+2*SIDE,LCD_R+SIDE)
window = box(122,74,6)
front = thick(face-window,0,FACE) + thick(face-lens,FACE,SEAT-FACE)
# 45-degree front chamfer, face down on the bed
edge = (thick(box(W-3,H-3,R-1.5),0,.01) + thick(box(W,H,R),1.5,SEAT-1.5)).hull()
front = front ^ edge
# Open through both sides and top. Mechanical stops bear on the bezel.
rim = outline-box(132,80,4)
walls = outline - box(151,92,10) - box(210,66) - box(112,60,0,0,58)
body = thick(rim,0,RING) + thick(walls,RING,BACK-SEAT-RING)
grille = outline
for i in range(-11,12):
    for sign in (-1,1):
        height = 37 if abs(i)<10 else 29
        grille = grille - box(4.2,height,2,i*6.6,sign*(height/2+3))
lid = thick(grille,0,COVER)

def foot():
    # Cross section in table coordinates. Rotate the device seat clockwise.
    a = math.radians(LEAN)
    c,s = math.cos(a),math.sin(a)
    def pt(u,v):
        return (u*c+v*s,22-u*s+v*c)
    d = DEPTH + 1.2
    contour = [(-26,0),(104,0),(104,6),(78,6),pt(d+6,32),
               pt(d,32),pt(d,0),pt(0,0),pt(0,14),pt(-6,14),pt(-6,-9),(-26,6)]
    return CS([contour]).extrude(28)

def save(name,solid):
    m = solid.to_mesh()
    mesh = trimesh.Trimesh(m.vert_properties[:,:3],m.tri_verts)
    path = OUT / (name+'.stl')
    mesh.export(path)
    check = trimesh.load_mesh(path)
    assert check.is_volume and check.is_watertight and check.body_count==1, name
    assert check.nondegenerate_faces(height=1e-6).all(), name
    print(name,len(check.faces),check.extents.round(3),round(check.volume/1000,2),'cm3')

if __name__ == '__main__':
    assert SEAT+RING < BACK
    assert (lens ^ (cross+dots[0]+dots[1]+mark).offset(GAP)).is_empty()
    assert (walls-rim).is_empty()
    for x,y in BOLTS:
        assert (dot(9,x,y)-dot(HOLE,x,y)-walls).area() < 1e-5
    stack = [front,body.translate((0,0,SEAT)),lid.translate((0,0,BACK)),
             thick(box(LCD_W,LCD_H,LCD_R),FACE+PAD,GLASS),
             thick(box(128,74),FACE+PAD+GLASS,15.9-GLASS)]
    # Nominal cable corridors. These probes are not models of real plugs.
    for sign in (-1,1):
        stack.append(thick(box(48,60,0,sign*72),21,20))
    stack.append(thick(box(90,48,0,0,56),21,16))
    a = math.radians(LEAN)
    c,s = math.cos(a),math.sin(a)
    for x in (-56,56):
        stack.append(foot().transform(((0,0,1,x-14),(s,c,0,-22*c-56),
                                       (c,-s,0,22*s-.6))))
    # Check trim in installed coordinates, including screw head clearance.
    for key in (cross_trim,button_trim,button_upper):
        posed = key.translate((0,0,-RISE))
        for x,y in BOLTS:
            assert (posed ^ thick(dot(9,x,y),-RISE,SEAT+RISE)).is_empty()
        stack.append(posed)
    for i,part in enumerate(stack):
        for j,other in enumerate(stack[:i]):
            assert (part ^ other).volume() < 1e-5, (i,j)
    print('No overlap between',len(stack),'nominal volumes, including both feet')
    for name,p in [('face',front),('chassis',body),('grille',lid),('stand',foot()),
                   ('cross',cross_trim),('button',button_trim),
                   ('pixel',thick(mark,0,SEAT))]:
        save(name,p)
    # Right upper corner, matched pair for a short M3 dry fit
    crop = thick(box(39,30,0,74,42),-1,70)
    save('test-face',front ^ crop)
    save('test-rim',thick(rim,0,RING) ^ crop)
