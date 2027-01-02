// Site en pages fixes : chaque comparaison a sa propre page
(() => {
  const f = document.querySelector('.duo'), a = f.elements.a, b = f.elements.b;
  const verifie = () => b.setCustomValidity(a.value && a.value === b.value ? 'Choisissez deux équipes différentes.' : '');
  a.onchange = b.onchange = verifie; verifie();
  f.onsubmit = e => { e.preventDefault(); location.href = `${f.getAttribute('action')}${f.elements.saison.value}/${a.value}/${b.value}/`; };
})();
