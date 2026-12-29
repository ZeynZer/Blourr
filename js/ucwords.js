// Undercover : chaque ligne est une famille de mots proches. On en tire deux au hasard (un pour les civils, un pour l'undercover).
const RAW = `
Chat, Chien, Lapin, Hamster
Lion, Tigre, Panthère, Guépard
Loup, Renard, Coyote, Chien
Cheval, Âne, Poney, Zèbre
Vache, Taureau, Bison, Buffle
Mouton, Chèvre, Lama, Agneau
Poule, Coq, Canard, Dinde
Aigle, Faucon, Vautour, Hibou
Pigeon, Mouette, Corbeau, Moineau
Requin, Dauphin, Baleine, Orque
Crabe, Homard, Crevette, Langouste
Poulpe, Méduse, Calamar, Étoile de mer
Abeille, Guêpe, Frelon, Bourdon
Mouche, Moustique, Moucheron, Papillon
Araignée, Scorpion, Mille-pattes, Cafard
Souris, Rat, Écureuil, Hérisson
Singe, Gorille, Chimpanzé, Orang-outan
Crocodile, Lézard, Iguane, Caméléon
Serpent, Ver de terre, Anguille, Chenille
Tortue, Escargot, Limace, Paresseux
Ours, Panda, Koala, Ours polaire
Kangourou, Lapin, Grenouille, Sauterelle
Girafe, Autruche, Chameau, Dromadaire
Éléphant, Rhinocéros, Hippopotame, Mammouth
Pingouin, Phoque, Morse, Ours polaire
Dinosaure, Dragon, Crocodile, Mammouth
Perroquet, Paon, Flamant rose, Toucan
Zoo, Cirque, Ferme, Aquarium
Pizza, Quiche, Tarte flambée, Calzone
Burger, Kebab, Hot-dog, Sandwich
Tacos, Burrito, Fajitas, Wrap
Pâtes, Riz, Semoule, Nouilles
Spaghettis, Lasagnes, Raviolis, Macaronis
Couscous, Tajine, Paella, Chorba
Sushi, Nem, Maki, Rouleau de printemps
Raclette, Fondue, Tartiflette, Gratin
Frites, Chips, Purée, Potatoes
Poulet rôti, Nuggets, Dinde, Brochettes
Steak, Merguez, Saucisse, Boulettes
Omelette, Œuf au plat, Œuf dur, Crêpe
Salade, Soupe, Taboulé, Ratatouille
Ketchup, Mayonnaise, Moutarde, Harissa
Sel, Poivre, Sucre, Piment
Beurre, Margarine, Huile d'olive, Crème fraîche
Camembert, Gruyère, Mozzarella, Fromage râpé
Pain, Baguette, Brioche, Biscotte
Croissant, Pain au chocolat, Chausson aux pommes, Pain aux raisins
Crêpe, Gaufre, Pancake, Beignet
Donut, Beignet, Churros, Muffin
Glace, Sorbet, Yaourt glacé, Milk-shake
Yaourt, Fromage blanc, Compote, Flan
Gâteau au chocolat, Brownie, Fondant, Cookie
Tarte aux pommes, Crumble, Compote, Tarte Tatin
Tiramisu, Panna cotta, Mousse au chocolat, Crème brûlée
Baklava, Corne de gazelle, Makrout, Loukoum
Bonbon, Chewing-gum, Sucette, Chocolat
Nutella, Confiture, Miel, Beurre de cacahuète
Céréales, Tartine, Biscuit, Muesli
Pop-corn, Chips, Cacahuètes, Bretzel
Pomme, Poire, Pêche, Coing
Orange, Mandarine, Clémentine, Pamplemousse
Citron, Citron vert, Pamplemousse, Orange
Fraise, Framboise, Cerise, Groseille
Myrtille, Mûre, Cassis, Raisin
Banane, Mangue, Ananas, Papaye
Melon, Pastèque, Courge, Ananas
Pêche, Abricot, Nectarine, Prune
Datte, Figue, Pruneau, Raisin sec
Noix, Noisette, Amande, Pistache
Carotte, Radis, Navet, Betterave
Tomate, Poivron, Aubergine, Courgette
Oignon, Ail, Échalote, Poireau
Brocoli, Chou-fleur, Chou, Épinards
Petits pois, Haricots verts, Lentilles, Pois chiches
Concombre, Cornichon, Courgette, Avocat
Champignon, Truffe, Olive, Pomme de terre
Café, Thé, Chocolat chaud, Cappuccino
Thé à la menthe, Tisane, Thé glacé, Café
Coca, Pepsi, Orangina, Fanta
Jus d'orange, Smoothie, Limonade, Sirop
Eau plate, Eau gazeuse, Limonade, Eau du robinet
Lait, Yaourt à boire, Lait d'amande, Crème
Restaurant, Cantine, Cafétéria, Fast-food
Boulangerie, Pâtisserie, Boucherie, Épicerie
Pique-nique, Barbecue, Apéro, Buffet
Petit-déjeuner, Goûter, Brunch, Dîner
Ramadan, Carême, Régime, Jeûne
Fourchette, Cuillère, Couteau, Baguettes
Assiette, Bol, Plateau, Saladier
Verre, Tasse, Gobelet, Gourde
Poêle, Casserole, Marmite, Wok
Four, Micro-ondes, Air fryer, Grille-pain
Frigo, Congélateur, Glacière, Climatisation
Lave-vaisselle, Lave-linge, Évier, Sèche-linge
Aspirateur, Balai, Serpillière, Aspirateur robot
Canapé, Fauteuil, Pouf, Banc
Chaise, Tabouret, Banc, Trône
Lit, Hamac, Canapé, Matelas
Oreiller, Coussin, Couette, Peluche
Couverture, Plaid, Drap, Tapis
Table, Bureau, Comptoir, Table basse
Armoire, Commode, Placard, Étagère
Lampe, Bougie, Lustre, Lampe torche
Rideau, Volet, Store, Paravent
Miroir, Fenêtre, Tableau, Vitrine
Porte, Portail, Fenêtre, Barrière
Clé, Badge, Cadenas, Code secret
Escalier, Ascenseur, Escalator, Échelle
Douche, Baignoire, Jacuzzi, Lavabo
Savon, Shampooing, Gel douche, Dentifrice
Serviette, Peignoir, Essuie-tout, Drap de plage
Brosse à dents, Brosse à cheveux, Peigne, Cure-dent
Parfum, Déodorant, Huile essentielle, Encens
Rouge à lèvres, Vernis, Mascara, Gloss
Rasoir, Ciseaux, Tondeuse, Pince à épiler
Mouchoir, Papier toilette, Coton, Lingette
Balcon, Terrasse, Jardin, Véranda
Cave, Grenier, Garage, Débarras
Maison, Appartement, Studio, Chalet
Château, Palais, Manoir, Forteresse
Tente, Cabane, Caravane, Igloo
Hôtel, Auberge, Camping, Airbnb
Immeuble, Tour, Gratte-ciel, Phare
Marteau, Tournevis, Clou, Perceuse
Colle, Scotch, Agrafeuse, Ficelle
Pelle, Râteau, Pioche, Tondeuse
Parapluie, Parasol, Imperméable, Ombrelle
Sac à dos, Cartable, Valise, Sac à main
Portefeuille, Porte-monnaie, Sac banane, Tirelire
Lunettes de soleil, Lunettes de vue, Lentilles, Masque de ski
Montre, Horloge, Réveil, Chronomètre
Bague, Bracelet, Collier, Boucles d'oreilles
Or, Argent, Diamant, Bronze
Casquette, Chapeau, Bonnet, Capuche
Écharpe, Foulard, Cravate, Col roulé
Gants, Moufles, Chaussettes, Bonnet
Pull, Sweat, Gilet, Polaire
Manteau, Doudoune, Veste, Blouson
Pantalon, Jean, Jogging, Legging
Short, Bermuda, Maillot de bain, Caleçon
Robe, Jupe, Djellaba, Combinaison
T-shirt, Chemise, Débardeur, Polo
Pyjama, Peignoir, Jogging, Robe de chambre
Baskets, Chaussures de foot, Bottes, Mocassins
Tongs, Claquettes, Sandales, Chaussons
Talons, Ballerines, Bottines, Escarpins
Costume, Déguisement, Uniforme, Smoking
Ceinture, Bretelles, Lacets, Cravate
Voiture, Taxi, Camion, Camionnette
Vélo, Trottinette, Moto, Scooter
Bus, Tramway, Métro, Train
TGV, Avion, Métro, Eurostar
Avion, Hélicoptère, Montgolfière, Drone
Bateau, Yacht, Voilier, Paquebot
Canoë, Paddle, Pédalo, Barque
Fusée, Satellite, Ovni, Station spatiale
Ambulance, Camion de pompiers, Voiture de police, Dépanneuse
Tracteur, Bulldozer, Grue, Tondeuse
Skateboard, Rollers, Trottinette, Surf
Ferrari, Lamborghini, Porsche, Bugatti
Renault, Peugeot, Citroën, Dacia
BMW, Mercedes, Audi, Volkswagen
Permis de conduire, Code de la route, Carte d'identité, Passeport
Feu rouge, Stop, Passage piéton, Rond-point
Autoroute, Route, Rue, Chemin
Parking, Garage, Station-service, Péage
Gare, Aéroport, Port, Arrêt de bus
Football, Rugby, Handball, Futsal
Basket, Volley, Handball, Netball
Tennis, Badminton, Ping-pong, Padel
Boxe, MMA, Karaté, Judo
Natation, Plongée, Water-polo, Aquagym
Ski, Snowboard, Luge, Patinage
Surf, Planche à voile, Paddle, Bodyboard
Course à pied, Marathon, Sprint, Marche
Musculation, Fitness, Crossfit, Yoga
Pompes, Tractions, Abdos, Squats
Escalade, Randonnée, Alpinisme, Accrobranche
Golf, Mini-golf, Pétanque, Bowling
Bowling, Billard, Fléchettes, Baby-foot
Équitation, Polo, Rodéo, Course hippique
Danse, Gymnastique, Zumba, Patinage
Parachute, Parapente, Saut à l'élastique, Tyrolienne
Trampoline, Toboggan, Balançoire, Château gonflable
Ballon, Balle, Bille, Boule de neige
Penalty, Coup franc, Corner, Touche
Arbitre, Entraîneur, Capitaine, Gardien de but
Coupe du monde, Ligue des champions, Euro, Jeux olympiques
PSG, OM, OL, Real Madrid
Messi, Ronaldo, Neymar, Mbappé
Zidane, Benzema, Platini, Thierry Henry
Médaille, Trophée, Coupe, Diplôme
Stade, Gymnase, Piscine, Salle de sport
Professeur, Directeur, Surveillant, Maîtresse
École, Collège, Lycée, Université
Récréation, Vacances, Mercredi, Week-end
Stylo, Crayon, Feutre, Surligneur
Gomme, Effaceur, Blanc correcteur, Taille-crayon
Règle, Équerre, Compas, Rapporteur
Cahier, Livre, Carnet, Classeur
Dictionnaire, Encyclopédie, Wikipédia, Manuel scolaire
Devoirs, Contrôle, Exposé, Dictée
Maths, Physique, Français, Histoire
Bac, Brevet, Permis, Concours
Bulletin, Carnet de correspondance, Diplôme, Certificat
Tableau, Ardoise, Écran, Affiche
Médecin, Infirmier, Pharmacien, Chirurgien
Dentiste, Orthodontiste, Ophtalmo, Kiné
Policier, Gendarme, Militaire, Agent de sécurité
Pompier, Secouriste, Ambulancier, Maître-nageur
Avocat, Juge, Notaire, Huissier
Boulanger, Pâtissier, Cuisinier, Boucher
Coiffeur, Barbier, Esthéticienne, Maquilleur
Plombier, Électricien, Maçon, Menuisier
Facteur, Livreur, Éboueur, Chauffeur
Pilote, Hôtesse de l'air, Astronaute, Contrôleur
Acteur, Chanteur, Humoriste, Danseur
Journaliste, Présentateur, Écrivain, Photographe
YouTubeur, Streamer, Influenceur, Tiktokeur
Développeur, Hacker, Informaticien, Gamer
Serveur, Barman, Caissier, Vendeur
Président, Maire, Roi, Ministre
Espion, Détective, Agent secret, Policier
Magicien, Clown, Jongleur, Mentaliste
Fermier, Jardinier, Fleuriste, Vétérinaire
Téléphone, Tablette, Ordinateur, Montre connectée
iPhone, Samsung, Huawei, Xiaomi
Télé, Cinéma, Projecteur, Ordinateur
Clavier, Souris, Manette, Télécommande
Casque audio, Écouteurs, Enceinte, Micro
Chargeur, Batterie, Prise, Pile
Clé USB, Disque dur, CD, Carte mémoire
Imprimante, Scanner, Photocopieuse, Fax
Wi-Fi, Bluetooth, 4G, Fibre
Mot de passe, Code PIN, Empreinte digitale, Face ID
Google, Wikipédia, ChatGPT, Siri
WhatsApp, Messenger, Snapchat, SMS
Instagram, TikTok, Facebook, Snapchat
YouTube, Netflix, Twitch, Disney+
Selfie, Photo de classe, Portrait, Photo d'identité
Appareil photo, Caméra, Webcam, Jumelles
Mail, Lettre, Carte postale, SMS
Emoji, GIF, Sticker, Mème
Amazon, Vinted, Leboncoin, Shein
Uber, Deliveroo, BlaBlaCar, Taxi
PlayStation, Xbox, Nintendo Switch, Game Boy
Fortnite, Call of Duty, PUBG, Apex Legends
Minecraft, Roblox, Lego, Terraria
FIFA, Rocket League, PES, Mario Kart
Mario, Luigi, Sonic, Yoshi
Pokémon, Digimon, Yu-Gi-Oh!, Dragon Ball
Pikachu, Salamèche, Bulbizarre, Carapuce
Naruto, One Piece, Dragon Ball, Bleach
Monopoly, Uno, Cluedo, La Bonne Paye
Échecs, Dames, Puissance 4, Morpion
Poker, Belote, Bataille, Solitaire
Dé, Domino, Carte, Pion
Puzzle, Rubik's Cube, Lego, Sudoku
Mots croisés, Mots fléchés, Sudoku, Scrabble
Cache-cache, Chat perché, Loup glacé, Un deux trois soleil
Poupée, Peluche, Figurine, Marionnette
Loup-garou, Undercover, Among Us, Action ou vérité
Loto, Tombola, Casino, Ticket à gratter
Batman, Superman, Spider-Man, Iron Man
Hulk, Thor, Captain America, Wolverine
Harry Potter, Le Seigneur des anneaux, Narnia, Percy Jackson
Star Wars, Star Trek, Avatar, Dune
Titanic, Avatar, Pearl Harbor, Roméo et Juliette
Le Roi Lion, Bambi, Le Livre de la jungle, Madagascar
La Reine des neiges, Raiponce, Blanche-Neige, Cendrillon
Shrek, L'Âge de glace, Madagascar, Les Minions
Toy Story, Cars, Nemo, Ratatouille
Astérix, Obélix, Tintin, Lucky Luke
Tom et Jerry, Titi et Grosminet, Scooby-Doo, Bugs Bunny
Les Simpson, Malcolm, Family Guy, South Park
Squid Game, Hunger Games, Alice in Borderland, Battle Royale
Casa de Papel, Prison Break, Lupin, Narcos
Vikings, Game of Thrones, The Last Kingdom, Gladiator
The Voice, Star Academy, Danse avec les stars, La France a un incroyable talent
Koh-Lanta, Pékin Express, Fort Boyard, Les Marseillais
Top Chef, MasterChef, Le Meilleur Pâtissier, Cauchemar en cuisine
Rap, Rock, RnB, Pop
Raï, Reggaeton, Salsa, Afro
Guitare, Violon, Basse, Ukulélé
Piano, Orgue, Accordéon, Synthé
Batterie, Tambour, Derbouka, Djembé
Flûte, Trompette, Saxophone, Clarinette
Concert, Festival, Boîte de nuit, Karaoké
Film, Série, Dessin animé, Documentaire
Film d'horreur, Thriller, Film d'action, Film policier
Livre, Bande dessinée, Manga, Magazine
Théâtre, Opéra, Cinéma, Ballet
Paris, Marseille, Lyon, Bordeaux
Béziers, Montpellier, Sète, Narbonne
Londres, New York, Los Angeles, Sydney
Dubaï, Doha, Las Vegas, Abou Dabi
Rome, Venise, Barcelone, Athènes
Tour Eiffel, Arc de Triomphe, Statue de la Liberté, Big Ben
Pyramide, Sphinx, Momie, Pharaon
Maroc, Algérie, Tunisie, Égypte
Espagne, Italie, Portugal, Grèce
Chine, Japon, Corée du Sud, Thaïlande
États-Unis, Canada, Australie, Angleterre
Brésil, Argentine, Mexique, Colombie
Afrique, Asie, Europe, Amérique
Drapeau, Hymne, Passeport, Frontière
Plage, Piscine, Lac, Rivière
Mer, Océan, Lac, Fleuve
Île, Presqu'île, Désert, Oasis
Montagne, Colline, Volcan, Dune
Forêt, Jungle, Parc, Jardin
Grotte, Tunnel, Mine, Cave
Cascade, Fontaine, Geyser, Source
Campagne, Village, Ville, Banlieue
Soleil, Lune, Étoile, Planète
Mars, Jupiter, Saturne, Vénus
Pluie, Neige, Grêle, Brouillard
Orage, Tempête, Tornade, Ouragan
Éclair, Tonnerre, Feu d'artifice, Explosion
Tsunami, Séisme, Éruption, Inondation
Arc-en-ciel, Aurore boréale, Coucher de soleil, Éclipse
Été, Printemps, Automne, Hiver
Canicule, Sécheresse, Sauna, Désert
Rose, Tulipe, Tournesol, Marguerite
Arbre, Buisson, Cactus, Palmier
Sapin, Olivier, Chêne, Bambou
Herbe, Mousse, Trèfle, Foin
Feu, Fumée, Braise, Lave
Sable, Terre, Boue, Gravier
Bouée, Brassards, Gilet de sauvetage, Matelas gonflable
Crème solaire, Après-soleil, Monoï, Crème hydratante
Château de sable, Bonhomme de neige, Cabane, Igloo
Bronzage, Coup de soleil, Autobronzant, Brûlure
Anniversaire, Mariage, Baptême, Fiançailles
Noël, Nouvel An, Pâques, Halloween
Aïd, Noël, Mariage, Anniversaire
Père Noël, Père Fouettard, Lutin, Petite souris
Cadeau, Surprise, Récompense, Enveloppe
Ballon de baudruche, Bulle de savon, Confettis, Guirlande
Bougie d'anniversaire, Feu d'artifice, Pétard, Cierge magique
Grand-mère, Grand-père, Tante, Arrière-grand-mère
Frère, Cousin, Meilleur ami, Jumeau
Bébé, Enfant, Adolescent, Nourrisson
Belle-mère, Belle-sœur, Marraine, Tante
Voisin, Colocataire, Collègue, Camarade de classe
Couple, Jumeaux, Meilleurs amis, Mariés
Princesse, Reine, Fée, Sirène
Pirate, Viking, Cow-boy, Chevalier
Ninja, Samouraï, Gladiateur, Chevalier
Vampire, Loup-garou, Zombie, Fantôme
Sorcière, Fée, Magicien, Voyante
Ange, Démon, Fantôme, Génie
Géant, Ogre, Troll, Yéti
Robot, Extraterrestre, Cyborg, Clone
Licorne, Pégase, Dragon, Phénix
Couronne, Diadème, Casque, Auréole
Épée, Sabre, Lance, Hache
Arc, Arbalète, Lance-pierre, Catapulte
Trésor, Coffre-fort, Tirelire, Butin
Cœur, Cerveau, Poumon, Estomac
Main, Pied, Doigt, Orteil
Bras, Jambe, Coude, Genou
Nez, Bouche, Oreille, Œil
Barbe, Moustache, Sourcils, Cheveux
Cils, Sourcils, Paupières, Cheveux
Dent, Ongle, Os, Langue
Larme, Sueur, Salive, Morve
Rire, Sourire, Fou rire, Larmes
Rhume, Grippe, Covid, Angine
Toux, Éternuement, Hoquet, Rot
Bâillement, Ronflement, Soupir, Hoquet
Piqûre, Vaccin, Prise de sang, Perfusion
Pansement, Plâtre, Bandage, Attelle
Médicament, Sirop, Vitamine, Doliprane
Hôpital, Clinique, Pharmacie, Cabinet médical
Fauteuil roulant, Béquilles, Poussette, Déambulateur
Cicatrice, Tatouage, Tache de naissance, Bleu
Bouton, Verrue, Grain de beauté, Piqûre de moustique
Rêve, Cauchemar, Souvenir, Film
Sieste, Nuit, Coma, Hibernation
Peur, Stress, Colère, Honte
Amour, Amitié, Admiration, Coup de foudre
Bisou, Câlin, Clin d'œil, Poignée de main
Mensonge, Secret, Blague, Rumeur
Blague, Farce, Devinette, Imitation
Dispute, Bagarre, Débat, Guerre
Punition, Amende, Prison, Retenue
Voleur, Pickpocket, Braqueur, Arnaqueur
Prison, Internat, Zoo, Hôpital
Pièce, Billet, Carte bancaire, Chèque
Euro, Dollar, Dinar, Bitcoin
Salaire, Argent de poche, Héritage, Loyer
Supermarché, Marché, Épicerie, Centre commercial
Carrefour, Leclerc, Lidl, Auchan
McDonald's, Burger King, KFC, Quick
Nike, Adidas, Puma, New Balance
Zara, H&M, Kiabi, Primark
Decathlon, Go Sport, Intersport, Foot Locker
Ikea, Leroy Merlin, Castorama, Conforama
Solde, Promotion, Cadeau, Remboursement
Mosquée, Église, Synagogue, Temple
Bibliothèque, Librairie, Musée, Salle d'étude
Musée, Château, Galerie d'art, Zoo
Parc d'attractions, Fête foraine, Parc aquatique, Disneyland
Grand huit, Grande roue, Auto-tamponneuses, Train fantôme
Banque, Poste, Mairie, Commissariat
Cimetière, Église, Hôpital, Maison hantée
Bus scolaire, Colonie de vacances, Voyage scolaire, Garderie
Embouteillage, File d'attente, Foule, Panne
Lundi, Dimanche, Vendredi, Samedi
Matin, Soir, Midi, Minuit
Hier, Demain, Aujourd'hui, Après-demain
Rouge, Orange, Rose, Bordeaux
Bleu, Vert, Turquoise, Violet
Noir, Gris, Blanc, Marron
Cercle, Carré, Triangle, Losange
Poubelle, Recyclage, Compost, Déchetterie
Journal, Magazine, Radio, Journal télévisé
Horoscope, Voyance, Météo, Biscuit chinois
Détecteur de fumée, Alarme, Sonnette, Sirène
Sonnette, Interphone, Klaxon, Réveil
Allumette, Briquet, Bougie, Chalumeau
Aimant, Boussole, GPS, Carte routière
Corde, Chaîne, Fil, Élastique
Ventilateur, Climatisation, Chauffage, Sèche-cheveux
Radiateur, Cheminée, Couverture chauffante, Bouillotte
Fer à repasser, Machine à coudre, Lisseur, Fer à friser
Cintre, Pince à linge, Porte-manteau, Panier à linge
Tapis de course, Vélo d'appartement, Rameur, Haltères
Balance, Thermomètre, Mètre, Règle
Loupe, Microscope, Télescope, Jumelles
Statue, Mannequin, Épouvantail, Robot
Aquarium, Vivarium, Cage, Niche
Laisse, Collier, Muselière, Harnais
Toile d'araignée, Filet, Piège, Hameçon
Œuf, Graine, Bulbe, Cocon
Miel, Sirop d'érable, Caramel, Gelée royale
Bouillon, Sauce, Soupe, Velouté
`;
export const FAMILIES = RAW.trim().split('\n').map((l) => l.split(', ').map((w) => w.trim()));
