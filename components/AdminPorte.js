import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Layout from './Layout';

export async function appel(url, methode = 'GET', corps) {
  const r = await fetch(url, { method: methode, headers: corps ? { 'Content-Type': 'application/json' } : undefined, body: corps ? JSON.stringify(corps) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || 'Erreur du serveur');
  return j;
}

export default function AdminPorte({ titre, children }) {
  const [connecte, setConnecte] = useState(null);
  const [mdp, setMdp] = useState('');
  const [erreur, setErreur] = useState('');
  const chemin = useRouter().pathname;
  const verifier = useCallback(() => appel('/api/auth').then(d => setConnecte(d.authenticated)).catch(() => setConnecte(false)), []);
  useEffect(() => { verifier(); }, [verifier]);

  const entrer = async (e) => {
    e.preventDefault();
    setErreur('');
    try { await appel('/api/auth', 'POST', { password: mdp }); setMdp(''); setConnecte(true); } catch (x) { setErreur(x.message); }
  };

  return (
    <Layout page="admin" prive titre={`${titre} | Gestion`}>
      <div className="max-w-7xl mx-auto px-4 pt-10">
        {connecte === null && <p className="text-doux" role="status">Chargement…</p>}
        {connecte === false && (
          <form onSubmit={entrer} className="panneau p-7 max-w-md mx-auto mt-10">
            <h1 className="titre text-4xl mb-6">Espace admin</h1>
            <label className="etiquette" htmlFor="mdp">Mot de passe</label>
            <input id="mdp" type="password" autoComplete="current-password" required autoFocus className="champ" value={mdp} onChange={e => setMdp(e.target.value)} />
            {erreur && <p role="alert" className="text-perte mt-3">{erreur}</p>}
            <button className="bouton w-full mt-6">Se connecter</button>
          </form>
        )}
        {connecte && (
          <>
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <h1 className="titre text-5xl mr-auto">{titre}</h1>
              {[['/admin', 'Canal 2027'], ['/admin/pronos', 'Saison 2026']].map(([h, n]) => (
                <Link key={h} href={h} aria-current={chemin === h ? 'page' : undefined} className={`bouton-2 ${chemin === h ? '!border-eclair text-eclair' : ''}`}>{n}</Link>
              ))}
              <button className="bouton-2" onClick={() => appel('/api/auth', 'DELETE').then(verifier)}>Déconnexion</button>
            </div>
            {children}
          </>
        )}
      </div>
    </Layout>
  );
}

export function Champ({ label, id, children, className = '' }) {
  return <div className={`min-w-0 ${className}`}><label className="etiquette" htmlFor={id}>{label}</label>{children}</div>;
}
