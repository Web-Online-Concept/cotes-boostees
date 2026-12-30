import { useEffect, useRef, useState } from 'react';

// Fait apparaitre un bloc quand il entre a l'ecran
export function Apparait({ retard = 0, className = '', children, as: Balise = 'div', ...reste }) {
  const ref = useRef(null);
  const [etat, setEtat] = useState('');
  useEffect(() => {
    if (!('IntersectionObserver' in window)) { setEtat('vu'); return; }
    setEtat('cache');
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setEtat('vu'); o.disconnect(); } }, { threshold: 0.12 });
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return <Balise ref={ref} className={`${className} ${etat}`} style={{ '--retard': `${retard}s` }} {...reste}>{children}</Balise>;
}

// Compteur qui defile jusqu'a la valeur
export function Compteur({ valeur, format = (n) => Math.round(n) }) {
  const ref = useRef(null);
  const [n, setN] = useState(valeur);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(valeur); return; }
    let image, repli;
    setN(0);
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      const debut = performance.now();
      const pas = (t) => {
        const k = Math.min((t - debut) / 1400, 1);
        setN(k === 1 ? valeur : valeur * (1 - Math.pow(1 - k, 4)));
        if (k < 1) image = requestAnimationFrame(pas);
      };
      image = requestAnimationFrame(pas);
      repli = setTimeout(() => setN(valeur), 1700);
    });
    o.observe(ref.current);
    return () => { o.disconnect(); cancelAnimationFrame(image); clearTimeout(repli); };
  }, [valeur]);
  return <span ref={ref} className="chiffres">{format(n)}</span>;
}
