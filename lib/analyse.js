// Reconnaissance du bookmaker et de la mise dans le texte ecrit par un membre.
const SITES = [
  [/winamax\./i, 'Winamax'], [/betclic\./i, 'Betclic'], [/parionssport|fdj\.fr/i, 'Unibet'],
  [/unibet\./i, 'Unibet'], [/pmu\.fr/i, 'PMU'], [/betsson\./i, 'Betsson'], [/bwin\./i, 'Bwin'],
  [/genybet\./i, 'Genybet'], [/netbet\./i, 'Netbet'], [/vbet\./i, 'Vbet'], [/olybet\./i, 'Olybet'],
  [/daznbet\./i, 'DAZNBet'], [/bet365\./i, 'Bet365'],
];
const NOMS = [
  [/\bwinamax\b/i, 'Winamax'], [/\bbetclic\b/i, 'Betclic'], [/\bparions?\s*sports?\b|\bpsel\b|\bfdj\b/i, 'Unibet'],
  [/\bunibet\b/i, 'Unibet'], [/\bpmu\b/i, 'PMU'], [/\bbetsson\b/i, 'Betsson'], [/\bbwin\b/i, 'Bwin'],
  [/\bgenybet\b/i, 'Genybet'], [/\bnetbet\b/i, 'Netbet'], [/\bvbet\b/i, 'Vbet'], [/\bolybet\b/i, 'Olybet'],
  [/\bdazn\s*bet\b/i, 'DAZNBet'], [/\bbet\s*365\b/i, 'Bet365'],
];

export function trouverBookmaker(texte) {
  const t = String(texte || '');
  const lien = t.match(/https?:\/\/[^\s/]+/i)?.[0];
  if (lien) for (const [r, nom] of SITES) if (r.test(lien + '/')) return nom;
  for (const [r, nom] of NOMS) if (r.test(t.replace(/https?:\/\/\S+/gi, ' '))) return nom;
  return null;
}

// "Mise 15€" ou un montant seul "15€" sur sa ligne. "Mise max 10€" est ignore.
const MONTANT = '(\\d{1,4}(?:[.,]\\d{1,2})?)';
const EURO = '(?:€|euros?|eur\\b)';
const MISE_ECRITE = new RegExp(`(?:^|\\s)mise\\s*(?:de\\s+|[:=]\\s*)?${MONTANT}(?![\\d.,]*\\d)\\s*${EURO}?`, 'i');
const MONTANT_SEUL = new RegExp(`^\\s*${MONTANT}\\s*${EURO}\\s*$`, 'i');

export function trouverMise(texte) {
  for (let ligne of String(texte || '').split(/\n/)) {
    ligne = ligne.replace(/https?:\/\/\S+/gi, ' ');
    for (const [r] of NOMS) ligne = ligne.replace(r, ' ');
    const v = Number((ligne.match(MISE_ECRITE) || ligne.match(MONTANT_SEUL))?.[1]?.replace(',', '.'));
    if (v > 0 && v <= 1000) return v;
  }
  return null;
}

// Un message sans screen n'est envoye a l'IA que s'il ressemble a une CB (une cote a virgule au minimum)
export const ressembleACB = (texte) => String(texte || '').length >= 12 && /(^|[^\d])\d{1,3}[.,]\d{1,2}(?!\d)/.test(texte);

export const trouverLien = (texte) => String(texte || '').match(/https?:\/\/[^\s<>"]+/i)?.[0] || null;

// Plafond annonce par le bookmaker : "mise max 10€", "Max. 20 €", "10€ max"
export function trouverMiseMax(texte) {
  const m = String(texte || '').match(/max(?:imale?|imum|i)?\.?\s*(?:de|:)?\s*(\d{1,4})\s*(?:€|euros?)/i) || String(texte || '').match(/(\d{1,4})\s*(?:€|euros?)\s*max/i);
  return m ? Number(m[1]) : null;
}
export const annonceBoost = (texte) => /bo{2,}st|flash|grosse\s+cote|super\s*cote|\b[GS]?CB\b/i.test(String(texte || ''));

// Empreinte d'une CB, pour reperer deux publications du meme pari : bookmaker, equipes et cote
// Sans affiche "A - B" (pari sur plusieurs matchs), l'intitule compte aussi : une competition peut avoir plusieurs CB a la meme cote
export const empreinte = ({ bookmaker, match, pari, cote }) => (bookmaker && match && cote
  ? [bookmaker, ...`${match} ${/\s[-–—]\s/.test(match) ? '' : pari || ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(m => m.length > 2).sort(), Number(cote).toFixed(2)].join('|').toLowerCase().slice(0, 250)
  : null);

export const dateParis = (quand = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(quand);
