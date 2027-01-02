// Quiz culture G. Une ligne : niveau (1 facile, 2 moyen, 3 difficile) | question | bonne réponse | 3 fausses
// Uniquement des faits qui ne changent pas avec le temps.
export const RAW = `
# Géographie
1|Quel est le plus grand océan du monde ?|Le Pacifique|L'Atlantique|L'océan Indien|L'Arctique
1|Dans quel pays se trouve la tour de Pise ?|En Italie|En Espagne|En Grèce|Au Portugal
1|Quel fleuve traverse Paris ?|La Seine|La Loire|Le Rhône|La Garonne
1|Sur quel continent se trouve l'Égypte ?|L'Afrique|L'Asie|L'Europe|L'Océanie
1|Quelle est la plus haute montagne du monde ?|L'Everest|Le mont Blanc|Le Kilimandjaro|Le K2
1|Quel pays a la forme d'une botte ?|L'Italie|La Grèce|Le Portugal|La Croatie
1|Dans quelle ville se trouve la statue de la Liberté la plus célèbre ?|New York|Los Angeles|Chicago|Washington
1|Quelle mer borde Béziers et Montpellier ?|La Méditerranée|La Manche|La mer du Nord|La mer Noire
1|Quel est le plus grand pays du monde ?|La Russie|Le Canada|La Chine|Les États-Unis
1|Dans quel pays se trouvent les pyramides de Gizeh ?|En Égypte|Au Mexique|Au Soudan|En Irak
2|Combien de régions compte la France métropolitaine ?|13|12|18|22
2|Quel est le plus petit État du monde ?|Le Vatican|Monaco|Saint-Marin|Malte
2|Quel désert couvre une grande partie du nord de l'Afrique ?|Le Sahara|Le Gobi|Le Kalahari|L'Atacama
2|Quelle chaîne de montagnes sépare la France de l'Espagne ?|Les Pyrénées|Les Alpes|Le Jura|Les Vosges
2|Quel détroit sépare l'Espagne du Maroc ?|Gibraltar|Le Bosphore|Ormuz|Béring
2|Quel pays possède la plus grande partie de l'Amazonie ?|Le Brésil|Le Pérou|La Colombie|Le Venezuela
2|Quelle ville est à cheval sur l'Europe et l'Asie ?|Istanbul|Le Caire|Athènes|Moscou
2|Dans quel pays se trouve le Machu Picchu ?|Au Pérou|Au Chili|Au Mexique|En Bolivie
2|Quel est le plus long fleuve de France ?|La Loire|La Seine|Le Rhône|La Garonne
2|Dans quel océan se trouve Madagascar ?|L'océan Indien|L'Atlantique|Le Pacifique|L'Arctique
2|Quelle est la plus grande île du monde ?|Le Groenland|Madagascar|Bornéo|La Nouvelle-Guinée
2|Dans quel pays se trouve le Taj Mahal ?|En Inde|Au Pakistan|En Iran|En Thaïlande
3|Quel est le plus grand pays d'Afrique en superficie ?|L'Algérie|Le Soudan|L'Égypte|Le Nigeria
3|Quel pays est entièrement entouré par l'Afrique du Sud ?|Le Lesotho|L'Eswatini|Le Botswana|La Namibie
3|Quel lac est le plus profond du monde ?|Le lac Baïkal|Le lac Tanganyika|Le lac Victoria|Le lac Supérieur
3|Dans quel pays se trouve le mont Kilimandjaro ?|En Tanzanie|Au Kenya|En Éthiopie|En Ouganda
3|Quelle est la préfecture de l'Ardèche ?|Privas|Aubenas|Annonay|Valence
3|Quel détroit sépare la Russie de l'Alaska ?|Béring|Magellan|Malacca|Ormuz
3|Dans quelle ville, à plus de 3 600 m d'altitude, siège le gouvernement de la Bolivie ?|La Paz|Quito|Cuzco|Bogota
3|Quelle mer est si salée qu'on y flotte sans effort ?|La mer Morte|La mer Rouge|La mer Noire|La mer Caspienne
# Histoire
1|En quelle année a commencé la Révolution française ?|1789|1799|1815|1715
1|Qui était surnommé le Roi-Soleil ?|Louis XIV|Louis XVI|François Ier|Henri IV
1|Quel empereur français est né en Corse ?|Napoléon Ier|Napoléon III|Charlemagne|Louis-Philippe
1|En quelle année s'est terminée la Seconde Guerre mondiale ?|1945|1918|1939|1950
1|Qui a marché le premier sur la Lune ?|Neil Armstrong|Youri Gagarine|Buzz Aldrin|Thomas Pesquet
1|Quel peuple a construit le Colisée ?|Les Romains|Les Grecs|Les Égyptiens|Les Gaulois
1|Quel jour célèbre-t-on la fête nationale en France ?|Le 14 juillet|Le 8 mai|Le 11 novembre|Le 1er mai
1|Quel navire a coulé en 1912 après avoir heurté un iceberg ?|Le Titanic|Le Lusitania|Le Queen Mary|Le Bismarck
1|Comment s'appelaient les rois de l'Égypte antique ?|Les pharaons|Les empereurs|Les sultans|Les tsars
2|En quelle année le mur de Berlin est-il tombé ?|1989|1991|1985|1979
2|Quel chef gaulois a affronté Jules César à Alésia ?|Vercingétorix|Clovis|Ambiorix|Brennus
2|En quelle année Christophe Colomb a-t-il atteint l'Amérique ?|1492|1515|1453|1519
2|Qui a aboli la peine de mort en France comme ministre de la Justice ?|Robert Badinter|Simone Veil|Jack Lang|Jean Jaurès
2|En quelle année les Françaises ont-elles obtenu le droit de vote ?|1944|1918|1936|1968
2|En quelle année l'Algérie est-elle devenue indépendante ?|1962|1956|1954|1970
2|En quelle année le Maroc et la Tunisie sont-ils devenus indépendants ?|1956|1962|1945|1960
2|Quelle guerre a duré de 1914 à 1918 ?|La Première Guerre mondiale|La guerre de Cent Ans|La guerre froide|La guerre de Sécession
2|Qui a été le premier président de la Ve République ?|Charles de Gaulle|Georges Pompidou|René Coty|Vincent Auriol
2|Quelle reine est morte guillotinée en 1793 ?|Marie-Antoinette|Catherine de Médicis|Anne d'Autriche|Joséphine
2|Qui a été brûlée vive à Rouen en 1431 ?|Jeanne d'Arc|Aliénor d'Aquitaine|Blanche de Castille|Charlotte Corday
2|Quel leader sud-africain a passé 27 ans en prison ?|Nelson Mandela|Desmond Tutu|Steve Biko|Oliver Tambo
2|Quelle bataille a mis fin au règne de Napoléon en 1815 ?|Waterloo|Austerlitz|Trafalgar|Iéna
3|En quelle année Constantinople a-t-elle été prise par les Ottomans ?|1453|1492|1204|1571
3|Quel roi a signé l'édit de Nantes ?|Henri IV|Louis XIII|François Ier|Henri III
3|Dans quelle ville Jules César a-t-il été assassiné ?|Rome|Alexandrie|Pompéi|Ravenne
3|En quelle année Charlemagne a-t-il été couronné empereur ?|800|732|987|1066
3|Qui dirigeait l'URSS pendant la Seconde Guerre mondiale ?|Staline|Lénine|Khrouchtchev|Trotski
3|Quel explorateur a lancé la première expédition à faire le tour du monde ?|Magellan|Vasco de Gama|Marco Polo|James Cook
3|Quel émir a mené la résistance algérienne à partir de 1832 ?|Abdelkader|Mokrani|Bouamama|Ben Badis
3|En quelle année l'esclavage a-t-il été définitivement aboli en France ?|1848|1789|1815|1905
3|Quelle cité antique a été ensevelie par le Vésuve en 79 ?|Pompéi|Carthage|Troie|Sparte
# Sciences
1|Quelle planète est la plus proche du Soleil ?|Mercure|Vénus|Mars|La Terre
1|À quelle température l'eau bout-elle au niveau de la mer ?|100 °C|90 °C|120 °C|50 °C
1|Quel gaz respirons-nous pour vivre ?|L'oxygène|L'hydrogène|L'hélium|Le gaz carbonique
1|Combien de planètes compte le système solaire ?|8|7|9|10
1|Quelle planète est surnommée la planète rouge ?|Mars|Jupiter|Vénus|Saturne
1|Quel organe pompe le sang dans le corps ?|Le cœur|Le foie|Les poumons|Les reins
1|Combien de temps la Terre met-elle pour faire le tour du Soleil ?|Environ 365 jours|Environ 30 jours|24 heures|Environ 100 jours
1|Quelle est la formule chimique de l'eau ?|H2O|CO2|O2|NaCl
1|Combien de côtés possède un hexagone ?|6|5|7|8
1|Combien font 9 × 8 ?|72|81|64|63
2|Combien d'os compte environ un adulte ?|206|150|306|412
2|Quel est le plus grand organe du corps humain ?|La peau|Le foie|L'intestin|Le cerveau
2|Quelle est la plus grosse planète du système solaire ?|Jupiter|Saturne|Neptune|Uranus
2|Quel savant a formulé la loi de la gravitation, dit-on grâce à une pomme ?|Isaac Newton|Galilée|Albert Einstein|Archimède
2|Qui a mis au point le vaccin contre la rage ?|Louis Pasteur|Alexander Fleming|Marie Curie|Robert Koch
2|Quel gaz est le plus présent dans l'air ?|L'azote|L'oxygène|Le gaz carbonique|L'argon
2|Quelle vitamine le corps fabrique-t-il grâce au soleil ?|La vitamine D|La vitamine C|La vitamine A|La vitamine B12
2|Qui est l'auteur de la théorie de la relativité ?|Albert Einstein|Isaac Newton|Niels Bohr|Stephen Hawking
2|Combien de dents a un adulte, dents de sagesse comprises ?|32|28|30|36
2|Comment appelle-t-on un triangle qui a trois côtés égaux ?|Équilatéral|Isocèle|Rectangle|Scalène
2|Quel métal est liquide à température ambiante ?|Le mercure|Le plomb|L'étain|Le zinc
2|Quelle est la racine carrée de 144 ?|12|14|11|16
2|Par quoi les plantes produisent-elles de l'oxygène ?|La photosynthèse|La fermentation|La digestion|L'évaporation
3|Quelle femme a reçu deux prix Nobel, en physique et en chimie ?|Marie Curie|Rosalind Franklin|Irène Joliot-Curie|Ada Lovelace
3|Combien de chromosomes possède une cellule humaine normale ?|46|23|48|44
3|Combien de temps met la lumière du Soleil pour nous parvenir ?|Environ 8 minutes|Environ 8 secondes|Environ 1 heure|Environ 1 jour
3|Quel organe produit l'insuline ?|Le pancréas|Le foie|La rate|Les reins
3|Quel est le plus petit nombre premier ?|2|1|3|0
3|Quelle est l'unité de la résistance électrique ?|L'ohm|Le volt|L'ampère|Le watt
3|Qui a découvert la pénicilline ?|Alexander Fleming|Louis Pasteur|Edward Jenner|Robert Koch
3|Quel est le plus petit os du corps humain ?|L'étrier|Le marteau|L'enclume|La rotule
# Animaux et nature
1|Quel est l'animal terrestre le plus rapide ?|Le guépard|Le lion|L'antilope|Le cheval
1|Quel est le plus grand animal du monde ?|La baleine bleue|L'éléphant d'Afrique|Le requin-baleine|La girafe
1|Combien de pattes a une araignée ?|8|6|10|12
1|Comment s'appelle le petit de la vache ?|Le veau|Le poulain|L'agneau|Le chevreau
1|Comment s'appelle le petit du cheval ?|Le poulain|Le veau|Le faon|Le marcassin
1|Que mange surtout le panda géant ?|Du bambou|Du poisson|Des fourmis|Du miel
1|Quel insecte fabrique du miel ?|L'abeille|La guêpe|Le bourdon|La mouche
1|Quel animal construit des barrages ?|Le castor|La loutre|Le ragondin|Le blaireau
1|Quel arbre produit des glands ?|Le chêne|Le hêtre|Le sapin|Le bouleau
2|Comment s'appelle le petit du sanglier ?|Le marcassin|Le faon|Le louveteau|Le levraut
2|Combien de cœurs a une pieuvre ?|3|1|2|8
2|Quel mammifère est capable de voler vraiment ?|La chauve-souris|L'écureuil volant|Le lémurien|L'ornithorynque
2|Comment appelle-t-on le cri de l'éléphant ?|Le barrissement|Le rugissement|Le hennissement|Le brame
2|Quel oiseau est le plus grand du monde ?|L'autruche|L'émeu|L'albatros|Le condor
2|Comment s'appelle la femelle du cerf ?|La biche|La chevrette|La laie|La hase
2|De quelle couleur est la langue d'une girafe ?|Plutôt noire ou violette|Rose vif|Blanche|Verte
2|Quel animal dort debout le plus souvent ?|Le cheval|Le chien|Le lapin|Le cochon
2|Dans quel pays vivent les kangourous à l'état sauvage ?|En Australie|En Afrique du Sud|Au Brésil|En Inde
2|Comment s'appelle un arbre qui perd ses feuilles en hiver ?|Un arbre caduc|Un arbre persistant|Un conifère|Un arbuste
2|Quel animal change de couleur pour se camoufler ou communiquer ?|Le caméléon|Le gecko|Le crapaud|Le hérisson
3|Quel mammifère pond des œufs ?|L'ornithorynque|Le koala|Le tatou|Le lamantin
3|Comment s'appelle la femelle du sanglier ?|La laie|La truie|La hase|La daine
3|Combien d'estomacs (ou de poches) a une vache ?|4|1|2|6
3|Comment appelle-t-on le cri du cerf ?|Le brame|Le barrissement|Le glapissement|Le feulement
3|Quel est le plus grand félin du monde ?|Le tigre|Le lion|Le jaguar|Le puma
3|Chez quel animal est-ce le mâle qui porte les bébés ?|L'hippocampe|Le dauphin|Le pingouin|Le kangourou
3|Comment s'appelle un groupe de loups ?|Une meute|Un troupeau|Un essaim|Une harde
3|Quel arbre est le symbole du Liban ?|Le cèdre|L'olivier|Le palmier|Le cyprès
# Sport
1|Combien de joueurs une équipe de football a-t-elle sur le terrain ?|11|10|9|15
1|Quel pays a gagné la Coupe du monde de football 1998 ?|La France|Le Brésil|L'Italie|L'Allemagne
1|Tous les combien d'années ont lieu les Jeux olympiques d'été ?|4 ans|2 ans|3 ans|5 ans
1|Combien d'anneaux compte le drapeau olympique ?|5|4|6|7
1|Quelle course cycliste finit traditionnellement sur les Champs-Élysées ?|Le Tour de France|Le Giro|La Vuelta|Paris-Roubaix
1|De quelle couleur est le maillot du leader du Tour de France ?|Jaune|Vert|Rose|Rouge
1|Dans quel sport utilise-t-on un volant ?|Le badminton|Le tennis|Le squash|Le ping-pong
1|Dans quel sport Teddy Riner est-il champion ?|Le judo|La boxe|La lutte|Le karaté
1|Combien de points vaut un panier marqué de loin, derrière la ligne, au basket ?|3|2|4|1
2|Quelle ville a accueilli les Jeux olympiques d'été 2024 ?|Paris|Tokyo|Londres|Los Angeles
2|Quel pays a gagné la Coupe du monde de football 2022 ?|L'Argentine|La France|Le Brésil|La Croatie
2|Combien de joueurs compte une équipe de rugby à XV sur le terrain ?|15|13|11|7
2|Quelle est la distance d'un marathon ?|42,195 km|40 km|45 km|21,1 km
2|Combien de joueurs une équipe de handball a-t-elle sur le terrain ?|7|6|5|11
2|Sur quelle surface se joue Roland-Garros ?|La terre battue|Le gazon|Le dur|La moquette
2|Qui détient le record du monde du 100 m, en 9 s 58 ?|Usain Bolt|Carl Lewis|Tyson Gay|Justin Gatlin
2|Dans quel sport s'est illustré Tony Parker ?|Le basket|Le handball|Le football|Le volley
2|Combien de points vaut un essai au rugby à XV, sans transformation ?|5|3|7|4
2|Quel pays est célèbre pour son haka avant les matchs de rugby ?|La Nouvelle-Zélande|L'Australie|Les Fidji|L'Afrique du Sud
2|Quel joueur a marqué deux buts en finale de la Coupe du monde 1998 ?|Zinédine Zidane|Thierry Henry|Emmanuel Petit|Youri Djorkaeff
2|Combien dure un match de football, sans prolongation ?|90 minutes|80 minutes|60 minutes|100 minutes
3|Quel pays a remporté la première Coupe du monde de football, en 1930 ?|L'Uruguay|Le Brésil|L'Argentine|L'Italie
3|Quel pays a gagné le plus de Coupes du monde de football au XXe siècle, avec quatre titres ?|Le Brésil|L'Allemagne|L'Italie|L'Argentine
3|En quelle année Zidane a-t-il reçu le Ballon d'or ?|1998|2000|2002|2006
3|Quel boxeur s'appelait Cassius Clay à la naissance ?|Mohamed Ali|Mike Tyson|Joe Frazier|George Foreman
3|Combien de trous compte un parcours de golf complet ?|18|9|12|21
3|Quel Français a remporté Roland-Garros en 1983 ?|Yannick Noah|Henri Leconte|Guy Forget|Cédric Pioline
3|Dans quelle ville ont eu lieu les premiers Jeux olympiques modernes, en 1896 ?|Athènes|Paris|Londres|Rome
3|Quel club anglais joue à Anfield ?|Liverpool|Everton|Arsenal|Chelsea
# Cinéma et séries
1|Dans quel film trouve-t-on Simba ?|Le Roi Lion|Madagascar|Le Livre de la jungle|Tarzan
1|Comment s'appelle l'école de sorciers de Harry Potter ?|Poudlard|Beauxbâtons|Durmstrang|Narnia
1|Quel poisson-clown est perdu puis retrouvé chez Pixar ?|Nemo|Dory|Marin|Polochon
1|Qui est le meilleur ami de Shrek ?|L'Âne|Le Chat potté|Fiona|Pinocchio
1|Quel super-héros est Bruce Wayne ?|Batman|Superman|Iron Man|Flash
1|Comment s'appelle la reine qui contrôle la glace chez Disney ?|Elsa|Anna|Raiponce|Ariel
1|Quel acteur joue dans « Intouchables » avec François Cluzet ?|Omar Sy|Jamel Debbouze|Gad Elmaleh|Kad Merad
1|Quel est le métier des héros de la série « Casa de Papel » ?|Braqueurs|Policiers|Médecins|Avocats
1|Qui joue le rôle d'Iron Man chez Marvel ?|Robert Downey Jr.|Chris Evans|Chris Hemsworth|Mark Ruffalo
2|Qui a réalisé « Titanic » et « Avatar » ?|James Cameron|Steven Spielberg|Ridley Scott|Peter Jackson
2|Quel acteur joue Jack dans « Titanic » ?|Leonardo DiCaprio|Brad Pitt|Matt Damon|Johnny Depp
2|Qui joue Jack Sparrow dans « Pirates des Caraïbes » ?|Johnny Depp|Orlando Bloom|Tom Cruise|Hugh Jackman
2|Dans « Prison Break », où Michael cache-t-il le plan de la prison ?|Dans son tatouage|Dans un livre|Dans sa chaussure|Dans une lettre
2|Dans « Les Simpson », quel est le métier de Homer ?|Il travaille dans une centrale nucléaire|Il est policier|Il est barman|Il est pompier
2|Comment s'appelle le père dans la série « Malcolm » ?|Hal|Reese|Francis|Craig
2|Qui a réalisé « Jurassic Park » ?|Steven Spielberg|James Cameron|George Lucas|Tim Burton
2|Quel film de Dany Boon se passe dans le Nord ?|Bienvenue chez les Ch'tis|Camping|Les Tuche|Taxi
2|Comment s'appelle le chapeau de paille, héros de One Piece ?|Luffy|Zoro|Sanji|Ace
2|Dans « Naruto », comment s'appelle le renard enfermé en lui ?|Kurama|Shukaku|Akamaru|Pakkun
2|Dans « Matrix », quelle pilule Neo choisit-il ?|La rouge|La bleue|La verte|La noire
2|Dans « Hunger Games », comment s'appelle l'héroïne ?|Katniss|Primrose|Tris|Hermione
2|Dans « Dragon Ball », combien de boules de cristal faut-il réunir ?|7|5|9|4
3|Quel acteur joue le Joker dans « The Dark Knight » ?|Heath Ledger|Joaquin Phoenix|Jack Nicholson|Jared Leto
3|Quel film raconte l'histoire de Maximus Decimus Meridius ?|Gladiator|Troie|300|Ben-Hur
3|Dans « Breaking Bad », quelle matière enseigne Walter White ?|La chimie|La physique|Les maths|La biologie
3|Quel est le nom du hobbit joué par Elijah Wood ?|Frodon|Bilbon|Sam|Pippin
3|Qui a réalisé « Pulp Fiction » ?|Quentin Tarantino|Martin Scorsese|David Fincher|Joel Coen
3|Quel film a reçu l'Oscar du meilleur film en 2020, une première pour un film coréen ?|Parasite|Oldboy|Dernier train pour Busan|Snowpiercer
3|Dans « Le Labyrinthe », comment s'appelle le héros ?|Thomas|Newt|Minho|Gally
3|Quel acteur français a reçu l'Oscar du meilleur acteur pour « The Artist » ?|Jean Dujardin|Gérard Depardieu|Vincent Cassel|Omar Sy
# Musique
1|Combien de cordes a une guitare classique ?|6|4|5|7
1|Qui était surnommé le roi de la pop ?|Michael Jackson|Elvis Presley|Prince|Freddie Mercury
1|Quel chanteur vient de Marseille et fait le signe du « J » ?|Jul|Soprano|Gims|Ninho
1|Quelle chanteuse est originaire de la Barbade ?|Rihanna|Beyoncé|Shakira|Adele
1|Combien de notes y a-t-il de do à si ?|7|5|8|12
1|Avec quoi frappe-t-on sur une batterie ?|Des baguettes|Un archet|Un médiator|Un marteau
1|Quel groupe de rap réunissait JoeyStarr et Kool Shen ?|NTM|IAM|113|Assassin
2|Qui chante « Someone Like You » ?|Adele|Amy Winehouse|Dua Lipa|Ellie Goulding
2|De quel pays vient Stromae ?|La Belgique|La France|La Suisse|Le Canada
2|De quelle ville vient le groupe IAM ?|Marseille|Paris|Lyon|Toulouse
2|Quel genre musical est né à Oran ?|Le raï|Le reggae|Le fado|Le flamenco
2|Quel chanteur est surnommé le roi du raï ?|Khaled|Faudel|Cheb Mami|Rachid Taha
2|Quel groupe a chanté « Bohemian Rhapsody » ?|Queen|The Beatles|Pink Floyd|The Rolling Stones
2|De quelle ville anglaise viennent les Beatles ?|Liverpool|Londres|Manchester|Birmingham
2|De quel pays vient le reggae ?|La Jamaïque|Cuba|Le Brésil|Haïti
2|Combien de touches a un piano standard ?|88|76|92|100
2|Quelle chanteuse a chanté « La Vie en rose » ?|Édith Piaf|Dalida|Barbara|Mireille Mathieu
2|De quel pays vient le groupe BTS ?|La Corée du Sud|Le Japon|La Chine|La Thaïlande
2|De quel pays vient la chanteuse Shakira ?|La Colombie|Le Mexique|L'Espagne|L'Argentine
3|Quel compositeur est devenu sourd ?|Beethoven|Mozart|Bach|Chopin
3|Dans quelle ville autrichienne Mozart est-il né ?|Salzbourg|Vienne|Graz|Innsbruck
3|Qui a composé « Les Quatre Saisons » ?|Vivaldi|Bach|Haendel|Verdi
3|Quel est l'instrument joué par Miles Davis ?|La trompette|Le saxophone|Le piano|La contrebasse
3|Quel rappeur s'appelle Marshall Mathers ?|Eminem|50 Cent|Dr. Dre|Jay-Z
3|Qui a écrit les paroles de « La Marseillaise » ?|Rouget de Lisle|Victor Hugo|Mirabeau|Robespierre
3|Combien de lignes compte une portée musicale ?|5|4|6|7
# Livres et arts
1|Qui a peint « La Joconde » ?|Léonard de Vinci|Michel-Ange|Picasso|Van Gogh
1|Dans quel musée se trouve « La Joconde » ?|Le Louvre|Le musée d'Orsay|Le Prado|Le British Museum
1|Qui a écrit « Le Petit Prince » ?|Antoine de Saint-Exupéry|Jules Verne|Marcel Pagnol|Charles Perrault
1|Qui a écrit la fable « Le Corbeau et le Renard » ?|Jean de La Fontaine|Molière|Voltaire|Charles Perrault
1|Qui est l'ami costaud d'Astérix ?|Obélix|Panoramix|Abraracourcix|Assurancetourix
1|Comment s'appelle le chien de Tintin ?|Milou|Idéfix|Rantanplan|Bill
1|Quelles couleurs mélange-t-on pour obtenir du vert ?|Bleu et jaune|Rouge et bleu|Rouge et jaune|Bleu et blanc
2|Qui a écrit « Les Misérables » ?|Victor Hugo|Émile Zola|Honoré de Balzac|Alexandre Dumas
2|Qui a écrit « Les Trois Mousquetaires » ?|Alexandre Dumas|Victor Hugo|Jules Verne|Stendhal
2|Qui a écrit « Vingt mille lieues sous les mers » ?|Jules Verne|Alexandre Dumas|Victor Hugo|Hergé
2|Qui a écrit « Roméo et Juliette » ?|William Shakespeare|Charles Dickens|Oscar Wilde|Molière
2|Qui a écrit « L'Avare » et « Le Malade imaginaire » ?|Molière|Racine|Corneille|Beaumarchais
2|Quel peintre s'est coupé une oreille ?|Vincent van Gogh|Claude Monet|Paul Gauguin|Salvador Dalí
2|Qui a peint « Guernica » ?|Pablo Picasso|Salvador Dalí|Joan Miró|Henri Matisse
2|Qui a créé Sherlock Holmes ?|Arthur Conan Doyle|Agatha Christie|Maurice Leblanc|Georges Simenon
2|Qui a créé le personnage d'Arsène Lupin ?|Maurice Leblanc|Gaston Leroux|Jules Verne|Georges Simenon
2|Qui a écrit « Germinal » ?|Émile Zola|Gustave Flaubert|Guy de Maupassant|Victor Hugo
2|Qui a écrit la saga Harry Potter ?|J. K. Rowling|J. R. R. Tolkien|Suzanne Collins|Stephenie Meyer
3|Qui a écrit « L'Étranger » ?|Albert Camus|Jean-Paul Sartre|André Gide|Boris Vian
3|Qui a peint le plafond de la chapelle Sixtine ?|Michel-Ange|Raphaël|Léonard de Vinci|Botticelli
3|Quel peintre est célèbre pour ses nymphéas ?|Claude Monet|Auguste Renoir|Édouard Manet|Edgar Degas
3|Qui a peint les montres molles ?|Salvador Dalí|René Magritte|Pablo Picasso|Joan Miró
3|Qui a sculpté « Le Penseur » ?|Auguste Rodin|Camille Claudel|Michel-Ange|Alberto Giacometti
3|Qui a peint « Le Cri » ?|Edvard Munch|Gustav Klimt|Paul Klee|Egon Schiele
3|Qui a écrit « Madame Bovary » ?|Gustave Flaubert|Stendhal|Honoré de Balzac|Guy de Maupassant
3|Quel écrivain né à Aubagne a raconté son enfance dans « La Gloire de mon père » ?|Marcel Pagnol|Jean Giono|Alphonse Daudet|Frédéric Mistral
# Cuisine
1|De quel pays vient la pizza ?|L'Italie|La Grèce|L'Espagne|La Turquie
1|De quel pays viennent les sushis ?|Le Japon|La Chine|La Corée du Sud|Le Vietnam
1|Avec quel fruit fait-on du vin ?|Le raisin|La pomme|La cerise|La prune
1|Quel est l'ingrédient principal du guacamole ?|L'avocat|Le concombre|Le petit pois|Le kiwi
1|De quoi est fait le chocolat ?|De cacao|De café|De noisette|De caramel
1|Quel plat est fait avec de la semoule, des légumes et de la viande ?|Le couscous|Le cassoulet|La paella|La choucroute
2|Avec quel lait fait-on traditionnellement le roquefort ?|Le lait de brebis|Le lait de vache|Le lait de chèvre|Le lait de bufflonne
1|Avec quoi fait-on les frites ?|Des pommes de terre|Des carottes|Des navets|Du maïs
2|De quelle ville vient la bouillabaisse ?|Marseille|Nice|Sète|Bordeaux
2|Quel est l'ingrédient principal du houmous ?|Les pois chiches|Les lentilles|Les fèves|Les haricots blancs
2|De quel pays vient la paella ?|L'Espagne|Le Portugal|L'Italie|Le Mexique
2|Quelle épice est la plus chère du monde ?|Le safran|La vanille|La cannelle|Le cumin
2|De quelle région vient la raclette ?|Le Valais, en Suisse|La Bretagne|L'Alsace|La Normandie
2|Quelle spécialité sétoise est une tourte au poulpe ?|La tielle|La fougasse|La brandade|La socca
2|De quel pays vient le kimchi ?|La Corée|Le Japon|La Chine|La Thaïlande
2|Quel fromage met-on dans un tiramisu ?|Le mascarpone|La ricotta|La mozzarella|Le parmesan
2|De quoi est fait le pesto vert traditionnel, en plus de l'huile et du fromage ?|De basilic et de pignons|De persil et de noix|De menthe et d'amandes|D'épinards et d'ail
2|Quel est l'ingrédient principal de la choucroute ?|Le chou|La pomme de terre|Le navet|Le poireau
2|De quelle ville vient le cassoulet, avec Toulouse et Carcassonne ?|Castelnaudary|Narbonne|Béziers|Albi
3|Avec quel poisson fait-on la brandade de Nîmes ?|La morue|Le thon|La sardine|Le merlu
3|De quelle plante vient la vanille ?|Une orchidée|Un palmier|Un cactus|Une fougère
2|De quel pays vient la feta ?|La Grèce|L'Italie|La Turquie|La Bulgarie
3|Quel aliment ne se périme quasiment jamais ?|Le miel|Le lait|Le beurre|Le pain
3|De quelle plante est tirée la tequila ?|L'agave|La canne à sucre|Le maïs|L'orge
3|Quelle sauce est faite de beurre, de farine et de lait ?|La béchamel|La béarnaise|La hollandaise|La mayonnaise
# Jeux vidéo et techno
1|Quel est le métier de Mario ?|Plombier|Électricien|Maçon|Cuisinier
1|De quelle couleur est Sonic ?|Bleu|Rouge|Vert|Jaune
1|Dans quel jeu construit-on avec des blocs en évitant les Creepers ?|Minecraft|Roblox|Fortnite|Terraria
1|Combien de joueurs au maximum dans une partie classique de Fortnite Battle Royale ?|100|50|60|150
1|Quel Pokémon est jaune avec des joues rouges ?|Pikachu|Évoli|Salamèche|Miaouss
1|Quelle entreprise fabrique l'iPhone ?|Apple|Samsung|Google|Huawei
1|Quelle entreprise fabrique la PlayStation ?|Sony|Microsoft|Nintendo|Sega
1|Quelle entreprise a créé la Xbox ?|Microsoft|Sony|Nintendo|Apple
2|Quel studio a créé Fortnite ?|Epic Games|Activision|Ubisoft|Riot Games
2|Quel studio français a créé Assassin's Creed ?|Ubisoft|Arkane|Quantic Dream|Dontnod
2|Qui a fondé Apple avec Steve Wozniak ?|Steve Jobs|Bill Gates|Mark Zuckerberg|Elon Musk
2|Qui a cofondé Microsoft ?|Bill Gates|Steve Jobs|Larry Page|Jeff Bezos
2|Qui a créé Facebook ?|Mark Zuckerberg|Jack Dorsey|Bill Gates|Elon Musk
2|Comment s'appelle la princesse enlevée par Bowser ?|Peach|Zelda|Daisy|Harmonie
2|Comment s'appelle le héros de The Legend of Zelda ?|Link|Zelda|Ganon|Navi
2|Que veut dire « Wi-Fi » pour l'utilisateur ?|Internet sans fil|Un disque dur|Un type d'écran|Un antivirus
2|Que signifie « GPU » dans un ordinateur ?|Processeur graphique|Mémoire vive|Disque dur|Carte réseau
2|Combien de bits y a-t-il dans un octet ?|8|4|10|16
2|Dans quel jeu joue-t-on un « imposteur » dans un vaisseau ?|Among Us|Fall Guys|Roblox|Valorant
3|En quelle année est sorti le premier iPhone ?|2007|2005|2009|2010
3|En quelle année est sorti le Battle Royale de Fortnite ?|2017|2015|2019|2020
3|Quel jeu a été créé par le Russe Alekseï Pajitnov ?|Tetris|Pac-Man|Pong|Space Invaders
3|Quel langage sert surtout à donner du style à une page web ?|CSS|HTML|SQL|Python
3|Dans quel pays Pac-Man a-t-il été créé ?|Au Japon|Aux États-Unis|En France|Au Royaume-Uni
3|Quel est le nombre décimal correspondant à 1010 en binaire ?|10|8|12|20
3|Quel mathématicien a aidé à décrypter Enigma pendant la guerre ?|Alan Turing|John von Neumann|Ada Lovelace|Charles Babbage
# Langue française
1|Quel est le contraire de « rapide » ?|Lent|Vif|Court|Lourd
1|Quel est le pluriel de « cheval » ?|Des chevaux|Des chevals|Des chevaus|Des chevales
1|Combien de lettres compte l'alphabet français ?|26|24|25|28
1|Combien y a-t-il de voyelles dans l'alphabet, avec le Y ?|6|5|7|8
1|Comment appelle-t-on un mot qui a le même sens qu'un autre ?|Un synonyme|Un antonyme|Un homonyme|Un pronom
1|Que fait quelqu'un qui « pose un lapin » ?|Il ne vient pas au rendez-vous|Il offre un cadeau|Il raconte une blague|Il s'endort
2|Quel est le participe passé de « peindre » ?|Peint|Peindu|Peigné|Peindre
2|Que veut dire « avoir un chat dans la gorge » ?|Être enroué|Avoir faim|Être timide|Mentir
2|Que veut dire « tomber dans les pommes » ?|S'évanouir|Tomber amoureux|Se tromper|Être riche
2|Quel mot se lit pareil dans les deux sens ?|Kayak|Bateau|Radeau|Canoë
2|Que veut dire « se mettre sur son trente et un » ?|Bien s'habiller|Partir en voyage|Se mettre en colère|Faire ses comptes
2|Comment appelle-t-on un mot formé avec les mêmes lettres qu'un autre ?|Une anagramme|Un palindrome|Un acronyme|Une onomatopée
2|Comment s'écrit correctement ce mot ?|Accueil|Acceuil|Acueil|Accueuil
2|Quel est le féminin de « roux » ?|Rousse|Rouxe|Rouse|Rouge
2|Comment écrit-on « au milieu de, entre » ?|Parmi|Parmis|Parmit|Par mi
2|Comment appelle-t-on les habitants de Béziers ?|Les Biterrois|Les Bézierois|Les Béziers|Les Bitterois
2|Comment appelle-t-on les habitants de Sète ?|Les Sétois|Les Sétiens|Les Sétains|Les Sétiers
3|Que veut dire « procrastiner » ?|Remettre à plus tard|Parler trop|Dormir debout|Exagérer
3|Quel est le pluriel de « un œil » ?|Des yeux|Des œils|Des œux|Des yeuxs
3|Combien de fois trouve-t-on la lettre « i » dans « indivisibilité » ?|6|5|4|7
3|Que veut dire « laconique » ?|Qui parle en peu de mots|Qui est très triste|Qui est paresseux|Qui est généreux
3|Comment appelle-t-on les habitants de Saint-Étienne ?|Les Stéphanois|Les Étiennois|Les Saint-Étiennais|Les Forézins
3|Quel temps est employé dans « Nous eûmes » ?|Le passé simple|L'imparfait|Le subjonctif présent|Le futur
3|Quelle est la bonne orthographe ?|Dilemme|Dilemne|Dillemme|Dilème
# Vie quotidienne
1|Combien de jours compte une année bissextile ?|366|365|364|360
1|Combien de minutes y a-t-il dans deux heures et demie ?|150|120|130|180
1|Combien font une douzaine et demie ?|18|15|24|16
1|De quelles couleurs est le drapeau français, de gauche à droite ?|Bleu, blanc, rouge|Rouge, blanc, bleu|Blanc, bleu, rouge|Bleu, rouge, blanc
1|Quel numéro appelle-t-on pour joindre les pompiers en France ?|18|15|17|19
1|Quel numéro appelle-t-on pour joindre le SAMU en France ?|15|17|18|114
1|Quelle saison commence en septembre en France ?|L'automne|L'hiver|L'été|Le printemps
1|Combien de centimes y a-t-il dans 3 euros et demi ?|350|35|305|3 500
2|Quel numéro d'urgence fonctionne dans toute l'Union européenne ?|112|911|115|999
2|Quelle est la monnaie du Japon ?|Le yen|Le yuan|Le won|Le baht
2|Quelle est la monnaie du Royaume-Uni ?|La livre sterling|L'euro|Le dollar|La couronne
2|Combien de grammes pèse une tonne ?|1 million|100 000|10 000|1 milliard
2|Quelle est la couleur d'un panneau d'obligation routière ?|Bleu|Rouge|Vert|Jaune
2|Quelle est la vitesse maximale sur autoroute en France par temps sec ?|130 km/h|110 km/h|120 km/h|140 km/h
2|Combien de points a un permis probatoire en France au départ ?|6|12|8|10
2|Quelle pierre précieuse est verte ?|L'émeraude|Le rubis|Le saphir|Le diamant
2|Quel est le signe astrologique de quelqu'un né le 1er janvier ?|Capricorne|Verseau|Sagittaire|Poissons
2|Combien de cartes contient un jeu classique, sans les jokers ?|52|54|32|48
2|Combien de cases compte un échiquier ?|64|100|81|49
2|Combien de piliers compte l'islam ?|5|3|7|10
2|Que fête-t-on à la fin du mois de ramadan ?|L'Aïd el-Fitr|L'Aïd el-Kébir|Le Mawlid|Achoura
3|Quelle est la monnaie du Maroc ?|Le dirham|Le dinar|La livre|Le rial
3|Quelle est la monnaie de la Suisse ?|Le franc suisse|L'euro|La couronne|Le florin
3|Comment appelle-t-on la peur des araignées ?|L'arachnophobie|La claustrophobie|L'agoraphobie|L'acrophobie
3|Comment appelle-t-on la peur des espaces clos ?|La claustrophobie|L'agoraphobie|L'acrophobie|L'hydrophobie
3|Quel anniversaire de mariage correspond aux noces d'or ?|50 ans|25 ans|60 ans|40 ans
3|Combien de fuseaux horaires la Chine utilise-t-elle officiellement ?|1|3|5|4
3|Quelle est la somme des faces opposées d'un dé ?|7|6|8|9
`;
// Capitales : question fabriquée toute seule, fausses réponses prises dans la même liste
export const CAPITALS = {
  1: 'd\'Espagne:Madrid|d\'Italie:Rome|d\'Allemagne:Berlin|du Portugal:Lisbonne|de la Belgique:Bruxelles|du Royaume-Uni:Londres|de la Grèce:Athènes|de la Russie:Moscou|du Japon:Tokyo|de la Chine:Pékin|d\'Algérie:Alger|du Maroc:Rabat|de la Tunisie:Tunis|d\'Égypte:Le Caire|du Sénégal:Dakar|des États-Unis:Washington|de l\'Irlande:Dublin|de la Suisse:Berne',
  2: 'de la Pologne:Varsovie|de la Suède:Stockholm|de la Norvège:Oslo|du Danemark:Copenhague|de la Finlande:Helsinki|de l\'Autriche:Vienne|de la Hongrie:Budapest|de la République tchèque:Prague|de la Roumanie:Bucarest|de l\'Ukraine:Kiev|de la Turquie:Ankara|du Liban:Beyrouth|de la Syrie:Damas|de l\'Irak:Bagdad|de l\'Iran:Téhéran|de l\'Arabie saoudite:Riyad|du Qatar:Doha|de l\'Inde:New Delhi|de la Thaïlande:Bangkok|du Vietnam:Hanoï|de la Corée du Sud:Séoul|du Canada:Ottawa|du Mexique:Mexico|de Cuba:La Havane|du Brésil:Brasilia|de l\'Argentine:Buenos Aires|du Pérou:Lima|du Chili:Santiago|de la Colombie:Bogota|du Venezuela:Caracas|de l\'Australie:Canberra|du Mali:Bamako|du Cameroun:Yaoundé|de la Libye:Tripoli|du Kenya:Nairobi|de la Croatie:Zagreb|de la Serbie:Belgrade|d\'Haïti:Port-au-Prince',
  3: 'de la Nouvelle-Zélande:Wellington|du Pakistan:Islamabad|de l\'Afghanistan:Kaboul|du Népal:Katmandou|de la Mongolie:Oulan-Bator|des Philippines:Manille|de la Malaisie:Kuala Lumpur|du Kazakhstan:Astana|de l\'Éthiopie:Addis-Abeba|du Ghana:Accra|du Nigeria:Abuja|de l\'Angola:Luanda|de la Mauritanie:Nouakchott|du Niger:Niamey|du Burkina Faso:Ouagadougou|du Soudan:Khartoum|du Gabon:Libreville|de Madagascar:Antananarivo|de la Zambie:Lusaka|de l\'Uruguay:Montevideo|du Paraguay:Asuncion|de l\'Équateur:Quito|de l\'Islande:Reykjavik|de l\'Estonie:Tallinn|de la Lettonie:Riga|de la Lituanie:Vilnius|de la Bulgarie:Sofia|de la Slovénie:Ljubljana|de la Slovaquie:Bratislava|de l\'Albanie:Tirana|de la Jordanie:Amman|d\'Oman:Mascate|de la Jamaïque:Kingston|de la Géorgie:Tbilissi|de l\'Arménie:Erevan',
};
// Symboles chimiques
export const ATOMS = {
  2: 'O:Oxygène|H:Hydrogène|C:Carbone|Fe:Fer|Ca:Calcium|He:Hélium|Cl:Chlore|Al:Aluminium',
  3: 'Au:Or|Ag:Argent|Na:Sodium|K:Potassium|Pb:Plomb|Hg:Mercure|Cu:Cuivre|Sn:Étain|N:Azote|Zn:Zinc|P:Phosphore|Mg:Magnésium',
};
// Dans quel pays se trouve cette ville ?
export const CITIES = {
  1: 'Barcelone:En Espagne|Milan:En Italie|Manchester:Au Royaume-Uni|Munich:En Allemagne|Marrakech:Au Maroc|Oran:En Algérie|Shanghai:En Chine|Chicago:Aux États-Unis|Porto:Au Portugal|Genève:En Suisse|Montréal:Au Canada|Sousse:En Tunisie',
  2: 'Dubaï:Aux Émirats arabes unis|Mumbai:En Inde|Sydney:En Australie|Rio de Janeiro:Au Brésil|Cracovie:En Pologne|Salonique:En Grèce|Anvers:En Belgique|Osaka:Au Japon|La Mecque:En Arabie saoudite|Alexandrie:En Égypte|Abidjan:En Côte d\'Ivoire|Le Cap:En Afrique du Sud|Izmir:En Turquie|Rotterdam:Aux Pays-Bas|Cancún:Au Mexique|Casablanca:Au Maroc|Göteborg:En Suède|Salzbourg:En Autriche',
  3: 'Busan:En Corée du Sud|Auckland:En Nouvelle-Zélande|Lagos:Au Nigeria|Karachi:Au Pakistan|Medellín:En Colombie|Dubrovnik:En Croatie|Alep:En Syrie|Ispahan:En Iran|Douala:Au Cameroun|Mombasa:Au Kenya|Bergen:En Norvège|Odessa:En Ukraine|Guayaquil:En Équateur|Cusco:Au Pérou|Phuket:En Thaïlande|Cork:En Irlande|Bassora:En Irak|Córdoba:En Argentine',
};
// Numéros de départements
export const DEPTS = {
  2: 'Hérault:34|Bouches-du-Rhône:13|Paris:75|Rhône:69|Nord:59|Gironde:33|Haute-Garonne:31|Gard:30|Aude:11|Pyrénées-Orientales:66|Alpes-Maritimes:06|Seine-Saint-Denis:93|Var:83',
  3: 'Aveyron:12|Tarn:81|Lozère:48|Ain:01|Finistère:29|Bas-Rhin:67|Isère:38|Loire-Atlantique:44|Vaucluse:84|Savoie:73|Ille-et-Vilaine:35|Moselle:57|Landes:40|Puy-de-Dôme:63|Hauts-de-Seine:92|Val-de-Marne:94',
};
export const CRIES = { 2: 'Le lion:Il rugit|Le cheval:Il hennit|La vache:Elle meugle|Le mouton:Il bêle|La grenouille:Elle coasse|Le corbeau:Il croasse|Le loup:Il hurle|Le cochon:Il grogne|L\'âne:Il brait|Le pigeon:Il roucoule|La poule:Elle glousse|La cigale:Elle stridule' };
