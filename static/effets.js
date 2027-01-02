// Ce qui bouge au défilement et à la souris. Sans JavaScript ou en mode « moins d'animations », tout est déjà visible et fixe.
(() => {
  // menu : s'ouvre au survol à la souris, au toucher sinon ; se ferme au clic dehors ou avec Échap
  for (const menu of document.querySelectorAll('.menu')) {
    let d = 0; const souris = e => e.pointerType === 'mouse', titre = menu.firstElementChild;
    menu.addEventListener('pointerenter', e => { if (souris(e)) { clearTimeout(d); menu.open = true; } }); menu.addEventListener('pointerleave', e => { if (souris(e)) d = setTimeout(() => { menu.open = false; }, 180); });
    titre.addEventListener('click', e => { if (menu.open && e.detail && matchMedia('(hover: hover)').matches) e.preventDefault(); });
    addEventListener('pointerdown', e => { if (!menu.contains(e.target)) menu.open = false; }); addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; titre.focus(); } });
    menu.addEventListener('focusout', e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false; });
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const tous = s => [...document.querySelectorAll(s)], fr = n => Math.round(n).toLocaleString('fr-FR');
  const arrete = () => document.documentElement.classList.contains('arret');

  // chiffres qui montent
  const compte = e => { const n = +e.dataset.n, d = performance.now(); (function pas(m) { const k = Math.min(1, Math.max(0, m - d) / 1600); e.textContent = fr(n * (1 - (1 - k) ** 4)); if (k < 1) requestAnimationFrame(pas); })(d); };
  // blocs qui arrivent, l'un après l'autre dans une même rangée
  const io = new IntersectionObserver(L => L.forEach(x => { if (!x.isIntersecting) return; io.unobserve(x.target); x.target.classList.remove('attend'); if (x.target.dataset.n) compte(x.target); }), { rootMargin: '0px 0px -8% 0px' });
  for (const e of tous('[data-monte], .fleches li, .cartes li, .rang tbody tr, .faits dl div, [data-n]')) if (e.getBoundingClientRect().top > innerHeight * .92 || e.dataset.n) {
    if (e.dataset.n) e.textContent = '0'; else { e.style.transitionDelay = `${[...e.parentNode.children].indexOf(e) % 6 * 90}ms`; e.classList.add('attend'); e.addEventListener('transitionend', () => { e.style.transitionDelay = ''; }, { once: true }); }
    io.observe(e);
  }

  // la phrase s'éclaire mot après mot, les formes de fond glissent, les résultats accélèrent avec le défilement
  const phrase = document.querySelector('.phrase'), mots = [], fonds = tous('.fantome'), file = document.querySelector('.bandeau > div');
  if (phrase) { const T = phrase.textContent.trim().split(/\s+/); phrase.textContent = ''; T.forEach((m, i) => { const s = document.createElement('span'); s.textContent = m; mots.push(s); phrase.append(i ? ' ' : '', s); }); }
  let y0 = scrollY, elan = 0, prevu = 0;
  function suit() {
    prevu = 0; const H = innerHeight, dy = scrollY - y0; y0 = scrollY; elan = elan * .9 + dy * .1;
    if (phrase) { const r = phrase.getBoundingClientRect(), k = (H * .88 - r.top) / (H * .5 + r.height * .4); mots.forEach((m, i) => m.classList.toggle('clair', i / mots.length > k)); }
    fonds.forEach(f => { const r = f.parentNode.getBoundingClientRect(); f.style.transform = `translate3d(${(r.top - H / 2) * .12}px, ${(r.top - H / 2) * -.18}px, 0) rotate(${r.top * -.02}deg)`; });
    const a = file?.getAnimations()[0]; if (a) a.playbackRate = 1 + Math.min(9, Math.abs(elan) * .7);
    if (Math.abs(elan) > .05) prevu = requestAnimationFrame(suit); else if (a) a.playbackRate = 1;
  }
  const relance = () => { if (!prevu) prevu = requestAnimationFrame(suit); }; addEventListener('scroll', relance, { passive: true }); addEventListener('resize', relance); suit();

  // la lumière suit la souris
  for (const e of tous('.hero, .haut, .engage, .entete, .nuit')) e.addEventListener('pointermove', m => { const r = e.getBoundingClientRect(); e.style.setProperty('--x', `${((m.clientX - r.left) / r.width - .5) * 340}px`); e.style.setProperty('--y', `${((m.clientY - r.top) / r.height - .5) * 220}px`); }, { passive: true });

  // la maquette du téléphone joue une fin de match
  for (const tel of tous('.tel')) {
    const [minute, score, note] = ['.minute', '.gros', '.note'].map(s => tel.querySelector(s)), B = [...tel.querySelectorAll('.touches span')];
    const S = [[63, '1–0', -1, 'Match en cours'], [67, '1–0', 1, "Carton, n° 4, 67'"], [71, '2–0', 0, "But, n° 9, 71'"], [78, '2–0', 2, "Changement, 78'"], [84, '3–0', 0, "But, n° 7, 84'"], [84, '2–0', 3, 'Dernier but annulé']];
    let i = 0, vu = false; new IntersectionObserver(([x]) => { vu = x.isIntersecting; }).observe(tel);
    setInterval(() => {
      if (!vu || arrete() || document.hidden) return; i = (i + 1) % S.length; const [m, s, b, n] = S[i]; minute.textContent = `${m}'`; note.textContent = n; B[b]?.classList.add('appuie'); setTimeout(() => B[b]?.classList.remove('appuie'), 450);
      const fil = document.querySelector('.fil');
      if (fil) { if (!i) fil.textContent = ''; if (b === 3) { fil.firstElementChild?.classList.add('annule'); } else { const l = document.createElement('li'), t = document.createElement('b'); t.textContent = `${m}'`; l.append(t, n.replace(/, \d+'$/, '')); fil.prepend(l); } }
      if (score.textContent !== s) { score.textContent = s; score.animate([{ transform: 'scale(1.35)', color: '#f2b838' }, { transform: 'none', color: '#f4efe3' }], 600); }
    }, 1700);
  }
})();
