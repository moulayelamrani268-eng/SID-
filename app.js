// Affichage du SID : onglets, indicateurs, tableaux et graphiques.
(function () {
  const D = window.SID_DATA;
  const {calculer, n} = window.SID_CALCULS;
  const G = window.SID_GRAPHIQUES;
  const R = calculer(D);

  const F = {
    eur: (v) => new Intl.NumberFormat('fr-FR', {style: 'currency', currency: 'EUR'}).format(v),
    eur0: (v) => new Intl.NumberFormat('fr-FR', {style: 'currency', currency: 'EUR', maximumFractionDigits: 0}).format(v),
    meur: (v) => (v / 1e6).toLocaleString('fr-FR', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' M€',
    keur: (v) => (v < 0 ? '−' : '+') + Math.round(Math.abs(v) / 1000).toLocaleString('fr-FR') + ' k€',
    pct: (v) => Math.round(v) + ' %',
    pct1: (v) => (+v).toLocaleString('fr-FR', {maximumFractionDigits: 1}) + ' %',
    int: (v) => Math.round(v).toLocaleString('fr-FR'),
    h: (v) => Math.round(v).toLocaleString('fr-FR') + ' h',
    date: (iso) => iso ? iso.split('-').reverse().join('/') : '—'
  };

  // Onglets
  const onglets = document.querySelectorAll('.tab');
  const ouvrir = (id) => {
    onglets.forEach((b) => b.classList.toggle('on', b.dataset.tab === id));
    document.querySelectorAll('main > section').forEach((s) => { s.hidden = s.id !== id; });
    history.replaceState(null, '', '#' + id);
  };
  onglets.forEach((b) => b.addEventListener('click', () => ouvrir(b.dataset.tab)));
  const h = location.hash.slice(1);
  if (h && document.querySelector(`main > section#${CSS.escape(h)}`)) ouvrir(h);

  // Date de mise à jour : date de génération de js/data.js
  document.getElementById('date-maj').textContent = D.genere_le ? F.date(D.genere_le) : '—';

  // Indicateurs : data-kv="objet.champ" et data-fmt="format"
  document.querySelectorAll('[data-kv]').forEach((e) => {
    const v = e.dataset.kv.split('.').reduce((o, k) => (o == null ? o : o[k]), R);
    e.textContent = (v === null || v === undefined) ? '—' : F[e.dataset.fmt](v);
  });

  // Aides pour les tableaux
  const badge = (texte, cls) => { const s = document.createElement('span'); s.className = 'pill ' + cls; s.textContent = texte; return s; };
  const barre = (part) => { const b = document.createElement('div'); b.className = 'bar'; const i = document.createElement('i'); i.style.width = Math.max(0.5, part) + '%'; b.appendChild(i); return b; };
  const ligne = (tbody, cellules) => {
    const tr = document.createElement('tr');
    cellules.forEach(([v, cls]) => { const td = document.createElement('td'); if (cls) td.className = cls; if (v instanceof Node) td.appendChild(v); else td.textContent = v; tr.appendChild(td); });
    tbody.appendChild(tr);
  };
  const remplir = (id, lignes, f) => { const tb = document.getElementById(id); tb.replaceChildren(); lignes.forEach((r) => ligne(tb, f(r))); };

  // Financement OPCO
  const selAnom = document.getElementById('sel-anom');
  R.parFinanceur.forEach((r) => selAnom.add(new Option(r.financeur)));
  const majAnom = () => remplir('t-anom', R.anomalies.filter((a) => !selAnom.value || a.financeur === selAnom.value),
    (a) => [[a.entreprise], [a.financeur], [badge(a.anomalie, a.gravite)], [a.montant === null ? '—' : F.eur(a.montant), 'num']]);
  selAnom.addEventListener('change', majAnom); majAnom();

  // Contrats et ruptures
  const maxIdcc = Math.max(...R.parIdcc.map((r) => r.contrats));
  remplir('t-idcc', R.parIdcc, (r) => [[r.idcc], [String(r.contrats), 'num'], [barre(r.contrats / maxIdcc * 100)]]);
  remplir('t-ruptures', R.ruptures, (r) => [[r.entreprise], [r.formation], [F.date(r.debut)], [F.date(r.rupture)], [r.duree_mois.toLocaleString('fr-FR'), 'num']]);

  // Fiche contrat
  const selFiche = document.getElementById('sel-fiche');
  D.contrats.forEach((c) => selFiche.add(new Option((c.entreprise || '(sans entreprise)') + ' — ' + c.formation, c.id)));
  const majFiche = () => {
    const c = D.contrats.find((x) => x.id === selFiche.value) || D.contrats[0];
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const ct = n(c.total_contrat), ec = n(c.total_echeances), fa = n(c.total_facture);
    const v = {
      statut: c.rupture ? 'Rompu le ' + F.date(c.rupture) : !c.financeur ? 'Contrat incomplet' : new Date(c.fin + 'T00:00:00') < t ? 'Terminé' : 'En cours',
      entreprise: c.entreprise || '(sans entreprise)', formation: c.formation, groupe: c.groupe, niveau: c.niveau,
      total_contrat: F.eur(ct), total_echeances: F.eur(ec), total_facture: F.eur(fa),
      echeances: n(c.nb_ech_fact) + ' sur ' + n(c.nb_ech_total),
      debut: F.date(c.debut), fin: F.date(c.fin), rupture: F.date(c.rupture),
      idcc: c.idcc || '—', financeur: c.financeur || '—', npec: n(c.npec) ? F.eur(n(c.npec)) : '—',
      derniere_echeance: c.derniere_echeance || '—',
      prochaine: c.prochaine_date ? F.date(c.prochaine_date) + ' (' + F.eur(n(c.prochaine_montant)) + ')' : '—',
      ecart: F.eur(ec - ct), reste: F.eur(ec - fa)
    };
    document.querySelectorAll('[data-f]').forEach((e) => { e.textContent = v[e.dataset.f]; });
    document.querySelector('[data-f="statut"]').className = 'l ' + (c.rupture ? 'bad' : !c.financeur ? 'warn' : 'ok');
    document.getElementById('fiche-bar').style.width = (ec ? Math.min(100, fa / ec * 100) : 0) + '%';
    const ul = document.getElementById('fiche-pts'); ul.replaceChildren();
    const pts = R.anomalies.filter((a) => a.id === c.id);
    if (!pts.length) { const li = document.createElement('li'); li.textContent = 'Aucun point d’attention sur ce contrat.'; ul.appendChild(li); }
    pts.forEach((a) => { const li = document.createElement('li'); li.appendChild(badge(a.anomalie, a.gravite)); if (a.montant !== null) li.append(' ' + F.eur(a.montant)); ul.appendChild(li); });
  };
  selFiche.value = 'C13';
  selFiche.addEventListener('change', majFiche); majFiche();

  // Échéances et certificats
  remplir('t-prochaines', R.prochaines, (r) => [[r.entreprise], [F.date(r.date)], [F.eur(r.montant), 'num'], [badge(r.statut, r.statut === 'En retard' ? 'bad' : 'ok')]]);
  remplir('t-certifs', R.certificats, (r) => [[r.entreprise], [r.financeur], [F.eur(r.facture), 'num']]);

  // Effectifs et heures (données d'exemple)

  // ELAP
  remplir('t-dp', D.elap_dp, (r) => [[r.statut], [F.int(n(r.nombre)), 'num'], [barre(n(r.nombre) / R.ek.total * 100)]]);

  // Dictionnaire
  const selDico = document.getElementById('sel-dico');
  [...new Set(D.dictionnaire.map((r) => r.theme))].forEach((t) => selDico.add(new Option(t)));
  const majDico = () => remplir('t-dico', D.dictionnaire.filter((r) => !selDico.value || r.theme === selDico.value),
    (r) => [[r.theme], [r.champ], [r.ecran], [r.definition], [r.controle], [r.pages]]);
  selDico.addEventListener('change', majDico); majDico();
  // Graphiques : dessinés à la largeur de leur bloc, redessinés à l'ouverture d'un onglet et au redimensionnement
  const dessiner = () => {
    G.barres(document.getElementById('g-opco'), R.parFinanceur, {cat: 'financeur', label: 'Échéancé et facturé par financeur', fmt: F.eur,
      fmtAxe: (v) => Math.round(v / 1000) + ' k€', series: [{key: 'echeance', label: 'Échéancé', contour: true}, {key: 'facture', label: 'Facturé', couleur: G.css('--c1')}]});
    G.barres(document.getElementById('g-niveau'), R.parNiveau, {cat: 'niveau', label: 'Contrats et ruptures par niveau', fmt: F.int, gauche: 36,
      fmtAxe: (v) => Number.isInteger(v) ? v : '', series: [{key: 'contrats', label: 'Contrats', contour: true}, {key: 'rompus', label: 'Dont rompus', couleur: G.css('--c1')}]});
    G.barres(document.getElementById('g-tranches'), R.tranches, {cat: 'tranche', label: 'Contrats par taux de facturation', fmt: F.int, gauche: 32, h: 200,
      fmtAxe: (v) => Number.isInteger(v) ? v : '', series: [{key: 'contrats', label: 'Contrats', couleur: G.css('--c1')}]});
    G.courbe(document.getElementById('g-presence'), D.sample_presence, {x: 'mois', y: 'taux_presence', min: 85, max: 100, fmt: F.pct1,
      fmtX: (s) => new Date(s + '-01T00:00:00').toLocaleDateString('fr-FR', {month: 'short', year: '2-digit'}), label: 'Taux de présence mensuel, données d’exemple'});
    G.barres(document.getElementById('g-vacations'), D.sample_vacations, {cat: 'niveau', label: 'Heures de vacation par niveau, données d’exemple', fmt: F.h, gauche: 48,
      fmtAxe: (v) => v + ' h', series: [{key: 'planifiees', label: 'Planifiées', contour: true}, {key: 'realisees', label: 'Réalisées', couleur: G.css('--c1')}, {key: 'payees', label: 'Payées', couleur: G.css('--c2')}]});
  };
  dessiner();
  window.addEventListener('resize', dessiner);
  onglets.forEach((b) => b.addEventListener('click', dessiner));
  window.addEventListener('beforeprint', () => { document.querySelectorAll('main > section').forEach((x) => { x.hidden = false; }); dessiner(); });
  window.addEventListener('afterprint', () => { const on = document.querySelector('.tab.on'); ouvrir(on ? on.dataset.tab : 'financement'); });
})();
