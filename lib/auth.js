import crypto from 'crypto';

const DUREE = 60 * 60 * 24 * 7; // 7 jours, en secondes

function signer(texte) {
  const mdp = process.env.ADMIN_PASSWORD;
  if (!mdp) throw new Error('ADMIN_PASSWORD manquant');
  return crypto.createHmac('sha256', `session|${mdp}`).update(texte).digest('hex');
}

export function memeTexte(a, b) {
  const x = crypto.createHash('sha256').update(String(a ?? '')).digest();
  const y = crypto.createHash('sha256').update(String(b ?? '')).digest();
  return crypto.timingSafeEqual(x, y);
}

export function motDePasseValide(mdp) {
  return !!process.env.ADMIN_PASSWORD && typeof mdp === 'string' && memeTexte(mdp, process.env.ADMIN_PASSWORD);
}

export function creerSession() {
  const fin = String(Math.floor(Date.now() / 1000) + DUREE);
  return `${fin}.${signer(fin)}`;
}

export function estAdmin(req) {
  try {
    const [fin, signature] = String(req.cookies?.admin_token || '').split('.');
    if (!fin || !signature || !memeTexte(signature, signer(fin))) return false;
    return Number(fin) > Date.now() / 1000;
  } catch {
    return false;
  }
}

export function cookieSession(valeur, duree = DUREE) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `admin_token=${valeur}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${duree}${secure}`;
}
