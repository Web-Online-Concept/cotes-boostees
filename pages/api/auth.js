import { cookieSession, creerSession, estAdmin, motDePasseValide } from '../../lib/auth';

export default async function handler(req, res) {
  if (req.method === 'POST') {
    if (!motDePasseValide(req.body?.password)) {
      await new Promise(r => setTimeout(r, 800)); // freine les essais en serie
      return res.status(401).json({ success: false, message: 'Mot de passe incorrect' });
    }
    res.setHeader('Set-Cookie', cookieSession(creerSession()));
    return res.status(200).json({ success: true });
  }
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', cookieSession('', 0));
    return res.status(200).json({ success: true });
  }
  if (req.method === 'GET') return res.status(200).json({ authenticated: estAdmin(req) });
  return res.status(405).json({ message: 'Méthode non autorisée' });
}
