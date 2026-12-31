import { euros, pourcent } from '../lib/calculs';
import { Plaque } from './Bookmaker';
import { Apparait, Compteur } from './Mouvement';

export default function Classement({ bookmakers }) {
  const max = Math.max(...bookmakers.map(b => Math.abs(b.net)), 1);
  return (
    <>
    <ol className="sm:hidden space-y-2.5">
      {bookmakers.slice(0, 6).map((b, k) => (
        <Apparait as="li" key={b.nom}>
          <div className="panneau flex items-stretch overflow-hidden">
            <div className="relative w-28 shrink-0"><Plaque nom={b.nom} className="h-full min-h-[5.25rem]" /><span className="titre absolute left-0 top-0 bg-eclair text-nuit text-xl pl-2 pr-3.5 py-1" style={{ clipPath: 'polygon(0 0,100% 0,calc(100% - 8px) 100%,0 100%)' }}>{k + 1}</span></div>
            <div className="flex-1 min-w-0 px-3.5 py-3 flex flex-col justify-center">
              <div className="flex items-end justify-between gap-2"><p className={`titre text-[1.7rem] ${b.net < 0 ? 'text-perte' : 'text-gain'}`}>{euros(b.net)}</p><p className="text-doux text-sm whitespace-nowrap">{b.total} CB</p></div>
              <div className="h-1.5 bg-nuit my-2 -skew-x-[20deg] overflow-hidden"><div className={`h-full jauge ${b.net < 0 ? 'bg-perte' : 'bg-gain'}`} style={{ '--l': `${(Math.abs(b.net) / max) * 100}%` }} /></div>
              <p className="flex justify-between text-sm text-doux chiffres whitespace-nowrap"><span>Réussite <b className="text-clair font-semibold">{pourcent(b.reussite)}</b></span><span>ROI <b className="text-clair font-semibold">{pourcent(b.roi, true)}</b></span></p>
            </div>
          </div>
        </Apparait>
      ))}
    </ol>
    <ol className="max-sm:hidden grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {bookmakers.slice(0, 6).map((b, k) => (
        <Apparait as="li" key={b.nom} retard={(k % 3) * 0.1}>
          <div className="panneau carte overflow-hidden h-full">
            <div className="relative">
              <Plaque nom={b.nom} className="h-36 lg:h-28" />
              <span className="titre absolute left-0 top-0 bg-eclair text-nuit text-3xl px-4 py-2 pr-6" style={{ clipPath: 'polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%)' }}>{k + 1}<span className="text-lg normal-case">{k ? 'e' : 'er'}</span></span>
            </div>
            <div className="p-5">
              <div className="flex items-end justify-between gap-3">
                <p className={`titre text-4xl ${b.net < 0 ? 'text-perte' : 'text-gain'}`}><Compteur valeur={b.net} format={euros} /></p>
                <p className="text-doux text-sm whitespace-nowrap">{b.total} CB</p>
              </div>
              <div className="h-2.5 bg-nuit mt-4 -skew-x-[20deg] overflow-hidden"><div className={`h-full jauge ${b.net < 0 ? 'bg-perte' : 'bg-gain'}`} style={{ '--l': `${(Math.abs(b.net) / max) * 100}%`, '--retard': `${0.2 + (k % 3) * 0.1}s` }} /></div>
              <dl className="grid grid-cols-3 gap-2 mt-5 text-sm">
                {[['Réussite', pourcent(b.reussite)], ['ROI', pourcent(b.roi, true)], ['Gagnés / perdus', `${b.gagnes} / ${b.perdus}`]].map(([n, v]) => <div key={n}><dt className="text-doux">{n}</dt><dd className="font-semibold text-base chiffres mt-0.5 whitespace-nowrap">{v}</dd></div>)}
              </dl>
            </div>
          </div>
        </Apparait>
      ))}
    </ol>
    </>
  );
}
