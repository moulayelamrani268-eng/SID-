// Calculs du SID : chaque indicateur est calculé à partir des données de js/data.js.
(function () {
  const n = (v) => (v === null || v === undefined || v === '') ? 0 : +v;
  const d = (s) => s ? new Date(s + 'T00:00:00') : null;
  const MOIS = 2629800000; // durée moyenne d'un mois en millisecondes
  const somme = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
  const arrondi = (v, dec = 2) => Math.round(v * 10 ** dec) / 10 ** dec;

  function calculer(D, aujourdhui) {
    const t = aujourdhui || (() => { const x = new Date(); x.setHours(0, 0, 0, 0); return x; })();
    const contrats = D.contrats;
    const tot = D.totaux[0];

    const global = {
      taux_facture: arrondi(n(tot.total_facture) / n(tot.total_echeances) * 100, 1),
      reste: arrondi(n(tot.total_echeances) - n(tot.total_facture)),
      ecart: arrondi(n(tot.total_echeances) - n(tot.total_contrat))
    };

    // Échéancé et facturé par financeur
    const m = new Map();
    contrats.filter((c) => c.financeur).forEach((c) => {
      const a = m.get(c.financeur) || {financeur: c.financeur, contrats: 0, echeance: 0, facture: 0};
      a.contrats += 1; a.echeance += n(c.total_echeances); a.facture += n(c.total_facture);
      m.set(c.financeur, a);
    });
    const parFinanceur = [...m.values()].map((a) => ({...a, taux: arrondi(a.facture / a.echeance * 100, 1)})).sort((a, b) => b.echeance - a.echeance);

    // Anomalies
    const anomalies = [];
    contrats.forEach((c) => {
      const ct = n(c.total_contrat), ec = n(c.total_echeances), fa = n(c.total_facture);
      const base = {id: c.id, entreprise: c.entreprise || '(sans entreprise)', financeur: c.financeur || '—'};
      if (!c.financeur) { anomalies.push({...base, anomalie: 'Contrat incomplet', gravite: 'warn', montant: null}); return; }
      if (fa - ct > 1) anomalies.push({...base, anomalie: 'Trop facturé', gravite: 'bad', montant: arrondi(fa - ct)});
      else if (Math.abs(ec - ct) > 1) anomalies.push({...base, anomalie: c.rupture ? 'Échéancier non recalé après rupture' : 'Échéancier différent du contrat', gravite: 'warn', montant: arrondi(ec - ct)});
      if (c.prochaine_date && d(c.prochaine_date) < t) anomalies.push({...base, anomalie: 'Échéance en retard de facturation', gravite: 'bad', montant: n(c.prochaine_montant)});
    });

    // Indicateurs contrats et échéances
    const rompus = contrats.filter((c) => c.rupture);
    const np = contrats.filter((c) => n(c.npec) > 0);
    const nx = contrats.filter((c) => c.prochaine_date);
    const late = nx.filter((c) => d(c.prochaine_date) < t), soon = nx.filter((c) => d(c.prochaine_date) >= t);
    const ef = somme(contrats, (c) => n(c.nb_ech_fact)), et = somme(contrats, (c) => n(c.nb_ech_total));
    const eligibles = contrats.filter((c) => n(c.nb_ech_total) > 0 && n(c.nb_ech_fact) === n(c.nb_ech_total) && (c.rupture || d(c.fin) < t));
    const kc = {
      contrats: contrats.length,
      en_cours: contrats.filter((c) => !c.rupture && d(c.debut) <= t && d(c.fin) >= t).length,
      rompus: rompus.length,
      taux_rupture: arrondi(rompus.length / contrats.length * 100, 1),
      ruptures_precoces: rompus.filter((c) => (d(c.rupture) - d(c.debut)) / MOIS < 3).length,
      npec_moyen: Math.round(somme(np, (c) => n(c.npec)) / np.length),
      ech_fact: ef, ech_total: et, pct_echeances: arrondi(ef / et * 100, 1),
      a_venir_n: soon.length, a_venir_mt: arrondi(somme(soon, (c) => n(c.prochaine_montant))),
      retard_n: late.length, retard_mt: arrondi(somme(late, (c) => n(c.prochaine_montant))),
      certificats: eligibles.length
    };

    const parNiveau = ['CAP', 'BAC PRO', 'BTS', 'BP', 'CS'].map((niveau) => ({
      niveau, contrats: contrats.filter((c) => c.niveau === niveau).length,
      rompus: contrats.filter((c) => c.niveau === niveau && c.rupture).length
    }));

    const mi = new Map();
    contrats.filter((c) => c.idcc).forEach((c) => mi.set(c.idcc, (mi.get(c.idcc) || 0) + 1));
    const parIdcc = [...mi].map(([idcc, nb]) => ({idcc, contrats: nb})).sort((a, b) => b.contrats - a.contrats);

    const ruptures = rompus.map((c) => ({entreprise: c.entreprise, formation: c.formation, debut: c.debut, rupture: c.rupture, duree_mois: arrondi((d(c.rupture) - d(c.debut)) / MOIS, 1)})).sort((a, b) => a.duree_mois - b.duree_mois);

    const pct = (c) => n(c.total_echeances) ? Math.round(n(c.total_facture) / n(c.total_echeances) * 100) : 0;
    const tranches = [['100 %', (v) => v === 100], ['60 à 99 %', (v) => v >= 60 && v < 100], ['1 à 59 %', (v) => v > 0 && v < 60], ['0 %', (v) => v === 0]]
      .map(([tranche, f]) => ({tranche, contrats: contrats.filter((c) => f(pct(c))).length}));

    const prochaines = nx.map((c) => ({entreprise: c.entreprise, date: c.prochaine_date, montant: n(c.prochaine_montant), statut: d(c.prochaine_date) < t ? 'En retard' : 'À venir'})).sort((a, b) => a.date < b.date ? -1 : 1);
    const certificats = eligibles.map((c) => ({entreprise: c.entreprise, financeur: c.financeur, facture: n(c.total_facture)}));

    const vac = D.sample_vacations, pres = D.sample_presence;
    const p = somme(vac, (r) => n(r.planifiees)), r = somme(vac, (x) => n(x.realisees)), y = somme(vac, (x) => n(x.payees));
    const hk = {planifiees: p, realisees: r, payees: y, taux_realise: arrondi(r / p * 100, 1), non_payees: r - y, presence: pres.length ? n(pres[pres.length - 1].taux_presence) : null};

    const dp = D.elap_dp; const get = (s) => n((dp.find((x) => x.statut === s) || {}).nombre);
    const totDp = somme(dp, (x) => n(x.nombre));
    const ek = {total: totDp, payees: get('Payée'), taux_paye: arrondi(get('Payée') / totDp * 100, 1),
      a_traiter: get('Sans DP') + get('Brouillon') + get('Validation ordonnateur') + get('Mise au paiement') + get('Prise en charge')};

    return {totaux: {total_contrat: n(tot.total_contrat), total_echeances: n(tot.total_echeances), total_facture: n(tot.total_facture)},
      global, parFinanceur, anomalies, nbAnomalies: anomalies.length, kc, parNiveau, parIdcc, ruptures, tranches, prochaines, certificats, hk, ek};
  }

  window.SID_CALCULS = {calculer, n, d};
})();
