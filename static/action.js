// L'action fictive montrée sur l'accueil et les pages Vision : où sont les joueurs et le ballon à l'instant t (15 secondes).
// Mètres : x 0-105 (sens de l'attaque), y 0-68.
const ACTION = (() => {
  const ENCRE = '#0f2920', OR = '#f2b838', BLANC = '#fff', DUREE = 15, RECUL = 40, CHAMP = .311;
  const A = [[6, 34], [30, 9], [24, 25], [24, 43], [30, 59], [42, 34], [50, 50], [62, 11], [54, 24], [68, 36], [62, 57]];
  const B = [[99, 34], [82, 55], [86, 41], [86, 27], [80, 13], [66, 56], [70, 42], [69, 28], [66, 14], [54, 40], [52, 28]];
  // [début, fin, joueur de A, départ, arrivée] : qui a le ballon, et où il l'emmène
  const T = [[0, 1.4, 3, 27, 42, 31, 40], [2.2, 3.6, 6, 47, 50, 53, 47], [4.4, 5.6, 8, 59, 25, 63, 22], [6.6, 10.6, 7, 71, 12, 94, 17], [11.3, 11.6, 9, 96, 33, 97, 33], [12, 15, -1, 106, 35.5, 106.5, 35.5]];
  const mix = (a, b, k) => a + (b - a) * k, borne = (v, a, b) => Math.max(a, Math.min(b, v)), doux = k => (k = borne(k, 0, 1), k * k * (3 - 2 * k));

  function ballon(t) {
    for (let i = 0; i < T.length; i++) {
      const [a, b, , x, y, X, Y] = T[i], p = T[i - 1];
      if (t <= a && p) { const k = (t - p[1]) / (a - p[1]); return [mix(p[5], x, k), mix(p[6], y, k), Math.sin(Math.PI * k) * 1.2]; }
      if (t <= b) { const k = (t - a) / (b - a); return [mix(x, X, k), mix(y, Y, k), 0]; }
    }
    return [106.5, 35.5, 0];
  }
  function regard(t) { let s = 0; for (let i = -4; i <= 4; i++) s += ballon(borne(t + i * .25, 0, DUREE))[0]; return borne(s / 9, 24, 86); }
  function joueur(eq, i, t) {
    const [bx, by] = (eq ? B : A)[i], r = regard(t), yb = ballon(t)[1], g = i ? 1 : .12;
    let x = bx + (r - 48) * (eq ? .3 : .42) * g + Math.sin(t * .9 + i * 2.1 + eq) * 1.1 * g, y = by + (yb - 34) * .2 * g + Math.cos(t * .7 + i * 1.7) * 1.1 * g;
    if (!eq) for (const [a, b, q, X0, Y0, X1, Y1] of T) if (q === i) {
      const w = Math.min(doux((t - a + 2.6) / 2.6), 1 - doux((t - b) / 3.2)), k = borne((t - a) / (b - a), 0, 1);
      x = mix(x, mix(X0, X1, k) - .7, w); y = mix(y, mix(Y0, Y1, k) + .5, w);
    }
    if (eq && i === 4) { const w = doux((t - 6) / 2) * (1 - doux((t - 11) / 2)), s = joueur(0, 7, t); x = mix(x, s[0] + 3.2, w); y = mix(y, s[1] + 3.4, w); }
    return [borne(x, 1, 104), borne(y, 1, 67)];
  }
  const arc = (x, y, r, a, b) => Array.from({ length: 41 }, (_, i) => { const u = mix(a, b, i / 40); return [x + r * Math.cos(u), y + r * Math.sin(u)]; });
  const LIGNES = [[[0, 0], [105, 0], [105, 68], [0, 68], [0, 0]], [[52.5, 0], [52.5, 68]], arc(52.5, 34, 9.15, 0, 2 * Math.PI), ...[[0, 0, 0], [0, 68, 1.5], [105, 0, .5], [105, 68, 1]].map(([x, y, q]) => arc(x, y, 1.8, q * Math.PI, (q + .5) * Math.PI))];
  for (const s of [0, 1]) {
    const x = d => s ? 105 - d : d, u = Math.acos(5.5 / 9.15);
    LIGNES.push([[x(0), 13.84], [x(16.5), 13.84], [x(16.5), 54.16], [x(0), 54.16]], [[x(0), 24.84], [x(5.5), 24.84], [x(5.5), 43.16], [x(0), 43.16]], arc(x(11), 34, 9.15, s ? Math.PI - u : -u, s ? Math.PI + u : u));
  }
  function taille(cv) {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), c = cv.getContext('2d');
    if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
    c.setTransform(d, 0, 0, d, 0, 0); return [c, r.width, r.height];
  }
  function etiquette(c, txt, X, Y, W, fond, encre) {
    c.font = '600 12px "Azeret Mono", monospace'; const l = c.measureText(txt).width + 18, x = borne(X - l / 2, 6, W - l - 6);
    c.fillStyle = fond; c.beginPath(); c.rect(x, Y - 27, l, 27); c.fill(); c.fillStyle = encre; c.fillText(txt, x + 9, Y - 9);
  }

  // Temps passé par l'équipe dans chaque carré de 7 m environ, au fil de l'action
  const NX = 15, NY = 10, PAS = 4, CHALEUR = [new Float32Array(NX * NY)];
  for (let k = 1; k <= DUREE * PAS; k++) {
    const h = CHALEUR[k - 1].slice();
    for (let i = 1; i < 11; i++) { const [x, y] = joueur(0, i, k / PAS); for (let a = 0; a < NX; a++) for (let b = 0; b < NY; b++) h[a * NY + b] += Math.exp(-(((a + .5) * 7 - x) ** 2 + ((b + .5) * 6.8 - y) ** 2) / 60); }
    CHALEUR.push(h);
  }
  const vitesse = (eq, i, t) => { const d = Math.max(.05, Math.min(.4, t)), p = joueur(eq, i, t), q = joueur(eq, i, t - d); return Math.hypot(p[0] - q[0], p[1] - q[1]) / d * 3.6; };
  return { ENCRE, OR, BLANC, DUREE, RECUL, CHAMP, NX, NY, PAS, CHALEUR, LIGNES, mix, borne, doux, ballon, regard, joueur, vitesse, taille, etiquette };
})();
