// Console du Chonk, montable partout (1640) : monter(conteneur, réglages).
// Le même objet que /labo/jeu/ : la scène 3D (WebGPU, sinon WebGL2) figée de face (vue 2D) ou libre
// (vue 3D), et la console plate quand aucun des deux n'est là. Le jeu est au choix : « chonk » (le jeu
// du Labo) ou une fonction qui reçoit l'écran 160 × 144 et les boutons. Voir README.md.
const ICI = new URL('.', import.meta.url);
const V = '2318';
const BOUTONS = ['haut', 'bas', 'gauche', 'droite', 'a', 'b', 'start'];
const DEFAUT = {
  jeu: 'chonk',
  palette: ['#1F1F1F', '#FA500F', '#FFAF01', '#FFF3C4'],
  modele: { vue: '2d', coque: 'auto', forme: 'auto' },
  accessoires: { antenne: true, breloque: true },
  clavier: {
    portee: 'console',
    haut: ['ArrowUp', 'KeyW'], bas: ['ArrowDown', 'KeyS'], gauche: ['ArrowLeft', 'KeyA'], droite: ['ArrowRight', 'KeyD'],
    a: ['KeyZ', 'Space'], b: ['KeyX'], start: ['Enter'],
  },
  fond: 'auto',
};

const CSS = `
.console-chonk{--u:46px;--taille:2;--corps:#1f1f1f;--verre:#0e0e0e;--gomme:#3a3a38;--gomme-haut:#4a4a47;--gomme-bas:#121212;--marque:#b9b9b4;position:relative;container-type:inline-size;display:grid;justify-items:center;width:100%;font-family:'JetBrains Mono',ui-monospace,monospace}
.console-chonk[data-coque=blanche]{--corps:#e9e7e1;--verre:#141414;--gomme:#cfcdc7;--gomme-haut:#e4e2dc;--gomme-bas:#9c9a94;--marque:#55534e}
.console-chonk .machine{display:inline-flex;flex-direction:column;align-items:center;padding:14px 14px 10px;border-radius:22px 22px 38px 22px;background:var(--corps);box-shadow:inset 0 1px 0 #ffffff1a,inset 0 -2px 0 #00000059,0 2px 4px #1f1f1f24,0 18px 40px -14px #1f1f1f59;user-select:none;-webkit-user-select:none;touch-action:none;-webkit-touch-callout:none}
.console-chonk .cadre{padding:10px;border-radius:12px;background:var(--verre);box-shadow:0 1px 0 #ffffff14,inset 0 2px 3px #000000b3}
.console-chonk .cadre canvas{display:block;width:calc(var(--taille) * 160px);height:calc(var(--taille) * 144px);image-rendering:pixelated;outline:none;cursor:pointer}
.console-chonk .manette{width:100%;display:flex;align-items:center;justify-content:space-between;margin-top:12px;padding:0 5px}
.console-chonk .machine button{color:var(--marque);cursor:pointer;touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;font-family:inherit;border:0;font-weight:800;-webkit-tap-highlight-color:transparent;padding:0}
.console-chonk .machine button:focus-visible{outline:2px solid var(--marque);outline-offset:3px}
.console-chonk .croix{width:calc(3 * var(--u));height:calc(3 * var(--u));display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);filter:drop-shadow(0 2px 0 var(--gomme-bas))}
.console-chonk .croix:before,.console-chonk .croix button{background:var(--gomme)}
.console-chonk .croix:before{content:'';grid-area:2/2}
.console-chonk .croix button{position:relative;border-radius:4px 4px 0 0}
.console-chonk .croix button:before{content:'';position:absolute;inset:30%;background:var(--marque);opacity:.7;clip-path:polygon(50% 10%,95% 70%,5% 70%)}
.console-chonk [data-k=haut]{grid-area:1/2}
.console-chonk [data-k=bas]{grid-area:3/2;transform:rotate(180deg)}
.console-chonk [data-k=gauche]{grid-area:2/1;transform:rotate(-90deg)}
.console-chonk [data-k=droite]{grid-area:2/3;transform:rotate(90deg)}
.console-chonk .actions{display:flex;gap:8px;align-items:center}
.console-chonk .actions button{border-radius:50%;font-size:20px;font-weight:600;background:var(--gomme);box-shadow:inset 0 2px 0 var(--gomme-haut),0 3px 0 var(--gomme-bas);width:calc(var(--u) * 1.3);aspect-ratio:1}
.console-chonk [data-k=b]{margin-top:24px}
.console-chonk [data-k=a]{margin-bottom:24px}
.console-chonk [data-k=start]{min-height:44px;min-width:44px;border-radius:22px;background:var(--gomme);box-shadow:0 3px 0 var(--gomme-bas);font-size:11px;font-weight:600;letter-spacing:1px;padding:9px 13px}
.console-chonk .machine button.actif,.console-chonk .machine button:active{filter:brightness(.7);translate:0 2px}
@container (max-width:420px){.console-chonk{--u:44px}.console-chonk .actions button{width:46px}.console-chonk .machine{padding:10px 7px 8px}.console-chonk .cadre{padding:4px}}
.console-chonk .cc-hote{display:none;width:100%;aspect-ratio:16/10;touch-action:none;user-select:none;-webkit-user-select:none}
@container (max-width:600px){.console-chonk .cc-hote{aspect-ratio:3/4}}
.console-chonk.en-3d .cc-hote{display:block}
.console-chonk.en-3d .machine{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);pointer-events:none}
.console-chonk .cc-hote canvas{display:block;width:100%;height:100%;outline:none;cursor:grab;touch-action:none;-webkit-touch-callout:none;user-select:none}
.console-chonk .cc-hote canvas:focus-visible,.console-chonk .cadre canvas:focus-visible{outline:3px solid #fff;outline-offset:-5px;box-shadow:inset 0 0 0 7px #1f1f1f}
.console-chonk .cc-hote:focus-within{outline:2px solid #1f1f1f;outline-offset:-1px}
.console-chonk .cc-hote canvas.tire{cursor:grabbing}
.console-chonk .cc-hote canvas.fige{cursor:default}
.console-chonk .cc-statut{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(100%)}`;

const MACHINE = `<div class="machine"><div class="cadre"><canvas width="160" height="144" tabindex="0"></canvas></div>
<div class="manette" aria-label="Commandes de jeu"><div class="croix"><button type="button" data-k="haut" aria-label="Haut"></button><button type="button" data-k="gauche" aria-label="Gauche"></button><button type="button" data-k="droite" aria-label="Droite"></button><button type="button" data-k="bas" aria-label="Bas"></button></div>
<button type="button" data-k="start" aria-label="Start">START</button>
<div class="actions"><button type="button" data-k="b" aria-label="B">B</button><button type="button" data-k="a" aria-label="A">A</button></div></div></div>`;

const fusion = (a, b) => {
  if (b == null) return a;
  if (typeof a !== 'object' || Array.isArray(a) || typeof b !== 'object' || Array.isArray(b)) return b;
  const o = { ...a }; for (const k of Object.keys(b)) o[k] = fusion(a[k], b[k]); return o;
};
const gpuPresent = () => !!navigator.gpu || (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
// La couleur derrière la console : le premier fond opaque en remontant, sinon blanc.
function fondSous(el) {
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const c = getComputedStyle(n).backgroundColor;
    if (c && !/^(transparent|rgba\(.*,\s*0\))$/.test(c)) return c;
  }
  return '#ffffff';
}
const charger = src => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('chargement ' + src)); document.head.appendChild(s); });

/**
 * Monte la console dans `conteneur` et lance le jeu.
 * @param {HTMLElement} conteneur
 * @param {object|string} [reglages] objet, ou adresse d'un JSON de réglages (voir reglages.json)
 * @returns {Promise<object>} la poignée : vue(), coque(), etat(), arreter()
 */
export async function monter(conteneur, reglages = {}) {
  if (!(conteneur instanceof HTMLElement)) throw new TypeError('monter : conteneur attendu');
  let base = location.href;
  if (typeof reglages === 'string') { base = new URL(reglages, location.href).href; reglages = await (await fetch(base)).json(); }
  const R = fusion(DEFAUT, reglages);
  // jeu : « chonk », une fonction, ou l'adresse d'un module dont l'export par défaut est cette fonction
  // (relative au JSON de réglages s'il y en a un, sinon à la page).
  if (typeof R.jeu === 'string' && R.jeu !== 'chonk') R.jeu = (await import(new URL(R.jeu, base).href)).default;
  const emettre = (nom, detail = {}) => conteneur.dispatchEvent(new CustomEvent(nom, { detail, bubbles: true }));
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chonk = R.jeu === 'chonk';
  if (!chonk && typeof R.jeu !== 'function') throw new TypeError('monter : jeu doit valoir « chonk » ou être une fonction');
  if (chonk && (window.__chonkJeu || document.querySelector('.console-chonk[data-jeu=chonk]'))) throw new Error('monter : un seul jeu « chonk » par page');

  if (!document.getElementById('console-chonk-css')) {
    const st = document.createElement('style'); st.id = 'console-chonk-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  const racine = document.createElement('div');
  racine.className = 'console-chonk';
  racine.dataset.jeu = chonk ? 'chonk' : 'libre';
  racine.innerHTML = MACHINE + '<div class="cc-hote"></div><p class="cc-statut" aria-live="polite"></p>';
  conteneur.appendChild(racine);
  const machine = racine.querySelector('.machine'), ecran = machine.querySelector('canvas');
  const hote = racine.querySelector('.cc-hote'), statut = racine.querySelector('.cc-statut');
  const bouton2d = k => machine.querySelector(`button[data-k="${k}"]`);
  if (R.modele.forme === 'large' || R.modele.forme === 'haut') machine.dataset.forme = R.modele.forme;
  ecran.setAttribute('aria-label', R.titre || 'Console de jeu');

  // Taille de la console plate : le plus grand multiple entier de l'écran 160 × 144 qui tient
  // dans la largeur du conteneur et dans la hauteur de la fenêtre (manette comprise).
  const tailler = () => {
    const w = conteneur.clientWidth || 400;
    racine.style.setProperty('--taille', String(Math.max(1, Math.min(4, Math.floor((w - 60) / 160), Math.floor((innerHeight - 200) / 144)))));
  };
  const roTaille = new ResizeObserver(tailler); roTaille.observe(conteneur); addEventListener('resize', tailler); tailler();

  // Coque : « auto » suit le thème du système (sombre : noire, clair : blanche).
  const sombre = matchMedia('(prefers-color-scheme: dark)');
  let coqueChoisie = R.modele.coque;
  const coqueVue = () => coqueChoisie === 'noire' || coqueChoisie === 'blanche' ? coqueChoisie : sombre.matches ? 'noire' : 'blanche';
  const fond = () => R.fond && R.fond !== 'auto' ? R.fond : fondSous(conteneur.parentElement || conteneur);
  let scene = null, moteur = 'plat', vue = R.modele.vue === '3d' ? '3d' : '2d';
  const poserCoque = () => { const c = coqueVue(); racine.dataset.coque = c; scene?.coque(c); scene?.fond(fond()); };
  const surTheme = () => { if (coqueChoisie === 'auto') { poserCoque(); emettre('console:coque', { coque: coqueVue() }); } };
  sombre.addEventListener('change', surTheme);
  poserCoque();

  // Entrées : clavier, touches 2D et touches 3D (la scène envoie les mêmes KeyboardEvent), réunies en boutons.
  // Le Chonk a ses touches à lui, écoutées sur toute la page : on les reprend telles quelles.
  const clavier = chonk ? { ...DEFAUT.clavier, portee: 'page', a: ['KeyZ', 'Space', 'KeyK'], b: ['KeyX', 'KeyJ'] } : R.clavier;
  const parCode = {}; for (const b of BOUTONS) for (const c of [].concat(clavier[b] || [])) parCode[c] = b;
  const codes = Object.fromEntries(BOUTONS.map(b => [b, [].concat(clavier[b] || [])[0]]));
  const tenus = new Map(), compte = {};
  let partie = null;
  const signaler = (b, appuye) => { try { partie?.bouton?.(b, appuye); } catch (e) { console.error('jeu.bouton', e); } emettre('console:bouton', { bouton: b, appuye }); };
  function presser(src, b) {
    if (tenus.has(src)) return; tenus.set(src, b); compte[b] = (compte[b] || 0) + 1;
    if (compte[b] === 1) { if (!chonk) bouton2d(b)?.classList.add('actif'); signaler(b, true); }
  }
  function relacher(src) {
    const b = tenus.get(src); if (!b) return; tenus.delete(src);
    if (--compte[b] === 0) { if (!chonk) bouton2d(b)?.classList.remove('actif'); signaler(b, false); }
  }
  const toutRelacher = () => { for (const s of [...tenus.keys()]) relacher(s); };
  const pourNous = ev => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return false;
    if (ev.target?.closest?.('input,textarea,select,[contenteditable]')) return false;
    // window = la scène 3D ; sinon, selon la portée, la page entière ou seulement le focus dans la console.
    return ev.target === window || clavier.portee === 'page' || racine.contains(document.activeElement);
  };
  const clavierBas = ev => { const b = parCode[ev.code]; if (!b || !pourNous(ev)) return; if (!chonk) ev.preventDefault(); if (!ev.repeat) presser('k:' + ev.code, b); };
  const clavierHaut = ev => relacher('k:' + ev.code);
  addEventListener('keydown', clavierBas); addEventListener('keyup', clavierHaut);
  const doigtBas = ev => { const b = ev.target.closest?.('button[data-k]'); if (!b || !machine.contains(b)) return; if (!chonk) { ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch {} } presser('p:' + ev.pointerId, b.dataset.k); };
  const doigtHaut = ev => relacher('p:' + ev.pointerId);
  machine.addEventListener('pointerdown', doigtBas);
  addEventListener('pointerup', doigtHaut, true); addEventListener('pointercancel', doigtHaut, true);
  addEventListener('blur', toutRelacher);
  if (!chonk) ecran.addEventListener('pointerdown', ev => { presser('p:' + ev.pointerId, 'a'); });

  // Le jeu.
  let boucle = 0, sondage = 0, t0 = 0;
  const ctx = ecran.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  if (chonk) {
    if (!document.getElementById('bande')) {
      const d = await (await fetch(new URL('niveaux.json?v=' + V, ICI))).json();
      if (Array.isArray(R.palette)) d.p.palette = R.palette;
      const s = document.createElement('script'); s.type = 'application/json'; s.id = 'bande'; s.textContent = JSON.stringify(d); document.body.appendChild(s);
    }
    ecran.setAttribute('role','application');
    ecran.setAttribute('aria-description','Flèches pour se déplacer, Espace pour valider ou sauter, X pour le pouvoir ou le retour, Entrée pour valider ou faire pause.');
    ecran.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowUp ArrowDown Space X Enter P Escape');
    statut.id = statut.id || (document.getElementById('statut') ? '' : 'statut');
    await charger(new URL('jeu.js?v=' + V, ICI).href);
    // Le jeu du Labo ne parle pas : on relève son état quatre fois par seconde.
    let avant = {};
    sondage = setInterval(() => {
      const e = window.__chonkJeu?.etat?.(); if (!e) return;
      if (e.ecran !== avant.ecran) {
        emettre('jeu:ecran', { ecran: e.ecran });
        if (e.ecran === 'perdu' || e.ecran === 'gagne') emettre('jeu:fin', { issue: e.ecran, points: e.points, record: e.record, nouveau: !!e.nouveau });
      }
      if (e.points !== avant.points) emettre('jeu:points', { points: e.points });
      if (e.niveau !== avant.niveau) emettre('jeu:niveau', { niveau: e.niveau });
      avant = e;
    }, 250);
  } else {
    const api = {
      ecran, ctx, largeur: 160, hauteur: 144, palette: R.palette.slice(), reduit,
      emettre: (nom, detail = {}) => {
        if (nom === 'ecran') ecran.dataset.ecran = detail.ecran ?? '';
        if (nom === 'statut') statut.textContent = detail.texte ?? '';
        emettre('jeu:' + nom, detail);
      },
    };
    partie = (await R.jeu(api)) || {};
    const image = t => {
      boucle = requestAnimationFrame(image);
      const dt = t0 ? Math.min(0.1, (t - t0) / 1000) : 1 / 60; t0 = t;
      try { partie.image?.(dt, t); } catch (e) { cancelAnimationFrame(boucle); boucle = 0; console.error('jeu.image', e); }
    };
    boucle = requestAnimationFrame(image);
  }
  const visibilite = () => {
    if (!document.hidden) return; toutRelacher(); t0 = 0;
  };
  document.addEventListener('visibilitychange', visibilite);

  // La scène : figée de face (2D) ou libre (3D). Sans WebGPU ni WebGL2, la console plate reste.
  async function monterScene() {
    if (R.modele.vue === 'plat' || !gpuPresent()) return;
    try {
      machine.inert = true;
      racine.classList.add('en-3d');
      const { monter: monter3d } = await import(new URL('console-3d-scene.js?v=' + V, ICI).href);
      scene = await monter3d(hote, ecran, { codes, reduit, coque: coqueVue(), fond: fond(), fige: vue !== '3d', accessoires: R.accessoires });
      const toile = hote.querySelector('canvas'); if (!toile) throw new Error('Écran 3D absent');
      toile.tabIndex = 0;
      for (const nom of ['role','aria-label','aria-description','aria-keyshortcuts']) {
        if (ecran.hasAttribute(nom)) toile.setAttribute(nom, ecran.getAttribute(nom));
      }
      hote.addEventListener('pointerdown', () => toile?.focus({ preventScroll: true }));
      scene.demarrer();
      moteur = scene._etat().moteur;
    } catch (err) {
      racine.classList.remove('en-3d'); machine.inert = false; scene = null; moteur = 'plat';
      emettre('console:erreur', { message: String(err?.message || err) });
      console.warn('console-chonk', err);
    }
  }
  await monterScene();
  emettre('console:pret', { moteur, vue: scene ? vue : 'plat', coque: coqueVue() });

  return {
    conteneur, ecran,
    /** '2d' (de face) ou '3d' (qu'on tourne au glisser) ; sans effet sur la console plate. */
    vue(v) {
      if (!scene || (v !== '2d' && v !== '3d') || v === vue) return vue;
      vue = v; scene.figer(v !== '3d'); emettre('console:vue', { vue: v }); return vue;
    },
    /** 'noire', 'blanche' ou 'auto'. */
    coque(c) {
      coqueChoisie = c === 'noire' || c === 'blanche' ? c : 'auto'; poserCoque();
      emettre('console:coque', { coque: coqueVue() }); return coqueVue();
    },
    etat: () => ({ moteur, vue: scene ? vue : 'plat', coque: coqueVue(), boutons: [...new Set(tenus.values())], jeu: chonk ? window.__chonkJeu?.etat?.() : partie.etat?.(), scene: scene?._etat() }),
    /** Démonte la console. Le jeu « chonk » ne se démonte pas : rechargez la page. */
    arreter() {
      cancelAnimationFrame(boucle); boucle = 0; clearInterval(sondage);
      try { partie?.arreter?.(); } catch {}
      scene?.arreter(); scene = null;
      removeEventListener('keydown', clavierBas); removeEventListener('keyup', clavierHaut);
      removeEventListener('pointerup', doigtHaut, true); removeEventListener('pointercancel', doigtHaut, true);
      removeEventListener('blur', toutRelacher); document.removeEventListener('visibilitychange', visibilite);
      sombre.removeEventListener('change', surTheme); roTaille.disconnect(); removeEventListener('resize', tailler);
      if (!chonk) racine.remove();
    },
  };
}
