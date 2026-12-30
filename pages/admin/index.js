import { useCallback, useEffect, useState } from 'react';
import AdminPorte, { Champ, appel } from '../../components/AdminPorte';
import Statut from '../../components/Statut';
import { BOOKMAKERS, LIBELLES, cote, jour, saisonCourante } from '../../lib/calculs';

const aujourdhui = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());

function Fiche({ pari, fini, annuler }) {
  const [f, setF] = useState({
    date: pari?.date || aujourdhui(), bookmaker: pari?.bookmaker || '', match: pari?.match || '', pari: pari?.pari || '',
    cote_base: pari?.cote_base || '', cote: pari?.cote || '', mise: pari?.mise ? String(Number(pari.mise)) : '10', statut: pari?.statut || 'En Attente',
  });
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState('');
  const c = (k) => ({ id: `${k}-${pari?.id || 'n'}`, className: 'champ', value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }) });
  const id = (k) => `${k}-${pari?.id || 'n'}`;
  const faire = async (methode, corps) => {
    setOccupe(true); setErreur('');
    try { await appel('/api/canal', methode, corps); await fini(); } catch (e) { setErreur(e.message); }
    setOccupe(false);
  };
  return (
    <form className="panneau p-5 grid lg:grid-cols-[280px_1fr] gap-6" onSubmit={e => { e.preventDefault(); faire(pari ? 'PUT' : 'POST', pari ? { ...f, id: pari.id } : { ...f, action: 'ajouter' }); }}>
      <div>
        {pari?.photo ? <img src={`/api/canal?photo=${pari.id}`} alt="Screen publié sur le canal" className="w-full rounded-md border border-trait" /> : <p className="text-doux">{pari ? 'Pas de screen.' : 'Ajout manuel, sans passer par le canal.'}</p>}
        {pari?.motif && <p className="text-eclair font-semibold mt-3">{pari.motif}</p>}
        {pari?.texte && <p className="text-doux text-sm mt-2 whitespace-pre-line break-all">{pari.texte}</p>}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 content-start">
        <Champ label="Date" id={id('date')}><input type="date" required {...c('date')} /></Champ>
        <Champ label="Bookmaker" id={id('bookmaker')}><select required {...c('bookmaker')}><option value="">Choisir</option>{BOOKMAKERS.map(b => <option key={b}>{b}</option>)}</select></Champ>
        <Champ label="Cote de départ" id={id('cote_base')}><input inputMode="decimal" placeholder="1,80" {...c('cote_base')} /></Champ>
        <Champ label="Cote boostée" id={id('cote')}><input inputMode="decimal" required placeholder="2,50" {...c('cote')} /></Champ>
        <Champ label="Match" id={id('match')} className="col-span-2"><input {...c('match')} /></Champ>
        <Champ label="Mise (€)" id={id('mise')}><input inputMode="decimal" required {...c('mise')} /></Champ>
        <Champ label="Résultat" id={id('statut')}><select {...c('statut')}>{Object.entries(LIBELLES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Champ>
        <Champ label="Pari" id={id('pari')} className="col-span-2 lg:col-span-4"><input {...c('pari')} /></Champ>
        {erreur && <p role="alert" className="col-span-full text-perte">{erreur}</p>}
        <div className="col-span-full flex flex-wrap gap-3">
          <button className="bouton" disabled={occupe}>{!pari ? 'Ajouter' : pari.a_verifier ? 'Valider et publier' : 'Enregistrer'}</button>
          {pari?.photo && <button type="button" className="bouton-2" disabled={occupe} onClick={() => faire('POST', { action: 'relire', id: pari.id })}>{occupe ? 'Patiente…' : 'Relire le screen'}</button>}
          {annuler && <button type="button" className="bouton-2" onClick={annuler}>Annuler</button>}
          {pari && <button type="button" className="bouton-2 text-perte ml-auto" disabled={occupe} onClick={() => window.confirm('Supprimer définitivement ce pari ?') && faire('DELETE', { id: pari.id })}>Supprimer</button>}
        </div>
      </div>
    </form>
  );
}

function Connexion({ etat, recharger }) {
  const [erreur, setErreur] = useState('');
  const agir = (action) => async () => { setErreur(''); try { await appel('/api/canal', 'POST', { action }); await recharger(); } catch (e) { setErreur(e.message); } };
  const nouveau = etat.detecte && etat.detecte.id !== etat.canal?.id;
  const pret = etat.bot && etat.lecture && etat.connecte && etat.canal;
  const lignes = [
    [etat.bot, 'Bot Telegram', etat.bot ? 'Clé enregistrée' : 'Clé du bot à ajouter'],
    [etat.lecture, 'Lecture des screens', etat.lecture ? 'Clé enregistrée' : 'Clé Anthropic à ajouter'],
    [etat.connecte, 'Liaison avec le site', etat.connecte ? 'Active' : 'À activer', etat.bot && !etat.connecte && ['connecter', 'Activer la liaison']],
    [!!etat.canal, 'Canal', etat.canal?.titre || (nouveau ? `Détecté : ${etat.detecte.titre}` : 'Ajoute le bot comme administrateur du canal'), nouveau && ['autoriser', `Utiliser « ${etat.detecte.titre} »`]],
  ];
  return (
    <details className="panneau p-5 mb-8" open={!pret || nouveau}>
      <summary className="font-semibold">{pret ? `Canal connecté : ${etat.canal.titre}` : 'Connexion du canal à terminer'}</summary>
      <ul className="mt-4 divide-y divide-trait">
        {lignes.map(([ok, nom, texte, bouton]) => (
          <li key={nom} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className={`w-2.5 h-2.5 rounded-full ${ok ? 'bg-gain' : 'bg-eclair point-vif'}`} aria-hidden="true" />
            <span className="font-semibold w-44">{nom}</span><span className="text-doux flex-1">{texte}</span>
            {bouton && <button className="bouton-2" onClick={agir(bouton[0])}>{bouton[1]}</button>}
          </li>
        ))}
      </ul>
      {(erreur || etat.erreur) && <p role="alert" className="text-perte mt-2">{erreur || `Dernière erreur Telegram : ${etat.erreur}`}</p>}
    </details>
  );
}

function Canal() {
  const [d, setD] = useState(null);
  const [erreur, setErreur] = useState('');
  const [ouvert, setOuvert] = useState(null);
  const [ajout, setAjout] = useState(false);
  const charger = useCallback(async () => {
    try { setD(await appel('/api/canal')); setErreur(''); } catch (e) { setErreur(e.message); }
  }, []);
  useEffect(() => { charger(); }, [charger]);
  if (erreur) return <p role="alert" className="panneau p-6 text-perte">{erreur}</p>;
  if (!d) return <p className="text-doux" role="status">Chargement…</p>;
  const aVerifier = d.paris.filter(p => p.a_verifier);
  const publies = d.paris.filter(p => !p.a_verifier);
  const fini = async () => { setOuvert(null); setAjout(false); await charger(); };
  return (
    <>
      <Connexion etat={d.etat} recharger={charger} />
      <div className="flex flex-wrap gap-3 mb-8">
        <button className="bouton" onClick={() => setAjout(!ajout)}>Ajouter un pari à la main</button>
        <button className="bouton-2" onClick={charger}>Actualiser</button>
      </div>
      {ajout && <div className="mb-8"><Fiche fini={fini} annuler={() => setAjout(false)} /></div>}
      {!!aVerifier.length && (
        <section className="mb-12">
          <h2 className="titre text-3xl mb-4">À vérifier <span className="text-eclair">{aVerifier.length}</span></h2>
          <div className="space-y-4">{aVerifier.map(p => <Fiche key={`${p.id}-${p.cote}-${p.statut}`} pari={p} fini={fini} />)}</div>
        </section>
      )}
      <h2 className="titre text-3xl mb-4">Publiés</h2>
      {!publies.length && <p className="panneau p-6 text-doux">Aucun pari publié pour l'instant.</p>}
      <ul className="space-y-2">
        {publies.map(p => ouvert === p.id ? <li key={p.id}><Fiche pari={p} fini={fini} annuler={() => setOuvert(null)} /></li> : (
          <li key={p.id}>
            <button onClick={() => setOuvert(p.id)} className="panneau w-full text-left p-4 flex flex-wrap items-center gap-x-5 gap-y-2 hover:border-eclair transition-colors">
              <span className="text-doux chiffres">{jour(p.date)}</span><span className="font-semibold">{p.bookmaker}</span>
              <span className="flex-1 min-w-52">{[p.match, p.pari].filter(Boolean).join(' · ')}{p.saison < 2027 && <span className="text-eclair"> (test, non affiché sur le site)</span>}</span>
              <b className="titre text-2xl text-eclair">{cote(p.cote)}</b><Statut statut={p.statut} />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Admin() {
  return <AdminPorte titre={`Canal ${saisonCourante()}`}><Canal /></AdminPorte>;
}
