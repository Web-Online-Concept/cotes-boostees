import { LIEN_CANAL } from '../lib/site';
import { Apparait } from './Mouvement';
import { Ecran } from './Ecrans';

function Avion({ className }) {
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M21.9 3.6 18.7 19c-.2 1.1-.9 1.3-1.8.8l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1L18.200 5.400c.4-.4-.1-.6-.6-.2L6 12.500l-4.900-1.500c-1.100-.3-1.100-1.100.2-1.600L20.500 2c.9-.3 1.700.2 1.400 1.600Z" /></svg>;
}

export function BoutonCanal({ children = 'Rejoindre le canal gratuit', className = 'bouton-canal' }) {
  if (!LIEN_CANAL) return null;
  return <a href={LIEN_CANAL} target="_blank" rel="noopener noreferrer" className={className}><Avion className="w-5 h-5 shrink-0" />{children}</a>;
}

// Ecran entier d'invitation, sur l'accueil
export function EcranCanal() {
  if (!LIEN_CANAL) return null;
  return (
    <Ecran className="mt-14 lg:mt-24 py-12 lg:py-16 overflow-hidden" contenu="lg:py-10" fond={<div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#2aabee] to-[#1257c9]" aria-hidden="true"><div className="trame absolute inset-0 opacity-60" /><Avion className="avion absolute -right-10 -bottom-20 w-72 lg:w-[46vw] lg:right-[2vw] lg:top-1/2 lg:-mt-[23vw] text-white/15" /></div>}>
      <h2 className="titre text-[clamp(2.4rem,12vw,3.75rem)] lg:text-[7.5rem]">Suis les cotes<br />boostées<br className="sm:hidden" /> en direct</h2>
      <p className="text-lg lg:text-2xl mt-5 lg:mt-7 max-w-2xl">Le canal Telegram est ouvert à tous&nbsp;: les cotes boostées y sont publiées dès qu'elles sortent. C'est totalement gratuit, sans inscription sur le site.</p>
      <div className="mt-7 lg:mt-10"><BoutonCanal className="bouton max-lg:w-full max-lg:max-w-sm whitespace-nowrap !text-xl lg:!text-2xl !px-6 lg:!px-9 !py-5" /></div>
      <p className="text-sm mt-5 lg:mt-8">Réservé aux plus de 18 ans. Jouer comporte des risques.</p>
    </Ecran>
  );
}

// Grand bandeau d'invitation
export default function BandeauCanal() {
  if (!LIEN_CANAL) return null;
  return (
    <section className="max-w-7xl mx-auto px-4 pt-14 lg:pt-24">
      <Apparait>
        <div className="relative overflow-hidden rounded-md bg-gradient-to-br from-[#2aabee] to-[#1257c9] p-6 sm:p-10 lg:p-14 grid lg:grid-cols-[1fr_auto] gap-6 lg:gap-8 items-center isolate">
          <div className="trame absolute inset-0 -z-10 opacity-60" aria-hidden="true" />
          <Avion className="avion absolute -z-10 -right-6 -bottom-14 lg:right-[26%] lg:-bottom-20 w-64 lg:w-96 text-white/15" />
          <div>
            <h2 className="titre text-4xl sm:text-5xl lg:text-7xl">Suis les cotes boostées en direct</h2>
            <p className="text-lg lg:text-xl mt-4 max-w-xl">Le canal Telegram est ouvert à tous&nbsp;: les cotes boostées y sont publiées dès qu'elles sortent. C'est totalement gratuit, sans inscription sur le site.</p>
            <p className="text-sm mt-4">Réservé aux plus de 18 ans. Jouer comporte des risques.</p>
          </div>
          <BoutonCanal className="bouton whitespace-nowrap !text-xl lg:!text-2xl !px-6 lg:!px-9 !py-5" />
        </div>
      </Apparait>
    </section>
  );
}
