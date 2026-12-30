import Link from 'next/link';
import { euros, pourcent } from '../lib/calculs';
import { Compteur } from './Mouvement';
import { BoutonCanal } from './Canal';

const screen = (n) => `/images/cb_accueil_${String(n).padStart(2, '0')}.png`;
const FORMATS = { 5: '300/162', 8: '300/118', 10: '300/180' };
const COLONNES = [[3, 2, 10, 9], [1, 7, 5, 6], [4, 8, 6, 3]];

function Mur() {
  return (
    <div className="mur" aria-hidden="true">
      {COLONNES.map((colonne, c) => (
        <div key={c} className="mur-colonne" style={{ '--duree': `${[46, 58, 50][c]}s`, '--sens': c === 1 ? 'reverse' : 'normal' }}>
          {[...colonne, ...colonne].map((n, k) => (
            <img key={k} src={screen(n)} alt="" style={{ aspectRatio: FORMATS[n] || '300/250' }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Hero({ b, annee }) {
  return (
    <section className="relative overflow-hidden isolate">
      <div className="absolute inset-0 -z-20" aria-hidden="true">
        <svg width="0" height="0" className="absolute">
          <defs>
            <linearGradient id="hb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1a34ff" /><stop offset="1" stopColor="#0a167a" /></linearGradient>
            <linearGradient id="hr" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff1f45" /><stop offset="1" stopColor="#6d0520" /></linearGradient>
          </defs>
        </svg>
        <svg className="hidden lg:block w-full h-full" viewBox="0 0 1440 760" preserveAspectRatio="none">
          <rect width="1440" height="760" fill="url(#hb)" /><polygon points="900,0 1440,0 1440,760 630,760 740,430 630,430" fill="url(#hr)" />
        </svg>
        <svg className="lg:hidden w-full h-full" viewBox="0 0 400 800" preserveAspectRatio="none">
          <rect width="400" height="800" fill="url(#hb)" /><polygon points="400,400 230,520 260,550 0,650 0,800 400,800" fill="url(#hr)" />
        </svg>
        <div className="trame absolute inset-0 opacity-50" />
        <div className="projecteur" /><div className="projecteur projecteur-2" />
      </div>

      <div className="lg:absolute lg:inset-y-0 lg:right-0 lg:w-[56%] h-[400px] lg:h-auto order-last lg:-z-10 max-lg:absolute max-lg:bottom-0 max-lg:inset-x-0 max-lg:-z-10 mur-cadre"><Mur /></div>

      <svg className="hidden lg:block absolute inset-0 w-full h-full -z-10" viewBox="0 0 1440 760" preserveAspectRatio="none" aria-hidden="true">
        <polygon points="0,0 875,0 640,425 740,425 610,760 0,760" fill="url(#hb)" />
        <polygon className="eclair-anime" points="865,0 925,0 685,410 790,410 652,760 612,760 715,448 602,448" fill="#ffe600" />
      </svg>
      <div className="flash absolute inset-0 -z-10 bg-white pointer-events-none" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-nuit to-transparent -z-10" aria-hidden="true" />

      <div className="max-w-7xl mx-auto px-4 pt-12 pb-[430px] lg:py-24 lg:min-h-[720px] flex items-center">
        <div className="monte lg:max-w-[560px]">
          <h1 className="titre text-[clamp(2.4rem,12vw,4.4rem)] lg:text-[clamp(3.3rem,5.1vw,4.8rem)] whitespace-nowrap [text-shadow:0_4px_0_rgba(10,15,46,.45)]">
            <span className="block">Toutes nos<br />cotes boostées.</span><span className="block text-eclair mt-2">Tous les résultats.</span>
          </h1>
          <p className="text-xl xl:text-2xl max-w-md lg:max-w-[370px] xl:max-w-md mt-6">Chaque cote boostée jouée par le canal, 10&nbsp;€ par pari, avec les gains et les pertes au grand jour.</p>
          <dl className="mt-8 grid grid-cols-[auto_auto_auto] gap-x-6 xl:gap-x-8 w-fit min-h-[68px]">
            {b.total > 0 && [
              [`Gain net ${annee}`, <Compteur key="n" valeur={b.net} format={n => euros(Math.round(n)).replace(/,00/, '')} />],
              ['Réussite', <Compteur key="r" valeur={b.reussite} format={n => pourcent(n)} />],
              ['Cotes jouées', <Compteur key="t" valeur={b.total} />],
            ].map(([n, v], k) => (
              <div key={n} className={k ? 'border-l border-white/30 pl-5 xl:pl-7' : ''}>
                <dd className="titre whitespace-nowrap text-[1.7rem] sm:text-3xl xl:text-5xl">{v}</dd><dt className="text-sm mt-1.5">{n}</dt>
              </div>
            ))}
          </dl>
          <div className="mt-9 flex flex-wrap gap-3"><Link href={annee === 2026 ? '/historiques' : '/resultats'} className="bouton">Voir tous les résultats</Link><BoutonCanal /></div>
        </div>
      </div>
    </section>
  );
}
