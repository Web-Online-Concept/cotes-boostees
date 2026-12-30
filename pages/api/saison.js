import { saisonPublique } from '../../lib/canal';
import { saisonCourante } from '../../lib/calculs';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ message: 'Méthode non autorisée' });
  const annee = Number(req.query.annee);
  if (!Number.isInteger(annee) || annee < 2026 || annee > saisonCourante()) return res.status(400).json({ message: 'Saison inconnue' });
  try {
    const paris = await saisonPublique(annee);
    res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
    return res.status(200).json({ annee, paris });
  } catch (e) {
    console.error('API saison', e);
    return res.status(500).json({ message: 'Résultats momentanément indisponibles' });
  }
}
