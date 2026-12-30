import { useEffect, useState } from 'react';

export default function useSaison(annee, { direct = false } = {}) {
  const [etat, setEtat] = useState({ paris: [], charge: false, erreur: false });
  useEffect(() => {
    if (!annee) return;
    let actif = true;
    const charger = async () => {
      try {
        const r = await fetch(`/api/saison?annee=${annee}`);
        if (!r.ok) throw new Error();
        const { paris } = await r.json();
        if (actif) setEtat(e => (JSON.stringify(e.paris) === JSON.stringify(paris) && e.charge && !e.erreur ? e : { paris, charge: true, erreur: false }));
      } catch {
        if (actif) setEtat(e => (e.paris.length ? e : { paris: [], charge: true, erreur: true }));
      }
    };
    setEtat({ paris: [], charge: false, erreur: false });
    charger();
    const minuteur = direct ? setInterval(() => { if (!document.hidden) charger(); }, 60000) : null;
    return () => { actif = false; clearInterval(minuteur); };
  }, [annee, direct]);
  return etat;
}
