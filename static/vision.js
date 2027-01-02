// Pages Vision : l'action fictive vue du dessus avec ses mesures, et les courbes à parcourir.
(() => {
  const { ENCRE, OR, BLANC, DUREE, NX, NY, PAS, CHALEUR, LIGNES, borne, doux, ballon, joueur, vitesse, taille, etiquette } = ACTION;
  const fixe = matchMedia('(prefers-reduced-motion: reduce)').matches, el = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; }, fr = (n, d = 0) => n.toFixed(d).replace('.', ',');

  // le bloc : les dix joueurs de champ ; enveloppe, largeur et longueur en mètres
  function bloc(eq, t) {
    const J = Array.from({ length: 10 }, (_, i) => joueur(eq, i + 1, t)), S = [...J].sort((a, b) => a[0] - b[0] || a[1] - b[1]), X = J.map(p => p[0]), Y = J.map(p => p[1]);
    const cote = L => { const H = []; for (const p of L) { while (H.length > 1 && (H.at(-1)[0] - H.at(-2)[0]) * (p[1] - H.at(-2)[1]) - (H.at(-1)[1] - H.at(-2)[1]) * (p[0] - H.at(-2)[0]) <= 0) H.pop(); H.push(p); } return H.slice(0, -1); };
    const [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; return { bord: [...cote(S), ...cote(S.reverse())], x0, x1, y0, y1, longueur: x1 - x0, largeur: y1 - y0, hauteur: X.reduce((a, b) => a + b) / 10 };
  }
  const SUIVIS = [7, 9, 6, 8, 4];

  // ---------- panneaux de mesures, à droite du terrain
  const PANNEAUX = {
    vitesses(z) {
      z.append(el('p', 'titre-p', 'Vitesse en direct')); const L = SUIVIS.map(i => { const l = el('div', 'jauge'), b = el('i'), v = el('b'); l.append(el('span', '', `N° ${i}`), b, v); z.append(l); return [i, b, v]; });
      return t => { for (const [i, b, v] of L) { const s = vitesse(0, i, t); b.style.transform = `scaleX(${Math.min(1, s / 32)})`; b.classList.toggle('vite', s > 20); v.textContent = `${Math.round(s)} km/h`; } };
    },
    zones(z) {
      z.append(el('p', 'titre-p', "Où joue l'équipe")); const L = ["Près du but adverse", 'Au milieu', 'Près de son but'].map(n => { const v = el('b', 'gros-c'); z.append(v, el('span', 'nom-c', n)); return v; });
      return t => { const h = CHALEUR[Math.floor(t * PAS)], S = [0, 0, 0]; h.forEach((v, k) => { S[2 - Math.floor(Math.floor(k / NY) / 5)] += v; }); const T = S[0] + S[1] + S[2] || 1; L.forEach((e, i) => { e.textContent = `${Math.round(S[i] / T * 100)} %`; }); };
    },
    bloc(z) {
      z.append(el('p', 'titre-p', "La forme de l'équipe")); const L = ['Largeur', 'Longueur', 'Distance moyenne à son but'].map(n => { const v = el('b', 'gros-c'); z.append(v, el('span', 'nom-c', n)); return v; }); z.append(el('p', 'dev', 'En développement'));
      return t => { const b = bloc(0, t); [b.largeur, b.longueur, b.hauteur].forEach((v, i) => { L[i].textContent = `${Math.round(v)} m`; }); };
    },
    positions(z) {
      z.append(el('p', 'titre-p', 'positions.csv')); const T = el('div', 'flux'); z.append(T); let d = -1, k = 0;
      const ligne = (...c) => { const l = el('p'); c.forEach(x => l.append(el('span', '', x))); return l; }; z.insertBefore(ligne('temps', 'n°', 'x (m)', 'y (m)'), T).className = 'tete-f';
      return t => { const n = Math.floor(t * 5); if (n === d) return; d = n; const i = SUIVIS[k++ % 5], p = joueur(0, i, t); T.prepend(ligne(fr(t, 1), i, fr(p[0], 1), fr(p[1], 1))); while (T.children.length > 11) T.lastChild.remove(); };
    },
  };

  // ---------- le terrain, but attaqué à droite
  for (const scene of document.querySelectorAll('.scene-v[data-modes]')) {
    const toile = scene.querySelector('canvas'), zone = scene.querySelector('.mesures'), bouton = scene.querySelector('.arret-v'), choix = [...scene.querySelectorAll('[data-m]')], MODES = scene.dataset.modes.split(' '), poids = Object.fromEntries(MODES.map((m, i) => [m, i ? 0 : 1]));
    let mode, mesure, t = fixe ? 8.6 : 1.5, avant = 0, vu = false, prevu = 0, marche = !fixe;
    const met = m => { if (m === mode) return; mode = m; zone.textContent = ''; mesure = PANNEAUX[m](zone); choix.forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); };
    function dessine() {
      const [c, W, H] = taille(toile); if (!W) return; const e = Math.min((W - 32) / 105, (H - 32) / 68), ox = W / 2 - 52.5 * e, oy = H / 2 - 34 * e, P = (x, y) => [ox + x * e, oy + (68 - y) * e], r = Math.max(4, e * 1.1), large = W > 620;
      const trace = (L, ferme) => { c.beginPath(); L.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...P(...p))); if (ferme) c.closePath(); };
      const ici = Math.min(doux(t / .6), 1 - doux((t - DUREE + .6) / .6)), { vitesses: v = 0, zones: z = 0, bloc: b = 0, positions: q = 0 } = poids;
      c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
      for (let i = 0; i < 15; i += 2) { const [X, Y] = P(i * 7, 68); c.fillStyle = 'rgba(242,184,56,.045)'; c.fillRect(X, Y, 7 * e, 68 * e); }
      if (z > .01) { const h = CHALEUR[Math.floor(t * PAS)], M = Math.max(...h) || 1; c.fillStyle = OR; for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const k = h[i * NY + j] / M; if (k < .06) continue; const [X, Y] = P(i * 7, j * 6.8 + 6.8); c.globalAlpha = z * k * .62 * ici; c.beginPath(); c.roundRect(X + 1.5, Y + 1.5, 7 * e - 3, 6.8 * e - 3, 4); c.fill(); } }
      c.globalAlpha = 1; for (const [l, col] of [[10, 'rgba(242,184,56,.07)'], [5, 'rgba(242,184,56,.15)'], [large ? 2.2 : 1.5, `rgba(242,184,56,${.95 - q * .45})`]]) { c.lineWidth = l; c.strokeStyle = col; LIGNES.forEach(L => { trace(L); c.stroke(); }); }
      if (b > .01) {
        for (const eq of [1, 0]) { const B = bloc(eq, t); c.globalAlpha = b * ici * (eq ? .1 : .2); c.fillStyle = eq ? BLANC : OR; trace(B.bord, true); c.fill(); c.globalAlpha = b * ici * (eq ? .5 : 1); c.strokeStyle = eq ? BLANC : OR; c.lineWidth = 1.6; c.setLineDash(eq ? [5, 6] : []); c.stroke(); c.setLineDash([]); }
        const B = bloc(0, t), [X0, Y1] = P(B.x0, B.y1), [X1, Y0] = P(B.x1, B.y0), xg = Math.max(8, X0 - 18), yb = Math.min(H - 8, Y0 + 18); c.globalAlpha = b * ici; c.strokeStyle = BLANC; c.lineWidth = 1.5; c.beginPath();
        for (const [a, d, f, g] of [[xg, Y1, xg, Y0], [xg - 5, Y1, xg + 5, Y1], [xg - 5, Y0, xg + 5, Y0], [X0, yb, X1, yb], [X0, yb - 5, X0, yb + 5], [X1, yb - 5, X1, yb + 5]]) { c.moveTo(a, d); c.lineTo(f, g); } c.stroke();
        etiquette(c, `${Math.round(B.largeur)} m`, xg, (Y0 + Y1) / 2 + 13, W, '#32473e', BLANC); etiquette(c, `${Math.round(B.longueur)} m`, (X0 + X1) / 2, yb + 13 > H - 4 ? H - 4 : yb + 13, W, '#32473e', BLANC);
      }
      if (v > .01) for (let i = 1; i < 11; i++) { const s = vitesse(0, i, t), w = r * (s > 20 ? 1.5 : .8); c.strokeStyle = OR; for (let j = 0; j < 24; j++) { const a = t - j * .1; if (a < .15) break; c.globalAlpha = v * ici * (1 - j / 24) * (s > 20 ? .85 : .35); c.lineWidth = w * (1 - j / 34); trace([joueur(0, i, a), joueur(0, i, a - .1)]); c.stroke(); } }
      for (const eq of [1, 0]) for (let i = 0; i < 11; i++) {
        const [X, Y] = P(...joueur(eq, i, t)), fort = !eq && i === 7; c.globalAlpha = ici * (1 - q * (fort ? 0 : .55)) * (eq ? 1 - z * .6 : 1);
        if (fort && q > .01) { const g = c.createRadialGradient(X, Y, 0, X, Y, r * 5); g.addColorStop(0, `rgba(242,184,56,${.75 * q})`); g.addColorStop(1, 'rgba(242,184,56,0)'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, r * 5, 0, 7); c.fill(); }
        c.beginPath(); if (eq) { c.arc(X, Y, r * .84, 0, 7); c.lineWidth = r * .32; c.strokeStyle = BLANC; c.stroke(); } else { c.arc(X, Y, r, 0, 7); c.fillStyle = OR; c.fill(); }
      }
      const [X, Y] = P(...ballon(t)); c.globalAlpha = ici; c.fillStyle = BLANC; c.beginPath(); c.arc(X, Y, r * .55, 0, 7); c.fill();
      if (v > .01) for (const i of large ? [9, 6, 7] : [7]) { const [x, y] = P(...joueur(0, i, t)), s = vitesse(0, i, t); c.globalAlpha = v * ici; etiquette(c, `N° ${i} · ${Math.round(s)} km/h`, x, y - r * 1.8, W, s > 20 ? OR : '#32473e', s > 20 ? ENCRE : BLANC); }
      if (q > .01) for (const i of large ? [4, 6, 8, 9, 7] : [7]) { const p = joueur(0, i, t), [x, y] = P(...p); c.globalAlpha = q * ici * (i === 7 ? 1 : .6); etiquette(c, `x ${fr(p[0], 1)}  y ${fr(p[1], 1)}`, x, y - r * 1.8, W, i === 7 ? OR : 'rgba(52,73,63,.9)', i === 7 ? ENCRE : BLANC); }
      c.globalAlpha = 1; mesure(t);
    }
    function boucle(m) {
      prevu = 0; const d = avant ? Math.min(.05, (m - avant) / 1000) : 0; avant = m; if (marche) t = (t + d) % DUREE; let bouge = marche;
      for (const k of MODES) { const but = k === mode ? 1 : 0, x = poids[k] + (but - poids[k]) * Math.min(1, d * 7); poids[k] = Math.abs(but - x) < .01 ? but : x; if (poids[k] !== but) bouge = true; }
      dessine(); if (vu && bouge) prevu = requestAnimationFrame(boucle); else avant = 0;
    }
    const relance = () => { if (!prevu) prevu = requestAnimationFrame(boucle); }, nom = () => { bouton.textContent = marche ? 'Pause' : 'Lire'; document.documentElement.classList.toggle('arret', !marche && !fixe); };
    let auto = MODES.length > 1 && !fixe ? setInterval(() => { if (vu && marche) { met(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); relance(); } }, 6500) : 0;   // change tout seul, jusqu'au premier clic
    choix.forEach(b => { b.onclick = () => { clearInterval(auto); met(b.dataset.m); if (fixe) for (const k of MODES) poids[k] = k === mode ? 1 : 0; relance(); }; });
    bouton.onclick = () => { marche = !marche; nom(); relance(); }; met(MODES[0]); nom();
    new IntersectionObserver(([x]) => { vu = x.isIntersecting; if (vu) relance(); }).observe(toile); new ResizeObserver(dessine).observe(toile); document.fonts.ready.then(dessine);
  }

  // ---------- courbes : souris, doigt ou flèches du clavier pour lire les valeurs
  const NS = 'http://www.w3.org/2000/svg', svg = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
  for (const boite of document.querySelectorAll('.courbe')) {
    const type = boite.dataset.courbe, N = 150, temps = Array.from({ length: N + 1 }, (_, i) => i / 10); let series, X, unite = '', seuils = [], etiqX, choisi, options = [], pasX = 1;
    if (type === 'vitesse') { options = SUIVIS.map(i => [`N° ${i}`, i]); choisi = 7; X = temps.slice(5, 146); unite = 'km/h'; seuils = [[20, 'haute intensité'], [25, 'sprint']]; etiqX = x => `${fr(x, 1)} s`; pasX = 3; }
    const E = type === 'points' ? JSON.parse(boite.dataset.equipes) : null; if (E) { if (!E.length) continue; options = E.map((e, i) => [e.nom, i]); choisi = 0; X = E[0].pts.map((_, i) => i); unite = 'pts'; etiqX = x => x ? `Journée ${x}` : 'Départ'; pasX = 2; }
    function calcule() {
      if (type === 'vitesse') series = [{ nom: `N° ${choisi}`, v: X.map(t => vitesse(0, choisi, t)), fort: true }];
      if (E) series = [...E.map((e, i) => ({ nom: e.nom, v: e.pts, i })).filter(s => s.i !== choisi), { nom: E[choisi].nom, v: E[choisi].pts, i: choisi, fort: true }];
    }
    const barre = el('div', 'options'), cadre = el('div', 'trace'), bulle = el('p', 'bulle'); bulle.setAttribute('role', 'status');
    if (E) { const s = el('select'); s.setAttribute('aria-label', 'Équipe'); options.forEach(([n, v]) => { const o = el('option', '', n); o.value = v; s.append(o); }); s.onchange = () => { choisi = +s.value; trace(true); }; barre.append(s); }
    else options.forEach(([n, v]) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', v === choisi); b.onclick = () => { choisi = v; barre.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); trace(true); }; barre.append(b); });
    boite.append(barre, cadre, bulle); cadre.tabIndex = 0; cadre.setAttribute('role', 'group'); cadre.setAttribute('aria-label', 'Courbe. Flèches gauche et droite pour lire les valeurs.');
    let place, lu = -1;
    function trace(anime) {
      calcule(); cadre.textContent = ''; const W = cadre.clientWidth, H = W < 600 ? 280 : 400, g = 38, d = W < 600 ? 14 : type === 'vitesse' ? 24 : 130, h = 18, b = 34; if (!W) return;
      const s = svg('svg', { width: W, height: H, 'aria-hidden': 'true' }, cadre), max = type === 'vitesse' ? 35 : Math.ceil((Math.max(...series.flatMap(l => l.v)) + 1) / 10) * 10, x = i => g + (W - g - d) * i / (X.length - 1), y = v => h + (H - h - b) * (1 - v / max);
      for (let v = 0; v <= max; v += type === 'vitesse' ? 5 : 10) { svg('path', { d: `M${g} ${y(v)}H${W - d}`, class: 'grille' }, s); svg('text', { x: g - 10, y: y(v) + 4, class: 'axe', 'text-anchor': 'end' }, s).textContent = v; }
      X.forEach((q, i) => { if (Math.abs(q % pasX) < .001 && i) svg('text', { x: x(i), y: H - 8, class: 'axe', 'text-anchor': 'middle' }, s).textContent = E ? `J${q}` : `${q} s`; });
      for (const [v, n] of seuils) { svg('path', { d: `M${g} ${y(v)}H${W - d}`, class: 'seuil' }, s); svg('text', { x: g + 6, y: y(v) - 7, class: 'axe' }, s).textContent = n; }
      for (const l of series) { const p = svg('path', { d: 'M' + l.v.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L'), class: l.fort ? 'forte' : 'fond-l', pathLength: 1 }, s); if (anime && l.fort) p.classList.add('trait'); if (d > 100 && l.fort) svg('text', { x: W - d + 12, y: y(l.v.at(-1)) + 5, class: 'bout fort' }, s).textContent = l.nom.slice(0, 15); }
      const lecteur = svg('g', { class: 'lecteur' }, s); svg('path', { d: `M0 ${h}V${H - b}` }, lecteur); const fortes = series.filter(l => l.fort).map(l => [l, svg('circle', { r: 5, class: 'pt fort' }, lecteur)]);
      place = i => { lu = borne(Math.round(i), 0, X.length - 1); lecteur.setAttribute('transform', `translate(${x(lu)} 0)`); fortes.forEach(([l, c]) => c.setAttribute('cy', y(l.v[lu]))); bulle.textContent = `${etiqX(X[lu])}  ·  ` + fortes.map(([l]) => `${l.nom} : ${Math.round(l.v[lu])} ${unite}${E ? `, ${1 + E.filter(o => o.pts[lu] > l.v[lu]).length}e aux points` : ''}`).join('  ·  ').replace(', 1e aux', ', 1er aux'); };
      place(lu < 0 ? (E ? X.length - 1 : 85) : lu); cadre.onpointermove = cadre.onpointerdown = e => place((e.clientX - cadre.getBoundingClientRect().left - g) / (W - g - d) * (X.length - 1));
    }
    cadre.onkeydown = e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); place(lu + k * (E ? 1 : 5)); } };
    let large = 0; new ResizeObserver(() => { if (cadre.clientWidth !== large) { const prem = !large; large = cadre.clientWidth; trace(prem && !fixe); } }).observe(cadre);
  }
})();
