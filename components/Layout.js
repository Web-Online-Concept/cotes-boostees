import Head from 'next/head';
import Header from './Header';
import Footer from './Footer';
import BottomBar from './BottomBar';
import Remonter from './Remonter';

const PARTAGE = ['resultats', 'stats', 'historiques'];

export default function Layout({ page, titre, description, chemin, prive, children }) {
  const url = `https://www.cotes-boostees.com${chemin || ''}`;
  // Une image de partage par page (WhatsApp, Telegram, Facebook...), celle de l'accueil par defaut
  const image = `https://www.cotes-boostees.com/images/partage-${PARTAGE.includes(page) ? page : 'accueil'}.jpg`;
  return (
    <>
      <Head>
        <title>{titre}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        {description && <meta name="description" content={description} />}
        {prive ? <meta name="robots" content="noindex" /> : (
          <>
            <link rel="canonical" href={url} />
            <meta property="og:title" content={titre} />
            {description && <meta property="og:description" content={description} />}
            <meta property="og:type" content="website" />
            <meta property="og:url" content={url} />
            <meta property="og:site_name" content="Cotes-Boostées.com" />
            <meta property="og:locale" content="fr_FR" />
            <meta property="og:image" content={image} />
            <meta property="og:image:width" content="1200" />
            <meta property="og:image:height" content="630" />
            <meta property="og:image:alt" content={titre} />
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:image" content={image} />
          </>
        )}
      </Head>
      <div className="faisceaux" aria-hidden="true"><i /><i /><i /></div>
      <div className="min-h-screen flex flex-col pb-20 lg:pb-0">
        <Header currentPage={page} />
        <main className="flex-1 overflow-x-clip">{children}</main>
        <Footer />
        <Remonter />
        <BottomBar currentPage={page} />
      </div>
    </>
  );
}

export function EnTete({ titre, children }) {
  return (
    <div className="max-w-7xl mx-auto px-4 pt-8 lg:pt-16 pb-6 lg:pb-8 monte">
      <h1 className="titre text-[clamp(2.6rem,13vw,3.75rem)] lg:text-8xl">{titre}</h1>
      {children && <div className="text-lg text-doux max-w-2xl mt-3 lg:mt-4">{children}</div>}
    </div>
  );
}
