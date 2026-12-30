import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import AdminPorte, { Champ, appel } from '../../components/AdminPorte';
import Statut from '../../components/Statut';
import { BOOKMAKERS, LIBELLES, cote, jour } from '../../lib/calculs';

const tri = (a, b) => b.cb_number.localeCompare(a.cb_number, 'fr', { numeric: true });
// Propose le numero suivant en gardant le format utilise ("CB-041" -> "CB-042")
function suivant(pronos) {
  const m = [...pronos].sort(tri)[0]?.cb_number.match(/^(.*?)(\d+)$/);
  return m ? m[1] + String(Number(m[2]) + 1).padStart(m[2].length, '0') : 'CB-001';
}

function Saison2026() {
  const [pronos, setPronos] = useState(null);
  const [f, setF] = useState(null);
  const [q, setQ] = useState('');
  const [attente, setAttente] = useState(false);
  const [message, setMessage] = useState(null);
  const premier = useRef(null);
  const neuf = (l, base = {}) => ({ cb_number: suivant(l), date: base.date || '2026-12-31', bookmaker: base.bookmaker || 'Winamax', event: '-', mise: '10', cote: '', statut: 'Gagne' });
  const charger = useCallback(async () => { const l = await appel('/api/pronos'); setPronos(l); return l; }, []);
  useEffect(() => { charger().then(l => setF(neuf(l))).catch(e => setMessage([true, e.message])); }, [charger]);
  const liste = useMemo(() => (pronos || []).filter(p => p.cb_number.toLowerCase().includes(q.toLowerCase()) && (!attente || p.statut === 'En Attente')).sort(tri), [pronos, q, attente]);
  if (!pronos || !f) return <p className="text-doux" role="status">{message?.[1] || 'Chargement…'}</p>;

  const c = (k) => ({ id: k, className: 'champ', required: true, value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }) });
  const enregistrer = async (e) => {
    e.preventDefault();
    try {
      await appel('/api/pronos', f.id ? 'PUT' : 'POST', { ...f, cote: String(f.cote).replace(',', '.'), mise: String(f.mise).replace(',', '.') });
      setMessage([false, `${f.cb_number} enregistré`]);
      setF(neuf(await charger(), f));
      document.getElementById('cote')?.focus();
    } catch (x) { setMessage([true, x.message]); }
  };
  const statuer = async (p, statut) => {
    try { await appel('/api/pronos', 'PUT', { ...p, event: p.event || '-', statut }); setMessage([false, `${p.cb_number} mis à jour`]); await charger(); } catch (x) { setMessage([true, x.message]); }
  };
  const supprimer = async (p) => {
    if (!window.confirm(`Supprimer définitivement ${p.cb_number} ?`)) return;
    try { await appel('/api/pronos', 'DELETE', { id: p.id }); setF(neuf(await charger())); } catch (x) { setMessage([true, x.message]); }
  };
  const nbAttente = pronos.filter(p => p.statut === 'En Attente').length;

  return (
    <>
      <form ref={premier} onSubmit={enregistrer} className="panneau p-5 grid grid-cols-2 lg:grid-cols-6 gap-4 items-end">
        <h2 className="titre text-3xl col-span-full">{f.id ? `Modifier ${f.cb_number}` : 'Ajouter un résultat'}</h2>
        <Champ label="Numéro" id="cb_number"><input {...c('cb_number')} /></Champ>
        <Champ label="Date" id="date"><input type="date" {...c('date')} /></Champ>
        <Champ label="Bookmaker" id="bookmaker"><select {...c('bookmaker')}>{BOOKMAKERS.map(b => <option key={b}>{b}</option>)}</select></Champ>
        <Champ label="Mise" id="mise"><input inputMode="decimal" {...c('mise')} /></Champ>
        <Champ label="Cote" id="cote"><input inputMode="decimal" placeholder="2,50" {...c('cote')} /></Champ>
        <Champ label="Résultat" id="statut"><select {...c('statut')}>{Object.entries(LIBELLES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Champ>
        <div className="col-span-full flex flex-wrap items-center gap-3">
          <button className="bouton">{f.id ? 'Enregistrer' : 'Ajouter'}</button>
          {f.id && <button type="button" className="bouton-2" onClick={() => setF(neuf(pronos))}>Annuler</button>}
          {message && <p role="status" className={message[0] ? 'text-perte' : 'text-gain'}>{message[1]}</p>}
        </div>
      </form>
      <div className="flex flex-wrap gap-3 my-6 items-center">
        <input type="search" aria-label="Rechercher un numéro" placeholder="Rechercher un numéro" className="champ max-w-xs" value={q} onChange={e => setQ(e.target.value)} />
        <button className={`bouton-2 ${attente ? '!border-eclair text-eclair' : ''}`} aria-pressed={attente} onClick={() => setAttente(!attente)}>En cours seulement ({nbAttente})</button>
        <span className="text-doux ml-auto">{liste.length} CB</span>
      </div>
      <ul className="space-y-2">
        {liste.map(p => (
          <li key={p.id} className="panneau p-3 px-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="font-semibold w-20">{p.cb_number}</span><span className="text-doux chiffres">{jour(p.date)}</span>
            <span className="flex-1 min-w-28">{p.bookmaker}</span><b className="titre text-2xl text-eclair">{cote(p.cote)}</b><Statut statut={p.statut} />
            {p.statut === 'En Attente' && ['Gagne', 'Perdu', 'Rembourse'].map(s => <button key={s} className="bouton-2 !py-1.5 !px-3 text-sm" onClick={() => statuer(p, s)}>{LIBELLES[s]}</button>)}
            <button className="bouton-2 !p-2.5" aria-label={`Modifier ${p.cb_number}`} onClick={() => { setF({ ...p, event: p.event || '-' }); premier.current.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}><Pencil className="w-4 h-4" /></button>
            <button className="bouton-2 !p-2.5 text-perte" aria-label={`Supprimer ${p.cb_number}`} onClick={() => supprimer(p)}><Trash2 className="w-4 h-4" /></button>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Page() {
  return <AdminPorte titre="Saison 2026"><Saison2026 /></AdminPorte>;
}
