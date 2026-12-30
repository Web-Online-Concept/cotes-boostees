import Layout, { EnTete } from './Layout';

export default function Texte({ titre, chemin, description, sections }) {
  return (
    <Layout page="" chemin={chemin} titre={`${titre} | Cotes-Boostées.com`} description={description}>
      <EnTete titre={titre} />
      <div className="max-w-3xl mx-auto px-4 space-y-10">
        {sections.map(([t, ...p]) => (
          <section key={t}>
            <h2 className="titre text-3xl mb-3">{t}</h2>
            {p.map((c, i) => <p key={i} className="text-doux leading-relaxed mt-3 [&_a]:text-clair [&_a]:underline hover:[&_a]:text-eclair">{c}</p>)}
          </section>
        ))}
      </div>
    </Layout>
  );
}
