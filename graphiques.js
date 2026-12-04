// Graphiques en SVG, sans bibliothèque externe : le projet fonctionne hors ligne.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (parent) parent.appendChild(e);
    return e;
  };
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const tip = () => document.getElementById('tip');
  const montrer = (ev, texte) => { const t = tip(); t.hidden = false; t.textContent = texte; t.style.left = (ev.clientX + 12) + 'px'; t.style.top = (ev.clientY - 36) + 'px'; };
  const cacher = () => { tip().hidden = true; };

  function graduation(max) {
    const brut = max / 4, p = 10 ** Math.floor(Math.log10(brut || 1));
    const pas = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= brut) || brut;
    return {pas, haut: Math.ceil(max / pas) * pas || 1};
  }

  // Barres groupées. series : [{key, label, couleur, contour}]
  function barres(conteneur, lignes, {cat, series, fmt, fmtAxe, h = 240, gauche = 60, label}) {
    conteneur.replaceChildren();
    const W = conteneur.clientWidth || 600, H = h, m = {t: 10, r: 10, b: 28, l: gauche};
    const svg = el('svg', {viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label}, conteneur);
    const max = Math.max(...lignes.flatMap((r) => series.map((s) => +r[s.key] || 0)));
    const {pas, haut} = graduation(max);
    const y = (v) => H - m.b - (v / haut) * (H - m.t - m.b);
    for (let v = 0; v <= haut + 1e-9; v += pas) {
      el('line', {x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: css('--grid')}, svg);
      const t = el('text', {x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end'}, svg); t.textContent = fmtAxe(v);
    }
    const bande = (W - m.l - m.r) / lignes.length, larg = Math.min(24, bande * 0.7 / series.length);
    lignes.forEach((r, i) => {
      const x0 = m.l + i * bande + (bande - larg * series.length - 4 * (series.length - 1)) / 2;
      series.forEach((s, j) => {
        const v = +r[s.key] || 0;
        const rect = el('rect', {x: x0 + j * (larg + 4), y: y(v), width: larg, height: Math.max(0, y(0) - y(v)), rx: 3,
          fill: s.contour ? 'transparent' : s.couleur, stroke: s.contour ? css('--muted-chart') : 'none', 'stroke-width': 1.5}, svg);
        rect.addEventListener('pointermove', (ev) => montrer(ev, `${r[cat]} · ${s.label} : ${fmt(v)}`));
        rect.addEventListener('pointerleave', cacher);
      });
      const t = el('text', {x: m.l + i * bande + bande / 2, y: H - 8, 'text-anchor': 'middle'}, svg);
      t.textContent = r[cat].replace('OPCO ', '');
    });
    el('line', {x1: m.l, x2: W - m.r, y1: y(0), y2: y(0), stroke: css('--muted-chart')}, svg);
  }

  // Courbe avec étiquettes de valeur
  function courbe(conteneur, lignes, {x, y: cle, min, max, fmt, fmtX, label}) {
    conteneur.replaceChildren();
    const W = conteneur.clientWidth || 600, H = 240, m = {t: 24, r: 20, b: 28, l: 44};
    const svg = el('svg', {viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label}, conteneur);
    const px = (i) => m.l + (lignes.length === 1 ? 0.5 : i / (lignes.length - 1)) * (W - m.l - m.r - 40) + 20;
    const py = (v) => H - m.b - (v - min) / (max - min) * (H - m.t - m.b);
    for (let v = min; v <= max; v += 5) {
      el('line', {x1: m.l, x2: W - m.r, y1: py(v), y2: py(v), stroke: css('--grid')}, svg);
      const t = el('text', {x: m.l - 6, y: py(v) + 4, 'text-anchor': 'end'}, svg); t.textContent = v + ' %';
    }
    el('polyline', {points: lignes.map((r, i) => `${px(i)},${py(+r[cle])}`).join(' '), fill: 'none', stroke: css('--c1'), 'stroke-width': 2}, svg);
    lignes.forEach((r, i) => {
      el('circle', {cx: px(i), cy: py(+r[cle]), r: 4, fill: css('--c1'), stroke: css('--bg'), 'stroke-width': 2}, svg);
      const t = el('text', {x: px(i), y: py(+r[cle]) - 10, 'text-anchor': 'middle'}, svg); t.textContent = fmt(+r[cle]);
      const tx = el('text', {x: px(i), y: H - 8, 'text-anchor': 'middle'}, svg); tx.textContent = fmtX(r[x]);
    });
  }

  window.SID_GRAPHIQUES = {barres, courbe, css};
})();
