import Bookmaker from './Bookmaker';
import { cote, euros, gainNet } from '../lib/calculs';

export default function Bandeau({ paris }) {
  if (paris.length < 4) return null;
  const derniers = paris.slice(-16).reverse();
  const couleur = { Gagne: 'text-gain', Perdu: 'text-perte', Rembourse: 'text-neutre' };
  const liste = (copie) => (
    <ul className="flex" aria-hidden={copie || undefined}>
      {derniers.map(p => (
        <li key={p.id} className="flex items-center gap-3 px-6 border-r border-trait whitespace-nowrap font-titre text-lg">
          <span className="text-doux">{p.numero}</span>
          <span className="font-semibold"><Bookmaker nom={p.bookmaker} /></span>
          <span className="text-eclair chiffres">{cote(p.cote)}</span>
          <span className={`chiffres ${couleur[p.statut] || 'text-doux'}`}>{p.statut === 'En Attente' ? 'En cours' : euros(gainNet(p))}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="overflow-hidden border-y border-trait bg-panneau py-3" aria-label="Derniers résultats">
      <div className="defile">{liste(false)}{liste(true)}</div>
    </div>
  );
}
