// Page Analyses : filtres, et lecteur qui pose notre vraie analyse (static/analyses/*.json) sur la vraie vidéo.
(() => {
  const filtres = document.querySelector('.filtres');
  if (filtres) { filtres.hidden = false; const B = [...filtres.children]; B.forEach((b, i) => { b.onclick = () => { B.forEach(x => x.setAttribute('aria-pressed', x === b)); document.querySelectorAll('.articles [data-tags]').forEach(a => { a.hidden = i > 0 && !a.dataset.tags.split('|').includes(b.textContent); }); }; }); }
  if (typeof ACTION === 'undefined') return;
  const { ENCRE, OR, BLANC, LIGNES, borne, taille, etiquette } = ACTION, ROUGE = '#ff5a3c', ORANGE = '#ff8a5c', CIEL = '#7cc7ff', GRIS = '#32473e';
  const fixe = matchMedia('(prefers-reduced-motion: reduce)').matches, souris = matchMedia('(hover: hover)').matches && !navigator.connection?.saveData;
  const el = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; }, fr = (n, d = 0) => n.toFixed(d).replace('.', ','), mix = (a, b, k) => a + (b - a) * k;
  function enveloppe(P) { const S = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cote = L => { const H = []; for (const p of L) { while (H.length > 1 && (H.at(-1)[0] - H.at(-2)[0]) * (p[1] - H.at(-2)[1]) - (H.at(-1)[1] - H.at(-2)[1]) * (p[0] - H.at(-2)[0]) <= 0) H.pop(); H.push(p); } return H.slice(0, -1); }; return P.length > 2 ? [...cote(S), ...cote(S.reverse())] : P; }
  const lisse = L => L.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(L.length - 1, i + 3); j++) if (L[j] != null) { s += L[j]; n++; } return n ? s / n : 0; });

  const pret = async boite => {
    const D = await (await fetch(boite.dataset.src)).json(), video = boite.querySelector('video'), calque = boite.querySelector('.calque'), radar = boite.querySelector('.radar canvas') || calque, zone = boite.querySelector('.mesures'), bouton = boite.querySelector('.arret-l'), lance = boite.querySelector('.lance'), temps = boite.querySelector('.temps');
    const FIN = (D.n - 1) * D.pas, MODES = boite.dataset.modes.split(' '), choix = [...boite.querySelectorAll('[data-m]')], boiteC = boite.querySelector('.courbe-l');
    let mode, mesure, t = 0, vu = false, prevu = 0, avant = 0, marche = false;
    const coul = j => j.role === 'arbitre' ? CIEL : j.role === 'gardien' ? '#c9a6ff' : j.eq === 'B' ? OR : BLANC;
    // tout le monde à l'instant t : x, y en mètres, vitesse, puis pied, largeur et hauteur dans l'image, et 1 si l'identité est fausse
    const monde = t => { const f = borne(t / D.pas, 0, D.n - 1), a = Math.floor(f), b = Math.min(a + 1, D.n - 1), k = f - a, L = []; for (const j of D.joueurs) { const p = j.p[a], q = j.p[b]; if (p && q) L.push([p.slice(0, 7).map((v, i) => mix(v, q[i] ?? v, k)), j, p[7]]); else if (p && k < .5) L.push([p, j, p[7]]); } return L; };
    const joue = L => L.filter(x => x[1].role === 'joueur'), equipe = (L, eq) => joue(L).filter(x => x[1].eq === eq), etendue = (E, i) => E.length ? Math.max(...E.map(x => x[0][i])) - Math.min(...E.map(x => x[0][i])) : 0;
    const douteux = t => D.douteux.some(([a, b]) => t >= a && t < b);
    const SERIES = {}; for (const [n, i] of [['longueur', 0], ['largeur', 1]]) SERIES[n] = ['B', 'A'].map(eq => lisse(Array.from({ length: D.n }, (_, k) => { const E = D.joueurs.filter(j => j.role === 'joueur' && j.eq === eq && j.p[k]).map(j => [j.p[k]]); return E.length > 8 ? etendue(E, i) : null; })));
    const valeur = (n, e, t) => SERIES[n][e][Math.round(borne(t / D.pas, 0, D.n - 1))];

    const gros = (n, c) => { const v = el('b', 'gros-c'); zone.append(v, el('span', 'nom-c', n)); if (c) v.style.color = c; return v; }, note = x => zone.append(el('p', 'note-l', x));
    const PANNEAUX = {
      joueurs() { const v = gros('joueurs et gardiens suivis en ce moment'); note('Or : équipe en bleu. Blanc : équipe en blanc. Bleu ciel : arbitres et juges de touche.'); return L => { v.textContent = L.filter(x => x[1].role !== 'arbitre').length; }; },
      vitesses() { zone.append(el('p', 'titre-p', 'Les plus rapides en ce moment')); const R = [0, 1, 2, 3, 4].map(() => { const l = el('div', 'jauge'), a = el('span'), b = el('i'), c = el('b'); l.append(a, b, c); zone.append(l); return [a, b, c]; }); let d = -1; return L => { const s = Math.floor(t * 4); if (s === d) return; d = s; const T = joue(L).sort((a, b) => b[0][2] - a[0][2]); R.forEach(([a, b, c], i) => { const x = T[i]; if (!x) return; a.textContent = x[1].eq === 'B' ? 'Bleu' : 'Blanc'; b.style.transform = `scaleX(${Math.min(1, x[0][2] / 32)})`; b.classList.toggle('vite', x[0][2] > 20); c.textContent = `${Math.round(x[0][2])} km/h`; }); }; },
      terrain() { gros('mètres : le terrain connu, posé sur l\'image').textContent = '105 × 68'; note('Les lignes dorées sont calculées. Elles doivent tomber sur les lignes blanches.'); return () => {}; },
      image() { note('La vidéo telle que la caméra l\'a filmée. En dessous, la vue du dessus calculée par le programme.'); return () => {}; },
      bloc() { zone.append(el('p', 'titre-p', 'Largeur × longueur')); const a = gros('équipe en bleu', OR), b = gros('équipe en blanc'); return () => { [a, b].forEach((v, e) => { v.textContent = `${Math.round(valeur('largeur', e, t))} × ${Math.round(valeur('longueur', e, t))} m`; }); }; },
      identites() { const v = gros('joueurs confondus en ce moment', ROUGE); note('Rouge : le programme suit un autre joueur que celui du départ.'); return L => { v.textContent = L.filter(x => x[2]).length; }; },
      vue() { const v = gros('joueurs visibles, sur 22'), s = el('p', 'note-l'); zone.append(s); return L => { v.textContent = L.filter(x => x[1].role !== 'arbitre').length; const d = douteux(t); s.textContent = d ? 'Repérage douteux : ce moment sort des statistiques.' : 'Repérage fiable.'; s.style.color = d ? ORANGE : OR; }; },
    };
    const met = m => { mode = m; zone.textContent = ''; mesure = PANNEAUX[m](); choix.forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); dessine(); };

    function image(L) {                                // le calque sur la vidéo, avec le même cadrage que object-fit: cover
      const [c, W, H] = taille(calque); if (!W) return; c.clearRect(0, 0, W, H); if (mode === 'image') return;
      const [fw, fh] = D.fenetre, s = Math.max(W / fw, H / fh), f = borne(t / D.pas, 0, D.n - 1), a = D.cam[Math.floor(f)], b = D.cam[Math.min(D.n - 1, Math.floor(f) + 1)], cx = mix(a[0], b[0], f % 1), cy = mix(a[1], b[1], f % 1), P = (u, v) => [(u - cx) * s + (W - fw * s) / 2, (v - cy) * s + (H - fh * s) / 2];
      c.lineJoin = c.lineCap = 'round'; const chemin = X => { c.beginPath(); X.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...P(...q))); };
      if (mode === 'terrain') { for (const [l, col] of [[7, 'rgba(242,184,56,.25)'], [2.4, OR]]) { c.lineWidth = l; c.strokeStyle = col; for (const X of D.lignes) { chemin(X); c.stroke(); } } return; }
      if (mode === 'bloc') for (const [eq, col] of [['A', BLANC], ['B', OR]]) { const E = enveloppe(equipe(L, eq).map(x => [x[0][3], x[0][4]])); chemin(E); c.closePath(); c.globalAlpha = .2; c.fillStyle = col; c.fill(); c.globalAlpha = 1; c.lineWidth = 2.2; c.strokeStyle = col; c.stroke(); }
      if (mode === 'vitesses') for (const [p, j] of joue(L)) { const k = Math.floor(f), R = []; for (let i = Math.max(0, k - 9); i <= k; i++) if (j.p[i]) R.push([j.p[i][3], j.p[i][4]]); R.push([p[3], p[4]]); c.strokeStyle = coul(j); for (let i = 1; i < R.length; i++) { c.globalAlpha = i / R.length * .9; c.lineWidth = 1 + 4 * i / R.length; chemin([R[i - 1], R[i]]); c.stroke(); } c.globalAlpha = 1; }
      const rapides = mode === 'vitesses' ? new Set(joue(L).filter(x => x[0][2] > 14).sort((a, b) => b[0][2] - a[0][2]).slice(0, W < 600 ? 3 : 6).map(x => x[1])) : null;
      for (const [p, j, faux] of L) {
        const [X, Y] = P(p[3], p[4]), h = p[6] * s * 1.12, l = Math.max(p[5] * s, h * .42) * .62, k = Math.max(4, h * .2), q = mode === 'identites' ? (faux ? ROUGE : 'rgba(255,255,255,.8)') : coul(j); if (X < -20 || X > W + 20) continue;
        if (mode === 'identites' && j.role === 'arbitre') continue;
        c.strokeStyle = q; c.lineWidth = W < 600 ? 1.5 : 2; c.beginPath(); for (const [x, y, u, v] of [[X - l, Y - h, 1, 1], [X + l, Y - h, -1, 1], [X - l, Y + 3, 1, -1], [X + l, Y + 3, -1, -1]]) { c.moveTo(x + u * k, y); c.lineTo(x, y); c.lineTo(x, y + v * k); } c.stroke();
        if (rapides?.has(j)) etiquette(c, `${Math.round(p[2])} km/h`, X, Y - h - 4, W, p[2] > 20 ? OR : GRIS, p[2] > 20 ? ENCRE : BLANC);
      }
    }
    function dessus(L) {
      const [c, W, H] = taille(radar); if (!W) return; const e = Math.min((W - 28) / 105, (H - 28) / 68), ox = W / 2, oy = H / 2, P = (x, y) => [ox + x * e, oy + y * e], r = Math.max(4, e * 1.05), d = douteux(t), base = d ? ORANGE : OR; c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
      const chemin = (X, f) => { c.beginPath(); X.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...P(...q))); if (f) c.closePath(); };
      for (let i = 0; i < 15; i += 2) { const [X, Y] = P(i * 7 - 52.5, -34); c.fillStyle = 'rgba(242,184,56,.045)'; c.fillRect(X, Y, 7 * e, 68 * e); }
      const v = D.vue?.[Math.round(borne(t / D.pas, 0, D.n - 1))]; if (v) { c.save(); c.beginPath(); c.rect(...P(-52.5, -34), 105 * e, 68 * e); c.clip(); chemin(v, true); c.fillStyle = d ? 'rgba(255,138,92,.2)' : 'rgba(255,255,255,.12)'; c.fill(); c.setLineDash([5, 6]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.4; c.stroke(); c.restore(); c.setLineDash([]); }
      c.strokeStyle = base; for (const [l, o] of [[7, .1], [1.7, .85]]) { c.lineWidth = l; c.globalAlpha = o; for (const X of LIGNES) { chemin(X.map(([x, y]) => [x - 52.5, y - 34])); c.stroke(); } } c.globalAlpha = 1;
      if (mode === 'bloc') for (const [eq, col] of [['A', BLANC], ['B', OR]]) { chemin(enveloppe(equipe(L, eq).map(x => x[0].slice(0, 2))), true); c.globalAlpha = .18; c.fillStyle = col; c.fill(); c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = 1.6; c.stroke(); }
      if (mode === 'vitesses' || mode === 'vue') for (const [, j] of joue(L)) { const k = Math.floor(t / D.pas), X = []; for (let i = Math.max(0, k - 10); i <= k; i++) if (j.p[i]) X.push(j.p[i]); c.strokeStyle = coul(j); c.globalAlpha = .45; c.lineWidth = r * .7; chemin(X.map(p => p.slice(0, 2))); c.stroke(); c.globalAlpha = 1; }
      for (const [p, j, faux] of L) { if (mode === 'identites' && j.role === 'arbitre') continue; const [X, Y] = P(p[0], p[1]); c.fillStyle = mode === 'identites' ? (faux ? ROUGE : BLANC) : coul(j); c.beginPath(); c.arc(X, Y, j.role === 'arbitre' ? r * .6 : r, 0, 7); c.fill(); }
    }
    const courbe = boiteC && (() => {
      const toile = boiteC.querySelector('canvas'), B = [...boiteC.querySelectorAll('[data-c]')]; let quoi = 'largeur'; const G = 44, DR = 16, HT = 14, BA = 30;
      B.forEach(b => { b.onclick = () => { quoi = b.dataset.c; B.forEach(x => x.setAttribute('aria-pressed', x === b)); dessine(); }; });
      const va = e => { const r = toile.getBoundingClientRect(); cherche(borne((e.clientX - r.left - G) / (r.width - G - DR), 0, 1) * FIN); }; toile.onpointerdown = va; toile.onpointermove = e => { if (e.buttons) va(e); };
      return () => {
        const [c, W, H] = taille(toile); if (!W) return; c.clearRect(0, 0, W, H); const x = s => G + (W - G - DR) * s / FIN, y = v => H - BA - (H - BA - HT) * v / 60; c.font = '400 12px "Azeret Mono", monospace'; c.fillStyle = '#abb0a4'; c.strokeStyle = '#294036'; c.lineWidth = 1;
        for (let v = 0; v <= 60; v += 20) { c.beginPath(); c.moveTo(G, y(v)); c.lineTo(W - DR, y(v)); c.stroke(); c.textAlign = 'right'; c.fillText(`${v} m`, G - 8, y(v) + 4); } c.textAlign = 'center'; for (let s = 0; s <= FIN + .1; s += 10) c.fillText(`${s} s`, borne(x(s), G, W - 26), H - 8); c.textAlign = 'left';
        [1, 0].forEach(e => { c.strokeStyle = e ? '#919a8f' : OR; c.lineWidth = e ? 2 : 3; c.lineJoin = 'round'; c.beginPath(); SERIES[quoi][e].forEach((v, k) => c[k ? 'lineTo' : 'moveTo'](x(k * D.pas), y(v))); c.stroke(); });
        c.strokeStyle = BLANC; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x(t), HT); c.lineTo(x(t), H - BA); c.stroke(); [1, 0].forEach(e => { c.fillStyle = e ? BLANC : OR; c.beginPath(); c.arc(x(t), y(valeur(quoi, e, t)), 5, 0, 7); c.fill(); }); etiquette(c, `${Math.round(valeur(quoi, 0, t))} m`, x(t), y(valeur(quoi, 0, t)) - 8, W, OR, ENCRE);
      };
    })();
    function dessine() { const L = monde(t); if (video) image(L); dessus(L); mesure?.(L); courbe?.(); temps.textContent = `${fr(t, 1)} s`; }
    function cherche(s) { t = s; if (video) { if (video.readyState) video.currentTime = s; else { video.addEventListener('loadedmetadata', () => { video.currentTime = s; }, { once: true }); video.load(); } } dessine(); }
    function boucle(m) { prevu = 0; if (video) t = Math.min(FIN, video.currentTime); else { t = (t + (avant ? Math.min(.05, (m - avant) / 1000) : 0)) % FIN; avant = m; } dessine(); if (marche && vu) prevu = requestAnimationFrame(boucle); else avant = 0; }
    const ecrit = () => { bouton.textContent = marche ? 'Pause' : 'Lire'; lance.hidden = marche; };
    async function mets(x) { marche = x; if (video) { if (x) { try { await video.play(); } catch { marche = false; } } else video.pause(); } ecrit(); if (marche && !prevu) prevu = requestAnimationFrame(boucle); }
    let voulu = !fixe && (souris || !video);          // sur téléphone, la vidéo attend un toucher : elle pèse quelques Mo
    bouton.onclick = lance.onclick = () => { voulu = !marche; mets(voulu); }; if (video) video.addEventListener('seeked', () => { if (!marche) { t = video.currentTime; dessine(); } });
    choix.forEach(b => { b.onclick = () => met(b.dataset.m); }); met(MODES[0]); ecrit();
    new IntersectionObserver(([x]) => { vu = x.isIntersecting; if (vu && voulu && !marche) mets(true); else if (!vu && marche) { mets(false); voulu = true; } }, { threshold: .25 }).observe(calque); new ResizeObserver(dessine).observe(boite); document.fonts.ready.then(dessine);
  };
  const io = new IntersectionObserver(L => L.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); pret(x.target); } }), { rootMargin: '400px' }); document.querySelectorAll('.lecteur').forEach(x => io.observe(x));
})();
