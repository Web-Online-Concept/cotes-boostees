import { useEffect, useRef, useState } from 'react';
import { Download, Share, SquarePlus, X } from 'lucide-react';

// L'invitation du navigateur peut arriver avant l'affichage : elle est mise de cote par le script de _document
const ECOUTE = 'cb-installable';

export default function Installer({ compact }) {
  const [mode, setMode] = useState(null); // null : deja installe ou navigateur sans installation
  const guide = useRef(null);
  useEffect(() => {
    if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const voir = () => setMode(window.cbInstaller ? 'direct' : ios ? 'guide' : null);
    voir();
    window.addEventListener(ECOUTE, voir);
    return () => window.removeEventListener(ECOUTE, voir);
  }, []);
  if (!mode) return null;
  const installer = async () => {
    if (mode === 'guide') return guide.current.showModal();
    const invitation = window.cbInstaller;
    window.cbInstaller = null;
    await invitation.prompt();
    window.dispatchEvent(new Event(ECOUTE));
  };
  return (
    <>
      {compact
        ? <button type="button" onClick={installer} aria-label="Installer l'application" className="lg:hidden absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 grid place-items-center text-eclair"><Download className="w-6 h-6" aria-hidden="true" /></button>
        : <button type="button" onClick={installer} className="bouton-2"><Download className="w-5 h-5" aria-hidden="true" />Installer l'application</button>}
      <dialog ref={guide} onClick={e => e.target === e.currentTarget && e.currentTarget.close()} className="bg-panneau text-clair border border-trait rounded-md p-6 max-w-sm w-[calc(100%-2rem)] m-auto text-left backdrop:bg-black/70">
        <div className="flex justify-between items-start gap-4"><p className="titre text-3xl">Installer l'application</p><button type="button" aria-label="Fermer" onClick={() => guide.current.close()} className="p-2 -m-2"><X className="w-6 h-6" aria-hidden="true" /></button></div>
        <ol className="mt-5 space-y-4 text-base">
          <li className="flex gap-3"><Share className="w-6 h-6 shrink-0 text-eclair" aria-hidden="true" /><span>Appuie sur le bouton <b>Partager</b> du navigateur.</span></li>
          <li className="flex gap-3"><SquarePlus className="w-6 h-6 shrink-0 text-eclair" aria-hidden="true" /><span>Choisis <b>Sur l'écran d'accueil</b>, puis <b>Ajouter</b>.</span></li>
        </ol>
      </dialog>
    </>
  );
}
