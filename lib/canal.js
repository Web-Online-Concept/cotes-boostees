import { sql } from '@vercel/postgres';
import { analyserMessage, dateParis, trouverBookmaker, trouverResultat } from './analyse';
import { MISE, PREMIERE_SAISON_CANAL } from './calculs';
import { lireScreen } from './lecture';
import { photoDuMessage, telechargerPhoto } from './telegram';

let pret;
export function preparerTables() {
  pret ||= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS cb_canal (
      id SERIAL PRIMARY KEY,
      chat_id BIGINT NOT NULL,
      message_id BIGINT NOT NULL,
      saison INTEGER NOT NULL,
      date DATE NOT NULL,
      bookmaker VARCHAR(100),
      match VARCHAR(255),
      pari TEXT,
      cote_base DECIMAL(10,2),
      cote DECIMAL(10,2),
      mise DECIMAL(10,2) NOT NULL DEFAULT 10,
      statut VARCHAR(20) NOT NULL DEFAULT 'En Attente',
      a_verifier BOOLEAN NOT NULL DEFAULT TRUE,
      motif TEXT,
      verrou BOOLEAN NOT NULL DEFAULT FALSE,
      est_pari BOOLEAN,
      lecture_sure BOOLEAN,
      photo_id TEXT,
      photo_unique TEXT,
      texte TEXT,
      lien TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (chat_id, message_id)
    )`;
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

export function motifVerification({ est_pari, lecture_sure, cote, bookmaker, conflit }) {
  if (est_pari === false) return 'Image non reconnue comme un pari';
  if (!cote) return 'Cote non lue';
  if (!bookmaker) return 'Bookmaker manquant';
  if (conflit) return 'Plusieurs résultats dans le même message';
  if (!lecture_sure) return 'Lecture du screen à confirmer';
  return null;
}

async function reevaluer(id, conflit) {
  const { rows: [p] } = await sql`SELECT * FROM cb_canal WHERE id = ${id}`;
  if (!p || p.verrou) return;
  const motif = motifVerification({ ...p, conflit });
  await sql`UPDATE cb_canal SET motif = ${motif}, a_verifier = ${!!motif} WHERE id = ${id} AND NOT verrou`;
}

async function lireEtEnregistrer(id, photoId) {
  let lu;
  try {
    lu = await lireScreen(await telechargerPhoto(photoId));
  } catch (e) {
    console.error('Lecture du screen impossible', id, e.message);
    return;
  }
  const book = trouverBookmaker(lu.bookmaker);
  await sql`UPDATE cb_canal SET
      match = ${lu.match}, pari = ${lu.pari}, cote_base = ${lu.coteBase}, cote = ${lu.cote},
      est_pari = ${lu.estPari}, lecture_sure = ${lu.sure},
      bookmaker = COALESCE(bookmaker, ${book}), updated_at = now()
    WHERE id = ${id} AND NOT verrou`;
}

export async function relire(id) {
  const { rows: [p] } = await sql`SELECT photo_id, texte FROM cb_canal WHERE id = ${id}`;
  if (!p?.photo_id) return;
  await sql`UPDATE cb_canal SET verrou = FALSE WHERE id = ${id}`;
  await lireEtEnregistrer(id, p.photo_id);
  await reevaluer(id, trouverResultat(p.texte).conflit);
}

async function enregistrerScreen(message, photo) {
  const info = analyserMessage(message);
  const chat = message.chat.id;
  const { rows: [avant] } = await sql`SELECT * FROM cb_canal WHERE chat_id = ${chat} AND message_id = ${message.message_id}`;

  // Resultat : le texte fait foi. Si un membre retire son symbole, le pari repasse en cours.
  let statut = info.statut || 'En Attente';
  if (avant) {
    const avaitSymbole = !!trouverResultat(avant.texte).statut;
    if (avant.verrou && avant.statut !== 'En Attente') statut = avant.statut;
    else if (!info.statut && !avaitSymbole) statut = avant.statut;
  }

  const date = dateParis(message.date);
  const { rows: [ligne] } = await sql`
    INSERT INTO cb_canal (chat_id, message_id, saison, date, bookmaker, statut, mise, photo_id, photo_unique, texte, lien, motif)
    VALUES (${chat}, ${message.message_id}, ${Number(date.slice(0, 4))}, ${date}, ${info.bookmaker}, ${statut}, ${info.mise || MISE},
            ${photo.file_id}, ${photo.file_unique_id}, ${info.texte}, ${info.lien}, 'Lecture en cours')
    ON CONFLICT (chat_id, message_id) DO UPDATE SET
      statut = EXCLUDED.statut, texte = EXCLUDED.texte, lien = EXCLUDED.lien,
      mise = CASE WHEN cb_canal.verrou THEN cb_canal.mise ELSE EXCLUDED.mise END,
      photo_id = EXCLUDED.photo_id, photo_unique = EXCLUDED.photo_unique,
      bookmaker = CASE WHEN cb_canal.verrou THEN cb_canal.bookmaker ELSE COALESCE(EXCLUDED.bookmaker, cb_canal.bookmaker) END,
      updated_at = now()
    RETURNING *`;

  const aLire = !ligne.verrou && (!ligne.cote || (avant && avant.photo_unique !== photo.file_unique_id));
  if (aLire) await lireEtEnregistrer(ligne.id, photo.file_id);
  await reevaluer(ligne.id, info.conflit);
}

export async function traiterMessage(message) {
  const photo = photoDuMessage(message);
  if (photo) return enregistrerScreen(message, photo);

  // Reponse a un screen contenant seulement le resultat
  const cible = message.reply_to_message;
  const { statut, mise } = analyserMessage(message);
  if (!cible || !statut) return;
  const chat = message.chat.id;
  const { rows: [existe] } = await sql`SELECT id FROM cb_canal WHERE chat_id = ${chat} AND message_id = ${cible.message_id}`;
  const photoCible = photoDuMessage(cible);
  if (!existe && photoCible) await enregistrerScreen({ ...cible, chat: message.chat }, photoCible);
  if (mise) await sql`UPDATE cb_canal SET mise = ${mise} WHERE chat_id = ${chat} AND message_id = ${cible.message_id} AND NOT verrou`;
  await sql`UPDATE cb_canal SET statut = ${statut}, updated_at = now()
    WHERE chat_id = ${chat} AND message_id = ${cible.message_id} AND (NOT verrou OR statut = 'En Attente')`;
}

const nombre = (v) => (v === null || v === undefined ? null : Number(v));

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
  const { rows } = await sql`SELECT id, to_char(date, 'YYYY-MM-DD') AS date, bookmaker, match, pari, cote_base, cote, mise, statut
    FROM cb_canal WHERE saison = ${annee} AND NOT a_verifier ORDER BY date, abs(message_id), id`;
  return rows.map((p, i) => ({
    id: p.id, numero: `CB ${String(i + 1).padStart(3, '0')}`, date: p.date, bookmaker: p.bookmaker,
    match: p.match, pari: p.pari, coteBase: nombre(p.cote_base), cote: Number(p.cote), mise: Number(p.mise), statut: p.statut,
  }));
}
