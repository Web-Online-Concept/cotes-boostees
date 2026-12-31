import Link from 'next/link';
import { euros, pourcent } from '../lib/calculs';
import { Compteur } from './Mouvement';
import { BoutonCanal } from './Canal';

const screen = (n) => `/images/cb_accueil_${String(n).padStart(2, '0')}.png`;
const FORMATS = { 5: '300/162', 8: '300/118', 10: '300/180' };
const COLONNES = [[3, 2, 10, 9], [1, 7, 5, 6], [4, 8, 6, 3], [9, 5, 1, 10], [2, 7, 8, 4]];

function Mur() {
  return (
    <div className="mur" aria-hidden="true">
      {COLONNES.map((colonne, c) => (
        <div key={c} className="mur-colonne" style={{ '--duree': `${[92, 116, 100, 108, 96][c]}s`, '--sens': c % 2 ? 'reverse' : 'normal' }}>
          {[...colonne, ...colonne, ...colonne, ...colonne].map((n, k) => (
            <img key={k} src={screen(n)} alt="" style={{ aspectRatio: FORMATS[n] || '300/250' }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Hero({ b, annee }) {
  return (
    <section className="hero relative overflow-hidden isolate">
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
          <rect width="400" height="800" fill="url(#hb)" /><polygon points="400,500 230,610 260,635 0,730 0,800 400,800" fill="url(#hr)" />
        </svg>
        <div className="trame absolute inset-0 opacity-50" />
        <div className="projecteur" /><div className="projecteur projecteur-2" />
      </div>

      <div className="lg:absolute lg:inset-y-0 lg:right-0 lg:w-[56%] h-[calc(100%-375px)] min-h-[110px] lg:min-h-0 lg:h-auto order-last lg:-z-10 max-lg:absolute max-lg:bottom-0 max-lg:inset-x-0 max-lg:-z-10 mur-cadre"><Mur /></div>

      <svg className="hidden lg:block absolute inset-0 w-full h-full -z-10" viewBox="0 0 1440 760" preserveAspectRatio="none" aria-hidden="true">
        <polygon points="0,0 875,0 640,425 740,425 610,760 0,760" fill="url(#hb)" />
        <polygon className="eclair-anime" points="865,0 925,0 685,410 790,410 652,760 612,760 715,448 602,448" fill="#ffe600" />
      </svg>
      <div className="flash absolute inset-0 -z-10 bg-white pointer-events-none" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-nuit to-transparent -z-10" aria-hidden="true" />

      <div className="max-w-7xl lg:max-w-none mx-auto px-4 lg:px-[5.5vw] pt-7 pb-6 lg:py-0 h-full flex max-lg:items-start items-center">
        <div className="monte max-lg:w-full lg:w-[37vw]">
          <h1 className="titre text-[clamp(2.3rem,min(12vw,7.6svh),4.4rem)] lg:text-[min(4.9vw,11vh)] whitespace-nowrap [text-shadow:0_4px_0_rgba(10,15,46,.45)]">
            <span className="block">Toutes nos<br />cotes boostées.</span><span className="block text-eclair mt-2">Tous les résultats.</span>
          </h1>
          <p className="text-lg leading-snug lg:text-[clamp(1.05rem,min(1.65vw,3.2vh),2.4rem)] lg:leading-snug [text-wrap:balance] max-w-md lg:max-w-[32vw] mt-4 lg:mt-[3vh]">Chaque cote boostée jouée par le canal, 10&nbsp;€ par pari, avec les gains et les pertes au grand jour.</p>
          <dl className="mt-5 lg:mt-[4vh] grid grid-cols-[auto_auto_auto] gap-x-6 lg:gap-x-[1.6vw] w-fit min-h-[68px]">
            {b.total > 0 && [
              [`Gain net ${annee}`, <Compteur key="n" valeur={b.net} format={n => euros(Math.round(n)).replace(/,00/, '')} />],
              ['Réussite', <Compteur key="r" valeur={b.reussite} format={n => pourcent(n)} />],
              ['Cotes jouées', <Compteur key="t" valeur={b.total} />],
            ].map(([n, v], k) => (
              <div key={n} className={k ? 'border-l border-white/30 pl-5 lg:pl-[1.6vw]' : ''}>
                <dd className="titre whitespace-nowrap text-[1.7rem] sm:text-3xl lg:text-[min(3.1vw,7vh)] lg:leading-none">{v}</dd><dt className="text-sm lg:text-[clamp(.85rem,.95vw,1.3rem)] mt-1.5">{n}</dt>
              </div>
            ))}
          </dl>
          <div className="mt-5 lg:mt-[4.5vh] max-lg:grid max-lg:grid-cols-2 flex flex-wrap gap-2.5 lg:gap-3 max-w-md lg:max-w-none hero-boutons"><Link href={annee === 2026 ? '/historiques' : '/resultats'} className="bouton"><span>Voir <span className="max-lg:hidden">tous </span>les résultats</span></Link><BoutonCanal><span className="max-lg:hidden">Rejoindre le canal gratuit</span><span className="lg:hidden">Canal gratuit</span></BoutonCanal></div>
        </div>
      </div>
    </section>
  );
}
