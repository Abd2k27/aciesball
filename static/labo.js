// Le Labo : un petit schéma à manipuler par brique. Rien ne vient d'une vraie vidéo : l'action est celle d'action.js.
(() => {
  const { ENCRE, OR, BLANC, DUREE, RECUL, CHAMP, LIGNES, mix, borne, doux, ballon, regard, joueur, taille, etiquette } = ACTION;
  const fixe = matchMedia('(prefers-reduced-motion: reduce)').matches, GRIS = '#32473e', DOUX = '#abb0a4', fr = n => n.toFixed(1).replace('.', ',');
  const FIN = LIGNES.map(L => L.flatMap((p, i) => i && L.length < 9 ? Array.from({ length: 14 }, (_, j) => [mix(L[i - 1][0], p[0], (j + 1) / 14), mix(L[i - 1][1], p[1], (j + 1) / 14)]) : [p]));
  const mono = (c, txt, x, y, coul = DOUX, t = 12, cote = 'left') => { c.font = `500 ${t}px "Azeret Mono", monospace`; c.textAlign = cote; c.fillStyle = coul; c.fillText(txt, x, y); c.textAlign = 'left'; };
  const chemin = (c, P, L) => { c.beginPath(); L.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...P(...q))); };

  // la caméra au bord du terrain, dans un rectangle x0 y0 l h ; inverse : du pixel au mètre
  function camera(t, x0, y0, l, h) {
    const vue = regard(t), f = l / 2 / CHAMP, ech = y => f / (y + RECUL), loin = h * .2, haut = (h - loin) / (ech(2) - ech(68)), b = y0 + loin - haut * ech(68);
    return { P: (x, y, z = 0) => [x0 + l / 2 + (x - vue) * ech(y), b + (haut - z) * ech(y)], ech, inverse: (X, Y) => { const e = (Y - b) / haut, y = f / e - RECUL; return [(X - x0 - l / 2) / e + vue, y]; } };
  }
  function pelouse(c, P, coul) { for (let i = 0; i < 15; i++) { c.beginPath(); for (let j = 0; j < 30; j++) c[j ? 'lineTo' : 'moveTo'](...P(j < 15 ? i * 7 : i * 7 + 7, (j < 15 ? j : 29 - j) / 14 * 68)); c.fillStyle = `rgba(${coul},${i % 2 ? .035 : .085})`; c.fill(); } }
  function lignes(c, P, coul, l = 1.8) { c.strokeStyle = coul; c.lineWidth = l; for (const L of FIN) { chemin(c, P, L); c.stroke(); } }
  function silhouette(c, X, Y, h, coul) { const l = h * .24; c.fillStyle = coul; c.beginPath(); c.roundRect(X - l / 2, Y - h * .78, l, h * .78, l / 2); c.fill(); c.beginPath(); c.arc(X, Y - h * .92, l * .42, 0, 7); c.fill(); }
  function coins(c, X, Y, h, coul) { const a = h * .3, k = h * .12, x0 = X - a, x1 = X + a, y0 = Y - h * 1.12, y1 = Y + h * .08; c.strokeStyle = coul; c.lineWidth = 1.8; c.beginPath(); for (const [x, y, u, v] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { c.moveTo(x + u * k, y); c.lineTo(x, y); c.lineTo(x, y + v * k); } c.stroke(); }
  const equipe = t => { const L = []; for (const eq of [0, 1]) for (let i = 0; i < 11; i++) L.push([joueur(eq, i, t), eq, i]); return L.sort((p, q) => q[0][1] - p[0][1]); };
  function maillot(c, X, Y, s, coul) { c.fillStyle = coul; c.beginPath(); [[-.28, -.5], [-.12, -.42], [.12, -.42], [.28, -.5], [.56, -.24], [.4, -.04], [.3, -.12], [.3, .5], [-.3, .5], [-.3, -.12], [-.4, -.04], [-.56, -.24]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X + x * s, Y + y * s)); c.closePath(); c.fill(); }
  const rgb = (L, k = 1) => `rgb(${L.map(v => Math.round(v * k)).join()})`;

  // « Mesurer » suit le joueur qui reste le mieux dans l'image pendant toute l'action
  const bord = i => { let m = 0; for (let t = 0; t < DUREE; t += .25) { const [x, y] = joueur(0, i, t); m = Math.max(m, Math.abs(x - regard(t)) / (CHAMP * (y + RECUL))); } return m; }, VEDETTE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].reduce((a, b) => bord(b) < bord(a) ? b : a);

  // chaque brique dessine à l'instant t, avec v le réglage (0 à 1, ou le numéro du choix)
  const BRIQUES = {
    reperer(c, W, H, t, v) {
      const { P, ech } = camera(t, 0, 0, W, H), X0 = v * W, G = equipe(t), ici = Math.min(doux(t / .5), 1 - doux((t - DUREE + .5) / .5));
      for (const analyse of [0, 1]) {
        c.save(); c.beginPath(); c.rect(analyse ? X0 : 0, 0, analyse ? W - X0 : X0, H); c.clip();
        pelouse(c, P, analyse ? '242,184,56' : '200,205,200'); lignes(c, P, analyse ? OR : '#808b80'); c.globalAlpha = ici;
        for (const [p, eq] of G) { const [X, Y] = P(...p), h = 1.85 * ech(p[1]) * 1.25, q = analyse ? (eq ? BLANC : OR) : (eq ? '#d1d1c4' : '#949c90'); silhouette(c, X, Y, h, q); if (analyse) coins(c, X, Y, h, q); }
        const [x, y, z] = ballon(t), [X, Y] = P(x, y, z); c.fillStyle = BLANC; c.beginPath(); c.arc(X, Y, 4, 0, 7); c.fill(); c.restore();
      }
      c.fillStyle = BLANC; c.fillRect(X0 - 1, 0, 2, H); if (X0 > 70) mono(c, 'Image', 16, 26); if (W - X0 > 90) mono(c, 'Analyse', W - 16, 26, OR, 12, 'right');
    },
    mesurer(c, W, H, t, v, souris) {
      const haut = H * .5, K = camera(t, 0, 0, W, haut); let p = joueur(0, VEDETTE, t), main = false;
      if (souris && souris[1] < haut) { const q = K.inverse(...souris); if (q[0] >= 0 && q[0] <= 105 && q[1] >= 0 && q[1] <= 68) { p = q; main = true; } }
      c.save(); c.beginPath(); c.rect(0, 0, W, haut); c.clip(); pelouse(c, K.P, '242,184,56'); lignes(c, K.P, OR, 1.6);
      for (const [q, eq] of equipe(t)) silhouette(c, ...K.P(...q), 1.85 * K.ech(q[1]) * 1.25, eq ? '#c0c2b6' : '#977f2e');
      const [X, Y] = K.P(...p); c.strokeStyle = BLANC; c.lineWidth = 2; c.beginPath(); c.ellipse(X, Y, 15, 7, 0, 0, 7); c.stroke(); c.restore();
      c.fillStyle = '#294036'; c.fillRect(0, haut, W, 1);
      const e = Math.min((W - 32) / 105, (H - haut - 32) / 68), ox = W / 2 - 52.5 * e, oy = haut + (H - haut) / 2 - 34 * e, D = (x, y) => [ox + x * e, oy + (68 - y) * e];
      lignes(c, D, '#75692b', 1.4); for (const eq of [0, 1]) for (let i = 0; i < 11; i++) { c.fillStyle = eq ? '#808b80' : '#977f2e'; c.beginPath(); c.arc(...D(...joueur(eq, i, t)), 3, 0, 7); c.fill(); }
      const [A, B] = D(...p); c.strokeStyle = OR; c.lineWidth = 1; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(X, Y); c.lineTo(A, B); c.moveTo(A, D(0, 68)[1]); c.lineTo(A, D(0, 0)[1]); c.moveTo(D(0, 0)[0], B); c.lineTo(D(105, 0)[0], B); c.stroke(); c.setLineDash([]);
      c.fillStyle = OR; c.beginPath(); c.arc(A, B, 6, 0, 7); c.fill(); etiquette(c, `${main ? '' : `N° ${VEDETTE} · `}${fr(p[0])} m, ${fr(p[1])} m`, A, B - 12, W, OR, ENCRE);
    },
    equipes(c, W, H, t, v) {
      const T = [[[242,184,56], 'A'], [[240, 242, 238], 'B'], [[242,184,56], 'A'], [[240, 242, 238], 'B'], [[255, 122, 60], 'Arb.']], n = W < 480 ? 5 : 5, l = W / n, s = Math.min(l * .62, H * .3), X0 = v * W, y = H * .3;
      for (let i = 0; i < 15; i++) { c.fillStyle = `rgba(242,184,56,${i % 2 ? .03 : .075})`; c.fillRect(i * W / 15, 0, W / 15 + 1, H * .56); }
      c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, X0, H * .56); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(X0, 0, 1.5, H * .56);
      if (X0 > 90) mono(c, 'Ombre', 14, 24); if (W - X0 > 90) mono(c, 'Soleil', W - 14, 24, BLANC, 12, 'right');
      T.forEach(([coul, nom], i) => {
        const x = l * (i + .5), g = x - s * .56, d = x + s * .56, f = borne((X0 - g) / (d - g), 0, 1), k = 1 - .62 * f;      // part du maillot à l'ombre
        c.save(); c.beginPath(); c.rect(0, 0, X0, H); c.clip(); maillot(c, x, y, s, rgb(coul, .38)); c.restore(); c.save(); c.beginPath(); c.rect(X0, 0, W - X0, H); c.clip(); maillot(c, x, y, s, rgb(coul)); c.restore();
        const q = l * .5; c.fillStyle = rgb(coul, k); c.fillRect(x - q / 2, H * .655, q, H * .085); c.fillStyle = rgb(coul); c.fillRect(x - q / 2, H * .83, q, H * .085);
        mono(c, nom, x, H * .975, OR, W < 480 ? 11 : 13, 'center');
      });
      mono(c, "Couleur vue par la caméra", 14, H * .63); mono(c, 'Couleur corrigée, puis décision', 14, H * .805);
    },
    suivre(c, W, H, t, v) {
      const u = t % 7.5, sans = v === 1, pos = (i, a) => { const k = borne((a - .3) / 6.4, 0, 1), s = i ? 1 : -1; return [W * (.08 + .84 * k), H * (.5 + s * .3 * Math.cos(Math.PI * doux(borne((k - .22) / .56, 0, 1))) + .03 * Math.sin(a * 2 + i))]; };
      for (let i = 0; i < 15; i += 2) { c.fillStyle = 'rgba(242,184,56,.045)'; c.fillRect(i * W / 15, 0, W / 15, H); }
      const cote = a => Math.abs(pos(0, a)[1] - pos(1, a)[1]) < H * .1, croise = 3.5, apres = u > croise;
      for (const i of [0, 1]) for (let a = .3; a < Math.min(u, 6.7); a += .05) { const j = sans && a > croise ? 1 - i : i; c.strokeStyle = j ? BLANC : OR; c.globalAlpha = .75; c.lineWidth = 3; c.beginPath(); c.moveTo(...pos(i, a)); c.lineTo(...pos(i, Math.min(a + .06, u))); c.stroke(); }
      c.globalAlpha = 1; const r = Math.max(9, W * .016), colle = cote(u);
      for (const i of [0, 1]) { const [X, Y] = pos(i, u), j = sans && apres ? 1 - i : i; c.fillStyle = OR; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); c.fillStyle = ENCRE; c.font = `600 ${Math.round(r * 1.05)}px "Azeret Mono", monospace`; c.textAlign = 'center'; c.fillText(i ? 6 : 8, X, Y + r * .36); c.textAlign = 'left'; if (!colle) etiquette(c, `Joueur ${j ? 'B' : 'A'}`, X, i !== (apres ? 1 : 0) ? Y - r - 6 : Y + r + 36, W, j ? GRIS : OR, j ? BLANC : ENCRE); }
      if (colle) etiquette(c, 'Qui est qui ?', pos(0, u)[0], H * .5 - r - 24, W, BLANC, ENCRE);
      const m = !apres || colle ? '' : sans ? 'Identités échangées : les distances sont fausses' : 'Chacun garde son identité'; mono(c, W < 480 && sans && m ? 'Identités échangées' : m, 16, 26, sans ? '#ffb199' : OR);
    },
    numeros(c, W, H, t, v) {
      const L = ['?', '1', '7', '?', '7', '7', '?', '7'], n = Math.round(v * 8), S = { 7: 1, 1: 1, 17: .5 }; for (const x of L.slice(0, n)) if (x === '7') { S[7] *= 3.4; S[17] *= 1.15; } else if (x === '1') { S[1] *= 2.2; S[17] *= 1.5; }
      const tot = S[7] + S[1] + S[17], l = W / 8, s = Math.min(l * .8, H * .22), y = H * .2;
      L.forEach((x, i) => { const X = l * (i + .5); c.globalAlpha = i < n ? 1 : .22; maillot(c, X, y, s, '#3a4e44'); c.fillStyle = x === '?' ? '#6f7c72' : BLANC; c.font = `600 ${Math.round(s * .46)}px "Azeret Mono", monospace`; c.textAlign = 'center'; if (x !== '?') c.fillText(x, X, y + s * .24); c.textAlign = 'left'; mono(c, x === '?' ? (W < 480 ? '–' : 'illisible') : `lu ${x}`, X, y + s * .5 + 24, x === '7' ? OR : DOUX, W < 480 ? 10 : 12, 'center'); }); c.globalAlpha = 1;
      const g = 74, d = W - 74, y0 = H * .5, p = H * .115; [[7, 'N° 7'], [1, 'N° 1'], [17, 'N° 17']].forEach(([k, nom], i) => { const q = n ? S[k] / tot : 0, Y = y0 + i * p, ok = q > .9; mono(c, nom, 16, Y + 14, ok ? OR : BLANC, 13); c.fillStyle = '#183128'; c.fillRect(g, Y, d - g, 18); c.fillStyle = ok ? OR : '#6f7c72'; c.fillRect(g, Y, (d - g) * q, 18); mono(c, `${Math.round(q * 100)} %`, W - 14, Y + 14, ok ? OR : DOUX, 13, 'right'); });
      const x90 = g + (d - g) * .9; c.strokeStyle = BLANC; c.lineWidth = 1.4; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(x90, y0 - 12); c.lineTo(x90, y0 + 2 * p + 28); c.stroke(); c.setLineDash([]); mono(c, '90 %', x90, y0 - 18, BLANC, 12, 'center');
      const sur = n && S[7] / tot > .9; mono(c, sur ? 'N° 7 affiché' : 'Pas encore sûr : rien ne s\'affiche', 16, H - 20, sur ? OR : '#ffb199', W < 480 ? 13 : 15);
    },
    verifier(c, W, H, t, v) {
      const { P } = camera(8.4, 0, 0, W, H), d = v * 6, k = d < 1 ? 0 : d < 2 ? 1 : d < 4 ? 2 : 3; pelouse(c, P, '200,205,200'); lignes(c, P, '#f1ede0', 3);
      c.globalAlpha = .95; lignes(c, (x, y) => P(x + d, y + d * .12), k ? '#ff8a66' : OR, 2); c.globalAlpha = 1;
      etiquette(c, `Décalage : ${fr(d)} m`, 16, 43, W, BLANC, ENCRE);
      const T = ['Lignes justes : fausse alerte moins de 1 fois sur 100', 'De 1 à 2 m : signalé 29 % du temps', 'De 2 à 4 m : signalé 51 % du temps', 'Plus de 4 m : signalé 98 % du temps'][k], court = ['Fausse alerte : moins de 1 %', 'Signalé : 29 %', 'Signalé : 51 %', 'Signalé : 98 %'][k];
      etiquette(c, W < 560 ? court : T, 16, H - 16, W, k ? '#ff8a66' : OR, ENCRE);
    },
  };
  const AUTO = { reperer: t => .5 + .32 * Math.sin(t * .55), equipes: t => .5 + .5 * Math.sin(t * .5), numeros: t => borne(t % 9 / 6.5, 0, 1), verifier: t => .5 - .5 * Math.cos(t * .42) };

  for (const boite of document.querySelectorAll('[data-brique]')) {
    const nom = boite.dataset.brique, toile = boite.querySelector('canvas'), curseur = boite.querySelector('input'), choix = [...boite.querySelectorAll('[data-v]')], bouton = boite.querySelector('.arret-l');
    let t = fixe ? 8.6 : 0, h = 0, avant = 0, vu = false, prevu = 0, marche = !fixe, auto = !!curseur && !fixe, v = curseur ? curseur.value / 100 : 0, souris = null; if (nom === 'suivre' && fixe) t = 5.6;
    const dessine = () => { const [c, W, H] = taille(toile); if (!W) return; c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round'; BRIQUES[nom](c, W, H, t, v, souris); };
    function boucle(m) {
      prevu = 0; const d = avant ? Math.min(.05, (m - avant) / 1000) : 0; avant = m; if (marche) { t = (t + d) % DUREE; h += d; if (auto) { v = AUTO[nom](h); curseur.value = v * 100; } }
      dessine(); if (vu && marche) prevu = requestAnimationFrame(boucle); else avant = 0;
    }
    const relance = () => { if (!prevu) prevu = requestAnimationFrame(boucle); }, regle = x => { auto = false; v = borne(x, 0, 1); curseur.value = v * 100; relance(); };
    if (curseur) curseur.oninput = () => regle(curseur.value / 100);
    choix.forEach(b => { b.onclick = () => { v = +b.dataset.v; choix.forEach(x => x.setAttribute('aria-pressed', x === b)); if (!fixe) t = 1.8; relance(); }; });
    const bouge = e => { const r = toile.getBoundingClientRect(), p = [e.clientX - r.left, e.clientY - r.top]; if (nom === 'mesurer') { souris = p; relance(); } else if ((nom === 'reperer' || nom === 'equipes') && (e.buttons || e.type === 'pointerdown')) regle(p[0] / r.width); };
    toile.onpointermove = toile.onpointerdown = bouge; toile.onpointerleave = () => { souris = null; relance(); };
    const ecrit = () => { bouton.textContent = marche ? 'Pause' : 'Lire'; }; bouton.onclick = () => { marche = !marche; ecrit(); relance(); }; ecrit();
    new IntersectionObserver(([x]) => { vu = x.isIntersecting; if (vu) relance(); }).observe(toile); new ResizeObserver(dessine).observe(toile); document.fonts.ready.then(dessine);
  }
})();
