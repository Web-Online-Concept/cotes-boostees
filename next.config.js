module.exports = {
  reactStrictMode: true,
  // Fichiers lus par le bot pour fabriquer les images
  outputFileTracingIncludes: { '/api/*': ['./lib/polices/*', './public/fonds/*', './public/images/logo_cb_400.png', './node_modules/next/dist/compiled/@vercel/og/**/*'] },
  async redirects() {
    return ['/abonnement', '/retour-paiement', '/cgv', '/contact', '/contact-confirmation', '/admin/abonnes'].map(source => ({ source, destination: '/', permanent: false }));
  },
}
