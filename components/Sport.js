import { TRACES } from '../lib/sports';

export default function Sport({ nom }) {
  if (!TRACES[nom]) return null;
  return <svg viewBox="0 0 24 24" className="inline-block w-[1.15em] h-[1.15em] mr-1.5 -mt-0.5 fill-eclair" role="img" aria-label={nom}><title>{nom}</title>{TRACES[nom].map((d, i) => <path key={i} d={d} />)}</svg>;
}
