// Donnees des CB 2027 et suivantes.
import { empreinte } from './analyse';
import { sql } from '@vercel/postgres';
import { PREMIERE_SAISON_CANAL } from './calculs';

let pret;
export function preparerTables() {
  pret ||= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS cb_paris (
      id SERIAL PRIMARY KEY,
      saison INTEGER NOT NULL,
      numero INTEGER,
      etat VARCHAR(12) NOT NULL DEFAULT 'brouillon',
      date DATE NOT NULL,
      bookmaker VARCHAR(60),
      match VARCHAR(255),
      pari TEXT,
      cote_base DECIMAL(10,2),
      cote DECIMAL(10,2),
      mise DECIMAL(10,2) NOT NULL DEFAULT 10,
      statut VARCHAR(20) NOT NULL DEFAULT 'En Attente',
      empreinte VARCHAR(250),
      lien TEXT,
      fond VARCHAR(60),
      groupe_id BIGINT,
      source_id BIGINT,
      message_groupe BIGINT,
      message_canal BIGINT,
      canal_id BIGINT,
      publie_le TIMESTAMPTZ,
      relance_le TIMESTAMPTZ,
      relances INTEGER NOT NULL DEFAULT 0,
      cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
      modifie_le TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (saison, numero),
      UNIQUE (groupe_id, source_id)
    )`;
    await sql`ALTER TABLE cb_paris ADD COLUMN IF NOT EXISTS sport VARCHAR(20)`;
    // Tous les messages du bot lies a une CB : une reponse a l'un d'eux est une correction de cette CB
    await sql`CREATE TABLE IF NOT EXISTS cb_messages (
      chat_id BIGINT NOT NULL, message_id BIGINT NOT NULL, cb_id INTEGER NOT NULL, champ VARCHAR(20), PRIMARY KEY (chat_id, message_id)
    )`;
    // Envois simultanes : la premiere CB qui reserve la cle a l'apercu, les suivantes sont ses copies
    await sql`CREATE TABLE IF NOT EXISTS cb_signatures (cle VARCHAR(250) PRIMARY KEY, cb_id INTEGER NOT NULL, le TIMESTAMPTZ NOT NULL DEFAULT now())`;
    await sql`ALTER TABLE cb_paris ADD COLUMN IF NOT EXISTS copie_de INTEGER, ADD COLUMN IF NOT EXISTS copie_le TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS distincte BOOLEAN NOT NULL DEFAULT false`;
    // Notifications des bookmakers transmises par un telephone
    await sql`CREATE TABLE IF NOT EXISTS cb_notifications (id SERIAL PRIMARY KEY, recue_le TIMESTAMPTZ NOT NULL DEFAULT now(), texte TEXT NOT NULL, suite VARCHAR(20))`;
    await sql`CREATE TABLE IF NOT EXISTS cb_reglages (cle VARCHAR(50) PRIMARY KEY, valeur TEXT)`;
  })().catch(e => { pret = null; throw e; });
  return pret;
}

export async function reglage(cle) {
  const { rows } = await sql`SELECT valeur FROM cb_reglages WHERE cle = ${cle}`;
  return rows[0] ? JSON.parse(rows[0].valeur) : null;
}
export async function definirReglage(cle, valeur) {
  const v = JSON.stringify(valeur);
  await sql`INSERT INTO cb_reglages (cle, valeur) VALUES (${cle}, ${v}) ON CONFLICT (cle) DO UPDATE SET valeur = ${v}`;
}

export const ecrireNumero = (n) => `CB ${String(n).padStart(3, '0')}`;
const nombre = (v) => (v === null || v === undefined ? null : Number(v));

export async function lireCBParId(id) {
  const { rows: [p] } = await sql`SELECT *, to_char(date, 'YYYY-MM-DD') AS jour FROM cb_paris WHERE id = ${id}`;
  if (!p) return null;
  return { ...p, date: p.jour, cote: nombre(p.cote), cote_base: nombre(p.cote_base), mise: Number(p.mise),
    message_groupe: nombre(p.message_groupe), message_canal: nombre(p.message_canal), groupe_id: nombre(p.groupe_id), canal_id: nombre(p.canal_id) };
}

export async function prochainNumero(saison) {
  const { rows: [r] } = await sql`SELECT COALESCE(MAX(numero), 0) + 1 AS n FROM cb_paris WHERE saison = ${saison}`;
  return Number(r.n);
}

// Rend la CB deja recue pour le meme pari, ou null si celle-ci est la premiere.
// La reservation tient en une requete : deux captures lues au meme instant ne peuvent pas gagner toutes les deux.
export async function trouverOriginale(cb) {
  const cle = empreinte({ ...cb, bookmaker: 'x' });
  if (!cle || cb.distincte) return null;
  const { rows: [gagnee] } = await sql`INSERT INTO cb_signatures (cle, cb_id) VALUES (${cle}, ${cb.id})
    ON CONFLICT (cle) DO UPDATE SET cb_id = EXCLUDED.cb_id, le = now()
    WHERE cb_signatures.cb_id = EXCLUDED.cb_id OR cb_signatures.le < now() - interval '4 days' OR NOT EXISTS (SELECT 1 FROM cb_paris c WHERE c.id = cb_signatures.cb_id)
    RETURNING cb_id`;
  if (gagnee) return null;
  const { rows: [o] } = await sql`SELECT c.* FROM cb_signatures s JOIN cb_paris c ON c.id = s.cb_id WHERE s.cle = ${cle}`;
  if (!o || (o.bookmaker && cb.bookmaker && o.bookmaker !== cb.bookmaker)) return null; // meme cote chez un autre bookmaker
  return empreinte({ ...o, bookmaker: 'x' }) === cle ? o : null; // l'originale a pu etre corrigee entre-temps
}

// Meme pari deja publie depuis moins de 4 jours
export async function trouverDoublon(cb) {
  if (!cb.empreinte) return null;
  const { rows: [d] } = await sql`SELECT id, numero FROM cb_paris WHERE etat = 'publie' AND id <> ${cb.id} AND empreinte = ${cb.empreinte}
    AND publie_le > now() - interval '4 days' ORDER BY numero LIMIT 1`;
  return d ? { id: d.id, numero: d.numero } : null;
}

// Attribue le numero et passe la CB en "publie". Rend null si elle l'etait deja (double appui).
// Le controle des doublons est refait dans la meme requete : si deux membres publient le meme pari au meme
// instant, l'un obtient le numero, l'autre se heurte a l'unicite du numero, recommence et voit le doublon.
export async function numeroter(id, date, forcer = false) {
  const saison = Number(date.slice(0, 4));
  for (let essai = 0; ; essai++) {
    try {
      const { rows } = await sql`UPDATE cb_paris SET etat = 'publie', date = ${date}, saison = ${saison}, publie_le = now(), modifie_le = now(),
          numero = (SELECT COALESCE(MAX(numero), 0) + 1 FROM cb_paris WHERE saison = ${saison})
        WHERE id = ${id} AND etat = 'brouillon' AND (${forcer} OR empreinte IS NULL OR NOT EXISTS (
          SELECT 1 FROM cb_paris d WHERE d.etat = 'publie' AND d.id <> ${id} AND d.empreinte = cb_paris.empreinte AND d.publie_le > now() - interval '4 days'))
        RETURNING id`;
      return rows[0] ? lireCBParId(id) : null;
    } catch (e) {
      if (essai >= 4 || !/duplicate|unique/i.test(e.message)) throw e; // deux publications au meme instant : on reessaie
    }
  }
}

// Apres une suppression, les CB suivantes reculent d'un numero pour ne pas laisser de trou.
// Au-dela de MAX_DECALAGE CB, on garde les numeros deja diffuses. Rend les CB dont l'image est a refaire.
export const MAX_DECALAGE = 8;
export async function resserrer(saison, numero) {
  const { rows } = await sql`SELECT id, numero FROM cb_paris WHERE saison = ${saison} AND etat = 'publie' AND numero > ${numero} ORDER BY numero`;
  if (rows.length > MAX_DECALAGE) return null;
  for (const [i, p] of rows.entries()) await sql`UPDATE cb_paris SET numero = ${numero + i}, modifie_le = now() WHERE id = ${p.id} AND numero > ${numero + i}`;
  return rows.map(p => p.id);
}

// Page "cotes boostees" de chaque bookmaker, modifiable dans l'admin
export const LIENS_DEFAUT = {
  Winamax: 'https://www.winamax.fr/paris-sportifs/sports/100000',
  Unibet: 'https://www.unibet.fr/cotes-boostees',
  Betclic: 'https://www.betclic.fr/',
  PMU: 'https://paris-sportifs.pmu.fr/',
  Bet365: 'https://www.bet365.fr/',
};
export const liens = async () => ({ ...LIENS_DEFAUT, ...(await reglage('liens')) });

export async function saisonPublique(annee) {
  if (annee < PREMIERE_SAISON_CANAL) {
    const { rows } = await sql`SELECT id, cb_number, to_char(date, 'YYYY-MM-DD') AS date, bookmaker, event, mise, cote, statut
      FROM pronos ORDER BY date, cb_number`;
    return rows.map(p => ({
      id: p.id, numero: /^\d+$/.test(p.cb_number) ? `CB ${p.cb_number}` : p.cb_number, date: p.date, bookmaker: p.bookmaker,
      match: p.event && p.event !== '-' ? p.event : null, pari: null, coteBase: null,
      cote: Number(p.cote), mise: Number(p.mise), statut: p.statut,
    }));
  }
  await preparerTables();
  const { rows } = await sql`SELECT id, numero, to_char(date, 'YYYY-MM-DD') AS date, bookmaker, sport, match, pari, cote_base, cote, mise, statut
    FROM cb_paris WHERE saison = ${annee} AND etat = 'publie' ORDER BY numero`;
  return rows.map(p => ({
    id: p.id, numero: ecrireNumero(p.numero), date: p.date, bookmaker: p.bookmaker, sport: p.sport, match: p.match, pari: p.pari,
    coteBase: nombre(p.cote_base), cote: Number(p.cote), mise: Number(p.mise), statut: p.statut,
  }));
}
