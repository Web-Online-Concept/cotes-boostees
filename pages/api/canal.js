import { sql } from '@vercel/postgres';
import { estAdmin } from '../../lib/auth';
import { accueillir, actualiser, supprimer } from '../../lib/bot';
import { definirReglage, liens, numeroter, preparerTables, reglage } from '../../lib/canal';
import { choisirFond } from '../../lib/carte';
import { MISE } from '../../lib/calculs';
import { trouverSport } from '../../lib/sports';
import { cleTelephone, connecter, droits, telegram } from '../../lib/telegram';

export const config = { maxDuration: 60 };
const STATUTS = ['Gagne', 'Perdu', 'Rembourse', 'En Attente'];

function verifier(b) {
  const cote = Number(String(b.cote).replace(',', '.'));
  const base = b.cote_base ? Number(String(b.cote_base).replace(',', '.')) : null;
  const mise = b.mise === undefined || b.mise === '' ? MISE : Number(String(b.mise).replace(',', '.'));
  if (!(mise > 0 && mise <= 1000)) throw new Error('Mise invalide');
  if (!/^20\d\d-\d\d-\d\d$/.test(b.date || '')) throw new Error('Date invalide');
  const bookmaker = String(b.bookmaker || '').trim().slice(0, 40);
  if (!bookmaker) throw new Error('Choisis un bookmaker');
  if (!(cote > 1 && cote <= 500)) throw new Error('Cote invalide');
  if (base !== null && !(base > 1 && base <= 500)) throw new Error('Cote de départ invalide');
  if (!STATUTS.includes(b.statut)) throw new Error('Résultat invalide');
  if (!String(b.match || '').trim() || !String(b.pari || '').trim()) throw new Error('Le match et le pari sont obligatoires');
  return { date: b.date, saison: Number(b.date.slice(0, 4)), bookmaker, sport: trouverSport(b.sport), cote, base, mise, statut: b.statut,
    match: String(b.match || '').trim().slice(0, 120), pari: String(b.pari || '').trim().slice(0, 220) };
}

export default async function handler(req, res) {
  if (!estAdmin(req)) return res.status(401).json({ message: 'Non autorisé' });
  try {
    await preparerTables();

    if (req.method === 'GET') {
      const { rows } = await sql`SELECT id, saison, numero, to_char(date, 'YYYY-MM-DD') AS date, bookmaker, sport, match, pari, cote_base, cote, mise, statut
        FROM cb_paris WHERE etat = 'publie' ORDER BY saison DESC, numero DESC`;
      const etat = { bot: !!process.env.TELEGRAM_BOT_TOKEN, lecture: !!process.env.ANTHROPIC_API_KEY, connecte: false, erreur: null, droits: {}, liens: await liens() };
      for (const c of ['canal', 'canal_detecte', 'groupe', 'groupe_detecte']) etat[c] = await reglage(c);
      if (etat.bot) {
        etat.telephone = `https://${req.headers.host}/api/notification?cle=${cleTelephone()}`;
        etat.notifications = (await sql`SELECT id, recue_le, texte, suite FROM cb_notifications ORDER BY id DESC LIMIT 20`).rows;
        try {
          const w = await telegram('getWebhookInfo');
          etat.connecte = w.url === `https://${req.headers.host}/api/telegram`;
          etat.nom = (await telegram('getMe')).username;
          for (const c of ['canal', 'groupe']) if (etat[c]) etat.droits[c] = await droits(etat[c].id).catch(() => ({ admin: false }));
        } catch (e) { etat.erreur = e.message; }
      }
      return res.status(200).json({ paris: rows, etat });
    }

    if (req.method === 'POST') {
      const { action, cible } = req.body || {};
      if (action === 'connecter') await connecter(req.headers.host);
      else if (action === 'autoriser' && ['canal', 'groupe'].includes(cible)) {
        const d = await reglage(`${cible}_detecte`);
        if (!d) return res.status(400).json({ message: 'Rien de détecté pour le moment' });
        await definirReglage(cible, d);
        if (cible === 'groupe') await accueillir(d.id).catch(e => console.error('Accueil', e));
      } else if (action === 'ajouter') {
        const p = verifier(req.body);
        const { rows: [n] } = await sql`INSERT INTO cb_paris (saison, date, bookmaker, sport, match, pari, cote_base, cote, mise, statut, fond)
          VALUES (${p.saison}, ${p.date}, ${p.bookmaker}, ${p.sport}, ${p.match}, ${p.pari}, ${p.base}, ${p.cote}, ${p.mise}, ${p.statut}, ${choisirFond(p.bookmaker)}) RETURNING id`;
        await numeroter(n.id, p.date, true);
      } else if (action === 'liens') {
        const propres = {};
        for (const [nom, l] of Object.entries(req.body.liens || {})) {
          const v = String(l || '').trim();
          if (v && !/^https:\/\/[^\s"<>]+$/.test(v)) return res.status(400).json({ message: `Lien ${nom} invalide : il doit commencer par https://` });
          propres[String(nom).slice(0, 40)] = v;
        }
        await definirReglage('liens', propres);
      } else return res.status(400).json({ message: 'Action inconnue' });
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'PUT') {
      const p = verifier(req.body), id = Number(req.body.id);
      const { rows: [avant] } = await sql`SELECT saison, bookmaker, fond FROM cb_paris WHERE id = ${id}`;
      if (!avant) return res.status(404).json({ message: 'CB introuvable' });
      if (avant.saison !== p.saison) return res.status(400).json({ message: "La date doit rester dans la même année" });
      await sql`UPDATE cb_paris SET date = ${p.date}, bookmaker = ${p.bookmaker}, sport = ${p.sport}, match = ${p.match}, pari = ${p.pari}, cote_base = ${p.base}, cote = ${p.cote},
        mise = ${p.mise}, statut = ${p.statut}, fond = ${avant.bookmaker === p.bookmaker && avant.fond ? avant.fond : choisirFond(p.bookmaker)}, modifie_le = now() WHERE id = ${id}`;
      if (process.env.TELEGRAM_BOT_TOKEN) {
        try { await actualiser(id); } catch (e) { console.error('Actualisation', e); return res.status(200).json({ ok: true, avertissement: "Enregistré sur le site, mais l'image du canal n'a pas pu être changée." }); }
      }
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'DELETE') {
      await supprimer(Number(req.body.id));
      return res.status(200).json({ ok: true });
    }
    return res.status(405).end();
  } catch (e) {
    console.error('API canal', e);
    return res.status(400).json({ message: e.message });
  }
}
