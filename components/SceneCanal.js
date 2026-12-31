import { useEffect, useRef, useState } from 'react';
import { Send, ScanLine, Trophy, TrendingUp } from 'lucide-react';

const ETAPES = [
  [Send, 'Un membre repère une cote', 'Il envoie sa capture à notre robot, sur Telegram.'],
  [ScanLine, 'La CB est publiée', 'Le robot lit la cote, fabrique son image numérotée et la publie sur le canal.'],
  [Trophy, 'Le match se termine', 'Un membre indique le résultat\u00a0: gagné, perdu ou remboursé.'],
  [TrendingUp, 'Le solde bouge', "L'image du canal et toutes les statistiques du site se mettent à jour."],
];

// Exemple illustratif : 10 € a 2,00 = +10 €
export default function SceneCanal() {
  const ref = useRef(null);
  const [e, setE] = useState(3);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let m;
    const o = new IntersectionObserver(([x]) => {
      clearInterval(m);
      if (x.isIntersecting) { setE(0); m = setInterval(() => setE(n => (n + 1) % 4), 2800); }
    }, { threshold: 0.25 });
    o.observe(ref.current);
    return () => { o.disconnect(); clearInterval(m); };
  }, []);
  return (
    <div ref={ref} className="grid lg:grid-cols-[1fr_1.1fr] gap-5 lg:gap-16 items-center">
      <div className="relative mx-auto w-full max-w-[290px] lg:max-w-[340px]" aria-hidden="true">
        <div className="absolute -inset-10 bg-[radial-gradient(closest-side,rgba(63,116,255,.5),transparent)]" />
        <div className="relative rounded-[42px] border-[9px] border-[#05081c] bg-[#0e1621] shadow-2xl overflow-hidden h-[500px] lg:h-[590px] ring-1 ring-trait">
          <div className="bg-[#17212b] pt-4 lg:pt-7 pb-3 px-4 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-nuit grid place-items-center"><img src="/images/logo_cb_400.png" alt="" className="w-8" /></span>
            <span><b className="block text-[15px] leading-tight">Cotes Boostées</b><span className="text-xs text-[#7f91a4]">canal Telegram</span></span>
          </div>
          <div className="p-3">
            <div className="rounded-xl overflow-hidden bg-[#182533]">
              <div className="relative">
                <img src={e >= 2 ? '/images/cb_exemple_gagne.jpg' : e === 1 ? '/images/cb_exemple.jpg' : '/images/cb_accueil_09.png'} alt="" className="w-full block aspect-[6/5] object-cover" />
                {e === 0 && <div className="scan" />}
              </div>
              <div className="px-3 py-2.5 text-sm min-h-[92px] leading-snug">
                {e === 0 ? <span className="text-[#7f91a4]">Lecture de la capture…</span> : <><b className="block">CB 001 · Winamax</b>Marseille - Ajax<br /><s className="text-[#7f91a4]">1,50</s> → <b>2,00</b> · mise 10 €</>}
              </div>
            </div>
            <div className={`mt-3 rounded-xl border p-3.5 transition-all duration-500 bg-panneau ${e >= 1 ? 'opacity-100 border-eclair' : 'opacity-0 translate-y-6 border-trait'}`}>
              <div className="flex justify-between text-sm"><b>Sur le site</b><span className="text-doux">CB 001</span></div>
              <div className="flex justify-between items-end mt-2">
                <span className="titre text-4xl text-eclair"><s className="text-lg text-doux mr-2">1,50</s>2,00</span>
                <span key={e === 3} className={`titre text-3xl saute ${e === 3 ? 'text-gain' : 'text-doux'}`}>{e === 3 ? '+10,00 €' : 'En cours'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ol className="space-y-3 max-lg:order-first">
        {ETAPES.map(([Icone, t, d], k) => (
          <li key={t} className={`flex gap-4 lg:gap-5 p-4 lg:p-5 max-lg:min-h-[8.5rem] rounded-md border transition-all duration-500 ${e === k ? 'bg-panneau border-eclair lg:translate-x-3' : 'border-transparent max-lg:hidden'}`}>
            <span className={`w-14 h-14 shrink-0 grid place-items-center -skew-x-6 transition-colors duration-500 ${e === k ? 'bg-eclair text-nuit' : 'bg-releve text-doux'}`}><Icone className="w-7 h-7" aria-hidden="true" /></span>
            <div><h3 className="titre text-3xl">{t}</h3><p className="text-doux mt-1.5">{d}</p></div>
          </li>
        ))}
      </ol>
    </div>
  );
}
