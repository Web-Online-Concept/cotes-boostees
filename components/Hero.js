import { useEffect, useState } from 'react';
import Link from 'next/link';
import { cote, euros, gainNet } from '../lib/calculs';
import Statut from './Statut';

function CarteBoost({ paris }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (paris.length < 2) return;
    const m = setInterval(() => setI(n => (n + 1) % paris.length), 3800);
    return () => clearInterval(m);
  }, [paris.length]);
  const p = paris[i % paris.length];
  if (!p) return null;
  return (
    <div className="flotte w-full max-w-md mx-auto">
      <div className="bg-nuit border-2 border-eclair rounded-md p-6 lg:p-7 min-h-[290px] flex flex-col">
        <div className="flex justify-between items-center gap-3"><span className="font-semibold text-lg">{p.bookmaker}</span><span className="text-doux">{p.numero}</span></div>
        <div className="flex-1 mt-3">
          {p.match && <p className="font-semibold">{p.match}</p>}
          {p.pari && <p className="text-doux text-sm line-clamp-2">{p.pari}</p>}
        </div>
        <div key={p.id} className="flex items-end gap-5 my-3 overflow-hidden">
          {p.coteBase && <span className="titre text-4xl text-doux barre mb-2">{cote(p.coteBase)}</span>}
          <span className="titre text-8xl lg:text-9xl text-eclair saute">{cote(p.cote)}</span>
        </div>
        <div className="flex justify-between items-center border-t border-trait pt-4">
          <Statut statut={p.statut} />
          <span className="titre text-3xl chiffres">{p.statut === 'En Attente' ? 'Mise 10 €' : euros(gainNet(p))}</span>
        </div>
      </div>
    </div>
  );
}

export default function Hero({ paris, annee }) {
  return (
    <section className="relative overflow-hidden isolate">
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        <svg width="0" height="0" className="absolute">
          <defs>
            <linearGradient id="hb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1a34ff" /><stop offset="1" stopColor="#0b1a8c" /></linearGradient>
            <linearGradient id="hr" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff1f45" /><stop offset="1" stopColor="#8d0628" /></linearGradient>
          </defs>
        </svg>
        <svg className="hidden lg:block w-full h-full" viewBox="0 0 1440 760" preserveAspectRatio="none">
          <rect width="1440" height="760" fill="url(#hb)" />
          <polygon points="960,0 1440,0 1440,760 690,760 800,430 690,430" fill="url(#hr)" />
          <polygon className="eclair-anime" points="925,0 985,0 745,410 850,410 712,760 672,760 775,448 662,448" fill="#ffe600" />
        </svg>
        <svg className="lg:hidden w-full h-full" viewBox="0 0 400 800" preserveAspectRatio="none">
          <rect width="400" height="800" fill="url(#hb)" />
          <polygon points="400,330 230,470 260,500 0,610 0,800 400,800" fill="url(#hr)" />
          <polygon className="eclair-anime" points="400,315 190,468 236,494 0,592 0,622 290,508 246,480 400,352" fill="#ffe600" />
        </svg>
        <div className="trame absolute inset-0 opacity-50" />
        <div className="flash absolute inset-0 bg-white" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-nuit to-transparent" />
      </div>
      <div className="max-w-7xl mx-auto px-4 py-14 lg:py-24 grid lg:grid-cols-[1.15fr_1fr] gap-12 items-center">
        <div className="monte">
          <h1 className="titre text-[clamp(3.6rem,9.5vw,8.2rem)] [text-shadow:0_4px_0_rgba(10,15,46,.45)]">
            <span className="block">Ils boostent.</span><span className="block text-eclair">On compte.</span>
          </h1>
          <p className="text-xl lg:text-2xl max-w-lg mt-6 [text-shadow:0_1px_6px_rgba(10,15,46,.7)]">
            Toutes les cotes boostées jouées par le canal, 10 € à chaque fois, avec les gains et les pertes au grand jour.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link href={annee === 2026 ? '/historiques' : '/resultats'} className="bouton">Voir les résultats {annee}</Link>
          </div>
        </div>
        <CarteBoost paris={paris.slice(-6).reverse()} />
      </div>
    </section>
  );
}
