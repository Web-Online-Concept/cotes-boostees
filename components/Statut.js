import { Check, X, RotateCcw, Clock } from 'lucide-react';
import { LIBELLES } from '../lib/calculs';

const STYLES = {
  Gagne: [Check, 'text-gain border-gain/50 bg-gain/10'],
  Perdu: [X, 'text-perte border-perte/50 bg-perte/10'],
  Rembourse: [RotateCcw, 'text-neutre border-neutre/50 bg-neutre/10'],
  'En Attente': [Clock, 'text-eclair border-eclair/50 bg-eclair/10'],
};

export default function Statut({ statut }) {
  const [Icone, style] = STYLES[statut] || STYLES['En Attente'];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap border rounded px-2 py-1 text-sm font-semibold ${style}`}>
      <Icone className="w-4 h-4" aria-hidden="true" />{LIBELLES[statut] || statut}
    </span>
  );
}
