// Lecture du texte ecrit sous le screen : bookmaker, lien et resultat.
const SITES = [
  [/winamax\./i, 'Winamax'], [/betclic\./i, 'Betclic'], [/parionssport|fdj\.fr/i, 'Parions Sport'],
  [/unibet\./i, 'Unibet'], [/pmu\.fr/i, 'PMU'], [/betsson\./i, 'Betsson'], [/bwin\./i, 'Bwin'],
  [/genybet\./i, 'Genybet'], [/netbet\./i, 'Netbet'], [/vbet\./i, 'Vbet'], [/olybet\./i, 'Olybet'],
  [/daznbet\./i, 'DAZNBet'], [/bet365\./i, 'Bet365'],
];
const NOMS = [
  [/\bwinamax\b/i, 'Winamax'], [/\bbetclic\b/i, 'Betclic'], [/\bparions?\s*sports?\b|\bpsel\b|\bfdj\b/i, 'Parions Sport'],
  [/\bunibet\b/i, 'Unibet'], [/\bpmu\b/i, 'PMU'], [/\bbetsson\b/i, 'Betsson'], [/\bbwin\b/i, 'Bwin'],
  [/\bgenybet\b/i, 'Genybet'], [/\bnetbet\b/i, 'Netbet'], [/\bvbet\b/i, 'Vbet'], [/\bolybet\b/i, 'Olybet'],
  [/\bdazn\s*bet\b/i, 'DAZNBet'], [/\bbet\s*365\b/i, 'Bet365'],
];
const MARQUES = [
  [/✅|✔|🟢|☑/gu, 'Gagne'],
  [/❌|✖|❎|🔴/gu, 'Perdu'],
  [/🔄|♻|🔁|↩/gu, 'Rembourse'],
];
const MOTS = [
  [/^gagn[ée]e?s?$/i, 'Gagne'], [/^perdue?s?$|^perdant$/i, 'Perdu'], [/^rembours[ée]e?s?$|^annul[ée]e?s?$|^void$/i, 'Rembourse'],
];

export function trouverBookmaker(texte) {
  const t = String(texte || '');
  const lien = t.match(/https?:\/\/[^\s/]+/i)?.[0];
  if (lien) for (const [r, nom] of SITES) if (r.test(lien + '/')) return nom;
  for (const [r, nom] of NOMS) if (r.test(t.replace(/https?:\/\/\S+/gi, ' '))) return nom;
  return null;
}

// Mise differente de 10 € : "Mise 15€" ou un montant seul "15€" sur sa ligne (bookmaker et symbole
// acceptes a cote). "Mise max 10€" et les gains annonces sont ignores.
const MONTANT = '(\\d{1,4}(?:[.,]\\d{1,2})?)';
const EURO = '(?:€|euros?|eur\\b)';
const MISE_ECRITE = new RegExp(`(?:^|\\s)mise\\s*(?:de\\s+|[:=]\\s*)?${MONTANT}(?![\\d.,]*\\d)\\s*${EURO}?`, 'i');
const MONTANT_SEUL = new RegExp(`^\\s*${MONTANT}\\s*${EURO}\\s*$`, 'i');

function nettoyer(brute) {
  let ligne = brute.replace(/https?:\/\/\S+/gi, ' ').replace(/[\uFE0E\uFE0F\u200D]/g, '');
  for (const [r] of NOMS) ligne = ligne.replace(r, ' ');
  return ligne;
}

export function trouverMise(texte) {
  for (const brute of String(texte || '').split(/\n/)) {
    let ligne = nettoyer(brute);
    for (const [r] of MARQUES) ligne = ligne.replace(r, ' ');
    const v = Number((ligne.match(MISE_ECRITE) || ligne.match(MONTANT_SEUL))?.[1]?.replace(',', '.'));
    if (v > 0 && v <= 1000) return v;
  }
  return null;
}

// Une ligne ne compte comme resultat que si elle ne contient rien d'autre qu'un symbole
// (ou un mot seul) et eventuellement le bookmaker : "Remboursé si non titulaire" est ignore.
export function trouverResultat(texte) {
  const trouves = new Set();
  for (const brute of String(texte || '').split(/\n/)) {
    let ligne = nettoyer(brute);
    const dansLigne = new Set();
    for (const [r, statut] of MARQUES) {
      if (ligne.match(r)) { dansLigne.add(statut); ligne = ligne.replace(r, ' '); }
    }
    if (dansLigne.size) ligne = ligne.replace(MISE_ECRITE, ' ').replace(MONTANT_SEUL, ' ');
    const reste = ligne.replace(/[\s:.\-–!()]+/g, ' ').trim();
    const mot = MOTS.find(([r]) => r.test(reste));
    if (mot) dansLigne.add(mot[1]);
    if (!reste || mot) dansLigne.forEach(s => trouves.add(s));
  }
  return { statut: trouves.size === 1 ? [...trouves][0] : null, conflit: trouves.size > 1 };
}

export function analyserMessage(message) {
  const texte = message.caption ?? message.text ?? '';
  const caches = [...(message.caption_entities || []), ...(message.entities || [])].map(e => e.url).filter(Boolean);
  const complet = [texte, ...caches].join('\n');
  return {
    texte,
    lien: complet.match(/https?:\/\/\S+/i)?.[0] || null,
    bookmaker: trouverBookmaker(complet),
    mise: trouverMise(texte),
    ...trouverResultat(texte),
  };
}

export function dateParis(unix) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(unix * 1000));
}
