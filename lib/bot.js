// Le bot : le groupe prive des membres pilote le canal public.
import { sql } from '@vercel/postgres';
import { annonceBoost, dateParis, empreinte, ressembleACB, trouverBookmaker, trouverLien, trouverMise, trouverMiseMax } from './analyse';
import { MISE, euros, gainNet, PREMIERE_SAISON_CANAL } from './calculs';
import { definirReglage, ecrireNumero, liens, lireCBParId, numeroter, prochainNumero, reglage, resserrer, trouverDoublon, trouverOriginale } from './canal';
import { choisirFond, fabriquerCarte } from './carte';
import { corrigerCB, lireCB } from './lecture';
import { emojiSport } from './sports';
import { envoyerPhoto, photoDuMessage, remplacerPhoto, telechargerPhoto, telegram } from './telegram';

export const BOOKS = ['Winamax', 'Betclic', 'Unibet', 'Bet365', 'PMU'];
const RESULTATS = { G: 'Gagne', P: 'Perdu', R: 'Rembourse' };
const LIBELLES = { G: '✅ Gagné', P: '❌ Perdu', R: '🔄 Remboursé' };
const QUESTIONS = {
  autre: ['Quel est le nom du bookmaker ?', 'Nom du bookmaker'],
  match: ['Quel est le match ?', 'Marseille - Ajax'],
  pari: ["Quel est l'intitulé du pari ?", 'Marseille gagne et +1,5 but'],
  cote: ['Quelle est la cote boostée ?', '2,00'],
};
const AIDE = `👋 <b>Publier une CB</b>
Envoie ton screen ici. Pas de screen ? Écris une phrase :
<i>Winamax, Marseille - Ajax, Marseille gagne et +1,5 but, 1,50 → 2,00</i>

Je te montre l'image, tu appuies sur <b>Publier</b> et elle part sur le canal.

<b>Après le match</b>, appuie sur ✅ ❌ ou 🔄 sous la CB.
<b>Une erreur ?</b> Appuie sur ✏️ ou 🗑️, ou réponds à la CB avec la correction.
Mise différente de 10 € ? Ajoute « mise 15€ ».

/encours : les CB sans résultat`;

const html = (t) => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nb = (n) => Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const jour = (d) => d.split('-').reverse().join('/');
const bouton = (text, callback_data) => ({ text, callback_data });

const dire = (chat, texte, plus = {}) => telegram('sendMessage', { chat_id: chat, text: texte, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...plus });
const repondreA = (id) => (id ? { reply_parameters: { message_id: id, allow_sending_without_reply: true } } : {});
const relier = (chat, message, cb, champ = null) =>
  sql`INSERT INTO cb_messages (chat_id, message_id, cb_id, champ) VALUES (${chat}, ${message}, ${cb}, ${champ}) ON CONFLICT DO NOTHING`;
const effacer = (chat, message) => (message ? telegram('deleteMessage', { chat_id: chat, message_id: message }).catch(() => {}) : null);

function legende(cb, numero, complement = '') {
  return [`<b>${numero} · ${html(cb.bookmaker)}</b>`, `${emojiSport(cb.sport)} <b>${html(cb.match)}</b>`.trim(), html(cb.pari),
    `${cb.cote_base ? `<s>${nb(cb.cote_base)}</s> → ` : ''}<b>${nb(cb.cote)}</b> · mise ${Number(cb.mise).toLocaleString('fr-FR')} €`, complement].filter(Boolean).join('\n');
}
async function legendeCanal(cb) {
  // Betclic, PMU et Bet365 affichent leurs boosts sur l'accueil : si le membre a donne le lien du match, il est plus precis
  const page = (await liens())[cb.bookmaker];
  const adresse = !page || (cb.lien && new URL(page).pathname === '/') ? cb.lien : page;
  const lien = adresse ? `👉 <a href="${html(adresse)}">Voir la cote chez ${html(cb.bookmaker)}</a>` : '';
  // Le pari et les cotes sont deja sur l'image : la legende reste courte
  const cle = Object.keys(RESULTATS).find(k => RESULTATS[k] === cb.statut);
  const fin = cle ? ` · ${LIBELLES[cle]}${cle === 'R' ? '' : ` ${euros(gainNet(cb))}`}` : '';
  return [`<b>${ecrireNumero(cb.numero)} · ${html(cb.bookmaker)} · ${`${emojiSport(cb.sport)} ${html(cb.match)}`.trim()}${fin}</b>`, lien,
    '📊 Tous les résultats : cotes-boostees.com'].filter(Boolean).join('\n');
}
const image = (cb, numero) => fabriquerCarte({ numero, date: jour(cb.date), bookmaker: cb.bookmaker, sport: cb.sport, match: cb.match, pari: cb.pari,
  coteBase: cb.cote_base, cote: cb.cote, mise: cb.mise, statut: cb.statut, fond: cb.fond });

const clavierBrouillon = (id, doublon) => [[doublon ? bouton('Publier quand même', `for:${id}`) : bouton('✅ Publier', `pub:${id}`)], [bouton('✏️ Corriger', `cor:${id}`), bouton('🗑️ Annuler', `ann:${id}`)]];
const clavierResultat = (cb) => Object.entries(LIBELLES).map(([k, l]) => bouton(cb.statut === RESULTATS[k] ? `● ${l.slice(l.indexOf(' ') + 1)}` : l, `res:${cb.id}:${k}`));
const clavierPublie = (cb) => [clavierResultat(cb), [bouton('✏️ Modifier', `cor:${cb.id}`), bouton('🗑️ Supprimer', `sup:${cb.id}`)]];

const alerteDoublon = (d) => `\n\n⚠️ <b>Déjà publiée : ${ecrireNumero(d.numero)}</b>\nMême bookmaker, même match, même cote.`;
const manque = (cb) => (!cb.bookmaker ? 'bookmaker' : !cb.match ? 'match' : !cb.pari ? 'pari' : !cb.cote ? 'cote' : null);

async function signer(id) {
  const cb = await lireCBParId(id);
  await sql`UPDATE cb_paris SET empreinte = ${empreinte(cb)} WHERE id = ${id}`;
}

// ---------- Brouillon ----------
async function question(cb, champ, personne) {
  const [texte, exemple] = QUESTIONS[champ];
  const qui = personne ? `<a href="tg://user?id=${personne.id}">${html(personne.first_name || 'Toi')}</a>, ` : '';
  const m = await dire(cb.groupe_id, `${qui}${qui ? texte[0].toLowerCase() + texte.slice(1) : texte}`, {
    ...repondreA(cb.source_id), reply_markup: { force_reply: true, selective: !!personne, input_field_placeholder: exemple } });
  await relier(cb.groupe_id, m.message_id, cb.id, champ);
  return m.message_id;
}

async function montrerBrouillon(id, personne) {
  await signer(id);
  const cb = await lireCBParId(id);
  // Premier affichage : si un autre admin vient d'envoyer la meme CB, pas de deuxieme apercu
  const originale = !cb.message_groupe && await trouverOriginale(cb);
  if (originale) return signalerCopie(cb, originale, personne);
  const ancien = cb.message_groupe, champ = manque(cb);
  let nouveau;
  if (champ === 'bookmaker') {
    const choix = [...BOOKS.map((b, i) => bouton(b, `bk:${id}:${i}`)), bouton('Autre', `bk:${id}:x`)];
    const lignes = [0, 2, 4].map(i => choix.slice(i, i + 2));
    const m = await dire(cb.groupe_id, 'Il me manque le bookmaker :', { ...repondreA(cb.source_id),
      reply_markup: { inline_keyboard: [...lignes, [bouton('🗑️ Annuler', `ann:${id}`)]] } });
    nouveau = m.message_id;
    await relier(cb.groupe_id, nouveau, id);
  } else if (champ) nouveau = await question(cb, champ, personne);
  else {
    const doublon = await trouverDoublon(cb);
    const numero = ecrireNumero(await prochainNumero(Number(dateParis().slice(0, 4))));
    const test = Number(dateParis().slice(0, 4)) < PREMIERE_SAISON_CANAL ? '\n⚠️ Avant le 1er janvier 2027, une CB publiée ici ne compte pas sur le site.' : '';
    const m = await envoyerPhoto({ chat_id: cb.groupe_id, caption: `👀 <b>Aperçu, pas encore publié</b>\n\n${legende(cb, numero)}${doublon ? alerteDoublon(doublon) : ''}${test}`, ...repondreA(cb.source_id),
      reply_markup: { inline_keyboard: clavierBrouillon(id, doublon) } }, await image({ ...cb, date: dateParis() }, numero));
    nouveau = m.message_id;
    await relier(cb.groupe_id, nouveau, id);
  }
  await sql`UPDATE cb_paris SET message_groupe = ${nouveau} WHERE id = ${id}`;
  await effacer(cb.groupe_id, ancien);
}

async function signalerCopie(cb, originale, personne) {
  const merci = `👍 ${personne ? `Merci ${html(personne.first_name || '')}, d` : 'D'}`.replace(' ,', ',');
  const m = await dire(cb.groupe_id, originale.etat === 'publie' ? `${merci}éjà publiée : <b>${ecrireNumero(originale.numero)}</b>.` : `${merci}éjà reçue. L'aperçu est ici ⬆️`, {
    ...repondreA(originale.message_groupe || originale.source_id), disable_notification: true, reply_markup: { inline_keyboard: [[bouton("C'est une autre CB", `aut:${cb.id}`)]] } });
  await sql`UPDATE cb_paris SET copie_de = ${originale.id}, copie_le = now(), message_groupe = ${m.message_id} WHERE id = ${cb.id}`;
}

// Retire les messages "deja recue" ; a la publication, les captures en trop partent aussi
async function retirerCopies(id, captures) {
  const { rows } = await sql`DELETE FROM cb_paris WHERE copie_de = ${id} AND etat = 'brouillon' AND NOT distincte RETURNING groupe_id, source_id, message_groupe`;
  for (const c of rows) { await effacer(c.groupe_id, c.message_groupe); if (captures) await effacer(c.groupe_id, c.source_id); }
}

// Copies arrivees apres la publication : retirees une heure plus tard
export async function nettoyerCopies() {
  const { rows } = await sql`DELETE FROM cb_paris WHERE copie_de IS NOT NULL AND etat = 'brouillon' AND NOT distincte AND copie_le < now() - interval '1 hour' RETURNING groupe_id, source_id, message_groupe`;
  for (const c of rows) { await effacer(c.groupe_id, c.message_groupe); await effacer(c.groupe_id, c.source_id); }
  return rows.length;
}

async function nouvelleCB(message) {
  const chat = message.chat.id, texte = message.caption ?? message.text ?? '', photo = photoDuMessage(message);
  const auj = dateParis();
  // Telegram peut renvoyer deux fois le meme message : on ne le traite qu'une fois
  const { rows: [ligne] } = await sql`INSERT INTO cb_paris (saison, date, groupe_id, source_id) VALUES (${Number(auj.slice(0, 4))}, ${auj}, ${chat}, ${message.message_id})
    ON CONFLICT (groupe_id, source_id) DO NOTHING RETURNING id`;
  if (!ligne) return;
  const oublier = () => sql`DELETE FROM cb_paris WHERE id = ${ligne.id} AND etat = 'brouillon'`;
  try {
    telegram('sendChatAction', { chat_id: chat, action: 'upload_photo' }).catch(() => {});
    const lu = await lireCB({ image: photo && await telechargerPhoto(photo.file_id), message: texte });
    if (!lu.estPari || lu.plusieurs) {
      await oublier();
      if (lu.plusieurs) await dire(chat, 'Je vois plusieurs CB. Envoie-les une par une.', repondreA(message.message_id));
      else if (photo) await dire(chat, 'Je ne reconnais pas de CB sur cette image.', repondreA(message.message_id));
      return;
    }
    const liens = [...(message.caption_entities || []), ...(message.entities || [])].map(e => e.url).filter(Boolean).join('\n');
    const book = trouverBookmaker(`${texte}\n${liens}`) || trouverBookmaker(lu.bookmaker) || lu.bookmaker;
    await sql`UPDATE cb_paris SET bookmaker = ${book}, sport = ${lu.sport}, match = ${lu.match}, pari = ${lu.pari}, cote_base = ${lu.coteBase}, cote = ${lu.cote},
      mise = ${trouverMise(texte) || lu.mise || MISE}, lien = ${trouverLien(`${texte}\n${liens}`)}, fond = ${book ? await fondSuivant(book) : null} WHERE id = ${ligne.id}`;
    await montrerBrouillon(ligne.id, message.from);
  } catch (e) {
    console.error('Nouvelle CB', e);
    await oublier();
    await dire(chat, "Je n'ai pas réussi à lire cette CB. Renvoie-la dans un instant, ou écris-la en une phrase.", repondreA(message.message_id));
  }
}

// ---------- Notification d'un bookmaker, transmise par un telephone ----------
// Complete : apercu dans le groupe. Incomplete : alerte, un membre envoie la capture.
export async function notification(brut) {
  const texte = brut.replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean).filter(l => !/^[{[]not/i.test(l))
    .filter((l, i, t) => t.indexOf(l) === i && !t.some(x => x.length > l.length && x.includes(l))).join('\n').slice(0, 1500);
  if (!texte) return 'vide';
  await sql`DELETE FROM cb_notifications WHERE recue_le < now() - interval '14 days'`;
  const { rows: [r] } = await sql`SELECT count(*)::int AS total, count(*) FILTER (WHERE texte = ${texte} AND recue_le > now() - interval '6 hours')::int AS deja
    FROM cb_notifications WHERE recue_le > now() - interval '6 hours'`;
  if (r.deja) return 'deja recue';
  if (r.total > 200) return 'trop';
  const { rows: [n] } = await sql`INSERT INTO cb_notifications (texte) VALUES (${texte}) RETURNING id`;
  const finir = async (suite) => { await sql`UPDATE cb_notifications SET suite = ${suite} WHERE id = ${n.id}`; return suite; };
  const max = trouverMiseMax(texte), book = trouverBookmaker(texte), groupe = await reglage('groupe');
  if (max && max > MISE) return finir('mise max trop haute');
  if (!annonceBoost(texte)) return finir('autre');
  // Tant que le reglage n'est pas "actif", on enregistre seulement : rien ne part dans le groupe
  if ((await reglage('notifications')) !== 'actif') return finir('observee');
  if (!groupe) return finir('sans groupe');
  if (ressembleACB(texte)) {
    try {
      const lu = await lireCB({ message: texte });
      if (lu.estPari && !lu.plusieurs && lu.match && lu.pari && lu.cote) {
        const nom = book || trouverBookmaker(lu.bookmaker) || lu.bookmaker, auj = dateParis();
        const { rows: [cb] } = await sql`INSERT INTO cb_paris (saison, date, groupe_id, bookmaker, sport, match, pari, cote_base, cote, mise, fond)
          VALUES (${Number(auj.slice(0, 4))}, ${auj}, ${groupe.id}, ${nom}, ${lu.sport}, ${lu.match}, ${lu.pari}, ${lu.coteBase}, ${lu.cote}, ${MISE}, ${nom ? await fondSuivant(nom) : null}) RETURNING id`;
        await montrerBrouillon(cb.id);
        return finir('apercu');
      }
    } catch (e) { console.error('Lecture notification', e); }
  }
  await dire(groupe.id, `🔔 <b>${html(book || 'Un bookmaker')} annonce une CB</b>\n<i>${html(texte)}</i>\n\nEnvoie la capture ici, je prépare l'image.`);
  return finir('alerte');
}

async function fondSuivant(bookmaker) {
  const { rows: [d] } = await sql`SELECT fond FROM cb_paris WHERE bookmaker = ${bookmaker} AND fond IS NOT NULL ORDER BY id DESC LIMIT 1`;
  return choisirFond(bookmaker, d?.fond);
}

// ---------- CB publiee ----------
async function publier(id, forcer) {
  const cb = await numeroter(id, dateParis(), forcer);
  if (!cb) { // double appui, ou meme pari publie entre-temps par un autre membre
    if ((await lireCBParId(id))?.etat === 'brouillon') await montrerBrouillon(id);
    return;
  }
  const canal = await reglage('canal');
  try {
    if (!canal) throw new Error('aucun canal connecté');
    const numero = ecrireNumero(cb.numero);
    const m = await envoyerPhoto({ chat_id: canal.id, caption: await legendeCanal(cb) }, await image(cb, numero));
    await sql`UPDATE cb_paris SET message_canal = ${m.message_id}, canal_id = ${canal.id} WHERE id = ${id}`;
    await majGroupe(cb, m.photo.at(-1).file_id);
    await retirerCopies(id, true);
  } catch (e) {
    const { rows: [p] } = await sql`SELECT message_canal FROM cb_paris WHERE id = ${id}`;
    if (p.message_canal) { return console.error('Mise a jour du groupe', e); }
    await sql`UPDATE cb_paris SET etat = 'brouillon', numero = NULL, publie_le = NULL WHERE id = ${id}`;
    throw e;
  }
}

const majGroupe = (cb, img) => (cb.message_groupe && cb.groupe_id
  ? remplacerPhoto({ chat_id: cb.groupe_id, message_id: cb.message_groupe, caption: legende(cb, ecrireNumero(cb.numero), '\n📢 Publiée. Résultat après le match :'), reply_markup: { inline_keyboard: clavierPublie(cb) } }, img) : null);

// Refait l'image et la remplace sur le canal, puis dans le groupe
export async function actualiser(id) {
  const cb = await lireCBParId(id);
  if (!cb || cb.etat !== 'publie') return;
  let img = await image(cb, ecrireNumero(cb.numero));
  if (cb.message_canal) {
    const m = await remplacerPhoto({ chat_id: cb.canal_id, message_id: cb.message_canal, caption: await legendeCanal(cb) }, img);
    img = m?.photo?.at(-1).file_id || img;
  }
  await Promise.resolve(majGroupe(cb, img)).catch(e => console.error('Mise a jour du groupe', e)); // le message du groupe a pu etre efface
}

export async function supprimer(id) {
  const cb = await lireCBParId(id);
  if (!cb) return 'Déjà supprimée';
  let reste = '';
  if (cb.message_canal) {
    try { await telegram('deleteMessage', { chat_id: cb.canal_id, message_id: cb.message_canal }); } catch (e) {
      if (!/not found/i.test(e.message)) { console.error('Suppression sur le canal', e); reste = " Telegram a refusé de l'effacer du canal : retire-la à la main."; }
    }
  }
  await sql`DELETE FROM cb_messages WHERE cb_id = ${id}`;
  await sql`DELETE FROM cb_paris WHERE id = ${id}`;
  await effacer(cb.groupe_id, cb.message_groupe);
  await retirerCopies(id, false);
  if (!cb.numero) return 'Annulée';
  const suivantes = await resserrer(cb.saison, cb.numero);
  for (const s of suivantes || []) await actualiser(s).catch(e => console.error('Renumerotation', s, e));
  const suite = suivantes?.length ? ` ${suivantes.length > 1 ? `Les ${suivantes.length} CB suivantes ont reculé` : 'La CB suivante a reculé'} d'un numéro, sur le canal et sur le site.` : suivantes ? '' : ' Les autres CB gardent leur numéro.';
  if (cb.groupe_id) await dire(cb.groupe_id, `🗑️ ${ecrireNumero(cb.numero)} supprimée.${suite}${reste}`);
  return reste ? 'Supprimée du site' : 'Supprimée';
}

async function resultat(id, statut) {
  const { rows } = await sql`UPDATE cb_paris SET statut = ${statut}, modifie_le = now() WHERE id = ${id} AND etat = 'publie' RETURNING id`;
  if (!rows[0]) return false;
  await actualiser(id);
  return true;
}

// ---------- Correction ----------
async function corriger(cb, champ, message) {
  const texte = (message.text || message.caption || '').trim();
  if (!texte) return;
  const fiche = { bookmaker: cb.bookmaker, sport: cb.sport, match: cb.match, pari: cb.pari, cote_base: cb.cote_base, cote: cb.cote, mise: cb.mise, statut: null };
  const simple = Number(texte.replace(',', '.'));
  if (champ === 'autre') fiche.bookmaker = trouverBookmaker(texte) || texte.slice(0, 40);
  else if (champ === 'match') fiche.match = texte.slice(0, 120);
  else if (champ === 'pari') fiche.pari = texte.slice(0, 220);
  else if (champ === 'cote' && simple > 1 && simple <= 500) fiche.cote = simple;
  else {
    const c = await corrigerCB({ bookmaker: cb.bookmaker || '', sport: cb.sport || 'inconnu', match: cb.match || '', pari: cb.pari || '', cote_avant: cb.cote_base || 0, cote_boostee: cb.cote || 0, mise: cb.mise }, texte);
    if (!c.compris) return dire(cb.groupe_id, "Je n'ai pas compris la correction. Écris par exemple « cote 2,10 » ou « match : Lens - Lille ».", repondreA(message.message_id));
    Object.assign(fiche, { bookmaker: trouverBookmaker(c.bookmaker) || c.bookmaker || cb.bookmaker, sport: c.sport || cb.sport, match: c.match || cb.match, pari: c.pari || cb.pari,
      cote_base: c.coteBase, cote: c.cote || cb.cote, mise: c.mise || cb.mise, statut: c.statut });
  }
  const publiee = cb.etat === 'publie';
  const fond = fiche.bookmaker && fiche.bookmaker !== cb.bookmaker ? await fondSuivant(fiche.bookmaker) : cb.fond;
  await sql`UPDATE cb_paris SET bookmaker = ${fiche.bookmaker}, sport = ${fiche.sport}, match = ${fiche.match}, pari = ${fiche.pari}, cote_base = ${fiche.cote_base}, cote = ${fiche.cote},
    mise = ${fiche.mise}, statut = ${publiee && fiche.statut ? fiche.statut : cb.statut}, fond = ${fond}, modifie_le = now() WHERE id = ${cb.id}`;
  if (!publiee) return montrerBrouillon(cb.id, message.from);
  await signer(cb.id);
  await actualiser(cb.id);
  await dire(cb.groupe_id, `✏️ ${ecrireNumero(cb.numero)} corrigée, sur le canal et sur le site.`, repondreA(message.message_id));
}

async function encours(chat) {
  const { rows } = await sql`SELECT id, numero, bookmaker, match, statut FROM cb_paris WHERE etat = 'publie' AND statut = 'En Attente' AND groupe_id = ${chat} ORDER BY saison, numero LIMIT 15`;
  if (!rows.length) return dire(chat, '👌 Toutes les CB ont leur résultat.');
  for (const cb of rows) await demanderResultat(chat, cb, '');
}

async function demanderResultat(chat, cb, intro = '⏰ Résultat de cette CB ?\n') {
  const { rows: [p] } = await sql`SELECT message_groupe FROM cb_paris WHERE id = ${cb.id}`;
  const m = await dire(chat, `${intro}<b>${ecrireNumero(cb.numero)} · ${html(cb.bookmaker)}</b>\n${html(cb.match)}`, { ...repondreA(Number(p?.message_groupe)), reply_markup: { inline_keyboard: [clavierResultat(cb)] } });
  await relier(chat, m.message_id, cb.id);
}

// Relance quotidienne des CB publiees depuis plus de 24 h, trois fois au maximum
export async function relancer() {
  const { rows } = await sql`SELECT id, numero, bookmaker, match, statut, groupe_id FROM cb_paris
    WHERE etat = 'publie' AND statut = 'En Attente' AND groupe_id IS NOT NULL AND relances < 3
      AND publie_le < now() - interval '24 hours' AND (relance_le IS NULL OR relance_le < now() - interval '23 hours') ORDER BY numero LIMIT 15`;
  for (const cb of rows) {
    const { rows: [pris] } = await sql`UPDATE cb_paris SET relance_le = now(), relances = relances + 1
      WHERE id = ${cb.id} AND (relance_le IS NULL OR relance_le < now() - interval '23 hours') RETURNING id`;
    if (pris) await demanderResultat(Number(cb.groupe_id), cb).catch(e => console.error('Relance', cb.id, e));
  }
  return rows.length;
}

// ---------- Arrivee des messages ----------
async function traiterMessage(message) {
  const chat = message.chat.id, texte = message.text || '';
  if (message.from?.is_bot) return;
  if (/^\/(start|aide|help)\b/.test(texte)) return dire(chat, AIDE);
  if (/^\/encours\b/.test(texte)) return encours(chat);
  if (texte.startsWith('/')) return;

  const photo = photoDuMessage(message);
  if (message.reply_to_message && !photo) {
    const { rows: [lien] } = await sql`SELECT cb_id, champ FROM cb_messages WHERE chat_id = ${chat} AND message_id = ${message.reply_to_message.message_id}`;
    const cb = lien && await lireCBParId(lien.cb_id);
    if (cb) {
      try { return await corriger(cb, lien.champ, message); } catch (e) {
        console.error('Correction', e);
        return dire(chat, "La correction n'a pas marché. Réessaie dans un instant.", repondreA(message.message_id));
      }
    }
  }
  if (photo || ressembleACB(texte)) await nouvelleCB(message);
}

async function traiterBouton(appel) {
  const [action, brut, valeur] = String(appel.data || '').split(':');
  const id = Number(brut), chat = appel.message.chat.id;
  const reponse = (text, show_alert = false) => telegram('answerCallbackQuery', { callback_query_id: appel.id, text, show_alert }).catch(() => {});
  try {
    const cb = await lireCBParId(id);
    if (!cb) { await effacer(chat, appel.message.message_id); return reponse("Cette CB n'existe plus."); }
    if (action === 'bk' && cb.etat === 'brouillon') {
      reponse('');
      if (valeur === 'x') return void await question(cb, 'autre', appel.from);
      const book = BOOKS[Number(valeur)];
      await sql`UPDATE cb_paris SET bookmaker = ${book}, fond = ${await fondSuivant(book)} WHERE id = ${id}`;
      return await montrerBrouillon(id, appel.from);
    }
    if (action === 'aut' && cb.etat === 'brouillon') {
      reponse('Je prépare son aperçu…');
      await sql`UPDATE cb_paris SET distincte = true WHERE id = ${id}`;
      return await montrerBrouillon(id, appel.from);
    }
    if (action === 'pub' || action === 'for') { reponse('Publication…'); if (!manque(cb)) await publier(id, action === 'for'); return; }
    if (action === 'ann' && cb.etat === 'brouillon') { reponse('Annulée'); return void await supprimer(id); }
    if (action === 'cor') {
      reponse('');
      const m = await dire(chat, `✏️ <a href="tg://user?id=${appel.from.id}">${html(appel.from.first_name || 'Toi')}</a>, écris la correction${cb.numero ? ` pour ${ecrireNumero(cb.numero)}` : ''}. Par exemple : « cote 2,10 », « match : Lens - Lille » ou « c'était perdu ».`,
        { reply_markup: { force_reply: true, selective: true, input_field_placeholder: 'cote 2,10' } });
      return void await relier(chat, m.message_id, id);
    }
    if (action === 'res' && RESULTATS[valeur]) {
      const nouveau = RESULTATS[valeur];
      reponse(`${ecrireNumero(cb.numero)} : ${LIBELLES[valeur]}`);
      if (cb.statut !== nouveau) await resultat(id, nouveau);
      if (appel.message.message_id !== cb.message_groupe) await effacer(chat, appel.message.message_id); // message de relance
      return;
    }
    if (action === 'sup') {
      reponse('');
      return void await telegram('editMessageReplyMarkup', { chat_id: chat, message_id: appel.message.message_id, reply_markup: { inline_keyboard: [[bouton(`Oui, supprimer ${ecrireNumero(cb.numero)}`, `oui:${id}`)], [bouton('Non, la garder', `non:${id}`)]] } });
    }
    if (action === 'non') { reponse('Conservée'); return void await telegram('editMessageReplyMarkup', { chat_id: chat, message_id: appel.message.message_id, reply_markup: { inline_keyboard: clavierPublie(cb) } }); }
    if (action === 'oui') { reponse('Suppression…'); return void await supprimer(id); }
    reponse('');
  } catch (e) {
    console.error('Bouton', appel.data, e);
    reponse('');
    await dire(chat, action === 'pub' || action === 'for' ? "La publication n'a pas marché. Vérifie que je suis administrateur du canal, puis réessaie." : "Ça n'a pas marché. Réessaie dans un instant.").catch(() => {});
  }
}

export async function recevoir(maj) {
  const chat = maj.message?.chat || maj.callback_query?.message?.chat || maj.my_chat_member?.chat || maj.channel_post?.chat;
  if (!chat) return;
  if (chat.type === 'channel') {
    if ((await reglage('canal'))?.id !== chat.id) await definirReglage('canal_detecte', { id: chat.id, titre: chat.title || 'Canal' });
    return;
  }
  if (chat.type !== 'group' && chat.type !== 'supergroup') return;

  const groupe = await reglage('groupe');
  if (maj.message?.migrate_to_chat_id) { // Telegram change l'identifiant quand un groupe evolue
    if (groupe?.id !== chat.id) return;
    const id = maj.message.migrate_to_chat_id;
    await definirReglage('groupe', { ...groupe, id });
    await sql`UPDATE cb_paris SET groupe_id = ${id}, message_groupe = NULL WHERE groupe_id = ${chat.id}`;
    return;
  }
  if (groupe?.id !== chat.id) return definirReglage('groupe_detecte', { id: chat.id, titre: chat.title || 'Groupe' });
  if (maj.callback_query) return traiterBouton(maj.callback_query);
  if (maj.message) return traiterMessage(maj.message);
}
export const accueillir = (chat) => dire(chat, AIDE);
