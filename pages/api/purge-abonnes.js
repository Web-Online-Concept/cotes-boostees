// Operation a usage unique, retiree juste apres : efface la table des anciens abonnes. Ne renvoie que des decomptes.
import { sql } from '@vercel/postgres';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  try {
    const tables = async () => (await sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1`).rows.map(r => r.table_name);
    const pronos = async () => (await sql`SELECT count(*)::int AS n FROM pronos`).rows[0].n;
    const avant = { tables: await tables(), pronos: await pronos() };
    if (avant.tables.includes('abonnes')) avant.abonnes = (await sql`SELECT count(*)::int AS n FROM abonnes`).rows[0].n;
    if (req.query.effacer === 'oui') await sql`DROP TABLE IF EXISTS abonnes`;
    return res.status(200).json({ avant, apres: { tables: await tables(), pronos: await pronos() } });
  } catch (e) { return res.status(500).json({ erreur: e.message }); }
}
