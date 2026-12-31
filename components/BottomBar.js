import { Fragment } from 'react';
import Link from 'next/link';
import { Home, ListChecks, TrendingUp, Archive } from 'lucide-react';
import { MENU } from './Header';
import { BoutonCanal } from './Canal';

const ICONES = { home: Home, resultats: ListChecks, stats: TrendingUp, historiques: Archive };

export default function BottomBar({ currentPage }) {
  return (
    <nav aria-label="Menu mobile" className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-nuit border-t border-trait flex" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {MENU.map((m, k) => {
        const Icone = ICONES[m.cle];
        const actif = currentPage === m.cle;
        return (
          <Fragment key={m.cle}>
          {k === 2 && <BoutonCanal className="flex-1 flex flex-col items-center gap-1 pt-2.5 pb-2 text-xs font-semibold border-t-[3px] border-transparent -mt-px text-[#4db8f5]">Canal</BoutonCanal>}
          <Link href={m.href} aria-current={actif ? 'page' : undefined}
            className={`flex-1 min-w-0 flex flex-col items-center gap-1 pt-2.5 pb-2 text-xs font-semibold border-t-[3px] -mt-px transition-colors ${actif ? 'text-eclair border-eclair' : 'text-doux border-transparent'}`}>
            <Icone className="w-5 h-5" aria-hidden="true" />{m.court || m.nom}
          </Link>
          </Fragment>
        );
      })}
    </nav>
  );
}
