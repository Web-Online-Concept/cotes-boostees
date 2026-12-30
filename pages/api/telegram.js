import { memeTexte } from '../../lib/auth';
import { definirReglage, preparerTables, reglage, traiterMessage } from '../../lib/canal';
import { secretWebhook } from '../../lib/telegram';

export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  try {
    if (!memeTexte(req.headers['x-telegram-bot-api-secret-token'], secretWebhook())) return res.status(401).end();
    await preparerTables();
    const maj = req.body || {};
    const message = maj.channel_post || maj.edited_channel_post;
    const chat = message?.chat || maj.my_chat_member?.chat;
    if (chat?.type !== 'channel') return res.status(200).json({ ok: true });

    // Seul le canal valide dans l'admin est pris en compte
    const autorise = await reglage('canal');
    if (autorise?.id !== chat.id) {
      await definirReglage('canal_detecte', { id: chat.id, titre: chat.title || 'Canal' });
      return res.status(200).json({ ok: true });
    }
    if (message) await traiterMessage(message);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('Webhook Telegram', e);
    return res.status(500).json({ ok: false }); // Telegram renverra le message
  }
}
