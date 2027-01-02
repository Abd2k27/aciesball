// Accueil : une action fictive, montrée de trois façons (positions, vitesses, zones). Plus bas, le défilement fait passer de l'image de la caméra à la vue du dessus.
// Mètres : x 0-105 (sens de l'attaque), y 0-68 ; la caméra est au bord du côté y = 0.
(() => {
  const plan = document.getElementById('terrain'), camera = document.getElementById('camera'), bouton = document.getElementById('pause'), mots = [...document.querySelectorAll('.mots span')], onglets = [...document.querySelectorAll('.modes button[data-t]')];
  const { ENCRE, OR, BLANC, DUREE, RECUL, CHAMP, NX, NY, PAS, CHALEUR, LIGNES, mix, borne, doux, ballon, regard, joueur, vitesse, taille, etiquette } = ACTION, DEBUTS = [0, 5.4, 11.2];   // début de chaque façon de montrer

  // ---------- le terrain vu du dessus, but attaqué en haut : lignes lumineuses, une équipe en points pleins, l'autre en anneaux
  const longueur = L => L.reduce((s, p, i) => i ? s + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0, 0);
  let trait = 1, fond = null, taillefond = '';   // les lignes et leur halo ne changent pas : dessinés une seule fois
  function dessus(t, ici) {
    const [c, W, H] = taille(plan), bord = W < 520 ? 14 : 26, e = Math.min((W - 2 * bord) / 68, H / 84), x0 = W - bord - 68 * e, P = (x, y) => [x0 + y * e, 26 + (105 - x) * e], r = Math.max(6, e * 1.12);
    const trace = (c, pts) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...P(...p))); c.stroke(); };
    const m = k => Math.min(doux((t - DEBUTS[k]) / .7), 1 - doux((t - (DEBUTS[k + 1] ?? 99) + .3) / .7)), vit = m(1), zone = m(2);
    const cle = `${plan.width} ${plan.height} ${trait}`;
    if (taillefond !== cle) {
      taillefond = cle; fond ??= document.createElement('canvas'); fond.width = plan.width; fond.height = plan.height;
      const f = fond.getContext('2d'), d = plan.width / W; f.scale(d, d); f.lineJoin = 'miter'; f.strokeStyle = OR; f.lineWidth = Math.max(2.2, e * .36); f.shadowColor = 'rgba(242,184,56,.75)';
      for (const flou of trait < 1 ? [10] : [26, 10]) { f.shadowBlur = flou * d; f.globalAlpha = flou > 10 ? .55 : 1; for (const L of LIGNES) { const l = longueur(L) * e; f.setLineDash(trait < 1 ? [l * trait, l] : []); trace(f, L); } }
    }
    c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round'; c.globalAlpha = 1;
    if (zone > 0) {
      const h = CHALEUR[Math.floor(t * PAS)], M = Math.max(...h);
      for (let a = 0; a < NX; a++) for (let b = 0; b < NY; b++) { const v = h[a * NY + b] / M; if (v < .08) continue; const [X, Y] = P(a * 7 + 7, b * 6.8); c.globalAlpha = zone * v * v * .6 * ici; c.fillStyle = OR; c.beginPath(); c.roundRect(X + 1.5, Y + 1.5, 6.8 * e - 3, 7 * e - 3, 4); c.fill(); }
    }
    c.globalAlpha = 1; c.drawImage(fond, 0, 0, W, H);
    for (const eq of [1, 0]) for (let i = 0; i < 11; i++) {
      const n = 26;
      if (vit > 0 && !eq) for (let j = 0; j < n; j++) { const a = t - j * .1; if (a < .15) break; c.globalAlpha = vit * ici * (1 - j / n) * (i === 7 ? .8 : .28); c.strokeStyle = OR; c.lineWidth = r * (i === 7 ? 1.1 : .6) * (1 - j / n * .7); trace(c, [joueur(0, i, a), joueur(0, i, a - .1)]); }
      c.globalAlpha = ici * (eq ? 1 - zone * .55 : 1); const [X, Y] = P(...joueur(eq, i, t)), g = c.createLinearGradient(X - r, Y, X + r, Y); c.beginPath();
      if (eq) { g.addColorStop(0, BLANC); g.addColorStop(1, '#f8d892'); c.arc(X, Y, r * .84, 0, 7); c.lineWidth = r * .32; c.strokeStyle = g; c.stroke(); }
      else { g.addColorStop(0, '#e4af37'); g.addColorStop(1, '#f6cd74'); c.arc(X, Y, r, 0, 7); c.fillStyle = g; c.fill(); }
    }
    const [X, Y] = P(...ballon(t)); c.globalAlpha = ici; c.fillStyle = BLANC; c.beginPath(); c.arc(X, Y, r * .6, 0, 7); c.fill();
    if (vit > 0) for (const i of [7, 9]) { const [x, y] = P(...joueur(0, i, t)); c.globalAlpha = vit * ici; etiquette(c, `${Math.round(vitesse(0, i, t))} km/h`, x, y - r * 1.7, W, i === 7 ? OR : '#32473e', i === 7 ? ENCRE : BLANC); }
    c.globalAlpha = 1;
  }

  // ---------- de la caméra à la vue du dessus : p va de 0 à 1 avec le défilement
  const film = document.querySelector('.film'), etapes = [...film.querySelectorAll('li')], SEUILS = [0, .2, .45, .74];
  const FIN = LIGNES.map(L => L.flatMap((p, i) => i && L.length < 9 ? Array.from({ length: 14 }, (_, j) => [mix(L[i - 1][0], p[0], (j + 1) / 14), mix(L[i - 1][1], p[1], (j + 1) / 14)]) : [p]));
  const colle = () => parseFloat(getComputedStyle(film.firstElementChild).top);      // hauteur où la bande se fixe
  let etape = -1;
  // un clic sur une étape : la page défile jusqu'au moment où elle est bien visible
  etapes.forEach((x, i) => { x.onclick = () => { const R = film.getBoundingClientRect(), p = [.04, .34, .66, .94][i]; scrollTo({ top: scrollY + R.top - colle() + p * (R.height - film.firstElementChild.offsetHeight), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }; });
  function vueFilm(t, ici) {
    const [c, W, H] = taille(camera), R = film.getBoundingClientRect(), p = borne((colle() - R.top) / Math.max(1, R.height - film.firstElementChild.offsetHeight), 0, 1);
    const suivi = doux((p - .16) / .1), k = doux((p - .42) / .26), chiffres = doux((p - .74) / .1);
    const vue = regard(t), f = W / 2 / CHAMP, ech = y => f / (y + RECUL), loin = H * .2, haut = (H - loin) / (ech(2) - ech(68)), y0 = loin - haut * ech(68), e = Math.min((W - 36) / 105, (H - 60) / 68);
    const P = (x, y, z = 0) => [mix(W / 2 + (x - vue) * ech(y), W / 2 + (x - 52.5) * e, k), mix(y0 + (haut - z) * ech(y), H / 2 + (34 - y) * e, k)];
    const trace = pts => { c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...P(...q))); c.stroke(); };
    c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
    for (let i = 0; i < 15; i++) {                  // bandes de pelouse
      c.beginPath(); for (let j = 0; j < 30; j++) c[j ? 'lineTo' : 'moveTo'](...P(j < 15 ? i * 7 : i * 7 + 7, (j < 15 ? j : 29 - j) / 14 * 68));
      c.fillStyle = `rgba(242,184,56,${i % 2 ? .035 : .085})`; c.fill();
    }
    for (const [l, col] of [[11, 'rgba(242,184,56,.07)'], [5, 'rgba(242,184,56,.16)'], [mix(1.5, 2.4, k), 'rgba(242,184,56,.95)']]) { c.lineWidth = l; c.strokeStyle = col; FIN.forEach(L => trace(L)); }
    if (k < 1) { c.globalAlpha = 1 - k; c.lineWidth = 2.5; for (const x of [0, 105]) trace([[x, 30.34, 0], [x, 30.34, 2.44], [x, 37.66, 2.44], [x, 37.66, 0]]); }
    if (chiffres) for (let i = 1; i < 11; i++) for (let j = 0; j < 24; j++) { const a = t - j * .1; if (a < .15) break; c.globalAlpha = chiffres * ici * (1 - j / 24) * .7; c.strokeStyle = OR; c.lineWidth = e * 1.1 * (1 - j / 34); trace([joueur(0, i, a), joueur(0, i, a - .1)]); }
    const L = []; for (const eq of [0, 1]) for (let i = 0; i < 11; i++) L.push([joueur(eq, i, t), eq, i]); L.sort((p, q) => q[0][1] - p[0][1]);
    const r = Math.max(4.5, e * 1.15);
    for (const [q, eq, i] of L) {
      const [X, Y] = P(...q), h = ech(q[1]) * 2.3, l = h * .24; if (X < -40 || X > W + 40) continue;
      if (k < 1) {
        c.globalAlpha = ici * (1 - k); c.fillStyle = eq ? '#fbf9f4' : OR;
        c.beginPath(); c.roundRect(X - l / 2, Y - h * .78, l, h * .78, l / 2); c.fill(); c.beginPath(); c.arc(X, Y - h * .92, l * .42, 0, 7); c.fill();
        if (suivi) { const s = 1.5 - suivi * .5, w = h * .56 * s, g = h * 1.2 * s, q = w * .3, x = X - w / 2, y = Y - h * .52 - g / 2; c.globalAlpha *= suivi; c.strokeStyle = eq ? BLANC : OR; c.lineWidth = 1.8; c.beginPath(); for (const [a, b, u, v] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + g, 1, -1], [x + w, y + g, -1, -1]]) { c.moveTo(a + u * q, b); c.lineTo(a, b); c.lineTo(a, b + v * q); } c.stroke(); }
      }
      if (k > 0) { c.globalAlpha = ici * k; c.beginPath(); if (eq) { c.arc(X, Y, r * .84, 0, 7); c.lineWidth = r * .32; c.strokeStyle = BLANC; c.stroke(); } else { c.arc(X, Y, r, 0, 7); c.fillStyle = OR; c.fill(); } }
    }
    const b = ballon(t), [X, Y] = P(b[0], b[1], b[2] + .3); c.globalAlpha = ici; c.fillStyle = BLANC; c.beginPath(); c.arc(X, Y, mix(Math.max(3, ech(b[1]) * .22), r * .6, k), 0, 7); c.fill();
    for (const i of [7, 9, 6]) { const q = joueur(0, i, t), [X, Y] = P(...q), v = i === 7 ? suivi : chiffres; if (!v || X < 0 || X > W) continue; c.globalAlpha = ici * v; etiquette(c, `N° ${i} · ${Math.round(vitesse(0, i, t))} km/h`, X, Y - mix(ech(q[1]) * 2.9, r * 1.8, k), W, i === 7 ? OR : '#32473e', i === 7 ? ENCRE : BLANC); }
    c.globalAlpha = 1; film.style.setProperty('--p', p);
    const n = SEUILS.findLastIndex(s => p >= s); if (n !== etape) { etape = n; etapes.forEach((x, i) => { x.classList.toggle('ici', i === n); x.querySelector('button').setAttribute('aria-current', i === n ? 'step' : 'false'); }); }
  }

  let actif = -1;
  function dessine(t) {
    if (!plan.clientWidth) return;   // page quittée
    const ici = (trait < 1 ? doux((trait - .5) * 2) : 1) * Math.min(doux(t / .6), 1 - doux((t - DUREE + .6) / .6)), k = DEBUTS.findLastIndex(d => t >= d);
    if (vus.has(plan)) dessus(t, ici); if (vus.has(camera)) vueFilm(t, ici);
    if (k !== actif) { mots.forEach((m, i) => { m.className = i === k ? 'la' : i === actif ? 'sort' : ''; }); onglets.forEach((o, i) => o.setAttribute('aria-pressed', i === k)); actif = k; }
  }
  const vus = new Set([plan, camera]);
  let t = matchMedia('(prefers-reduced-motion: reduce)').matches ? 9 : 1, avant = 0, marche = t === 1, prevu = 0;
  function boucle(m) { prevu = 0; if (!marche || !vus.size || !plan.isConnected) { avant = 0; return; } if (avant) t = (t + Math.min(.05, (m - avant) / 1000)) % DUREE; if (trait < 1) trait = Math.min(1, trait + Math.min(100, m - avant) / 1200); avant = m; dessine(t); prevu = requestAnimationFrame(boucle); }
  const relance = () => { if (!prevu) prevu = requestAnimationFrame(boucle); }, nom = () => { bouton.textContent = marche ? 'Pause' : 'Lire'; document.documentElement.classList.toggle('arret', !marche); };
  if (marche) trait = .01; addEventListener('scroll', () => { if (!marche) dessine(t); }, { passive: true });
  document.querySelector('.modes').hidden = false; nom(); bouton.onclick = () => { marche = !marche; nom(); relance(); };
  onglets.forEach((o, i) => { o.onclick = () => { t = DEBUTS[i] + (i ? .8 : 1) + (marche ? 0 : 2); dessine(t); }; });
  dessine(t); const redim = new ResizeObserver(() => { vus.add(plan).add(camera); dessine(t); }); redim.observe(plan); redim.observe(camera);
  const oeil = new IntersectionObserver(E => { E.forEach(e => vus[e.isIntersecting ? 'add' : 'delete'](e.target)); relance(); }); oeil.observe(plan); oeil.observe(camera);
  document.fonts.ready.then(() => dessine(t));
})();
