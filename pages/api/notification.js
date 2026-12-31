import { memeTexte } from '../../lib/auth';
import { notification } from '../../lib/bot';
import { preparerTables } from '../../lib/canal';
import { cleTelephone } from '../../lib/telegram';

// Recoit le texte brut des notifications envoyees par le telephone (MacroDroid)
export const config = { maxDuration: 60, api: { bodyParser: false } };

async function lire(req) {
  const morceaux = [];
  let taille = 0;
  for await (const m of req) {
    taille += m.length;
    if (taille > 8000) throw new Error('Message trop long');
    morceaux.push(m);
  }
  return Buffer.concat(morceaux).toString('utf8');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!process.env.TELEGRAM_BOT_TOKEN) return res.status(503).end();
  if (!memeTexte(req.query.cle, cleTelephone())) return res.status(401).end();
  try {
    await preparerTables();
    return res.status(200).json({ suite: await notification(await lire(req)) });
  } catch (e) {
    console.error('Notification', e);
    return res.status(500).json({ message: 'Erreur' });
  }
}
