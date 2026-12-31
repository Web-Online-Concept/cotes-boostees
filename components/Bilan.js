import { useMemo } from 'react';
import { bilan, euros, pourcent } from '../lib/calculs';
import { BarresMois, Courbe, TableauBilan, moisComplet } from './Graphiques';
import Bookmaker from './Bookmaker';
import { Apparait, Compteur } from './Mouvement';

export function Score({ b }) {
  return (
    <div className="grid lg:grid-cols-[1.25fr_2fr] gap-px bg-trait border border-trait rounded-md overflow-hidden">
      <div className="bg-panneau p-5 lg:p-8">
        <p className="text-doux">Gain net, 10&nbsp;€ par pari sauf exception</p>
        <p className={`titre text-5xl sm:text-6xl lg:text-7xl mt-2 ${b.net < 0 ? 'text-perte' : 'text-gain'}`}><Compteur valeur={b.net} format={euros} /></p>
      </div>
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-trait">
        {[
          ['Cotes boostées', <Compteur key="a" valeur={b.total} />, b.enCours ? `+ ${b.enCours} en cours` : 'terminées'],
          ['Réussite', <Compteur key="b" valeur={b.reussite} format={n => pourcent(n)} />, `${b.gagnes} gagnée${b.gagnes > 1 ? 's' : ''}, ${b.perdus} perdue${b.perdus > 1 ? 's' : ''}`],
          ['ROI', <Compteur key="c" valeur={b.roi} format={n => pourcent(n, true)} />, 'gain net / mises'],
          ['Total misé', <Compteur key="d" valeur={b.mises} format={n => `${Math.round(n).toLocaleString('fr-FR')} €`} />, `${b.rembourses} remboursée${b.rembourses > 1 ? 's' : ''}`],
        ].map(([nom, v, detail]) => (
          <div key={nom} className="bg-panneau p-4 lg:p-6 flex flex-col sm:justify-center">
            <dt className="text-doux text-sm">{nom}</dt>
            <dd className="titre text-3xl lg:text-4xl mt-1.5">{v}</dd>
            <dd className="text-doux text-sm mt-1.5">{detail}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function Bilan({ paris }) {
  const b = useMemo(() => bilan(paris), [paris]);
  if (!b.total) return null;
  return (
    <div className="space-y-10 lg:space-y-14">
      <Score b={b} />
      <section>
        <h2 className="titre text-4xl mb-5">Évolution du solde</h2>
        <div className="panneau p-3 sm:p-6"><Courbe points={b.courbe} /></div>
      </section>
      <section>
        <h2 className="titre text-4xl mb-5">Mois par mois</h2>
        <div className="panneau p-2.5 sm:p-6 space-y-6">
          <BarresMois mois={b.mois} />
          <TableauBilan lignes={[...b.mois].reverse()} premier="Mois" nom={l => <span className="capitalize">{moisComplet(l)}</span>} />
        </div>
      </section>
      <Apparait as="section">
        <h2 className="titre text-4xl mb-5">Par bookmaker</h2>
        <div className="panneau p-2.5 sm:p-6"><TableauBilan lignes={b.bookmakers} premier="Bookmaker" nom={l => <Bookmaker nom={l.nom} />} /></div>
      </Apparait>
    </div>
  );
}
