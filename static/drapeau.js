// Drapeau du Bénin qui flotte (WebGL). Sans WebGL, le drapeau fixe dessiné en CSS reste en place.
(() => {
  const toile = document.querySelector('.drapeau canvas'), g = toile?.getContext('webgl', { premultipliedAlpha: true, antialias: false }); if (!g) return;
  const fixe = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SOMMET = 'attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
  const PIXEL = `precision highp float; varying vec2 v; uniform vec2 taille; uniform float t; uniform vec2 vent;
  // hauteur du tissu : nulle au mât (x = 0), plus ample au bord libre
  float pli(vec2 q){ float a = smoothstep(0., .35, q.x) * (.55 + .45 * q.x);
    float b = q.x * 7.2 - t * 2.5 + q.y * 1.5;
    return a * (sin(b) * .5 + sin(q.x * 12.7 - t * 3.7 - q.y * 2.6) * .22 + sin(q.x * 4.1 + q.y * 5.3 - t * 1.6) * .22 + vent.x * .3 * sin(q.x * 18. - t * 6.)); }
  void main(){
    vec2 q = vec2((v.x - .03) / .92, (v.y - .13) / .74);
    float h = pli(q); q.y += h * .115 + q.x * .02 - .01; q.x += (pli(q + vec2(.03, 0.)) - h) * .10;
    vec2 e = vec2(.004, 0.); float dx = (pli(q + e.xy) - pli(q - e.xy)) / .008, dy = (pli(q + e.yx) - pli(q - e.yx)) / .008;
    vec3 n = normalize(vec3(-dx * .16, -dy * .16, 1.));
    vec3 vert = vec3(0., .529, .318), jaune = vec3(.988, .82, .086), rouge = vec3(.91, .067, .176);
    float f = 1.5 / taille.x; vec3 c = mix(vert, mix(rouge, jaune, smoothstep(.5 - f, .5 + f, q.y)), smoothstep(.4 - f, .4 + f, q.x));
    vec3 lampe = normalize(vec3(-.55 + vent.x * .5, .5 + vent.y * .4, .75));
    float d = max(dot(n, lampe), 0.), r = pow(max(dot(reflect(-lampe, n), vec3(0., 0., 1.)), 0.), 22.);
    float trame = 1. + .035 * sin(q.x * taille.x * 1.1) * sin(q.y * taille.y * 1.1);
    c = c * (.24 + 1.05 * d) * trame + r * .28;
    vec2 b = smoothstep(vec2(0.), 3. / taille, q) * smoothstep(vec2(0.), 3. / taille, 1. - q); float a = b.x * b.y;
    gl_FragColor = vec4(min(c, 1.) * a, a);
  }`;
  const prog = g.createProgram();
  for (const [type, texte] of [[g.VERTEX_SHADER, SOMMET], [g.FRAGMENT_SHADER, PIXEL]]) { const s = g.createShader(type); g.shaderSource(s, texte); g.compileShader(s); g.attachShader(prog, s); }
  g.linkProgram(prog); if (!g.getProgramParameter(prog, g.LINK_STATUS)) return; g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(prog, 0, 'p'); g.linkProgram(prog); g.useProgram(prog); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const u = n => g.getUniformLocation(prog, n), uT = u('t'), uV = u('vent'), uS = u('taille');
  let vu = false, prevu = 0, but = [0, 0], vent = [0, 0];
  function dessine(m) {
    prevu = 0; const d = Math.min(2, devicePixelRatio || 1), l = Math.round(toile.clientWidth * d), h = Math.round(toile.clientHeight * d); if (!l) return;
    if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; g.viewport(0, 0, l, h); }
    vent = vent.map((x, i) => x + (but[i] - x) * .05); g.uniform1f(uT, fixe ? 1.4 : m / 1000); g.uniform2fv(uV, vent); g.uniform2f(uS, l, h); g.drawArrays(g.TRIANGLES, 0, 3);
    toile.parentNode.classList.add('flotte'); if (vu && !fixe) prevu = requestAnimationFrame(dessine);
  }
  new IntersectionObserver(([x]) => { vu = x.isIntersecting; if (vu && !prevu) prevu = requestAnimationFrame(dessine); }).observe(toile);
  if (fixe) addEventListener('resize', dessine);
  // la souris souffle sur le tissu
  toile.closest('section').addEventListener('pointermove', e => { but = [e.clientX / innerWidth, .5 - e.clientY / innerHeight]; }, { passive: true });
  toile.closest('section').addEventListener('pointerleave', () => { but = [0, 0]; });
})();
