import crypto from 'crypto';

const jeton = () => {
  if (!process.env.TELEGRAM_BOT_TOKEN) throw new Error('TELEGRAM_BOT_TOKEN manquant');
  return process.env.TELEGRAM_BOT_TOKEN;
};

export const secretWebhook = () => crypto.createHmac('sha256', jeton()).update('webhook-cotes-boostees').digest('hex');

export async function telegram(methode, parametres = {}) {
  const r = await fetch(`https://api.telegram.org/bot${jeton()}/${methode}`, {
    method: 'POST',
    signal: AbortSignal.timeout(15000),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(parametres),
  });
  const corps = await r.json();
  if (!corps.ok) throw new Error(`Telegram ${methode} : ${corps.description}`);
  return corps.result;
}

export const connecter = (hote) => telegram('setWebhook', {
  url: `https://${hote}/api/telegram`,
  secret_token: secretWebhook(),
  allowed_updates: ['channel_post', 'edited_channel_post', 'my_chat_member'],
});

export function photoDuMessage(message) {
  const p = message.photo?.at(-1);
  if (p) return p;
  return /^image\/(png|jpe?g|webp)$/.test(message.document?.mime_type || '') ? message.document : null;
}

export async function telechargerPhoto(fileId) {
  const fichier = await telegram('getFile', { file_id: fileId });
  const r = await fetch(`https://api.telegram.org/file/bot${jeton()}/${fichier.file_path}`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`Telegram fichier : ${r.status}`);
  const octets = Buffer.from(await r.arrayBuffer());
  const type = octets[0] === 0x89 ? 'image/png' : octets.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : 'image/jpeg';
  return { octets, donnees: octets.toString('base64'), type };
}
