import { useEffect } from 'react';

// Un bloc par ecran sur ordinateur (meme principe que web-online-concept.com).
// 1. Chaque .ecran-c est agrandi ou reduit pour tenir dans l'ecran du visiteur.
// 2. La molette et le pave tactile passent d'un bloc a l'autre, sous le menu.
// Si un bloc ne peut pas tenir en restant lisible, la page garde son defilement normal.
const MEDIA = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';
const MENU = 81;
const LARGEUR = 1248; // largeur de reference pour la taille des textes
const LARGEUR_MAX = 1900;
const Z_MIN = 0.78, Z_MAX = 1.7;
const SEUIL = 24, VERROU = 750, CALME = 180;

export function Ecran({ className = '', contenu = '', fond, children }) {
  return (
    <section className={`ecran relative isolate ${className}`}>
      {fond}
      <div className={`ecran-c w-full max-w-7xl mx-auto px-4 ${contenu}`}>{children}</div>
    </section>
  );
}

function ajuster(racine) {
  const blocs = [...document.querySelectorAll('.ecran-c')];
  const liberer = () => { racine.classList.remove('par-ecrans'); blocs.forEach(b => { b.style.width = ''; b.style.zoom = ''; }); };
  if (!window.matchMedia(MEDIA).matches) return liberer();
  racine.classList.add('par-ecrans');
  const haut = window.innerHeight - MENU - Math.max(40, window.innerHeight * 0.075);
  const large = document.documentElement.clientWidth * 0.89;
  const tient = (b, z) => {
    b.style.zoom = 1;
    b.style.width = `${Math.min(LARGEUR_MAX, large / z)}px`;
    return b.getBoundingClientRect().height * z <= haut;
  };
  for (const b of blocs) {
    let bas = Z_MIN, sommet = Math.min(Z_MAX, Math.max(1, large / LARGEUR));
    if (!tient(b, bas)) return liberer();
    if (tient(b, sommet)) bas = sommet;
    else for (let i = 0; i < 6; i++) { const m = (bas + sommet) / 2; if (tient(b, m)) bas = m; else sommet = m; }
    b.style.width = `${Math.min(LARGEUR_MAX, large / bas)}px`;
    b.style.zoom = bas;
  }
}

export default function Defilement({ cle }) {
  useEffect(() => {
    const racine = document.documentElement;
    let actif = true, attente;
    const lancer = () => { if (actif) ajuster(racine); };
    const surTaille = () => { clearTimeout(attente); attente = setTimeout(lancer, 120); };
    lancer();
    document.fonts?.ready.then(lancer);
    window.addEventListener('resize', surTaille);
    return () => { actif = false; clearTimeout(attente); window.removeEventListener('resize', surTaille); };
  }, [cle]);

  useEffect(() => {
    const racine = document.documentElement;
    let cumul = 0, verrou = 0, dernier = 0, elan = false;
    const positions = () => {
      const fin = racine.scrollHeight - window.innerHeight;
      const l = [...document.querySelectorAll('.ecran')].map(s => Math.min(fin, Math.max(0, Math.round(s.getBoundingClientRect().top + window.scrollY - MENU))));
      return [...new Set([...l, fin])].sort((a, b) => a - b);
    };
    const surMolette = (e) => {
      if (!racine.classList.contains('par-ecrans') || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const t = performance.now(), silence = t - dernier;
      dernier = t;
      if (elan) { // l'elan du geste precedent est absorbe
        if (t < verrou || silence < CALME) return;
        elan = false;
      }
      if (silence > 400) cumul = 0;
      cumul += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      if (Math.abs(cumul) < SEUIL) return;
      const sens = Math.sign(cumul);
      cumul = 0;
      const l = positions(), y = window.scrollY;
      const ici = l.reduce((m, p, i) => (Math.abs(p - y) < Math.abs(l[m] - y) ? i : m), 0);
      const cible = l[Math.min(l.length - 1, Math.max(0, ici + sens))];
      if (Math.abs(cible - y) < 2) return;
      verrou = t + VERROU;
      elan = true;
      window.scrollTo({ top: cible, behavior: 'smooth' });
    };
    window.addEventListener('wheel', surMolette, { passive: false });
    return () => { window.removeEventListener('wheel', surMolette); racine.classList.remove('par-ecrans'); };
  }, []);
  return null;
}
