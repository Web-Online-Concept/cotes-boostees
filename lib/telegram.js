import crypto from 'crypto';

const jeton = () => {
  if (!process.env.TELEGRAM_BOT_TOKEN) throw new Error('TELEGRAM_BOT_TOKEN manquant');
  return process.env.TELEGRAM_BOT_TOKEN;
};

export const secretWebhook = () => crypto.createHmac('sha256', jeton()).update('webhook-cotes-boostees').digest('hex');

export const cleTelephone = () => crypto.createHmac('sha256', jeton()).update('telephone-cotes-boostees').digest('hex').slice(0, 24);

async function appeler(methode, options) {
  const r = await fetch(`https://api.telegram.org/bot${jeton()}/${methode}`, { method: 'POST', signal: AbortSignal.timeout(20000), ...options });
  const corps = await r.json();
  if (!corps.ok) throw new Error(`Telegram ${methode} : ${corps.description}`);
  return corps.result;
}

export const telegram = (methode, parametres = {}) =>
  appeler(methode, { headers: { 'content-type': 'application/json' }, body: JSON.stringify(parametres) });

// Envoi avec une image : "image" est soit un Buffer (envoye), soit l'identifiant d'une image deja sur Telegram
function formulaire(parametres, image) {
  const f = new FormData();
  for (const [k, v] of Object.entries(parametres)) if (v !== undefined && v !== null) f.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
  if (Buffer.isBuffer(image)) f.set('image', new Blob([image], { type: 'image/png' }), 'cb.png');
  return f;
}
const reference = (image) => (Buffer.isBuffer(image) ? 'attach://image' : image);

export const envoyerPhoto = (parametres, image) =>
  appeler('sendPhoto', { body: formulaire({ ...parametres, photo: reference(image), parse_mode: 'HTML' }, image) });

export async function remplacerPhoto({ caption, ...parametres }, image) {
  try {
    return await appeler('editMessageMedia', { body: formulaire({ ...parametres, media: { type: 'photo', media: reference(image), caption, parse_mode: 'HTML' } }, image) });
  } catch (e) {
    if (/not modified/i.test(e.message)) return null;
    throw e;
  }
}

export const connecter = (hote) => telegram('setWebhook', {
  url: `https://${hote}/api/telegram`,
  secret_token: secretWebhook(),
  allowed_updates: ['message', 'callback_query', 'my_chat_member', 'channel_post'],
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

// Droits du bot dans un groupe ou un canal, pour les afficher dans l'admin
export async function droits(chatId) {
  const m = await telegram('getChatMember', { chat_id: chatId, user_id: Number(jeton().split(':')[0]) });
  return { admin: m.status === 'administrator', publier: !!m.can_post_messages, modifier: !!m.can_edit_messages, supprimer: !!m.can_delete_messages };
}
