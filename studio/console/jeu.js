(() => {
  var r1 = { nom: "Chonk", accessoire: "medaille", capacite: "bond", palette: ["#1F1F1F", "#FA500F", "#FFAF01", "#FFF3C4"] };
  function s1(o) {
    return { ...o.depart, vy: 0, sol: true, dir: 1, pris: 0, temps: 5, tampon: 0, marche: false, fin: false };
  }
  var $ = (o, e) => o.c !== "~" || e.pris !== 0, U1 = (o, e) => e >= o.a - 6 && e <= o.b + 6;
  function A1(o, e, c, i) {
    if (e.fin) return;
    e.effet = "", e.marche = !!c, c && (e.dir = c), i && (e.tampon = 6), e.tampon > 0 && e.temps > 0 && (e.vy = o.p.capacite === "essor" ? -6.95 : -6.15, e.sol = false, e.temps = e.tampon = 0, e.effet = "saut"), e.tampon > 0 && e.tampon--, e.temps > 0 && e.temps--, e.x = Math.max(10, Math.min(o.largeur - 10, e.x + c * 2));
    let p = e.y;
    if (e.vy = Math.min(8, e.vy + 0.29), e.y += e.vy, e.sol = false, e.vy >= 0) {
      for (let l of o.sols) if (!(!$(l, e) || !U1(l, e.x) || p > l.y || e.y < l.y)) {
        e.y = l.y, l.c === "B" ? (e.vy = -8.55, e.effet = "bol", e.temps = e.tampon = 0) : (e.vy = 0, e.sol = true, e.temps = 5);
        break;
      }
    }
    if (e.y > 272) {
      Object.assign(e, s1(o), { pris: e.pris, effet: "retour" });
      return;
    }
    let m = o.p.capacite === "aimant" ? 32 : 18;
    for (let l of o.objets) !(e.pris & l.bit) && Math.abs(l.x - e.x) <= m && Math.abs(l.y - e.y) <= m && (e.pris |= l.bit, e.effet = "note");
    e.pris === o.tout && Math.abs(e.x - o.radio.x) < 17 && Math.abs(e.y - o.radio.y) < 16 && (e.fin = true, e.effet = "fin");
  }
  var H, D = true, VOL = 7;
  function a1() {
    !D || !window.AudioContext || (H ??= new AudioContext(), H.state === "suspended" && H.resume());
  }
  var j1 = { saut: [330, 495], bol: [247, 370, 740], note: [523, 784, 1047], retour: [330, 196], fin: [392, 523, 659, 784, 659, 1047], clic: [440], chant: [523, 659, 784, 659, 523, 392, 523, 784, 1047] };
  function c1(o) {
    if (!D || !H || !j1[o]) return;
    let e = o === "chant" || o === "fin" ? 0.145 : 0.065;
    j1[o].forEach((c, i) => {
      let p = H.createOscillator(), m = H.createGain(), l = H.currentTime + i * e;
      p.type = i % 2 ? "square" : "triangle", p.frequency.value = c, m.gain.setValueAtTime(1e-4, l), m.gain.linearRampToValueAtTime(Math.max(1e-4, (i % 2 ? 0.025 : 0.08) * VOL / 7), l + 6e-3), m.gain.exponentialRampToValueAtTime(1e-4, l + e * 1.65), p.connect(m), m.connect(H.destination), p.start(l), p.stop(l + e * 1.7);
    });
  }
  function x1() {
    D = !D, D ? (a1(), c1("clic")) : H?.suspend();
  }
  var Q = { tuiles: [[12, 0, 12, 0, 15, 0, 15, 0, 48, 15, 48, 15, 240, 12, 240, 12], [12, 0, 12, 0, 60, 0, 60, 0, 15, 240, 3, 252, 3, 204, 3, 204], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 192, 0, 192, 0], [192, 63, 192, 63, 63, 0, 63, 0, 48, 15, 48, 15, 56, 7, 60, 3], [0, 63, 0, 63, 255, 0, 255, 0, 3, 252, 3, 252, 7, 248, 15, 240], [240, 0, 48, 0, 48, 0, 48, 0, 48, 0, 48, 0, 48, 0, 48, 0], [255, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [240, 0, 240, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [12, 0, 12, 0, 15, 0, 15, 0, 48, 15, 48, 15, 240, 15, 240, 12], [12, 0, 12, 0, 60, 0, 60, 0, 15, 240, 3, 252, 3, 252, 3, 204], [192, 63, 192, 62, 63, 0, 63, 0, 48, 15, 48, 15, 56, 7, 60, 3], [0, 63, 0, 31, 255, 0, 255, 0, 3, 252, 3, 252, 7, 248, 15, 240], [0, 0, 96, 0, 64, 0, 65, 0, 98, 1, 54, 1, 60, 3, 67, 60], [128, 0, 208, 0, 240, 0, 8, 240, 20, 240, 22, 240, 0, 252, 252, 0], [64, 63, 64, 63, 96, 31, 57, 6, 24, 0, 24, 0, 28, 0, 0, 0], [112, 128, 16, 224, 16, 224, 240, 0, 96, 0, 96, 0, 112, 0, 0, 0], [64, 63, 64, 63, 96, 31, 57, 6, 48, 0, 96, 0, 112, 0, 0, 0], [112, 128, 16, 224, 16, 224, 240, 0, 48, 0, 24, 0, 28, 0, 0, 0], [64, 63, 64, 63, 96, 31, 57, 6, 224, 0, 192, 0, 0, 0, 0, 0], [112, 128, 16, 224, 16, 224, 240, 0, 60, 0, 12, 0, 0, 0, 0, 0], [0, 48, 0, 48, 0, 60, 0, 60, 63, 0, 63, 0, 51, 0, 51, 0], [0, 48, 0, 48, 0, 240, 0, 240, 240, 0, 240, 0, 48, 0, 48, 0], [252, 0, 252, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 24, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [32, 32, 32, 32, 248, 248, 32, 32, 32, 32, 0, 0, 0, 0, 0, 0], [0, 0, 127, 127, 95, 63, 63, 0, 63, 4, 31, 7, 15, 0, 0, 0], [0, 0, 254, 254, 250, 252, 252, 0, 252, 64, 248, 128, 240, 0, 0, 0], [60, 0, 126, 60, 231, 126, 195, 126, 195, 126, 195, 126, 126, 24, 60, 0], [0, 0, 0, 0, 0, 0, 127, 0, 255, 0, 255, 127, 238, 110, 228, 100], [0, 0, 0, 0, 0, 0, 255, 0, 255, 0, 245, 213, 251, 219, 251, 219], [0, 0, 0, 0, 0, 0, 128, 0, 128, 0, 128, 0, 128, 0, 128, 0], [224, 96, 234, 106, 196, 68, 255, 127, 255, 0, 0, 0, 0, 0, 0, 0], [255, 192, 228, 219, 100, 91, 255, 192, 255, 0, 0, 0, 0, 0, 0, 0], [128, 0, 128, 0, 128, 0, 128, 0, 128, 0, 0, 0, 0, 0, 0, 0], [1, 2, 1, 50, 17, 46, 4, 24, 8, 112, 112, 130, 112, 130, 8, 112], [0, 128, 0, 152, 16, 232, 64, 48, 32, 28, 28, 130, 28, 130, 32, 28], [4, 24, 17, 46, 1, 50, 1, 2, 1, 0, 65, 48, 69, 56, 35, 28], [64, 48, 16, 232, 0, 152, 0, 128, 0, 0, 16, 32, 0, 120, 16, 224], [15, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [128, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 15, 16, 31, 16, 31, 32, 63, 32, 63, 64, 127, 64, 127, 127, 0], [0, 128, 64, 128, 64, 128, 32, 192, 32, 192, 16, 224, 16, 224, 240, 0], [0, 0, 2, 4, 7, 8, 15, 18, 15, 21, 15, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 128, 0, 128, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 7, 0, 7, 7, 7, 0, 7, 7, 15, 0], [0, 0, 0, 0, 0, 0, 128, 0, 0, 128, 128, 0, 0, 128, 224, 0], [48, 15, 88, 63, 84, 59, 150, 121, 135, 120, 133, 122, 78, 49, 96, 31], [24, 224, 4, 248, 68, 184, 194, 60, 194, 60, 70, 184, 236, 16, 28, 224], [56, 7, 15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [56, 192, 224, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 127, 0, 255, 127, 223, 63, 127, 128, 127, 132, 63, 70, 63, 71], [0, 0, 252, 0, 254, 252, 246, 248, 252, 0, 252, 64, 248, 192, 248, 192], [31, 37, 31, 46, 15, 16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [240, 64, 240, 224, 224, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 56, 56, 124, 32, 124, 4, 120, 24, 32, 0, 0, 0, 0], [0, 0, 32, 112, 64, 112, 16, 96, 0, 0, 0, 0, 0, 0, 0, 0]], masques: [[12, 12, 15, 15, 63, 63, 255, 255], [12, 12, 60, 60, 255, 255, 255, 255], [0, 0, 0, 0, 0, 0, 192, 192], [255, 255, 63, 63, 63, 63, 63, 63], [255, 255, 255, 255, 255, 255, 255, 255], [240, 48, 48, 48, 48, 48, 48, 48], [255, 255, 0, 0, 0, 0, 0, 0], [240, 240, 0, 0, 0, 0, 0, 0], [12, 12, 15, 15, 63, 63, 255, 255], [12, 12, 60, 60, 255, 255, 255, 255], [255, 255, 63, 63, 63, 63, 63, 63], [255, 255, 255, 255, 255, 255, 255, 255], [0, 96, 64, 65, 99, 55, 63, 127], [128, 208, 240, 248, 252, 254, 254, 252], [127, 127, 127, 63, 24, 24, 28, 0], [240, 240, 240, 240, 96, 96, 112, 0], [127, 127, 127, 63, 48, 96, 112, 0], [240, 240, 240, 240, 48, 24, 28, 0], [127, 127, 127, 63, 224, 192, 0, 0], [240, 240, 240, 240, 60, 12, 0, 0], [48, 48, 60, 60, 63, 63, 51, 51], [48, 48, 240, 240, 240, 240, 48, 48], [252, 252, 0, 0, 0, 0, 0, 0], [60, 60, 36, 36, 236, 236, 0, 0], [32, 32, 248, 32, 32, 0, 0, 0], [255, 255, 255, 127, 127, 63, 31, 15], [255, 255, 255, 254, 254, 252, 248, 240], [60, 126, 255, 255, 255, 255, 126, 60], [32, 16, 8, 127, 255, 255, 255, 255], [0, 0, 0, 255, 255, 255, 255, 255], [0, 0, 0, 128, 192, 192, 192, 192], [255, 255, 255, 255, 255, 127, 96, 0], [255, 255, 255, 255, 255, 255, 1, 0], [192, 192, 192, 192, 192, 128, 128, 0], [3, 51, 63, 31, 127, 255, 255, 127], [128, 152, 248, 240, 252, 254, 254, 252], [31, 63, 51, 3, 1, 113, 125, 63], [240, 248, 152, 128, 0, 48, 120, 240], [15, 1, 1, 0, 0, 0, 0, 0], [128, 0, 0, 0, 0, 0, 0, 0], [15, 31, 31, 63, 63, 127, 127, 255], [128, 192, 192, 224, 224, 240, 240, 248], [2, 7, 15, 31, 31, 15, 31, 0], [0, 0, 128, 192, 192, 128, 192, 0], [1, 1, 3, 7, 7, 7, 7, 15], [0, 0, 128, 192, 192, 192, 192, 224], [63, 127, 127, 255, 255, 255, 127, 127], [248, 252, 252, 254, 254, 254, 252, 252], [63, 15, 0, 0, 0, 0, 0, 0], [248, 224, 0, 0, 0, 0, 0, 0], [0, 127, 255, 255, 255, 255, 127, 127], [0, 252, 254, 254, 254, 254, 252, 252], [63, 63, 31, 15, 0, 0, 0, 0], [248, 248, 240, 224, 0, 0, 0, 0], [56, 124, 254, 254, 254, 124, 56, 0], [112, 248, 248, 248, 112, 0, 0, 0]], sprites: { assis: { w: 20, h: 18, ids: [0, 1, 2, 3, 4, 5, 6, 6, 7] }, clin: { w: 20, h: 18, ids: [8, 9, 2, 3, 4, 5, 6, 6, 7] }, chant: { w: 20, h: 18, ids: [0, 1, 2, 10, 11, 5, 6, 6, 7] }, marche: { w: 16, h: 15, ids: [12, 13, 14, 15] }, pas: { w: 16, h: 15, ids: [12, 13, 16, 17] }, saut: { w: 16, h: 14, ids: [12, 13, 18, 19] }, m: { w: 14, h: 10, ids: [20, 21, 22, 22] }, note: { w: 6, h: 6, ids: [23] }, etoile: { w: 5, h: 5, ids: [24] }, bol: { w: 16, h: 8, ids: [25, 26] }, bouton: { w: 8, h: 8, ids: [27] }, radio: { w: 18, h: 15, ids: [28, 29, 30, 31, 32, 33] }, fleur: { w: 15, h: 19, ids: [34, 35, 36, 37, 38, 39] }, lampe: { w: 13, h: 15, ids: [40, 41, 42, 43] }, ampoule: { w: 15, h: 18, ids: [44, 45, 46, 47, 48, 49] }, bol_lait: { w: 15, h: 12, ids: [50, 51, 52, 53] }, medaille: { w: 7, h: 7, ids: [54] }, medaille_profil: { w: 5, h: 5, ids: [55] } } };
  var E1 = { A: "0e11111f111111", B: "1e11111e11111e", C: "0f10101010100f", D: "1e11111111111e", E: "1f10101e10101f", F: "1f10101e101010", G: "0f10101711110f", H: "1111111f111111", I: "0e04040404040e", J: "0702020212120c", K: "11121418141211", L: "1010101010101f", M: "111b1515111111", N: "11191915131311", O: "0e11111111110e", P: "1e11111e101010", Q: "0e11111115120d", R: "1e11111e141211", S: "0f10100e01011e", T: "1f040404040404", U: "1111111111110e", V: "11111111110a04", W: "1111111515150a", X: "11110a040a1111", Y: "11110a04040404", Z: "1f01020408101f", 0: "0e11131519110e", 1: "040c040404040e", 2: "0e11010204081f", 3: "1e01010e01011e", 4: "02060a121f0202", 5: "1f10101e01011e", 6: "0e10101e11110e", 7: "1f010204080808", 8: "0e11110e11110e", 9: "0e11110f01010e", ".": "00000000000606", ",": "00000000000604", "!": "04040404040004", "?": "0e110102040004", "-": "0000000e000000", "/": "01010204081010", ":": "00040400040400", "'": "04040800000000", "\xAB": "0000050a140a05", "\xBB": "0000140a050a14", "+": "0004041f040400", "\u2026": "00000000000015", " ": "00000000000000" }, f1 = {};
  function I1(o) {
    if (f1[o]) return f1[o];
    let [e, c] = o.normalize("NFD"), i = (E1[e] || E1["?"]).match(/../g).map((m) => parseInt(m, 16)), p = [];
    return i.forEach((m, l) => {
      for (let j = 0; j < 5; j++) m & 16 >> j && p.push([j, l]);
    }), c === "\u0301" && p.push([2, -1], [3, -2]), c === "\u0300" && p.push([2, -1], [1, -2]), c === "\u0302" && p.push([1, -1], [2, -2], [3, -1]), c === "\u0308" && p.push([1, -1], [3, -1]), c === "\u0327" && p.push([2, 7], [1, 8]), f1[o] = p;
  }
  function y1(o, e, c, i, p, m = 1, l = true, j = 0) {
    let y = e.toUpperCase().replaceAll("\u2019", "'");
    l && (c -= Math.floor(((y.length * 6 - 1) * m + j) / 2)), o.fillStyle = p;
    for (let E of y) {
      for (let [R, U] of I1(E)) o.fillRect(c + R * m, i + U * m, m + j, m);
      c += m * 6;
    }
  }
  var l1 = {};
  for (let [o, { w: e, h: c, ids: i }] of Object.entries(Q.sprites)) {
    let p = [];
    for (let m = 0; m < c; m++) for (let l = 0; l < e; l++) {
      let j = i[(m >> 3) * Math.ceil(e / 8) + (l >> 3)], y = 128 >> l % 8, E = m % 8;
      Q.masques[j][E] & y && p.push([l, m, (Q.tuiles[j][2 * E] & y ? 1 : 0) + (Q.tuiles[j][2 * E + 1] & y ? 2 : 0)]);
    }
    l1[o] = { w: e, h: c, liste: p };
  }
  var P1 = { V: "55552", O: "75557", X: "55255", T: "72222", R: "65765", A: "25755", L: "44447", S: "74717", M: "57755" };
  function k(o, e = r1) {
    let c = e.palette;
    o.imageSmoothingEnabled = false;
    function i(a, t, s, n, r) {
      o.fillStyle = c[r], o.fillRect(a, t, s, n);
    }
    function p(a, t, s, n, r = 1, u = true, f = 0) {
      y1(o, a, t, s, c[n], r, u, f);
    }
    function m(a, t, s, n, r) {
      i(a + 1, t, s - 2, n, r), i(a, t + 1, s, n - 2, r);
    }
    function l(a, t, s, n = 1, r = 1, u = false) {
      let { w: f, h: d, liste: b } = l1[a], v = t - Math.floor(f * n / 2), S = s - d * n;
      if (u) for (let [w, L] of b) {
        let N = v + (r === 1 ? w : f - 1 - w) * n, C = S + L * n;
        i(N - 1, C, n + 2, n, 0), i(N, C - 1, n, n + 2, 0);
      }
      for (let [w, L, N] of b) i(v + (r === 1 ? w : f - 1 - w) * n, S + L * n, n, n, N);
    }
    function j(a, t, s, n = {}, r = 1) {
      let u = n.marche || n.sol === false, f = n.sol === false ? "saut" : n.marche ? s % 12 < 6 ? "pas" : "marche" : n.chante ? "chant" : s % 204 > 194 ? "clin" : "assis", d = n.dir || 1;
      if (l(f, a, t, r, d, true), !u && s % 86 < 39 && i(a + (d === 1 ? 8 : -10) * r, t - 11 * r, 2 * r, 2 * r, 1), e.accessoire === "medaille") {
        let b = a + d * (u ? 2 : -1) * r, v = u ? t - (l1[f].h - 13) * r : t - r;
        if (l(u ? "medaille_profil" : "medaille", b, v, r), !u && (n.chante || s % 108 < 10)) {
          let S = b + (s % 32 < 16 ? -1 : 1) * r;
          i(S - r, v - 5 * r, 3 * r, r, 3), i(S, v - 6 * r, r, 3 * r, 3);
        }
      }
      if (e.accessoire === "noeud") {
        let b = a + d * (u ? 3 : -4) * r, v = t - 13 * r;
        i(b - 3, v - 1, 7, 3, 0), i(b - 2, v, 5, 1, 3), i(b, v, 1, 1, 1);
      }
      if (e.accessoire === "echarpe") {
        let b = a - d * 7 * r;
        i(b - 4 * r, t - 8 * r, 8 * r, 4 * r, 0), i(b - 3 * r, t - 7 * r, 6 * r, 2 * r, 3), i(b - 3 * r, t - 6 * r, 2 * r, 5 * r, 0);
      }
    }
    function y(a, t = 0) {
      i(0, 0, 160, 144, 3);
      let s = a === "soir";
      for (let n = 0; n < 15; n++) for (let r = -1; r < 10; r++) {
        let u = 18 * r - t % 18 + n % 2 * 9, f = 10 * n - 3;
        i(u, f, 17, 9, s ? 1 : 2), s ? i(u + 1, f, 16, 8, 2) : i(u + 1, f, 16, 8, 3);
        let d = (r + 1) * 31 + n * 19;
        if (d % 4 === 0) for (let b = 1; b < 6; b += 2) for (let v = 1; v < 7; v += 2) i(u + 1 + b, f + v, 1, 1, s ? 3 : 2);
        d % 3 === 0 && (i(u + 12, f + 4, 2, 1, s ? 1 : 2), i(u + 11, f + 5, 1, 1, s ? 1 : 2));
      }
    }
    function E(a, t, s, n, r) {
      let u = r === "soir";
      m(a - 3, t - 3, s + 6, n + 7, 1), i(a - 1, t - 1, s + 2, n + 2, 3), i(a, t, s, n, u ? 0 : 2);
      for (let f = 0; f < 6; f++) i(a + 4 + f * 7, t + 3 + f * 19 % 12, 1, 1, 3);
      m(a + 7, t + 5, 9, 9, 3), u && m(a + 10, t + 4, 7, 8, 0), u || (i(a + 16, t + 11, 17, 2, 3), i(a + 20, t + 9, 9, 2, 3), i(a + 1, t + 18, 11, 2, 3));
      for (let f = 0; f < s; f++) {
        let d = 5 + Math.round(Math.sin(f / 6) * 3);
        i(a + f, t + n - d - 3, 1, d + 3, u ? 1 : 3), i(a + f, t + n - d, 1, d, 1), f % 2 === 0 && i(a + f, t + n - d, 1, 1, 2);
      }
      i(a + Math.floor(s / 2), t, 2, n, 3), i(a, t + 15, s, 2, 3), i(a - 5, t + n + 1, s + 10, 1, 3), i(a - 5, t + n + 2, s + 10, 2, 1), i(a - 5, t - 4, s + 10, 2, 1);
      for (let f = 0; f < n; f++) {
        let d = 4 + Math.round(3 * Math.cos(f / n * 4));
        i(a - 3, t + f, d + 2, 1, 1), i(a - 2, t + f, 1, 1, 2);
      }
    }
    function R(a, t) {
      i(a, 0, 1, t - 12, 0), l("ampoule", a, t);
    }
    function U(a, t, s) {
      i(a, t, s, 144 - t, 1), i(a, t, s, 1, 0), i(a, t + 1, s, 3, 3), i(a, t + 4, s, 3, 2);
      for (let n = 0; n < s; n += 4) i(a + n, t + 3, 1, 1, 2), i(a + n + 2, t + 4, 1, 1, 3);
      i(a, t + 9, s, 1, 2);
    }
    function X(a, t, s) {
      i(a, t, s, 6, 0), i(a + 1, t + 1, s - 2, 2, 2), i(a + 1, t + 1, s - 2, 1, 3), i(a + 1, t + 3, s - 2, 2, 1);
      for (let n = 3; n < s - 2; n += 6) i(a + n, t + 3, 2, 1, 2);
      for (let n of [3, s - 6]) i(a + n, t + 6, 3, 2, 0), i(a + n + 1, t + 6, 1, 1, 1);
    }
    function q(a, t, s, n) {
      let r = a === "V" ? "V" : "SMALL", u = r.length * 4 + 5;
      t = Math.max(0, Math.min(160 - u - 1, t - Math.floor(u / 2))), s -= 12 + Math.round(Math.sin(n / 16 + t)), i(t + 1, s + 1, u, 10, 1), i(t, s, u, 10, 0), i(t + 1, s + 1, u - 2, 1, 2);
      for (let f = 0; f < r.length; f++) for (let d = 0; d < 5; d++) for (let b = 0; b < 3; b++) P1[r[f]][d] & 4 >> b && i(t + 3 + f * 4 + b, s + 3 + d, 1, 1, 3);
      n % 90 < 65 && (i(t + u - 2, s - 4, 1, 5, 1), i(t + u - 4, s - 2, 5, 1, 1), i(t + u - 2, s - 2, 1, 1, 3));
    }
    function _(a, t, s, n = 0) {
      let r = Math.max(0, Math.min(a.largeur / 2 - 160, Math.round(t.x / 2) - 72 + n)), u = (h) => Math.round(h / 2) - r, f = (h) => Math.round(h / 2) + 14, d = a.decor, b = Math.floor(r / 3);
      y(d, b), d === "matin" ? (E(11 - b, 31, 37, 33, d), R(65 - b, 35), l("lampe", 102 - b, 118), l("fleur", 143 - b, 118)) : d === "midi" ? (E(83 - b, 32, 63, 38, d), R(17 - b, 40), R(32 - b, 32), l("fleur", 83 - b, 118), l("fleur", 99 - b, 118)) : (E(35 - b, 24, 80, 54, d), R(138 - b, 40), a.grille[13][18] === "#" && l("lampe", 148 - b, 118));
      for (let h of a.sols) {
        let O = u(h.a), g = f(h.y), M = (h.b - h.a) / 2;
        if (h.c === "#" && U(O, g, M), h.c === "=" && X(O, g, M), h.c === "B") for (let A = 0; A < M; A += 16) l("bol", O + A + 8, g + 8), i(O + A + 7, g - 4, 2, 3, 1), i(O + A + 6, g - 3, 4, 1, 1);
        if (h.c === "~") if ($(h, t)) {
          i(O, g, M, 5, 0), i(O + 1, g + 1, M - 2, 1, 3);
          for (let A = 2; A < M; A += 4) i(O + A, g + 3, 2, 1, 2);
        } else for (let A = 0; A < M; A += 4) i(O + A, g, 3, 2, 0), i(O + A, g, 2, 1, 3);
      }
      let v = t.pris === a.tout, S = u(a.radio.x), w = f(a.radio.y);
      l("radio", S, w, 1, 1, true), v && (l("m", S, w - 19, 1, 1, true), l("etoile", S + 7, w - 25 + (s >> 4) % 2));
      for (let h of a.objets) !(h.bit & t.pris) && u(h.x) > -4 && u(h.x) < 164 && q(h.c, u(h.x), f(h.y), s);
      if (j(u(t.x), f(t.y), s, t), i(0, 0, 160, 14, 0), i(0, 13, 160, 1, 1), p(a.titre, 5, 4, 3, 1, false), !t.pris && t.sol && t.x === a.depart.x && t.y === a.depart.y) {
        let h = a.p.nom + ", \xE0 la radio";
        m(80 - 3 * h.length - 2, 12, 6 * h.length + 4, 13, 0), p(h, 80, 15, 2);
      }
      let L = a.objets.filter((h) => h.bit & t.pris).length;
      i(118, 3, 11, 8, 2), i(120, 5, 7, 2, 0), i(121, 9, 5, 2, 0), p(L + "/" + a.total, 143, 4, v ? 2 : 3), i(0, 131, 160, 13, 0);
      let N = S < 0, C = S > 159, B = a.objets.filter((h) => !(h.bit & t.pris)), K = a.sols.some((h) => !$(h, t)), T = "Prends les cartouches";
      v ? T = N ? "Radio \xE0 gauche" : C ? "Radio \xE0 droite" : "Rejoins la radio" : K ? T = "Une bande cr\xE9e le pont" : B.every((h) => u(h.x) < 0) ? T = "Cartouche \xE0 gauche" : a.sols.some((h) => h.c === "B") && (T = "Rebondis sur les bols"), p(T, 80, 134, 3);
    }
    return { r: i, mot: p, boite: m, sprite: l, chat: j, mur: y, fenetre: E, ampoule: R, sol: U, cartouche: q, partie: _ };
  }
  var u1 = { poses: [["....11......11............", "....11......11............", "....1111..1111............", "....1111..1111............", "..11222222222211..........", "..11222222222211..........", "111122002200221111........", "111122002200221111........", "112222220022222211........", "11222222002222221111......", "..11111111111111..11......", "..11111111111111..11......", "..11222222222211..11......", "..11222222222211..11......", "..11112222221111..11......", "..11112222221111..11......", "11111111111111111111......", "11111111111111111111......"], ["....11......11............", "....11......11............", "....1111..1111............", "....1111..1111............", "..11222222222211..........", "..11222222222211..........", "111122002200221111........", "111122002200221111........", "112222220022222211........", "112222220022222211.11.....", "..11111111111111...11.....", "..11111111111111..111.....", "..11222222222211..111.....", "..11222222222211..11......", "..11112222221111..11......", "..11112222221111..11......", "11111111111111111111......", "11111111111111111111......"], ["....11......11............", "....11......11............", "....1111..1111............", "....1111..1111............", "..11222222222211..........", "..11222222222211..........", "111122002200221111........", "111122002200221111........", "112222220022222211........", "112222220022222211........", "..11111111111111...11.....", "..11111111111111..111.....", "..11222222222211..111.....", "..11222222222211..11......", "..11112222221111..11......", "..11112222221111..11......", "11111111111111111111......", "11111111111111111111......"], ["....11......11............", "....11......11............", "....1111..1111............", "....1111..1111............", "..11222222222211..........", "..11222222222211..........", "111122002200221111........", "111122002200221111........", "112222220022222211........", "112222220022222211.11.....", "..11111111111111..111.....", "..11111111111111..11......", "..11222222222211..11......", "..11222222222211..11......", "..11112222221111..11......", "..11112222221111..11......", "11111111111111111111......", "11111111111111111111......"]], palette: ["#1F1F1F", "#FA500F", "#FFAF01", "#FFF3C4"] };
  function w1(o, e) {
    let { mot: c, r: i, boite: p, mur: m, sprite: l, chat: j, sol: y, ampoule: E } = k(o, e);
    function R(t, s, n) {
      let r = n % 70 < 50 ? 1 : 2;
      i(t - 2, s, 5, 1, r), i(t, s - 2, 1, 5, r), i(t, s, 1, 1, 3);
    }
    function U(t) {
      m("matin"), E(13, 26), E(147, 26), p(64, 5, 32, 14, 0), c("LE", 80, 8, 2);
      for (let s = 4; s >= 0; s--) for (let [n, r] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) c("CHONK", 80 + n, 19 + r + s, 0, 4, true, 2);
      c("CHONK", 80, 22, 1, 4, true, 2), c("CHONK", 80, 19, 2, 4, true, 2), o.save(), o.beginPath(), o.rect(0, 0, 160, 29), o.clip(), c("CHONK", 80, 19, 3, 4, true, 2), o.restore(), p(28, 55, 104, 13, 0), c("LA BANDE PERDUE", 80, 58, 3), y(0, 113, 160), l("fleur", 14, 113), l("bol_lait", 38, 113, 1, 1, true), l("radio", 133, 113, 1, 1, true), l("m", 131, 93 + (t % 80 > 39 ? 1 : 0), 1, 1, true), j(80, 113, t, {}, 2), R(50, 81, t), R(109, 93, t + 25), R(142, 78, t + 35), p(6, 123, 148, 17, 0), c(toucheA() + "  JOUER", 80, 128, 3);
    }
    function X(t) {
      let s = [];
      for (let n of t.split(`
`)) {
        let r = "";
        for (let u of n.split(" ")) (r + " " + u).trim().length > 23 && (s.push(r), r = ""), r = (r + " " + u).trim();
        s.push(r);
      }
      return s;
    }
    function q(t, s, n, r, u) {
      m(r ? "matin" : "soir"), y(0, 59, 160), l("radio", 107, 59, 2, 1, true), j(53, 59, u, { chante: r }, 2), r || s === 0 ? (l("m", 111, 22 + (u % 72 > 36 ? 1 : 0), 1, 1, true), R(123, 10, u)) : (l("note", 75, 36), R(85, 30, u)), i(0, 67, 160, 77, 0);
      let f = X(t);
      f.forEach((d, b) => c(d, 80, 95 - Math.floor(f.length * 5.5) + b * 11, 3)), c(s + 1 + "/" + n, 16, 132, 2), c(r && s === n - 1 ? "A  TITRE" : "A  SUITE", 128, 132, 2);
    }
    function _(t, s, n) {
      m("matin"), p(5, 6, 150, 132, 0), c(n, 80, 14, 2);
      let r = Math.max(0, Math.min(s - 2, t.length - 5));
      t.slice(r, r + 5).forEach((u, f) => {
        let d = s === r + f, b = 31 + f * 17;
        d && p(10, b - 4, 140, 15, 2), c(u, 80, b, d ? 0 : 3);
      }), c("B RETOUR    A OK", 80, 123, 2);
    }
    function a(t, s, n) {
      m("matin"), y(0, 88, 160), l("radio", 110, 88, 2, 1, true), j(52, 88, n, { chante: true }, 2), l("m", 108, 46, 2, 1, true), R(126, 30, n), R(89, 41, n + 22), p(17, 7, 126, 14, 0), c("SIGNAL RETROUV\xC9", 80, 11, 3), i(0, 96, 160, 48, 0), c(t.titre, 80, 101, 3), c("Bravo " + t.p.nom + " !", 80, 114, 2), c(s, 80, 130, 3);
    }
    return { titre: U, carton: q, liste: _, gagn\u00E9: a };
  }
  const {niveaux:mondes,p:perso}=JSON.parse(document.querySelector('#bande').textContent)
  const Z=document.querySelector('.machine canvas'), ctx=Z.getContext('2d',{alpha:false}), n1=[...document.querySelectorAll('.machine button[data-k]')]
  const REDUIT=matchMedia('(prefers-reduced-motion: reduce)').matches, titre=w1(ctx,perso), kit=k(ctx,perso)
  const J=new Map(), tenu=b=>[...J.values()].includes(b), e1=tenu
  const lire=cle=>{try{return Number(localStorage.getItem(cle))||0}catch{return 0}}
  const sauver=(cle,v)=>{try{localStorage.setItem(cle,v)}catch{}}
  let max=Math.min(3,Math.max(0,Math.floor(lire('chonk-parcours')))),NIV=0,P,W,I=0,SIG=0,LUM=1,points=0,nouveau=false
  let x,y,vy,dir,vies,inv,frappe,repos,sauts,t,phase,secousse,boss,onde,monstres,murs,notes,marche,impact,depart,info='',delai=0
  const tactile=matchMedia('(pointer: coarse)')
  const toucheA=()=>tactile.matches ? EN3D()?'A 1 POINT':'A' : 'ESPACE OU ENTRÉE'
  let lieu=0,enCours=false,recommencer=false,retourCarte=false
  function charger(n){
    lieu=n;enCours=false;recommencer=false;retourCarte=false
    NIV=n;P=mondes[n];x=depart=26;y=112;dir=1;vies=3
    vy=inv=frappe=repos=sauts=t=phase=secousse=delai=0
    touche=false;marche=false;impact=null;boss=P.boss||0;onde=null
    monstres=P.betes.map(([base,type])=>({base,type,x:base,y:112}))
    murs=P.murs.slice();notes=P.notes.slice()
    Object.assign(Z.dataset,{niveau:P.id,num:n+1,palier:n+1,vies,points})
  }
  function G(e){
    W=Z.dataset.ecran=e;I=0
    if(e==='perdu'||e==='gagne'){
      nouveau=points>lire('chonk-record')
      if(nouveau)sauver('chonk-record',points)
      Z.dataset.record=lire('chonk-record');Z.dataset.nouveau=+nouveau
    }
    const choix=mondes[lieu]
    const valider=toucheA()
    document.querySelector('#statut').textContent=({
      titre:'Le Chonk, La bande perdue. '+valider+' pour jouer.',
      carte:choix.titre+', '+choix.pouvoir+'. '+points+' points. Gauche ou droite pour changer de lieu. '+valider+' pour '+(lieu===NIV&&enCours?'reprendre.':'partir.'),
      confirmer:choix.titre+'. Le score de '+points+' points sera remis à zéro. '+valider+' pour confirmer, B ou X pour annuler.',
      jeu:P.titre+', rejoins la radio.',evolution:mondes[NIV+1]?.stade+', '+mondes[NIV+1]?.pouvoir,
      pause:'Pause. Reprendre, carte ou son.',perdu:'Partie perdue',gagne:'Signal retrouvé'
    })[e]
  }
  function carte(){retourCarte=false;lieu=NIV;recommencer=false;G('carte')}
  function partir(){
    if(lieu!==NIV||recommencer){points=0;charger(lieu)}
    enCours=true;G('jeu')
  }
  function nouvelle(){points=0;charger(max);G('carte')}
  function MSG(s){info=s;delai=65}
  const DUREES=[12,12,15,18],REPOS=12
  function g1(b){
    a1()
    const ok=b==='a'||b==='start'
    if(W==='titre'){if(ok){if(retourCarte)carte();else nouvelle()}return}
    if(W==='confirmer'){
      if(ok)partir()
      else if(b==='b'||b==='echap')carte()
      return
    }
    if(W==='carte'){
      if(ok){
        if(lieu!==NIV&&(points||enCours))G('confirmer')
        else partir()
      }else if(b==='b'||b==='echap'){
        if(lieu!==NIV)carte()
        else if(enCours)G('pause')
        else {retourCarte=true;G('titre')}
      }else if(b==='gauche'||b==='droite'){
        const n=Math.max(0,Math.min(max,lieu+(b==='droite'?1:-1)))
        if(n!==lieu){lieu=n;G('carte')}
      }
      return
    }
    if(W==='perdu'||W==='gagne'){
      if(ok){points=0;charger(W==='perdu'?NIV:0);G('carte')}
      else if(b==='b')G('titre')
      return
    }
    if(W==='pause'){
      if(b==='a'){if(I===0)G('jeu');else if(I===1)carte();else x1()}
      else if(b==='start'||b==='b'||b==='echap')G('jeu')
      else {
        I=(I+(['haut','gauche'].includes(b)?2:1))%3
        document.querySelector('#statut').textContent=['Reprendre','Carte',D?'Son activé':'Son désactivé'][I]
      }
      return
    }
    if(W!=='jeu')return
    if(b==='start'||b==='echap')G('pause')
    if((b==='a'||b==='haut')&&sauts<(NIV===1?2:1)){
      vy=NIV===1?-5.8:-5.15;sauts++;c1('saut')
    }
    if(b==='b'&&!repos){
      frappe=DUREES[NIV];repos=frappe+REPOS;c1('bol')
      if(NIV===3){vy=9;secousse=6}
    }
  }
  const EN3D=()=>!!Z.closest('.en-3d')
  const JEU=window.__chonkJeu={
    volume(v){VOL=Z.dataset.volume=Math.max(0,Math.min(10,Math.round(v)));MSG('Volume '+VOL);a1();c1('clic')},
    signal(v){SIG=+!!v;Z.dataset.signal=SIG;MSG(SIG?'Signal fort':'Signal faible')},
    lumiere(v){LUM=+!!v;Z.dataset.lumiere=LUM},
    etat:()=>({ecran:W,niveau:lieu+1,partie:NIV+1,niveaux:mondes.length,id:mondes[lieu].id,vies,points,palier:lieu+1,repos,repere:repereTour(),meilleur:max+1,record:lire('chonk-record'),nouveau,volume:VOL,signal:SIG,lumiere:LUM,tenus:[...J.values()],x,y,vy,sol:y===112,monstres:monstres.map(m=>[m.x,m.y,m.type]),pieges:P.pieges,murs,boss,phase,frappe,sauts}),
    _perdre(){if(W==='jeu'){vies=0;G('perdu')}}
  }
    function q1() {
    let o = matchMedia("(max-height:500px) and (orientation:landscape) and (min-width:560px)").matches, e = o ? 312 : innerWidth < 340 ? 0 : innerWidth <= 370 ? 20 : 48, c = o ? 60 : innerWidth <= 370 || innerHeight <= 510 ? 196 : 3 * n1[0].offsetHeight + 197 + (matchMedia("(pointer:coarse),(max-height:560px)").matches ? 0 : 80), i = Math.floor(Math.min((innerWidth - e) / 160, (innerHeight - c) / 144));
    document.documentElement.style.setProperty("--taille", Math.max(1, i));
  }
  q1();
  addEventListener("resize", q1);
  var C1 = { ArrowUp: "haut", ArrowDown: "bas", ArrowLeft: "gauche", ArrowRight: "droite", KeyW: "haut", KeyS: "bas", KeyA: "gauche", KeyD: "droite", KeyZ: "a", Space: "a", KeyK: "a", KeyX: "b", KeyJ: "b", Enter: "start", Escape: "echap" };
  var EXTRA = { KeyP: () => W === "jeu" ? G("pause") : W === "pause" && G("jeu"), KeyR: () => {
    if(W==='evolution'||W==='confirmer')return
    if(W==='jeu'||W==='pause'||W==='carte'||retourCarte){
      retourCarte=false;lieu=NIV;recommencer=true;G('confirmer')
    }else nouvelle()
  }, KeyT: () => EN3D() || JEU.signal(!SIG), KeyL: () => EN3D() || JEU.lumiere(!LUM), Minus: () => JEU.volume(VOL - 1), NumpadSubtract: () => JEU.volume(VOL - 1), Equal: () => JEU.volume(VOL + 1), NumpadAdd: () => JEU.volume(VOL + 1) };
  function K1(o, e) {
    J.has(o) || (J.set(o, e), g1(e), n1.find((c) => c.dataset.k === e)?.classList.add("actif"));
  }
  function M1(o) {
    let e = J.get(o);
    J.delete(o), e1(e) || n1.find((c) => c.dataset.k === e)?.classList.remove("actif");
  }
  addEventListener("keydown", (o) => {
    if (o.metaKey || o.ctrlKey || o.altKey) return;
    if (o.target.closest?.("input,select,textarea,dialog,[contenteditable]")) return;
    if (o.code.startsWith("Arrow") && o.target.closest?.("a,button:not([data-k])")) return;
    if (o.code === "Enter" || o.code === "Space") {
      // Les directions du secours doivent pouvoir rester enfoncées.
      if (n1.includes(o.target)) {
        o.preventDefault(); if (!o.repeat) K1(o.code, o.target.dataset.k); return;
      }
      if (o.target.closest?.("a,button")) return;
    }
    if (o.code === "KeyA" && W !== "jeu") return;
    if (o.code === "Enter" && W === "pause" && o.target !== window) {
      o.preventDefault(); if (!o.repeat) K1(o.code, "a"); return;
    }
    if (EXTRA[o.code]) {
      o.preventDefault(), o.repeat || EXTRA[o.code]();
      return;
    }
    C1[o.code] && (o.preventDefault(), o.repeat || K1(o.code, C1[o.code]));
  });
  addEventListener("keyup", (o) => M1(o.code));
  var DIRS = ["haut", "bas", "gauche", "droite"], LIB = () => {
    for (let o of [...J.keys()]) typeof o == "number" && M1(o);
  };
  for (let o of n1) o.onpointerdown = (e) => {
    e.preventDefault();
    try {
      o.setPointerCapture(e.pointerId);
    } catch {
    }
    M1(e.pointerId), K1(e.pointerId, o.dataset.k);
  }, o.onpointermove = (e) => {
    let k2 = J.get(e.pointerId);
    if (!DIRS.includes(k2)) return;
    let b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("button[data-k]");
    b && b.dataset.k !== k2 && DIRS.includes(b.dataset.k) && (M1(e.pointerId), K1(e.pointerId, b.dataset.k));
  }, o.onpointerup = o.onpointercancel = o.onlostpointercapture = (e) => M1(e.pointerId), o.onclick = (e) => {
    e.detail || g1(o.dataset.k);
  }, o.oncontextmenu = (e) => e.preventDefault();
  addEventListener("pointerup", (e) => M1(e.pointerId), true);
  addEventListener("pointercancel", (e) => M1(e.pointerId), true);
  for (let t of ["touchend", "touchcancel"]) addEventListener(t, (e) => {
    e.touches.length || LIB();
  }, true);
  addEventListener("pagehide", LIB);
  document.addEventListener("visibilitychange", () => {
    document.hidden && (LIB(), W === "jeu" && G("pause"));
  });
  Z.onpointerdown = () => g1("a");
  addEventListener("blur", () => {
    for (let o of J.keys()) M1(o);
    W === "jeu" && G("pause");
  });

  function gain(nb,px,py){
    points+=nb;Z.dataset.points=points;impact={px,py,t}
  }
  function mal(chute=false){
    if(inv&&!chute)return
    inv=90;secousse=8;c1('retour');Z.dataset.vies=--vies
    if(!vies){G('perdu');return}
    if(chute){x=depart;y=112;vy=sauts=0}
    else vy=-3
  }
  function pas(){
    if(W==='evolution'){
      if(++phase===54&&!REDUIT)navigator.vibrate?.(35)
      if(phase>=(REDUIT?54:108)){charger(NIV+1);G('carte')}
      return
    }
    if(W!=='jeu')return
    t++;if(inv)inv--;if(repos)repos--;if(frappe)frappe--;if(secousse)secousse--;if(delai)delai--
    const dx=Number(tenu('droite'))-Number(tenu('gauche'))
    marche=!!dx;if(dx)dir=dx
    const charge=frappe&&NIV===2
    x=Math.max(16,Math.min(P.fin-(boss?34:0),x+(charge?4*dir:dx*2)))
    for(const a of murs)if(Math.abs(x-a)<21){
      if(charge){murs=murs.filter(v=>v!==a);gain(150,a,82);secousse=5}
      else x=a+Math.sign(x-a)*21
    }
    const trou=P.vides.some(([a,b])=>x>a&&x<b)
    const avant=y
    vy+=.29;y+=vy
    if(!trou&&avant<=112&&y>=112){y=112;vy=sauts=0}
    if(trou&&y>118&&sauts===0)sauts=1
    if(y>158){mal(true);return}
    for(const [,b] of P.vides)if(y===112&&x>b+6&&x<b+28)depart=b+12
    notes=notes.filter(a=>{
      if(Math.abs(x-a)>11||Math.abs(y-108)>23)return true
      gain(100,a,98);c1('note');return false
    })
    for(const m of [...monstres]){
      const f=t*(SIG?.025:.05)+m.base
      m.x=Math.round(m.base+16*Math.sin(f))
      m.y=112-Math.round(m.type?(NIV%2?25+8*Math.sin(f):Math.max(0,Math.sin(f))*25):0)
      const d=Math.abs(x-m.x),dessus=vy>0&&y<m.y-3&&y>=m.y-15&&d<14
      if(dessus||(frappe&&d<[28,31,34,60][NIV]&&Math.abs(y-m.y)<42)){
        monstres=monstres.filter(v=>v!==m);gain(200,m.x,m.y-6);c1('note')
        if(dessus&&!frappe)vy=-3.6
      }else if(d<12+NIV*2&&y>m.y-10&&y<m.y+16+NIV*7)mal()
      if(W!=='jeu')return
    }
    if(P.pieges.some(a=>Math.abs(a-x)<10)&&y>103)mal()
    if(W!=='jeu')return
    if(boss){
      if(x>P.fin-148&&t%92===0)onde=P.fin-16
      if(onde!==null){
        onde-=2
        if(frappe&&Math.abs(onde-x)<55||onde<P.fin-170)onde=null
        else if(Math.abs(onde-x)<16&&y>102)mal()
      }
      if(W!=='jeu')return
      if(frappe&&aPortee()&&!touche){
        touche=true;boss--;gain(300,P.fin-8,72);secousse=9;c1('chant');onde=null
      }
      if(!frappe)touche=false
    }
    if(!boss&&x>=P.fin-9&&y===112){
      gain(vies*100,x,y);c1('fin')
      if(NIV===3){G('gagne');return}
      max=Math.max(max,NIV+1);sauver('chonk-parcours',max);phase=0;G('evolution')
    }
  }
  var touche=false
  const aPortee=()=>y===112&&P.fin-x<=62
  function repereTour(){
    if(W!=='jeu'||!boss||P.fin-x>=119)return ''
    if(!aPortee())return y===112?'Approche':'Au sol'
    return repos?'Recharge':'Frappe'
  }
  const r=(a,b,w,h,c)=>{ctx.fillStyle=typeof c==='number'?perso.palette[c]:c;ctx.fillRect(Math.round(a),Math.round(b),w,h)}
  const mot=(s,b,c=3,z=1,a=80)=>y1(ctx,s,a,b,perso.palette[c],z)
  const chats=[
    ['.1...1.','.11211.','1222221','1202021','1220221','.11111.','.12221.'],
    ['.11...11.','.1211121.','112222211','122020221','122202221','.1111111.','112232211','112222211','.1111111.'],
    ['..11...11..','..1211121..','.112222211.','11220202211','12222022221','.111111111.','11222322211','11222222211','11122222111','11111111111'],
    ['..11......11..','..121....121..','.112211112211.','11122222222111','11220022002211','12222200222221','11223222232211','.111111111111.','11112233221111','11122222222111','11122222222111','11112222221111','11111111111111']
  ]
  function chat(n,a,b,pose=0,z=[2,2,3,3][n],blanc=false,sens=1){
    const g=chats[n],w=g[0].length,h=g.length
    const pixels=[]
    function point(i,j,c){pixels.push([a+Math.round((sens*(i-w/2+.5)-.5)*z),b+(j-h-1)*z,c])}
    g.forEach((l,j)=>[...l].forEach((c,i)=>{if(c!=='.')point(i,j,+c)}))
    for(let i=0;i<4;i++)point(-1-(i>0?1:0),h-1-i+(pose===1?1:0),i===3?2:1)
    for(let i=0;i<2;i++){
      const pied=i?w-3:1
      for(let j=0;j<2;j++)point(pied+j+(pose===3?(i?1:-1):0),h-Number(pose===i+1),1)
    }
    if(pose===4)for(let i=0;i<4;i++)for(let j=0;j<2;j++)point(w-1+i,h-4+j,i===3?3:1)
    for(const [u,v] of pixels)r(u-1,v-1,z+2,z+2,0)
    for(const [u,v,c] of pixels)r(u,v,z,z,blanc?'#fff':c)
  }
  function fond(n,cam){
    const [c,d,e,f]=mondes[n].fond
    r(0,0,160,144,c)
    if(n===0){
      for(let a=-cam%16;a<160;a+=16)r(a,0,2,112,d)
      for(let a=24-cam%102;a<160;a+=102){
        r(a,29,44,48,e);r(a+3,32,38,42,f);r(a+20,32,3,42,d);r(a+3,52,38,3,d);r(a-4,77,52,4,e)
        kit.sprite('fleur',a+12,77);kit.sprite('lampe',a+68,112)
      }
      r(0,106,160,6,e)
    }else if(n===2){
      for(let a=-cam%54;a<160;a+=54){
        r(a,18,14,100,d);r(a+2,18,2,98,f)
        for(let b=24;b<112;b+=29)r(a-2,b,18,4,e)
        r(a+28,0,2,40,e);r(a+22,40,14,4,e);r(a+25,44,8,2,f)
        r(a+20,72,24,40,d);r(a+23,77,18,3,e);r(a+23,83,18,3,e)
      }
      r(0,96,160,5,e)
    }else{
      if(n===1)for(let i=1;i<=27;i++)r((i*37+160-cam%160)%160,19+i*17%48,1,1,f)
      for(let j=-13;j<=13;j++){const w=Math.round(Math.sqrt(180-j*j));r(117-w,39+j,2*w,1,f)}
      for(let l=0;l<2;l++)for(let i=-1;i<13;i++){
        const a=i*19-(cam*(1+l))%19,b=54+l*22+((i+Math.floor(cam*(1+l)/19)+5)*17)%27
        r(a,b,17,112-b,l?e:d);r(a+4,b-6,2,6,l?e:d)
        for(let u=3;u<16;u+=5)for(let v=b+4;v<111;v+=7)if((v+u)%3)r(a+u,v,2,3,l?f:e)
      }
    }
  }
  const monstresPixels=[
    ['..1111..','.122112.','12112211','10330301','11221121','.111111.'],
    ['.0....0.','..1111..','.133331.','.103301.','.111111.','0.0..0.0'],
    ['..0000..','.003300.','00003022','000000..','.00000..','..0.0...'],
    ['0......0','00.00.00','00000000','.030030.','..0000..','...00...'],
    ['...00...','.000000.','00233200','.020020.','00233200','.000000.','...00...'],
    ['00000000','03300330','00000000','..1111..','.11..11.','..1111..'],
    ['...00...','..011000','.011110.','00000000','02322320','00000000'],
    ['222..222','.0....0.','00000000','.033330.','..0110..','.0....0.']
  ]
  function jouer(){
    const cam=Math.min(P.fin-125,Math.max(0,x-51)),a=x-cam
    ctx.save()
    if(secousse&&!REDUIT)ctx.translate(0,secousse%2?1:-1)
    fond(NIV,REDUIT?0:Math.floor(cam/4))
    for(let i=0;i<160;i++){
      const u=i+cam
      if(P.vides.some(([l,h])=>u>l&&u<h))continue
      r(i,112,1,22,0);r(i,113,1,3,2)
      if(!NIV)r(i,117,1,9,u%26?1:0)
      if(NIV===1)r(i,117+Math.abs(u%12-6),1,3,P.fond[2])
      if(NIV===2)r(i,118,1,7,u%12<6?2:0)
      if(NIV===3&&u%18<10)r(i,122,1,2,3)
    }
    for(const p of notes)kit.sprite('note',p-cam,101,1,1,true)
    for(const p of P.pieges){
      const u=p-cam
      r(u-9,109,18,4,0)
      if(!NIV)for(let i=-6;i<=6;i+=4){r(u+i,101,3,9,0);r(u+i+1,101,1,6,3)}
      if(NIV===1){r(u-7,104,14,8,1);for(let i=-5;i<6;i+=4)r(u+i,97+i%3,3,9,2)}
      if(NIV===2)for(let i=0;i<15;i++)r(u-7+i,101+Math.abs(i%8-4),2,3,3)
      if(NIV===3){r(u-9,97,3,14,0);r(u+6,97,3,14,0);r(u-6,102,12,4,1);r(u-6,103,12,1,3)}
    }
    for(const v of murs)for(let b=16;b<112;b+=16){
      r(v-cam-8,b,16,16,0);r(v-cam-7,b+1,14,14,1);for(let i=0;i<10;i++)r(v-cam-6+i,b+3+i,3,2,2)
    }
    for(const m of monstres){
      const g=monstresPixels[NIV*2+m.type]
      g.forEach((l,j)=>[...l].forEach((c,i)=>{if(c!=='.')r(m.x-cam-8+2*i,m.y-2*(g.length-j),2,2,+c)}))
    }
    const u=P.fin-cam
    if(boss){
      r(u-3,33,6,78,0);r(u-15,52,30,60,0);r(u-18,42,36,19,0)
      for(let i=0;i<boss;i++)r(u-12+i*9,48,7,6,2)
      for(let i=0;i<6;i++)r(u-10,68+i*7,20,3,1)
      r(u-4,30,8,7,t%92>72?3:1)
      if(onde!==null){r(onde-cam,100,6,12,0);r(onde-cam+1,101,4,10,2)}
    }else kit.sprite('radio',u,112,1,1,true)
    if(frappe&&NIV===3){r(a-56,109,112,3,3);r(a-49,105,98,2,2)}
    if(!REDUIT&&impact&&t-impact.t<13)for(let i=0;i<8;i++)r(impact.px-cam+Math.cos(i*2.35)*(t-impact.t)*2,impact.py+Math.sin(i*2.35)*(t-impact.t)*2,3,3,i%2+2)
    if(inv)ctx.globalAlpha=.6
    chat(NIV,a,Math.round(y),frappe?4:y!==112?3:marche?1+(t>>3)%2:0,undefined,false,dir)
    ctx.restore()
    r(0,0,160,15,0);mot(P.titre,4,3,1,43);mot(String(points).padStart(5,'0'),4,2,1,106)
    for(let i=0;i<vies;i++)r(130+i*9,5,6,6,1)
    r(0,130,160,14,0);r(0,129,160*x/P.fin,1,2)
    const repere=repereTour()
    if(repere){
      const pret=repere==='Frappe'
      if(pret)r(2,131,15,12,2)
      mot('B',134,pret?0:3,1,9)
      mot(repere,134,pret?2:3,1,49)
      mot('Tour '+boss+'/'+P.boss,134,3,1,130)
      if(repos)r(3,142,Math.ceil(13*(1-repos/(DUREES[NIV]+REPOS))),1,2)
    }else mot(delai?info:u<163?'Rejoins la radio':P.pouvoir,134)
  }
  function evolution(){
    const f=REDUIT?11:Math.min(11,Math.floor(phase/6)),n=f<6?NIV:NIV+1
    const z=[2,2,3,3][n]+[0,0,1,0,1,1,1,0,0,0,0,0][f]
    fond(n,0);r(0,95,160,49,0)
    if(f===9||f===10)ctx.translate(0,f===9?2:-1)
    if(f>=3&&f<=9&&!REDUIT)for(let j=0;j<12;j++){
      const v=(f-2)*8,b=j*Math.PI/6
      r(79+Math.cos(b)*v,65+Math.sin(b)*v,4,4,j%2?3:1)
    }
    chat(n,80,[94,94,90,93,85,80,74,78,86,96,92,94][f],f===1?1:f>=4&&f<9?3:0,z,f===5||f===6)
    ctx.setTransform(1,0,0,1,0,0)
    if(f>=9){mot(mondes[n].stade,104,2);mot(mondes[n].pouvoir,122)}
    else mot('Le Chonk grandit',113)
  }
  function dessiner(){
    if(W==='jeu')jouer()
    if(W==='titre'){
      titre.titre(0)
      if(lire('chonk-record')){r(40,68,80,10,0);mot('Record '+lire('chonk-record'),69)}
    }
    if(W==='pause')titre.liste(['Reprendre','Carte',D?'Son oui':'Son non'],I,'Pause')
    if(W==='evolution')evolution()
    if(W==='carte'||W==='confirmer'){
      const choix=mondes[lieu]
      fond(lieu,0);r(0,0,160,20,0)
      mot(choix.titre,7,2,1,46);mot(String(points).padStart(5,'0')+' PTS',7,3,1,126)
      r(19,77,122,2,0)
      for(let j=0;j<4;j++){
        const a=20+40*j
        r(a-8,70,17,16,0);mot(j<=max?String(j+1):'-',75,j===lieu?2:3,1,a)
        if(j===NIV)r(a-6,84,13,1,2)
      }
      chat(lieu,24+lieu*37,68)
      r(0,89,160,55,0)
      if(W==='confirmer'){
        mot('Le score passera à zéro',95,2);mot('Nouveau départ ?',110)
        mot('B Annuler   A Confirmer',130,2)
      }else{
        mot(choix.stade,93,2);mot(choix.pouvoir,105)
        if(max)mot('G/D Lieu',117)
        const action=lieu===NIV&&enCours?'Reprendre':'Jouer'
        mot((tactile.matches?toucheA():'Espace')+'  '+action,132,2)
      }
    }
    if(W==='gagne'||W==='perdu'){
      fond(NIV,0);chat(NIV,80,80);r(0,83,160,61,0)
      mot(W==='gagne'?'Signal retrouvé':'Signal perdu',89,2);mot('Score '+points,102);mot('Record '+lire('chonk-record'),114);mot('A  Rejouer    B  Titre',131,2)
    }
    Z.dataset.dessin=W+String(lieu+1)
    if(!LUM){ctx.globalAlpha=.28;r(0,0,160,144,0);ctx.globalAlpha=1}
  }
  let dernier,reste=0
  function image(ms){
    reste+=Math.min(100,ms-(dernier??ms));dernier=ms
    while(reste>=1000/60){pas();reste-=1000/60}
    dessiner();requestAnimationFrame(image)
  }
  charger(0);G('titre');q1();requestAnimationFrame(image)
})()
