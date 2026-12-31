import Link from 'next/link';
import { BoutonCanal } from './Canal';
import Installer from './Installer';

export const MENU = [
  { nom: 'Accueil', href: '/', cle: 'home' },
  { nom: 'Résultats', href: '/resultats', cle: 'resultats' },
  { nom: 'Statistiques', court: 'Stats', href: '/stats', cle: 'stats' },
  { nom: 'Historiques', href: '/historiques', cle: 'historiques' },
];

export default function Header({ currentPage }) {
  const menu = currentPage === 'admin' ? [...MENU, { nom: 'Gestion', href: '/admin', cle: 'admin' }] : MENU;
  return (
    <header className="sticky top-0 z-50 bg-nuit/90 backdrop-blur border-b border-trait">
      <div className="relative max-w-7xl lg:max-w-none mx-auto px-4 lg:px-[5.5vw] h-16 lg:h-20 flex items-center justify-center lg:justify-between gap-6">
        <Link href="/" className="flex items-center gap-3 group">
          <img src="/images/logo_cb_400.png" alt="" width="80" height="57" className="h-11 lg:h-14 w-auto transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3" />
          <span className="titre whitespace-nowrap text-2xl lg:max-xl:text-[1.4rem] xl:text-3xl">Cotes-Boostées<span className="text-eclair">.com</span></span>
        </Link>
        <nav aria-label="Menu principal" className="hidden lg:flex items-center gap-1">
          {menu.map(m => (
            <Link key={m.cle} href={m.href} aria-current={currentPage === m.cle ? 'page' : undefined}
              className={`relative font-titre font-bold italic uppercase whitespace-nowrap text-xl lg:max-xl:text-lg px-4 lg:max-xl:px-2.5 py-2 transition-colors after:absolute after:left-3 after:right-3 after:bottom-0 after:h-[3px] after:-skew-x-[30deg] after:bg-eclair after:origin-left after:transition-transform after:duration-300 hover:after:scale-x-100 ${currentPage === m.cle ? 'text-eclair after:scale-x-100' : 'text-clair hover:text-eclair after:scale-x-0'}`}>
              {m.nom}
            </Link>
          ))}
          {currentPage !== 'admin' && <BoutonCanal className="bouton-canal !text-lg !py-2.5 !px-5 ml-3 whitespace-nowrap">Canal gratuit</BoutonCanal>}
        </nav>
        <Installer compact />
      </div>
    </header>
  );
}
