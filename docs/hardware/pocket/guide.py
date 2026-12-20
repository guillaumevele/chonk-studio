"""Chonk Pocket 01 | Optional dry-fit guide. Run beside pocket.py."""
from pocket import box, dot, BOLTS, CENTRE, HOLE, RISE, GAP, thick, button_trim, button_upper, front, save

# Slide a pair of temporary pins through the original case holes.
# Remove the jig after marking the positions and before gluing.
posts = [(x,y) for x,y in BOLTS if x>0]
assert len(posts)==2
caps = [CENTRE, (CENTRE[0]+3.2, -CENTRE[1])]
guide = box(25,90,4,77.5) - box(8,8,0,91,44)  # notch at upper right
holes = []
for x,y in posts:
    guide -= dot(HOLE,x,y)
for x,y in caps:
    holes.append(dot(14+2*GAP,x,y))
    guide -= holes[-1]
assert (holes[0].offset(.5) ^ holes[1].offset(.5)).is_empty()
fixture = thick(guide,0,1.6)
if __name__ == '__main__':
    mounted = fixture.translate((0,0,-1.6))
    for component in (front,button_trim.translate((0,0,-RISE)),button_upper.translate((0,0,-RISE))):
        assert (component ^ mounted).volume()<1e-5
    for x,y in posts:
        pin=thick(dot(3,x,y),-1.6,6.7)
        assert (pin ^ (mounted+front)).volume()<1e-5
    save('guide',fixture)
