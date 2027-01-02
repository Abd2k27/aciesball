// Ouverture de l'accueil : l'œil s'ouvre, suit le jeu à gauche puis à droite, cligne, et l'écran s'ouvre comme une paupière.
// Une fois par visite ; un clic, une touche ou un défilement la passe ; « ?ouverture » dans l'adresse la rejoue.
// Chargé avant l'en-tête, pour que la page ne clignote pas. Sans JavaScript ou en mode « moins d'animations », rien ne s'affiche.
(() => {
  const boite = document.querySelector('.ouverture'), html = document.documentElement; if (!boite) return;
  let vue = false; const force = new URLSearchParams(location.search).has('ouverture');
  try { vue = !!sessionStorage.getItem('ouverture'); sessionStorage.setItem('ouverture', '1'); } catch { /* navigation privée stricte */ }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || (vue || location.hash) && !force) return boite.remove();
  html.classList.add('ouvre');

  const $ = s => boite.querySelector(s), fond = $('.fond-o'), bord = $('.bord-o'), oeil = $('.oeil-o'), blanc = $('.blanc-o'), coupe = $('.coupe-o'), balle = $('.balle-o'), nom = $('.nom-o'), rideau = $('.rideau-o');
  const LARGE = +boite.dataset.largeur, FIN = 780, SORTIE = 2350;                                 // largeur du nom ; durée et début de la sortie, en ms
  const borne = v => Math.min(1, Math.max(0, v)), doux = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, mix = (a, b, k) => a + (b - a) * k, entre = (t, a, b) => doux(borne((t - a) / (b - a)));
  const paupiere = (o, x = 32, y = 22, e = 1) => { const p = (u, v) => `${(x + (u - 32) * e).toFixed(2)} ${(y + v * o * e).toFixed(2)}`; return `M${p(2, 0)}C${p(12, -15)} ${p(22, -21)} ${p(32, -21)}S${p(52, -15)} ${p(62, 0)}C${p(52, 15)} ${p(42, 21)} ${p(32, 21)}S${p(12, 15)} ${p(2, 0)}z`; };
  let debut = 0, sortie = SORTIE, image = 0;

  function dessine(m) {
    debut ||= m; const t = m - debut, W = innerWidth, H = innerHeight, k = borne((t - sortie) / FIN), vol = doux(borne(k / .8)), T = Math.min(t, sortie);
    const ouvert = entre(t, 180, 560) - entre(t, 1960, 2060) + entre(t, 2080, 2250), regard = -entre(T, 640, 860) + 2 * entre(T, 980, 1290) - entre(T, 1440, 1650), mot = Math.max(entre(T, 1440, 1900), sortie < SORTIE ? 1 : 0);
    if (k) html.classList.add('sort');
    // l'œil : paupières, puis ballon qui roule dans le sens du regard
    const d = paupiere(ouvert); blanc.setAttribute('d', d); coupe.setAttribute('d', d); blanc.setAttribute('stroke-width', (2.6 * (1 - ouvert)).toFixed(2)); blanc.setAttribute('transform', `translate(32 22) scale(${entre(t, 0, 220).toFixed(3)} 1) translate(-32 -22)`);
    balle.setAttribute('transform', `translate(${(32 + regard * 11).toFixed(2)} 22) scale(${(1 - Math.abs(regard) * .12).toFixed(3)} 1) rotate(${(regard * 42).toFixed(1)}) translate(-32 -22)`);
    // place : au centre, puis vers le logo de l'en-tête
    const e = Math.min(4.2, W * .74 / (77 + LARGE)), x0 = W / 2 - mix(32, (77 + LARGE) / 2, mot) * e, y0 = H / 2 - 22 * e; let ex = x0, ey = y0, ee = e, nx = x0 + 77 * e, ny = H / 2, ne = e;
    const a = k && document.querySelector('.marque svg')?.getBoundingClientRect(), b = k && document.querySelector('.marque .nom')?.getBoundingClientRect();
    if (a && b) { ex = mix(ex, a.left, vol); ey = mix(ey, a.top + (a.height - a.width * 44 / 64) / 2, vol); ee = mix(ee, a.width / 64, vol); nx = mix(nx, b.left + b.width * .01, vol); ny = mix(ny, b.top + b.height * .5, vol); ne = mix(ne, b.width * .985 / LARGE, vol); }
    oeil.setAttribute('transform', `translate(${ex.toFixed(2)} ${ey.toFixed(2)}) scale(${ee.toFixed(4)})`);
    nom.setAttribute('transform', `translate(${nx.toFixed(2)} ${ny.toFixed(2)}) scale(${ne.toFixed(4)})`); rideau.setAttribute('width', (mot * (LARGE + 2)).toFixed(1));
    // l'écran s'ouvre comme un œil, assez grand pour découvrir les coins
    const trou = k ? paupiere(doux(k), W / 2, H / 2, (W / 60 + H / 42) * 1.05) : ''; fond.setAttribute('d', `M0 0H${W}V${H}H0z${trou}`); bord.setAttribute('d', trou);
    if (k >= 1) return finit(); image = requestAnimationFrame(dessine);
  }
  const GESTES = ['pointerdown', 'keydown', 'wheel', 'touchmove'], passe = () => { if (!debut) return finit(); const t = performance.now() - debut; if (t < sortie) sortie = t; };
  function finit() { cancelAnimationFrame(image); html.classList.remove('ouvre', 'sort'); boite.remove(); GESTES.forEach(g => removeEventListener(g, passe)); }
  GESTES.forEach(g => addEventListener(g, passe, { passive: true })); image = requestAnimationFrame(dessine);
})();
