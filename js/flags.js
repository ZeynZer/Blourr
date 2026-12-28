// Pays par continent (drapeaux : img/flags/xx.svg, projet flag-icons, licence MIT)
const RAW = {
  eu: "al:Albanie|ad:Andorre|at:Autriche|be:Belgique|by:Biélorussie|ba:Bosnie-Herzégovine|bg:Bulgarie|hr:Croatie|cy:Chypre|cz:Tchéquie|dk:Danemark|ee:Estonie|fi:Finlande|fr:France|de:Allemagne|gr:Grèce|hu:Hongrie|is:Islande|ie:Irlande|it:Italie|lv:Lettonie|li:Liechtenstein|lt:Lituanie|lu:Luxembourg|mt:Malte|md:Moldavie|mc:Monaco|me:Monténégro|nl:Pays-Bas|mk:Macédoine du Nord|no:Norvège|pl:Pologne|pt:Portugal|ro:Roumanie|ru:Russie|sm:Saint-Marin|rs:Serbie|sk:Slovaquie|si:Slovénie|es:Espagne|se:Suède|ch:Suisse|ua:Ukraine|gb:Royaume-Uni|va:Vatican",
  as: "af:Afghanistan|sa:Arabie saoudite|am:Arménie|az:Azerbaïdjan|bh:Bahreïn|bd:Bangladesh|bt:Bhoutan|bn:Brunei|kh:Cambodge|cn:Chine|kp:Corée du Nord|kr:Corée du Sud|ae:Émirats arabes unis|ge:Géorgie|in:Inde|id:Indonésie|iq:Irak|ir:Iran|il:Israël|jp:Japon|jo:Jordanie|kz:Kazakhstan|kg:Kirghizstan|kw:Koweït|la:Laos|lb:Liban|my:Malaisie|mv:Maldives|mn:Mongolie|mm:Birmanie|np:Népal|om:Oman|uz:Ouzbékistan|pk:Pakistan|ps:Palestine|ph:Philippines|qa:Qatar|sg:Singapour|lk:Sri Lanka|sy:Syrie|tj:Tadjikistan|th:Thaïlande|tl:Timor oriental|tm:Turkménistan|tr:Turquie|vn:Viêt Nam|ye:Yémen",
  af: "za:Afrique du Sud|dz:Algérie|ao:Angola|bj:Bénin|bw:Botswana|bf:Burkina Faso|bi:Burundi|cm:Cameroun|cv:Cap-Vert|cf:République centrafricaine|km:Comores|cg:Congo|cd:RD Congo|ci:Côte d’Ivoire|dj:Djibouti|eg:Égypte|er:Érythrée|sz:Eswatini|et:Éthiopie|ga:Gabon|gm:Gambie|gh:Ghana|gn:Guinée|gq:Guinée équatoriale|gw:Guinée-Bissau|ke:Kenya|ls:Lesotho|lr:Liberia|ly:Libye|mg:Madagascar|mw:Malawi|ml:Mali|ma:Maroc|mu:Maurice|mr:Mauritanie|mz:Mozambique|na:Namibie|ne:Niger|ng:Nigeria|ug:Ouganda|rw:Rwanda|st:Sao Tomé-et-Principe|sn:Sénégal|sc:Seychelles|sl:Sierra Leone|so:Somalie|sd:Soudan|ss:Soudan du Sud|tz:Tanzanie|td:Tchad|tg:Togo|tn:Tunisie|zm:Zambie|zw:Zimbabwe",
  am: "ag:Antigua-et-Barbuda|ar:Argentine|bs:Bahamas|bb:Barbade|bz:Belize|bo:Bolivie|br:Brésil|ca:Canada|cl:Chili|co:Colombie|cr:Costa Rica|cu:Cuba|dm:Dominique|do:République dominicaine|ec:Équateur|us:États-Unis|sv:Salvador|gd:Grenade|gt:Guatemala|gy:Guyana|ht:Haïti|hn:Honduras|jm:Jamaïque|mx:Mexique|ni:Nicaragua|pa:Panama|py:Paraguay|pe:Pérou|kn:Saint-Christophe-et-Niévès|lc:Sainte-Lucie|vc:Saint-Vincent-et-les Grenadines|sr:Suriname|tt:Trinité-et-Tobago|uy:Uruguay|ve:Venezuela",
  oc: "au:Australie|fj:Fidji|ki:Kiribati|mh:Îles Marshall|fm:Micronésie|nr:Nauru|nz:Nouvelle-Zélande|pw:Palaos|pg:Papouasie-Nouvelle-Guinée|sb:Îles Salomon|ws:Samoa|to:Tonga|tv:Tuvalu|vu:Vanuatu",
};
export const NAMES = {}; const ZONE = {};
for (const [z, s] of Object.entries(RAW)) for (const x of s.split('|')) { const [c, n] = x.split(':'); NAMES[c] = n; ZONE[c] = z; }
const ALL = Object.keys(NAMES);
// Les drapeaux que presque tout le monde a déjà vus
const KNOWN = 'fr es it de pt gb ie be nl ch at gr se no dk fi is pl ru ua ro hr tr cz ma dz tn eg sn ci cm ng za ml gh ke mg lb il ps sa ae qa ir iq in cn jp kr kp th vn id ph pk us ca mx br ar co cl pe uy cu jm ht au nz ve'.split(' ');
// Drapeaux (presque) identiques : jamais proposés ensemble, ce serait injouable
const TWINS = { td: 'ro', ro: 'td', id: 'mc', mc: 'id', nl: 'lu', lu: 'nl' };

export const flagUrl = (c) => `img/flags/${c}.svg`;

const rnd = (n) => Math.floor(Math.random() * n);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Tire n questions : { c: bon pays, o: [4 propositions] }. avoid = pays déjà sortis dans ce salon
export function drawQuestions(n, level, avoid = new Set()) {
  const pool = level === 'connus' ? KNOWN : ALL;
  let fresh = pool.filter((c) => !avoid.has(c));
  if (fresh.length < n) { avoid.clear(); fresh = [...pool]; }
  return shuffle(fresh).slice(0, n).map((c) => {
    avoid.add(c);
    const o = [c];
    const take = (list) => { for (const x of shuffle(list)) { if (o.length >= 4) return; if (!o.includes(x) && !o.some((y) => TWINS[y] === x)) o.push(x); } };
    const near = pool.filter((x) => ZONE[x] === ZONE[c]); // des pays du même continent, pour que ce soit crédible
    take(shuffle(near.filter((x) => x !== c)).slice(0, 3));
    take([...pool]);
    return { c, o: shuffle(o) };
  });
}
