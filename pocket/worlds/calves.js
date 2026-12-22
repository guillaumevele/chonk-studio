// Le museau pointe vers +X, le flanc visible vers +Z.
export function calves({ THREE: T, scene }) {
  const sea = -1.9
  const { sin, cos, PI } = Math
  const tau = PI * 2
  const smooth = (a, b, x) => {
    const u = Math.max(0, Math.min(1, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)
  }
  const group = parent => {
    const node = new T.Group()
    parent.add(node)
    return node
  }
  const ball = new T.SphereGeometry(1, 16, 10)
  const paint = color => new T.MeshStandardMaterial({ color, roughness: 0.57 })
  const ivory = paint(0xffedcd), grooves = paint(0xb19381)
  const ink = paint(0x102336), amber = paint(0xdb9654)
  const blue = paint(0x35768a), deep = paint(0x214561)
  const barnacle = paint(0x8db6bc), rope = paint(0xb14d29)
  const glint = new T.MeshBasicMaterial({ color: 0xfff9e6 })
  const foam = new T.MeshBasicMaterial({ color: 0xb9f6f1 })
  function mesh(parent, geo, mat) {
    const item = new T.Mesh(geo, mat)
    parent.add(item)
    return item
  }
  function oval(parent, mat, x, y, z, a, b, c) {
    const item = mesh(parent, ball, mat)
    item.position.set(x, y, z)
    item.scale.set(a, b, c)
    return item
  }
  function line(parent, mat, r, points) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    return mesh(parent, new T.TubeGeometry(path, 18, r, 5, false), mat)
  }

  // Sections elliptiques du pédoncule à la mâchoire. Les mêmes sections
  // guident les cordages sur les deux flancs.
  const sections = [
    [-2.32, .03, .055, .09], [-1.97, .01, .15, .16],
    [-1.55, .02, .24, .26], [-1.1, .06, .4, .44],
    [-.56, .06, .59, .61], [0, .03, .73, .75],
    [.52, 0, .78, .82], [1, -.02, .72, .79],
    [1.44, -.045, .56, .68], [1.77, -.065, .4, .51],
    [1.97, -.06, .235, .31], [2.05, -.06, .015, .02]
  ]
  function surface([x, y, h, w], angle, pad = 0) {
    return [x, y + (h + pad) * cos(angle), (w + pad) * sin(angle)]
  }
  const vertices = [], indices = [], colors = []
  const sides = 32
  for (const [i, section] of sections.entries()) {
    for (let j = 0; j < sides; j++) {
      const theta = tau * j / sides
      vertices.push(...surface(section, theta))
      const tint = new T.Color(cos(theta) < -.2 ? 0xffedcd :
        cos(theta) < .25 ? 0x508796 : 0x245276)
      colors.push(tint.r, tint.g, tint.b)
      if (!i) continue
      const a = i * sides + j, b = i * sides + (j + 1) % sides
      indices.push(a - sides, b - sides, a, a, b - sides, b)
    }
  }
  const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: .48 })
  function whale(adult) {
    const root = group(scene)
    root.scale.setScalar(adult ? 1.64 : 1)
    if (adult) root.scale.x *= -1
    const body = new T.BufferGeometry()
    const pos = new T.Float32BufferAttribute(vertices, 3)
    body.setAttribute('position', pos)
    body.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    body.setIndex(indices)
    body.computeVertexNormals()
    mesh(root, body, skin)
    // Swept back, thin at the edges: a fin and a pair of flukes, not discs.
    const blade = (draw, depth, x, y) => {
      const p = new T.Shape()
      draw(p)
      return new T.ExtrudeGeometry(p, { depth, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 10 }).translate(x, y, -depth / 2)
    }
    mesh(root, blade(p => {
      p.moveTo(.34, -.1); p.quadraticCurveTo(.12, .1, -.24, .3)
      p.quadraticCurveTo(-.16, .1, -.22, -.1); p.lineTo(.34, -.1)
    }, .05, -.86, .47), deep)
    const tail = group(root), fins = []
    for (const side of [-1, 1]) {
      const fluke = mesh(tail, blade(p => {
        p.moveTo(.2, -.02); p.quadraticCurveTo(.12, .5, -.5, 1.02)
        p.quadraticCurveTo(-.32, .58, -.42, .3); p.quadraticCurveTo(-.4, .1, -.24, -.02); p.lineTo(.2, -.02)
      }, .05, 0, 0), deep)
      fluke.rotation.x = side * PI / 2
      const fin = group(root)
      fin.position.set(.08, -.12, side * .64)
      fin.rotation.y = -side * .81
      oval(fin, blue, 0, 0, side * .82, .25, .115, .95)
      oval(fin, ivory, 0, -.046, side * .88, .236, .09, .93)
      fins.push(fin)
      for (let k = 0; k < 5; k++) {
        const samples = sections.slice(4, 11).map((sec, i) =>
          surface(sec, side * (1.97 + k * .22 - .17 * i / 6), .009))
        line(root, grooves, .011, samples)
      }
      line(root, ink, .022, [[1.03, -.067, side * .79],
        [1.22, -.143, side * .75], [1.49, -.15, side * .66],
        [1.78, -.126, side * .51], [1.98, -.083, side * .31], [2.055, -.065, 0]])
      for (let j = 0; j < 5; j++) {
        const [x, y, z] = surface(sections[6 + j], side * (.66 + j * .06))
        oval(root, barnacle, x, y, z, .055, .041, .048)
      }
    }
    const eye = group(root)
    eye.position.set(.79, .05, .806)
    eye.scale.setScalar(adult ? .72 : 1)
    oval(eye, ink, 0, 0, 0, .171, .182, .065)
    oval(eye, amber, .022, .013, .04, .133, .143, .045)
    oval(eye, ink, .042, .036, .07, .107, .116, .036)
    oval(eye, glint, .086, .091, .105, .042, .042, .013)
    oval(eye, glint, .002, -.012, .104, .017, .017, .01)
    const brow = oval(root, deep, .76, .282, .761, .146, .032, .046)
    const net = group(root)
    if (!adult) {
      for (let i = 3; i <= 6; i++) {
        const ring = Array.from({ length: 25 }, (_, j) =>
          surface(sections[i], tau * j / 24, .044))
        line(net, rope, .031, ring)
      }
      for (const direction of [-1, 1]) {
        for (let j = 0; j < 8; j++) {
          line(net, rope, .019, sections.slice(3, 7).map((sec, i) =>
            surface(sec, j * PI / 4 + direction * i * PI / 8, .05)))
        }
      }
      for (let i = 4; i <= 6; i++) {
        const [x, y, z] = surface(sections[i], .26, .06)
        oval(net, amber, x, y, z, .094, .123, .094)
      }
    }
    const spray = group(scene)
    const drops = Array.from({ length: 14 }, () => mesh(spray, ball, foam))
    function animate(t, x, y, z, pitch, energy, caught, breath) {
      root.position.set(x, y, z)
      root.rotation.z = pitch
      net.visible = caught
      const phase = t * (adult ? 2 : 3.2)
      brow.rotation.z = caught ? .37 : -.12
      eye.scale.y = eye.scale.x * (1 - .93 * Math.pow(Math.max(0, cos(t * 1.72 + (adult ? 2 : 0))), 90))
      fins.forEach((f, i) => { f.rotation.x = (i ? 1 : -1) * (.44 + .34 * sin(phase + i)) })
      const bend = energy * sin(phase)
      for (let i = 0; i < 5 * sides; i++) {
        const u = Math.max(0, (-vertices[i * 3] - .56) / 1.76)
        pos.setY(i, vertices[i * 3 + 1] + bend * u * u)
      }
      pos.needsUpdate = true
      body.computeVertexNormals()
      tail.position.set(-2.27, .03 + bend * .945, 0)
      tail.rotation.z = -bend + .21 * sin(phase - 1)
      tail.rotation.x = .33 + .23 * cos(phase)
      spray.position.set(x, sea + .046, z)
      const size = root.scale.y
      drops.forEach((d, i) => {
        const side = i % 2 ? 1 : -1
        if (i < 6) {
          const u = (t * .67 + i * .317) % 1
          d.visible = Math.abs(y - sea) < size * .72
          d.position.set(side * size * (.81 + u * 1.54), .045 * sin(phase + i), size * (.63 + .16 * i))
          d.scale.set(size * .38, .042, .14).multiplyScalar(sin(PI * u))
        } else {
          const u = breath - (i - 6) * .041
          d.visible = u > 0 && u < 1
          if (!d.visible) return
          d.position.set(size * ((adult ? -.32 : .32) + side * u * (.48 + .08 * (i % 4))),
            y - sea + size * (.65 + (4 + i % 3) * u * (1 - u)), .09 * (i % 3))
          d.scale.set(.05, .15, .05).multiplyScalar(size * sin(PI * u))
          d.rotation.z = -side * u
        }
      })
    }
    return { root, spray, animate }
  }
  const calf = whale(false), mother = whale(true)
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  // Même mouvement après une reprise en plein saut.
  return (s, t, camX) => {
    const freedAt = s.freedAt ?? t
    const still = reduced?.matches
    const clock = still ? .65 : t
    const elapsed = s.freed ? t - freedAt : 0
    const away = s.freed ? (still ? 1 : smooth(0, 2.4, elapsed)) : 0
    const meet = smooth(82, 89, camX)
    const target = camX - 3.8 + meet * .63
    const x = 55.5 + (target - 55.5) * away
    const leap = still ? 0 : Math.max(0, sin(PI * (elapsed - .65) / 2.45)) * away * (1 - meet)
    calf.root.visible = calf.spray.visible = Math.abs(camX - x) < 16
    if (calf.root.visible) {
      calf.animate(clock, x, sea + .11 + .105 * sin(clock * 2) + leap * leap * 2.04,
        -.65 - away * 5.35, .115 + leap * cos(PI * (elapsed - .65) / 2.45) * 1.35,
        .18 + away * .49, !s.freed, still ? -1 : (t % 4.9) * 1.16)
    }
    mother.root.visible = mother.spray.visible = camX > 75
    if (mother.root.visible) {
      const mx = 81 + 1.24 * meet
      mother.animate(clock, mx, sea + .27 + .16 * sin(clock * 1.45), -6.5,
        -.116 - .1 * meet, .53, false, still ? -1 : ((t + 1.3) % 5.4) * .97)
    }
  }
}
