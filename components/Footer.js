import Link from 'next/link';
import { BoutonCanal } from './Canal';
import Installer from './Installer';

export default function Footer() {
  return (
    <footer className="border-t border-trait bg-nuit mt-14 lg:mt-20">
      <div className="max-w-7xl mx-auto px-4 py-10 flex flex-col lg:flex-row gap-8 lg:items-end justify-between">
        <div className="max-w-2xl space-y-3 text-sm text-doux">
          <p className="titre text-2xl text-clair">Cotes-Boostées<span className="text-eclair">.com</span></p>
          <p>
            <strong className="text-clair">Jeux interdits aux moins de 18 ans.</strong> Jouer comporte des risques : endettement, isolement, dépendance.
            Pour être aidé : <a className="text-clair underline hover:text-eclair" href="https://www.joueurs-info-service.fr" target="_blank" rel="noopener noreferrer">joueurs-info-service.fr</a> ou 09 74 75 13 13 (appel non surtaxé).
          </p>
          <p>Les résultats passés ne préjugent pas des résultats futurs. Ce site n'est affilié à aucun bookmaker.</p>
        </div>
        <div className="text-sm text-doux space-y-4 lg:text-right">
          <div className="flex flex-wrap lg:justify-end items-center gap-3"><Installer /><span className="max-lg:hidden"><BoutonCanal /></span></div>
          <div className="flex flex-wrap lg:justify-end gap-x-5 gap-y-1">
            {[['Mentions légales', '/mentions-legales'], ['Confidentialité', '/politique-confidentialite'], ['Admin', '/admin']].map(([n, h]) => (
              <Link key={h} href={h} className="hover:text-eclair transition-colors max-lg:py-3">{n}</Link>
            ))}
          </div>
          <p suppressHydrationWarning>© {new Date().getFullYear()} Cotes-Boostées.com</p>
        </div>
      </div>
    </footer>
  );
}
