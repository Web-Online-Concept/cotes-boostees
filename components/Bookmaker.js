export const LOGOS = {
  Winamax: ['/images/books_accueil_01.png', '#230102'], Betclic: ['/images/books_accueil_02.png', '#e20014'],
  Unibet: ['/images/books_accueil_03.png', '#000000'], 'Parions Sport': ['/images/books_accueil_04.png', '#004dcb'],
  PMU: ['/images/books_accueil_05.png', '#015249'], Bet365: ['/images/books_accueil_06.png', '#1b3029'],
};

// Petit logo + nom, utilise dans les listes et les tableaux
export default function Bookmaker({ nom }) {
  const logo = LOGOS[nom];
  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap">
      {logo && <span className="block w-10 h-6 sm:w-12 sm:h-7 rounded overflow-hidden shrink-0 border border-white/15" aria-hidden="true"><img src={logo[0]} alt="" loading="lazy" className="w-full h-full object-cover scale-[1.35]" /></span>}
      {nom}
    </span>
  );
}

// Grande plaque logo
export function Plaque({ nom, className = '', entier }) {
  const logo = LOGOS[nom];
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: logo?.[1] || '#1c2560' }}>
      {logo ? <img src={logo[0]} alt={nom} loading="lazy" className={`absolute inset-0 w-full h-full ${entier ? 'object-contain' : 'object-cover'}`} /> : <span className="titre text-3xl absolute inset-0 grid place-items-center">{nom}</span>}
    </div>
  );
}
