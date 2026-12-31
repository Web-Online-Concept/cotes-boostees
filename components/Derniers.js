import { cote, euros, gainNet, jour } from '../lib/calculs';
import { Plaque } from './Bookmaker';
import Statut from './Statut';
import { Apparait } from './Mouvement';

const BORD = { Gagne: 'border-l-gain', Perdu: 'border-l-perte', Rembourse: 'border-l-neutre', 'En Attente': 'border-l-eclair' };

export default function Derniers({ paris }) {
  return (
    <ul className="grid md:grid-cols-2 gap-2.5 sm:gap-4">
      {paris.slice(-8).reverse().map((p, k) => (
        <Apparait as="li" key={p.id} retard={(k % 2) * 0.1} className={k > 4 ? 'max-md:hidden' : ''}>
          <div className={`panneau border-l-4 ${BORD[p.statut] || ''} flex items-stretch overflow-hidden h-full`}>
            <Plaque entier nom={p.bookmaker} className="w-24 sm:w-32 shrink-0 min-h-24 sm:min-h-28" />
            <div className="flex-1 min-w-0 px-3.5 py-3 sm:p-4 flex flex-col justify-between gap-2">
              <div>
                <p className="text-doux text-sm">{p.numero} · {jour(p.date)}</p>
                <p className="font-semibold mt-0.5">{p.match || p.bookmaker}</p>
                {p.pari && <p className="text-doux text-sm line-clamp-2">{p.pari}</p>}
              </div>
              <div><Statut statut={p.statut} /></div>
            </div>
            <div className="px-3.5 py-3 sm:p-4 !pl-0 text-right flex flex-col justify-between">
              <p className="titre text-3xl sm:text-4xl text-eclair">{p.coteBase && <s className="block text-lg text-doux">{cote(p.coteBase)}</s>}{cote(p.cote)}</p>
              <p className="font-semibold chiffres whitespace-nowrap">{p.statut === 'En Attente' ? `Mise ${p.mise.toLocaleString('fr-FR')} €` : euros(gainNet(p))}{p.statut !== 'En Attente' && p.mise !== 10 && <span className="block text-sm text-doux font-normal">mise {p.mise.toLocaleString('fr-FR')} €</span>}</p>
            </div>
          </div>
        </Apparait>
      ))}
    </ul>
  );
}
