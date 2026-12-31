import { nettoyerCopies, relancer } from '../../lib/bot';
import { preparerTables } from '../../lib/canal';

export const config = { maxDuration: 60 };

// Appele chaque heure par Vercel. Sans danger si quelqu'un d'autre l'appelle : une CB n'est relancee qu'une fois par jour.
export default async function handler(req, res) {
  if (!process.env.TELEGRAM_BOT_TOKEN) return res.status(200).json({ relances: 0 });
  const heure = Number(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', hour12: false }).format(new Date()).replace(/\D/g, ''));
  if (heure < 9 || heure > 21) return res.status(200).json({ relances: 0 });
  try {
    await preparerTables();
    await nettoyerCopies();
    return res.status(200).json({ relances: await relancer() });
  } catch (e) {
    console.error('Relances', e);
    return res.status(500).json({ message: 'Erreur' });
  }
}
