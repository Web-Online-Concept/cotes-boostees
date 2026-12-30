import { sql } from '@vercel/postgres';
import { estAdmin } from '../../lib/auth';
import { definirReglage, preparerTables, reglage, relire } from '../../lib/canal';
import { BOOKMAKERS, MISE } from '../../lib/calculs';
import { connecter, telechargerPhoto, telegram } from '../../lib/telegram';

export const config = { maxDuration: 60 };
const STATUTS = ['Gagne', 'Perdu', 'Rembourse', 'En Attente'];

function verifier(b) {
  const cote = Number(String(b.cote).replace(',', '.'));
  const base = b.cote_base ? Number(String(b.cote_base).replace(',', '.')) : null;
  const mise = b.mise === undefined || b.mise === '' ? MISE : Number(String(b.mise).replace(',', '.'));
  if (!(mise > 0 && mise <= 1000)) throw new Error('Mise invalide');
  if (!/^20\d\d-\d\d-\d\d$/.test(b.date || '')) throw new Error('Date invalide');
  if (!BOOKMAKERS.includes(b.bookmaker)) throw new Error('Choisis un bookmaker');
  if (!(cote > 1 && cote <= 500)) throw new Error('Cote invalide');
  if (base !== null && !(base > 1 && base <= 500)) throw new Error('Cote de départ invalide');
  if (!STATUTS.includes(b.statut)) throw new Error('Résultat invalide');
  return { date: b.date, saison: Number(b.date.slice(0, 4)), bookmaker: b.bookmaker, cote, base, mise, statut: b.statut,
    match: String(b.match || '').trim().slice(0, 255) || null, pari: String(b.pari || '').trim().slice(0, 500) || null };
}

export default async function handler(req, res) {
  if (!estAdmin(req)) return res.status(401).json({ message: 'Non autorisé' });
  try {
    await preparerTables();

    if (req.method === 'GET' && req.query.photo) {
      const { rows: [p] } = await sql`SELECT photo_id FROM cb_canal WHERE id = ${Number(req.query.photo)}`;
      if (!p?.photo_id) return res.status(404).end();
      const { octets, type } = await telechargerPhoto(p.photo_id);
      res.setHeader('Content-Type', type);
      res.setHeader('Cache-Control', 'private, max-age=86400');
      return res.status(200).send(octets);
    }

    if (req.method === 'GET') {
      const { rows } = await sql`SELECT id, saison, to_char(date, 'YYYY-MM-DD') AS date, bookmaker, match, pari, cote_base, cote, mise,
        statut, a_verifier, motif, texte, lien, (photo_id IS NOT NULL) AS photo FROM cb_canal ORDER BY date DESC, id DESC`;
      const etat = { bot: !!process.env.TELEGRAM_BOT_TOKEN, lecture: !!process.env.ANTHROPIC_API_KEY,
        canal: await reglage('canal'), detecte: await reglage('canal_detecte'), connecte: false, erreur: null };
      if (etat.bot) {
        try {
          const w = await telegram('getWebhookInfo');
          etat.connecte = w.url === `https://${req.headers.host}/api/telegram`;
          etat.erreur = w.last_error_message || null;
        } catch (e) { etat.erreur = e.message; }
      }
      return res.status(200).json({ paris: rows, etat });
    }

    if (req.method === 'POST') {
      const { action } = req.body || {};
      if (action === 'connecter') await connecter(req.headers.host);
      else if (action === 'autoriser') {
        const d = await reglage('canal_detecte');
        if (!d) return res.status(400).json({ message: 'Aucun canal détecté' });
        await definirReglage('canal', d);
      } else if (action === 'relire') await relire(Number(req.body.id));
      else if (action === 'ajouter') {
        const p = verifier(req.body);
        await sql`INSERT INTO cb_canal (chat_id, message_id, saison, date, bookmaker, match, pari, cote_base, cote, mise, statut, a_verifier, verrou)
          VALUES (0, ${Date.now()}, ${p.saison}, ${p.date}, ${p.bookmaker}, ${p.match}, ${p.pari}, ${p.base}, ${p.cote}, ${p.mise}, ${p.statut}, FALSE, TRUE)`;
      } else return res.status(400).json({ message: 'Action inconnue' });
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'PUT') {
      const p = verifier(req.body);
      await sql`UPDATE cb_canal SET saison = ${p.saison}, date = ${p.date}, bookmaker = ${p.bookmaker}, match = ${p.match}, pari = ${p.pari},
        cote_base = ${p.base}, cote = ${p.cote}, mise = ${p.mise}, statut = ${p.statut}, a_verifier = FALSE, motif = NULL, verrou = TRUE, updated_at = now()
        WHERE id = ${Number(req.body.id)}`;
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'DELETE') {
      await sql`DELETE FROM cb_canal WHERE id = ${Number(req.body.id)}`;
      return res.status(200).json({ ok: true });
    }
    return res.status(405).end();
  } catch (e) {
    console.error('API canal', e);
    return res.status(400).json({ message: e.message });
  }
}
