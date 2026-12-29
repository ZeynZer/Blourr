// ======================================================================
// Le robot du petit bac : ses mots, son niveau, sa vitesse
// ======================================================================
import { NAMES } from './flags.js';

// Par catégorie, les mots les plus courants d'abord pour chaque lettre
const DICO = {
  'Prénom': 'Alice Adam Antoine Bruno Béatrice Bilal Camille Clara Chloé David Denis Dina Emma Élodie Enzo Fatima Florian Fanny Gabriel Gaëlle Georges Hugo Hélène Hamza Inès Isabelle Ibrahim Julie Jules Jade Léa Lucas Louis Marie Mehdi Manon Nadia Nicolas Noé Olivier Océane Omar Paul Pauline Pierre Rose Rayan Romain Sarah Sofia Samuel Thomas Théo Tina Victor Valérie Vincent',
  'Pays': Object.values(NAMES).join('|'),
  'Ville': 'Amsterdam|Athènes|Avignon|Bordeaux|Barcelone|Béziers|Casablanca|Cannes|Chicago|Dijon|Dubaï|Dakar|Édimbourg|Évry|Épinal|Florence|Fès|Francfort|Grenoble|Genève|Gand|Helsinki|Hambourg|Hanoï|Istanbul|Ibiza|Izmir|Jérusalem|Jakarta|Johannesburg|Lyon|Lille|Londres|Marseille|Madrid|Montpellier|Nice|Nantes|New York|Oslo|Orléans|Oran|Paris|Perpignan|Prague|Rome|Rennes|Rabat|Strasbourg|Séville|Sète|Toulouse|Tokyo|Tunis|Venise|Vienne|Valence',
  'Animal': 'Âne Abeille Antilope Autruche Baleine Biche Bison Chat Chien Cheval Dauphin Dindon Dromadaire Éléphant Écureuil Escargot Fourmi Faucon Flamant Girafe Gorille Grenouille Hérisson Hibou Hamster Iguane Impala Ibis Jaguar Jument Lion Lapin Loup Mouton Marmotte Moustique Narval Ours Oie Otarie Panda Poule Pingouin Renard Requin Rat Souris Serpent Singe Tigre Tortue Taupe Vache Vautour Vipère',
  'Fruit ou légume': 'Abricot Avocat Ananas Aubergine Banane Betterave Brocoli Carotte Cerise Citron Concombre Datte Épinard Endive Échalote Fraise Framboise Figue Fenouil Grenade Groseille Goyave Haricot Igname Jujube Laitue Litchi Lentille Melon Mangue Myrtille Navet Nectarine Noisette Orange Oignon Olive Pomme Poire Poireau Raisin Radis Rhubarbe Salade Salsifis Tomate Topinambour Truffe',
  'Métier': 'Avocat Architecte Acteur Boulanger Boucher Banquier Coiffeur Chauffeur Comptable Dentiste Danseur Développeur Électricien Éboueur Enseignant Facteur Fleuriste Fermier Garagiste Graphiste Géologue Horloger Huissier Historien Infirmier Ingénieur Imprimeur Journaliste Jardinier Juge Libraire Livreur Luthier Médecin Maçon Mécanicien Notaire Neurologue Opticien Orthophoniste Ouvrier Pompier Plombier Policier Restaurateur Réalisateur Radiologue Serveur Secrétaire Serrurier Taxidermiste Traducteur Tapissier Vendeur Vétérinaire Vigneron',
  'Objet': 'Assiette Aiguille Agrafeuse Bouteille Balai Bougie Chaise Clé Couteau Dé Drap Dictionnaire Éponge Écran Enveloppe Fourchette Flûte Fauteuil Gomme Gourde Guitare Horloge Hache Haltère Imprimante Interrupteur Jumelles Jouet Jeton Lampe Livre Lunettes Miroir Marteau Montre Nappe Niveau Oreiller Ordinateur Ouvre-boîte Parapluie Peigne Perceuse Règle Réveil Radio Stylo Savon Serviette Table Tasse Tournevis Valise Vase Vis',
  'Plat': 'Aligot|Accras|Burger|Blanquette|Bœuf bourguignon|Couscous|Crêpe|Cassoulet|Daube|Dahl|Dorade grillée|Escalope milanaise|Endives au jambon|Enchiladas|Frites|Fondue|Falafel|Gratin dauphinois|Gnocchis|Gaspacho|Hachis parmentier|Hot-dog|Houmous|Îles flottantes|Jambalaya|Jambon beurre|Lasagnes|Loubia|Moussaka|Moules frites|Mafé|Nems|Nouilles sautées|Nuggets|Omelette|Osso buco|Onglet|Pizza|Paella|Poulet rôti|Ratatouille|Raclette|Risotto|Sushi|Soupe|Spaghettis|Tajine|Tacos|Tartiflette|Velouté|Vol-au-vent',
  'Film ou série': 'Avatar|Alien|Astérix|Batman|Breaking Bad|Black Panther|Casa de Papel|Coco|Cars|Dragon Ball|Dexter|Dune|E.T.|Encanto|Euphoria|Friends|Forrest Gump|Fast and Furious|Gladiator|Game of Thrones|Gravity|Harry Potter|Hunger Games|Hulk|Inception|Intouchables|Iron Man|Joker|Jurassic Park|Jumanji|Le Roi Lion|Lupin|Lost|Matrix|Malcolm|Mission impossible|Naruto|Narcos|Narnia|One Piece|Oppenheimer|Orange Is the New Black|Prison Break|Peaky Blinders|Pirates des Caraïbes|Rocky|Ratatouille|Rambo|Shrek|Star Wars|Spider-Man|Titanic|Taxi|Toy Story|Vikings|Vaiana|Vampire Diaries',
  'Célébrité': 'Adele|Aya Nakamura|Angelina Jolie|Beyoncé|Brad Pitt|Booba|Céline Dion|Cristiano Ronaldo|Coluche|David Guetta|Drake|Dany Boon|Eminem|Édith Piaf|Emma Watson|Franck Ribéry|Florent Pagny|Freddie Mercury|Gims|Gad Elmaleh|George Clooney|Harry Styles|Hugh Jackman|Hugh Grant|Indochine|Iggy Pop|Jul|Johnny Hallyday|Jamel Debbouze|Lionel Messi|Lady Gaga|Louis de Funès|Michael Jackson|Madonna|Marion Cotillard|Neymar|Ninho|Nicki Minaj|Omar Sy|Orelsan|Oprah Winfrey|PNL|Paul Pogba|Patrick Bruel|Rihanna|Rafael Nadal|Robert De Niro|Shakira|Soprano|Stromae|Tom Cruise|Taylor Swift|Tony Parker|Vitaa|Vincent Cassel|Vin Diesel',
  'Marque': 'Adidas|Apple|Amazon|Audi|BMW|Bic|Burger King|Coca-Cola|Carrefour|Chanel|Decathlon|Dior|Danone|Evian|Epson|Ferrari|Fnac|Ford|Google|Gucci|Garnier|Honda|H&M|Haribo|Ikea|Intel|Instagram|Jeep|Jules|JBL|Lacoste|Lego|Lidl|Mercedes|McDonald\'s|Microsoft|Nike|Nintendo|Netflix|Orange|Oreo|Oral-B|Peugeot|Puma|PlayStation|Renault|Ray-Ban|Rolex|Samsung|Sony|Sephora|Toyota|Tesla|Twix|Volkswagen|Vans|Volvo',
  'Sport': 'Athlétisme|Aviron|Aïkido|Basket|Boxe|Badminton|Cyclisme|Course à pied|Canoë|Danse|Decathlon|Escalade|Équitation|Escrime|Football|Fléchettes|Futsal|Golf|Gymnastique|Handball|Haltérophilie|Hockey|Judo|Jiu-jitsu|Jogging|Lutte|Lancer du poids|Luge|Marathon|Musculation|Marche|Natation|Omnisports|Pétanque|Plongée|Parapente|Rugby|Roller|Randonnée|Ski|Surf|Squash|Tennis|Tir à l\'arc|Taekwondo|Volley|Voile|VTT',
  'Couleur': 'Argent|Abricot|Ambre|Bleu|Blanc|Beige|Cyan|Corail|Chocolat|Doré|Écru|Émeraude|Fuchsia|Framboise|Gris|Grenat|Indigo|Ivoire|Jaune|Jade|Lavande|Lilas|Marron|Mauve|Magenta|Noir|Orange|Ocre|Olive|Pourpre|Pêche|Prune|Rouge|Rose|Roux|Saumon|Sable|Turquoise|Taupe|Vert|Violet|Vermillon',
  'Vêtement': 'Anorak|Bonnet|Blouson|Bermuda|Chemise|Chaussettes|Ceinture|Débardeur|Doudoune|Écharpe|Espadrilles|Foulard|Fuseau|Gants|Gilet|Gabardine|Haut|Hoodie|Imperméable|Jupe|Jean|Jogging|Legging|Lingerie|Loden|Manteau|Maillot de bain|Moufles|Nuisette|Nœud papillon|Pantalon|Pull|Pyjama|Robe|Redingote|Short|Sweat|Salopette|T-shirt|Tunique|Tailleur|Veste|Voile',
};
const letterOf = (w) => w.replace(/^(le|la|les) /i, '').replace(/œ/gi, 'oe').normalize('NFD')[0].toUpperCase();
export const BOOK = {};
for (const [c, s] of Object.entries(DICO)) {
  BOOK[c] = {};
  for (const w of s.includes('|') ? s.split('|') : s.split(' ')) (BOOK[c][letterOf(w)] ||= []).push(w);
}

// know : chance de trouver un mot ; gaffe : chance d'écrire un mot d'une autre catégorie ; gap : secondes par mot
export const LEVELS = {
  facile: { name: 'Facile', know: 0.5, gaffe: 0.12, gap: [10, 20] },
  moyen: { name: 'Moyen', know: 0.72, gaffe: 0.05, gap: [7, 13] },
  fort: { name: 'Fort', know: 0.93, gaffe: 0, gap: [4, 9] },
};
const rnd = (n) => Math.floor(Math.random() * n);

// Toute la partie du robot est tirée au lancement : par manche, [mot, moment où il l'écrit] ou null
export function botPlan(level, letters, cats) {
  const L = LEVELS[level]; if (!L) return null;
  return letters.map((l) => {
    const out = cats.map(() => null); let ms = 2000;
    const order = cats.map((_, i) => i).sort(() => Math.random() - 0.5);
    for (const i of order) {
      ms += (L.gap[0] + Math.random() * (L.gap[1] - L.gap[0])) * 1000; // il réfléchit même quand il ne trouve pas
      let list = BOOK[cats[i]]?.[l];
      if (list && Math.random() < L.gaffe) { const other = Object.keys(BOOK).filter((c) => c !== cats[i] && BOOK[c][l]); list = BOOK[other[rnd(other.length)]][l]; }
      if (list && Math.random() < L.know) out[i] = [list[rnd(list.length)], Math.round(ms)];
    }
    return out;
  });
}
