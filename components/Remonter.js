import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

// Telephone et tablette : bouton de retour en haut, visible apres deux ecrans de defilement
export default function Remonter() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const suivre = () => setVisible(window.scrollY > window.innerHeight * 2);
    suivre();
    window.addEventListener('scroll', suivre, { passive: true });
    return () => window.removeEventListener('scroll', suivre);
  }, []);
  const monter = () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return (
    <button type="button" onClick={monter} aria-label="Remonter en haut de la page" tabIndex={visible ? 0 : -1} aria-hidden={!visible}
      className={`lg:hidden fixed right-4 z-40 w-12 h-12 grid place-items-center -skew-x-6 bg-eclair text-nuit shadow-[0_6px_24px_rgba(5,8,28,.7)] transition duration-300 ${visible ? 'opacity-100' : 'opacity-0 translate-y-4 pointer-events-none'}`}
      style={{ bottom: 'calc(76px + env(safe-area-inset-bottom))' }}><ArrowUp className="w-6 h-6" aria-hidden="true" /></button>
  );
}
