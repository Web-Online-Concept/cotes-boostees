// Calculs communs a tout le site. Statuts : 'Gagne', 'Perdu', 'Rembourse', 'En Attente'.
export const MISE = 10;
export const PREMIERE_SAISON_CANAL = 2027;

export const LIBELLES = { Gagne: 'Gagné', Perdu: 'Perdu', Rembourse: 'Remboursé', 'En Attente': 'En cours' };

export const BOOKMAKERS = ['Winamax', 'Betclic', 'Parions Sport', 'Unibet', 'PMU', 'Betsson', 'Bwin', 'Genybet', 'Netbet', 'Vbet', 'Olybet', 'DAZNBet', 'Bet365'];

export function saisonCourante(maintenant = new Date()) {
  const annee = Number(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric' }).format(maintenant));
  return Math.max(annee, PREMIERE_SAISON_CANAL);
}

export function gainNet(p) {
  if (p.statut === 'Gagne') return Math.round((p.mise * p.cote - p.mise) * 100) / 100;
  if (p.statut === 'Perdu') return -p.mise;
  return 0;
}

export const euros = (n, signe = true) => {
  const v = Math.abs(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${n < 0 ? '−' : signe && n > 0 ? '+' : ''}${v} €`;
};
export const cote = (n) => Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pourcent = (n, signe = false) =>
  `${n < 0 ? '−' : signe && n > 0 ? '+' : ''}${Math.abs(n).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
export const jour = (d) => (d ? d.split('-').reverse().join('/') : '');

function resume(liste) {
  const nb = (s) => liste.filter(p => p.statut === s).length;
  const gagnes = nb('Gagne'), perdus = nb('Perdu'), rembourses = nb('Rembourse');
  const mises = liste.reduce((t, p) => t + p.mise, 0);
  const net = Math.round(liste.reduce((t, p) => t + gainNet(p), 0) * 100) / 100;
  return {
    total: liste.length, gagnes, perdus, rembourses, mises, net,
    roi: mises ? (net / mises) * 100 : 0,
    reussite: gagnes + perdus ? (gagnes / (gagnes + perdus)) * 100 : 0,
  };
}

function regrouper(liste, cle) {
  const groupes = {};
  liste.forEach(p => { (groupes[cle(p)] ||= []).push(p); });
  return Object.entries(groupes).map(([nom, l]) => ({ nom, ...resume(l) }));
}

export const ordre = (a, b) => a.date.localeCompare(b.date) || String(a.numero).localeCompare(String(b.numero), 'fr', { numeric: true });

function records(termines) {
  const gagnes = termines.filter(p => p.statut === 'Gagne');
  if (!gagnes.length) return null;
  let suite = 0, serie = 0;
  termines.forEach(p => {
    if (p.statut === 'Gagne') serie = Math.max(serie, ++suite);
    else if (p.statut === 'Perdu') suite = 0; // un remboursement ne coupe pas la serie
  });
  const mois = regrouper(termines, p => p.date.slice(0, 7)).sort((a, b) => b.net - a.net)[0];
  const top = gagnes.reduce((a, p) => (gainNet(p) > gainNet(a) ? p : a));
  return { top, serie, mois };
}

export function bilan(paris) {
  const termines = paris.filter(p => p.statut !== 'En Attente').sort(ordre);
  let solde = 0;
  const courbe = termines.map(p => {
    solde = Math.round((solde + gainNet(p)) * 100) / 100;
    return { numero: p.numero, date: p.date, gain: gainNet(p), solde };
  });
  return {
    ...resume(termines),
    enCours: paris.length - termines.length,
    records: records(termines),
    courbe,
    mois: regrouper(termines, p => p.date.slice(0, 7)).sort((a, b) => a.nom.localeCompare(b.nom)),
    bookmakers: regrouper(termines, p => p.bookmaker).sort((a, b) => b.net - a.net),
  };
}
