import { useCallback, useEffect, useState } from 'react';
import AdminPorte, { Champ, appel } from '../../components/AdminPorte';
import Statut from '../../components/Statut';
import { SPORTS } from '../../lib/sports';
import { BOOKMAKERS, LIBELLES, cote, jour, saisonCourante } from '../../lib/calculs';

const aujourdhui = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());

function Fiche({ pari, fini, annuler }) {
  const [f, setF] = useState({
    date: pari?.date || aujourdhui(), bookmaker: pari?.bookmaker || '', sport: pari ? pari.sport || '' : 'Football', match: pari?.match || '', pari: pari?.pari || '',
    cote_base: pari?.cote_base || '', cote: pari?.cote || '', mise: pari?.mise ? String(Number(pari.mise)) : '10', statut: pari?.statut || 'En Attente',
  });
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState('');
  const c = (k) => ({ id: `${k}-${pari?.id || 'n'}`, className: 'champ', value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }) });
  const id = (k) => `${k}-${pari?.id || 'n'}`;
  const faire = async (methode, corps) => {
    setOccupe(true); setErreur('');
    try { const r = await appel('/api/canal', methode, corps); await fini(); if (r.avertissement) window.alert(r.avertissement); } catch (e) { setErreur(e.message); }
    setOccupe(false);
  };
  return (
    <form className="panneau p-5" onSubmit={e => { e.preventDefault(); faire(pari ? 'PUT' : 'POST', pari ? { ...f, id: pari.id } : { ...f, action: 'ajouter' }); }}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 content-start">
        <Champ label="Date" id={id('date')}><input type="date" required {...c('date')} /></Champ>
        <Champ label="Bookmaker" id={id('bookmaker')}><input required list="books" {...c('bookmaker')} /><datalist id="books">{BOOKMAKERS.map(b => <option key={b} value={b} />)}</datalist></Champ>
        <Champ label="Cote de départ" id={id('cote_base')}><input inputMode="decimal" placeholder="1,80" {...c('cote_base')} /></Champ>
        <Champ label="Cote boostée" id={id('cote')}><input inputMode="decimal" required placeholder="2,50" {...c('cote')} /></Champ>
        <Champ label="Match" id={id('match')}><input required {...c('match')} /></Champ>
        <Champ label="Sport" id={id('sport')}><select {...c('sport')}><option value="">Non précisé</option>{SPORTS.map(s => <option key={s}>{s}</option>)}</select></Champ>
        <Champ label="Mise (€)" id={id('mise')}><input inputMode="decimal" required {...c('mise')} /></Champ>
        <Champ label="Résultat" id={id('statut')}><select {...c('statut')}>{Object.entries(LIBELLES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Champ>
        <Champ label="Pari" id={id('pari')} className="col-span-2 lg:col-span-4"><input required {...c('pari')} /></Champ>
        {erreur && <p role="alert" className="col-span-full text-perte">{erreur}</p>}
        <div className="col-span-full flex flex-wrap gap-3">
          <button className="bouton" disabled={occupe}>{occupe ? 'Patiente…' : pari ? 'Enregistrer' : 'Ajouter'}</button>
          {annuler && <button type="button" className="bouton-2" onClick={annuler}>Annuler</button>}
          {pari && <button type="button" className="bouton-2 text-perte ml-auto" disabled={occupe} onClick={() => window.confirm('Supprimer définitivement cette CB, du site et du canal ?') && faire('DELETE', { id: pari.id })}>Supprimer</button>}
        </div>
      </div>
    </form>
  );
}

function Connexion({ etat, recharger }) {
  const [erreur, setErreur] = useState('');
  const agir = (corps) => async () => { setErreur(''); try { await appel('/api/canal', 'POST', corps); await recharger(); } catch (e) { setErreur(e.message); } };
  const bot = etat.nom ? `@${etat.nom}` : 'le bot';
  const lieu = (cible, nom, aide, droitsVoulus) => {
    const c = etat[cible], d = etat[`${cible}_detecte`], droits = etat.droits[cible];
    const nouveau = d && d.id !== c?.id;
    const manquants = droits ? droitsVoulus.filter(([k]) => !droits[k]).map(([, n]) => n) : [];
    return [!!c && !manquants.length, nom,
      c ? (manquants.length ? `${c.titre} : donne à ${bot} les droits suivants : ${manquants.join(', ')}` : c.titre) : nouveau ? `Détecté : ${d.titre}` : aide,
      nouveau && [{ action: 'autoriser', cible }, `Utiliser « ${d.titre} »`]];
  };
  const lignes = [
    [etat.bot, 'Bot Telegram', etat.bot ? bot : 'Clé du bot à ajouter'],
    [etat.lecture, 'Lecture des screens', etat.lecture ? 'Clé enregistrée' : 'Clé Anthropic à ajouter'],
    [etat.connecte, 'Liaison avec le site', etat.connecte ? 'Active' : 'À activer', etat.bot && !etat.connecte && [{ action: 'connecter' }, 'Activer la liaison']],
    lieu('groupe', 'Groupe des membres', `Ajoute ${bot} comme administrateur du groupe privé`, [['admin', 'être administrateur']]),
    lieu('canal', 'Canal public', `Ajoute ${bot} comme administrateur du canal`, [['publier', 'publier'], ['modifier', 'modifier les messages'], ['supprimer', 'supprimer les messages']]),
  ];
  const pret = lignes.every(l => l[0]);
  return (
    <details className="panneau p-5 mb-8" open={!pret || lignes.some(l => l[3])}>
      <summary className="font-semibold">{pret ? `Tout est connecté : ${etat.groupe.titre} → ${etat.canal.titre}` : 'Connexion à Telegram à terminer'}</summary>
      <ul className="mt-4 divide-y divide-trait">
        {lignes.map(([ok, nom, texte, bouton]) => (
          <li key={nom} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className={`w-2.5 h-2.5 rounded-full ${ok ? 'bg-gain' : 'bg-eclair point-vif'}`} aria-hidden="true" />
            <span className="font-semibold w-44">{nom}</span><span className="text-doux flex-1">{texte}</span>
            {bouton && <button className="bouton-2" onClick={agir(bouton[0])}>{bouton[1]}</button>}
          </li>
        ))}
      </ul>
      {(erreur || etat.erreur) && <p role="alert" className="text-perte mt-2">{erreur || `Erreur Telegram : ${etat.erreur}`}</p>}
    </details>
  );
}

function Liens({ depart }) {
  const [l, setL] = useState(depart);
  const [m, setM] = useState(null);
  const garder = async (e) => { e.preventDefault(); try { await appel('/api/canal', 'POST', { action: 'liens', liens: l }); setM([false, 'Liens enregistrés']); } catch (x) { setM([true, x.message]); } };
  return (
    <details className="panneau p-5 mb-8">
      <summary className="font-semibold">Pages « cotes boostées » des bookmakers</summary>
      <form onSubmit={garder} className="grid lg:grid-cols-2 gap-4 mt-4">
        {['Winamax', 'Betclic', 'Unibet', 'Bet365', 'PMU'].map(b => (
          <Champ key={b} label={b} id={`lien-${b}`}><input id={`lien-${b}`} type="url" className="champ" placeholder="Pas de lien" value={l[b] || ''} onChange={e => setL({ ...l, [b]: e.target.value })} /></Champ>
        ))}
        <div className="col-span-full flex items-center gap-4"><button className="bouton">Enregistrer les liens</button>{m && <p role="status" className={m[0] ? 'text-perte' : 'text-gain'}>{m[1]}</p>}</div>
      </form>
    </details>
  );
}

const SUITES = { apercu: 'Aperçu envoyé au groupe', alerte: 'Alerte envoyée au groupe', observee: 'Ressemble à une CB (observation)', autre: 'Autre message', 'mise max trop haute': 'CB à mise max au-dessus de 10 €', 'sans groupe': 'Aucun groupe connecté' };

function Telephone({ etat }) {
  const [copie, setCopie] = useState(false);
  if (!etat.telephone) return null;
  const copier = async () => { try { await navigator.clipboard.writeText(etat.telephone); setCopie(true); setTimeout(() => setCopie(false), 2500); } catch { window.prompt('Copie cette adresse :', etat.telephone); } };
  return (
    <details className="panneau p-5 mb-8">
      <summary className="font-semibold">Notifications du téléphone{etat.notifications.length > 0 && ` : ${etat.notifications.length} dernières reçues`}</summary>
      <p className="text-doux mt-4 mb-2">Mode observation : les notifications s'affichent ici, rien n'est envoyé au groupe. Adresse à coller dans MacroDroid, à garder pour toi :</p>
      <div className="flex flex-wrap gap-3"><input readOnly aria-label="Adresse de réception" className="champ flex-1 min-w-60" value={etat.telephone} onFocus={e => e.target.select()} /><button className="bouton-2" onClick={copier}>{copie ? 'Copiée' : 'Copier'}</button></div>
      {!etat.notifications.length ? <p className="text-doux mt-5">Aucune notification reçue pour l'instant.</p> : (
        <ul className="mt-5 divide-y divide-trait">
          {etat.notifications.map(n => (
            <li key={n.id} className="py-3"><p className="text-sm text-doux">{new Date(n.recue_le).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Paris' })} · {SUITES[n.suite] || 'En traitement'}</p><p className="whitespace-pre-line break-words mt-1">{n.texte}</p></li>
          ))}
        </ul>
      )}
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
  const publies = d.paris;
  const fini = async () => { setOuvert(null); setAjout(false); await charger(); };
  return (
    <>
      <Connexion etat={d.etat} recharger={charger} />
      <Telephone etat={d.etat} />
      <Liens depart={d.etat.liens} />
      <div className="flex flex-wrap gap-3 mb-8">
        <button className="bouton" onClick={() => setAjout(!ajout)}>Ajouter une CB sans Telegram</button>
        <button className="bouton-2" onClick={charger}>Actualiser</button>
      </div>
      {ajout && <div className="mb-8"><Fiche fini={fini} annuler={() => setAjout(false)} /></div>}
      <h2 className="titre text-3xl mb-4">Publiés</h2>
      {!publies.length && <p className="panneau p-6 text-doux">Aucune CB publiée pour l'instant.</p>}
      <ul className="space-y-2">
        {publies.map(p => ouvert === p.id ? <li key={p.id}><Fiche pari={p} fini={fini} annuler={() => setOuvert(null)} /></li> : (
          <li key={p.id}>
            <button onClick={() => setOuvert(p.id)} className="panneau w-full text-left p-4 flex flex-wrap items-center gap-x-5 gap-y-2 hover:border-eclair transition-colors">
              <span className="font-semibold">CB {String(p.numero).padStart(3, '0')}</span><span className="text-doux chiffres">{jour(p.date)}</span><span className="font-semibold">{p.bookmaker}</span>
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
