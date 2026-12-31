import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { LIBELLES, cote, euros, gainNet, jour, ordre } from '../lib/calculs';
import Statut from './Statut';
import Sport from './Sport';
import Bookmaker from './Bookmaker';

const PAR_PAGE = 20;
const VIDE = { q: '', book: '', sport: '', statut: '', du: '', au: '' };
const couleur = (g) => (g > 0 ? 'text-gain' : g < 0 ? 'text-perte' : 'text-doux');
const gainTexte = (p) => (p.statut === 'En Attente' ? '…' : euros(gainNet(p)));

function Cote({ p }) {
  return <span className="chiffres whitespace-nowrap">{p.coteBase && <s className="text-doux mr-2">{cote(p.coteBase)}</s>}<b className="text-eclair font-titre text-xl">{cote(p.cote)}</b></span>;
}

const Mise = ({ p }) => (p.mise === 10 ? null : <span className="block text-sm font-normal text-doux">mise {p.mise.toLocaleString('fr-FR')} €</span>);

export default function ListeCB({ paris }) {
  const [f, setF] = useState(VIDE);
  const [page, setPage] = useState(1);
  const change = (cle) => (e) => { setF({ ...f, [cle]: e.target.value }); setPage(1); };
  const books = useMemo(() => [...new Set(paris.map(p => p.bookmaker))].sort(), [paris]);
  const sports = useMemo(() => [...new Set(paris.map(p => p.sport).filter(Boolean))].sort(), [paris]);
  const detail = paris.some(p => p.match || p.pari);

  const liste = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return paris.filter(p =>
      (!q || [p.numero, p.match, p.pari].some(t => t?.toLowerCase().includes(q))) &&
      (!f.book || p.bookmaker === f.book) && (!f.sport || p.sport === f.sport) && (!f.statut || p.statut === f.statut) &&
      (!f.du || p.date >= f.du) && (!f.au || p.date <= f.au)
    ).sort((a, b) => ordre(b, a));
  }, [paris, f]);

  const net = liste.reduce((t, p) => t + gainNet(p), 0);
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE));
  const vue = liste.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);
  const filtre = JSON.stringify(f) !== JSON.stringify(VIDE);

  return (
    <div>
      <div className={`grid grid-cols-2 gap-3 ${sports.length ? 'lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_1fr]' : 'lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]'}`}>
        <div className="col-span-2 lg:col-span-1">
          <label className="etiquette" htmlFor="q">Rechercher</label>
          <div className="relative"><Search className="absolute left-3 top-3.5 w-4 h-4 text-doux" aria-hidden="true" />
            <input id="q" type="search" className="champ !pl-9" placeholder={detail ? 'Numéro, équipe, pari' : 'Numéro de CB'} value={f.q} onChange={change('q')} /></div>
        </div>
        <div><label className="etiquette" htmlFor="book">Bookmaker</label>
          <select id="book" className="champ" value={f.book} onChange={change('book')}><option value="">Tous</option>{books.map(b => <option key={b}>{b}</option>)}</select></div>
        {!!sports.length && <div><label className="etiquette" htmlFor="sport">Sport</label>
          <select id="sport" className="champ" value={f.sport} onChange={change('sport')}><option value="">Tous</option>{sports.map(s => <option key={s}>{s}</option>)}</select></div>}
        <div className={sports.length ? 'col-span-2 lg:col-span-1' : ''}><label className="etiquette" htmlFor="statut">Résultat</label>
          <select id="statut" className="champ" value={f.statut} onChange={change('statut')}><option value="">Tous</option>{Object.entries(LIBELLES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div className="min-w-0"><label className="etiquette" htmlFor="du">Du</label><input id="du" type="date" className="champ" value={f.du} onChange={change('du')} /></div>
        <div className="min-w-0"><label className="etiquette" htmlFor="au">Au</label><input id="au" type="date" className="champ" value={f.au} onChange={change('au')} /></div>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 my-6" aria-live="polite">
        <p className="titre text-3xl">{liste.length} CB</p>
        <p className={`titre text-3xl chiffres ${couleur(net)}`}>{euros(net)}</p>
        {filtre && <button className="bouton-2 ml-auto" onClick={() => { setF(VIDE); setPage(1); }}>Effacer les filtres</button>}
      </div>

      {!liste.length && <p className="panneau p-8 text-center text-doux">Aucune cote boostée ne correspond à ces filtres.</p>}

      {!!liste.length && (
        <div className="hidden md:block panneau overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-sm text-doux border-b border-trait"><tr>
              <th className="px-4 py-3">N°</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Bookmaker</th>
              {detail && <th className="px-4 py-3">Pari</th>}
              <th className="px-4 py-3 text-right">Cote</th><th className="px-4 py-3">Résultat</th><th className="px-4 py-3 text-right">Gain net</th>
            </tr></thead>
            <tbody>{vue.map(p => (
              <tr key={p.id} className="border-b border-trait/60 last:border-0 hover:bg-releve transition-colors">
                <td className="px-4 py-3 font-semibold whitespace-nowrap">{p.numero}</td>
                <td className="px-4 py-3 text-doux chiffres whitespace-nowrap">{jour(p.date)}</td>
                <td className="px-4 py-3"><Bookmaker nom={p.bookmaker} /></td>
                {detail && <td className="px-4 py-3 max-w-md"><span className="block font-semibold"><Sport nom={p.sport} />{p.match}</span><span className="block text-doux text-sm">{p.pari}</span></td>}
                <td className="px-4 py-3 text-right"><Cote p={p} /></td>
                <td className="px-4 py-3"><Statut statut={p.statut} /></td>
                <td className={`px-4 py-3 text-right font-semibold chiffres whitespace-nowrap ${couleur(gainNet(p))}`}>{gainTexte(p)}<Mise p={p} /></td>
              </tr>))}
            </tbody>
          </table>
        </div>
      )}

      <ul className="md:hidden space-y-3">
        {vue.map(p => (
          <li key={p.id} className="panneau p-4">
            <div className="flex justify-between items-start gap-3">
              <div><p className="font-semibold"><Bookmaker nom={p.bookmaker} /></p><p className="text-sm text-doux mt-1.5">{p.numero} · {jour(p.date)}</p></div>
              <Statut statut={p.statut} />
            </div>
            {(p.match || p.pari) && <div className="mt-3"><p className="font-semibold"><Sport nom={p.sport} />{p.match}</p><p className="text-doux text-sm">{p.pari}</p></div>}
            <div className="flex justify-between items-end mt-3 pt-3 border-t border-trait"><Cote p={p} /><span className={`font-semibold text-lg chiffres ${couleur(gainNet(p))}`}>{gainTexte(p)}<Mise p={p} /></span></div>
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-6">
          <button className="bouton-2" disabled={page === 1} onClick={() => setPage(page - 1)}>Précédent</button>
          <span className="text-doux chiffres">{page} / {pages}</span>
          <button className="bouton-2" disabled={page === pages} onClick={() => setPage(page + 1)}>Suivant</button>
        </div>
      )}
    </div>
  );
}
