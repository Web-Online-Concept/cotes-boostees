import { Html, Head, Main, NextScript } from 'next/document';

const INSTALLATION = `(function(){var dire=function(){window.dispatchEvent(new Event('cb-installable'))};
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.cbInstaller=e;dire()});
window.addEventListener('appinstalled',function(){window.cbInstaller=null;dire()});
if('serviceWorker' in navigator)window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})})()`;

export default function Document() {
  return (
    <Html lang="fr">
      <Head>
        {/* Favicons - Modern approach */}
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/icones/apple-180.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="apple-mobile-web-app-title" content="Cotes Boostées" />
        {/* Application installable : garde l'invitation du navigateur pour le bouton "Installer" */}
        <script dangerouslySetInnerHTML={{ __html: INSTALLATION }} />
        
        {/* Meta de base */}
        <meta charSet="UTF-8" />
        <meta name="robots" content="index, follow" />
        <meta name="author" content="Cotes-Boostées.com" />
        
        {/* Theme Color */}
        <meta name="theme-color" content="#0a0f2e" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}