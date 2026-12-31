import { memeTexte } from '../../lib/auth';
import { recevoir } from '../../lib/bot';
import { preparerTables } from '../../lib/canal';
import { secretWebhook } from '../../lib/telegram';

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!process.env.TELEGRAM_BOT_TOKEN) return res.status(503).end();
  if (!memeTexte(req.headers['x-telegram-bot-api-secret-token'], secretWebhook())) return res.status(401).end();
  try {
    await preparerTables();
  } catch (e) {
    console.error('Base indisponible', e);
    return res.status(500).end(); // Telegram renverra le message
  }
  await recevoir(req.body || {}).catch(e => console.error('Telegram', e));
  return res.status(200).json({ ok: true });
}
