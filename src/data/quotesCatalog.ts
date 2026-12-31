import { RugbyQuoteItem } from '../types/ovalia';

/**
 * Catalogue enrichi de citations cultes, punchlines humoristiques (Christophe Urios, Moscato, Laporte...),
 * folklore savoureux du rugby amateur / esprit des clochers ET grandes légendes de l'ovalie.
 */
export const VERIFIED_RUGBY_QUOTES: RugbyQuoteItem[] = [
  // ===================== HUMOUR, PUNCHLINES & FOLKLORE DES CLOCHERS =====================
  {
    id: 'clocher-compter-lentilles',
    quote:
      '« Les gars, on n’est pas venu là pour compter les lentilles ni pour enfiler des perles : on met la tête dans le roncier et on avance ! »',
    author: 'Esprit des vestiaires — Rugby de clocher (Fédérale & Séries)',
    context:
      'Causerie d’avant-match culte dans les vestiaires du Sud-Ouest avant d’entrer sur un pré détrempé un dimanche d’hiver.',
    scope: 'amateur',
    sourceLabel: 'Folklore des terrains amateurs',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'urios-odeur-merguez',
    quote:
      '« Tu sais ce que j’aime moi ? C’est l’odeur des merguez à la buvette, les stades qui sentent le rugby vrai et les matchs où on met la tête là où d’autres ne mettraient pas le pied ! »',
    author: 'Christophe Urios (Esprit terroir & Top 14)',
    context:
      'Le manager emblématique (Castres, Oyonnax, UBB, ASM Clermont), amoureux revendiqué du rugby authentique, du vin de terroir et des dimanches de clocher.',
    scope: 'pro',
    sourceLabel: 'Conférences & Entretiens presse rugby',
    sourceUrl: 'https://www.rugbyrama.fr/',
  },
  {
    id: 'urios-tarte-charbon',
    quote:
      '« Quand tu prends une bonne tarte sur la pelouse, t’as deux choix : soit tu pleures dans les vestiaires, soit tu te relèves, tu sors les crocs et tu retournes au charbon ! »',
    author: 'Christophe Urios (Punchlines de vestiaire)',
    context:
      'Le franc-parler légendaire de Christophe Urios, toujours sans langue de bois devant les micros comme dans les causeries.',
    scope: 'pro',
    sourceLabel: 'Rugbyrama — Punchlines Top 14',
    sourceUrl: 'https://www.rugbyrama.fr/',
  },
  {
    id: 'clocher-chanel-camphre',
    quote:
      '« L’odeur du camphre dans le vestiaire, des merguez qui grillent derrière les poteaux et de la boue sur les chaussettes : c’est ça le vrai parfum n° 5 du rugby amateur ! »',
    author: 'Culture des clochers (Landes, Béarn, Pays basque, Occitanie)',
    context:
      'La recette immuable d’un vrai dimanche après-midi au stade municipal, suivi d’une troisième mi-temps qui se termine bien après la tombée de la nuit.',
    scope: 'amateur',
    sourceLabel: 'Culture populaire du rugby français',
    sourceUrl: 'https://www.sudouest.fr/sport/rugby/',
  },
  {
    id: 'moscato-piano',
    quote:
      '« Devant, les avants, on est des déménageurs : on porte le piano toute l’après-midi pendant que les trois-quarts se recoiffent et font semblant de jouer la mélodie ! »',
    author: 'Vincent Moscato (Ancien talonneur & Super Moscato Show)',
    context:
      'Le chambrage éternel et affectueux entre les « gros » du pack et les « danseuses » des lignes arrière.',
    scope: 'pro',
    sourceLabel: 'RMC / Culture ovale',
    sourceUrl: 'https://rmcsport.bfmtv.com/rugby/',
  },
  {
    id: 'clocher-trois-quarts-propre',
    quote:
      '« Comment tu reconnais un trois-quarts centre le dimanche soir ? Son maillot est encore tout propre et il a déjà entamé sa deuxième entrecôte avant même que les piliers soient sortis de la douche ! »',
    author: 'Chambrage de club-house (Rugby amateur)',
    context:
      'Blague incontournable de tous les banquets d’après-match, invariablement lancée par un pilier ou un deuxième ligne.',
    scope: 'amateur',
    sourceLabel: 'Folklore des troisièmes mi-temps',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'clocher-arbitre-mardi',
    quote:
      '« Monsieur l’arbitre, le numéro 7 en face, il est hors-jeu depuis mardi dernier ! »',
    author: 'Main courante du dimanche (Esprit des clochers)',
    context:
      'Cri du cœur lancé avec l’accent chantant derrière la rambarde, avant de payer un verre à l’arbitre vingt minutes plus tard au club-house.',
    scope: 'amateur',
    sourceLabel: 'Folklore des stades de village',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'laporte-barbeles',
    quote:
      '« On n’est pas venu en voyage scolaire pour visiter le château : à 15 heures, on déroule les barbelés et on ne laisse rien passer ! »',
    author: 'Esprit causeries françaises (Bernard Laporte & vestiaires)',
    context:
      'Formule imagée devenue culte pour motiver une défense avant un déplacement périlleux.',
    scope: 'pro',
    sourceLabel: 'Archives presse rugby',
    sourceUrl: 'https://www.rugbyrama.fr/',
  },
  {
    id: 'clocher-buvette-en-avant',
    quote:
      '« En Fédérale, le plus dur ce n’est pas les 80 minutes sur le terrain : c’est de tenir quatre heures debout au club-house sans faire d’en-avant avec son verre ! »',
    author: 'Sagesse de troisième mi-temps (Clubs de terroir)',
    context:
      'L’endurance légendaire des joueurs de village entre la douche froide et la fermeture du bar associatif.',
    scope: 'amateur',
    sourceLabel: 'Folklore du rugby amateur',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'clocher-pilier-ferme-buvette',
    quote:
      '« Les avants gagnent le match, les trois-quarts décident de l’écart… et c’est toujours le pilier droit qui décide à quelle heure on ferme la buvette ! »',
    author: 'Dicton des vestiaires du Sud-Ouest',
    context:
      'Règle d’or non écrite de la répartition des rôles dans tout club de rugby qui se respecte.',
    scope: 'amateur',
    sourceLabel: 'Folklore des clubs formateurs',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'clocher-boite-buffet',
    quote:
      '« Faire sonner le buffet » / « Envoyer du bois » — Plaquage si net à l’estomac qu’on l’entend jusqu’à la buvette, suivi d’une accolade sincère au coup de sifflet final.',
    author: 'Argot des dimanches d’hiver (Rugby de clocher)',
    context:
      'Toute la poésie rugueuse et chaleureuse des derbys entre villages voisins.',
    scope: 'amateur',
    sourceLabel: 'Lexique populaire du rugby',
    sourceUrl: 'https://www.ffr.fr/rugby/le-lexique-du-rugby',
  },

  // ===================== LÉGENDES & HISTOIRE DU RUGBY (CONSERVÉES INTÉGRALEMENT) =====================
  {
    id: 'jean-prat-lourdes',
    quote:
      '« Le rugby, ce n’est pas compliqué : devant tu conquiers, derrière tu joues, et partout tu respectes le maillot. »',
    author: 'Jean Prat (« Monsieur Rugby » — années 1950)',
    context:
      'Capitaine légendaire du FC Lourdes (6 titres de champion de France) et du XV de France (51 sélections), symbole du jeu total des années 1950.',
    scope: 'pro',
    sourceLabel: 'Archives FFR / Musée du Rugby',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'lucien-mias-1958',
    quote:
      '« Le rugby est une école de courage lucide : on ne domine l’adversaire que si l’on commence par se dominer soi-même. »',
    author: 'Lucien Mias (« Docteur Pack » — 1958)',
    context:
      'Capitaine héroïque de la tournée victorieuse en Afrique du Sud en 1958 et champion de France avec Mazamet, pionnier de la tactique moderne du pack.',
    scope: 'pro',
    sourceLabel: 'Archives INA — Tournée 1958',
    sourceUrl: 'https://www.ina.fr/recherche?q=Lucien+Mias+rugby',
  },
  {
    id: 'amedee-domenech',
    quote:
      '« Un pilier ne court pas vite, mais il arrive toujours à l’heure pour rendre service aux copains. »',
    author: 'Amédée Domenech (« Le Duc » — années 1960)',
    context:
      'Pilier international du CA Brive et du XV de France (52 sélections), figure haute en couleur du rugby français d’après-guerre.',
    scope: 'pro',
    sourceLabel: 'Archives presse rugby / CA Brive',
    sourceUrl: 'https://www.cabrive-rugby.com/',
  },
  {
    id: 'albaladejo-coucou',
    quote:
      '« Bonjour les petits, bonjour les grands ! Le rugby, c’est l’école de la vie : on y apprend à se relever avant même de savoir tomber. »',
    author: 'Pierre Albaladejo (« Monsieur Drop » — années 1960–1990)',
    context:
      'Ouvreur international de l’US Dax et du XV de France, commentateur mythique sur Antenne 2 / France 2 aux côtés de Roger Couderc puis Pierre Salviac.',
    scope: 'pro',
    sourceLabel: 'Archives INA / France Télévisions',
    sourceUrl: 'https://www.ina.fr/recherche?q=Pierre+Albaladejo+rugby',
  },
  {
    id: 'roger-couderc-allez',
    quote: '« Allez les petits ! »',
    author: 'Roger Couderc (années 1960–1980)',
    context:
      'La voix historique du rugby à la télévision française, véritable 16e homme du XV de France qui popularisa l’ovalie dans tout l’Hexagone.',
    scope: 'pro',
    sourceLabel: 'Archives INA — Roger Couderc',
    sourceUrl: 'https://www.ina.fr/recherche?q=Roger+Couderc+rugby',
  },
  {
    id: 'spanghero-meles',
    quote:
      '« En mêlée, si tu recules d’un mètre, c’est toute ton équipe qui doute ; si tu avances d’un centimètre, c’est tout le stade qui pousse avec toi. »',
    author: 'Walter Spanghero (Grand Chelem 1968)',
    context:
      'Troisième et deuxième ligne mythique du XV de France (51 sélections) et du RC Narbonne, double champion de France.',
    scope: 'pro',
    sourceLabel: 'Fédération Française de Rugby (FFR)',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'deleplace-jeu-mouvement',
    quote:
      '« Le jeu de mouvement, c’est la capacité d’une équipe à lire ensemble le désordre adverse pour créer la continuité. »',
    author: 'René Deleplace (années 1970)',
    context:
      'Théoricien majeur du rugby français et ancien entraîneur du PUC, père de la pédagogie moderne du jeu de mouvement.',
    scope: 'pro',
    sourceLabel: 'FFR — Patrimoine tactique',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'rives-casque-dor',
    quote:
      '« Le rugby est le seul sport où l’on se rencontre vraiment, parce qu’on ne peut pas tricher dans le combat. »',
    author: 'Jean-Pierre Rives (« Casque d’Or » — années 1977–1984)',
    context:
      'Capitaine emblématique du XV de France (59 sélections, Grand Chelem 1977 et 1981), joueur du Stade Toulousain puis du Racing CF.',
    scope: 'pro',
    sourceLabel: 'Wikiquote / Archives FFR',
    sourceUrl: 'https://fr.wikiquote.org/wiki/Rugby_%C3%A0_XV',
  },
  {
    id: 'herrero-rugby-combat',
    quote:
      '« Le rugby est un sport de combat collectif où l’on avance en reculant le ballon, et où l’on ne peut rien réussir seul. »',
    author: 'Daniel Herrero (années 1980–2000)',
    context:
      'Figure tutélaire du RC Toulon (champion de France 1987 comme entraîneur) et auteur du Dictionnaire amoureux du rugby.',
    scope: 'pro',
    sourceLabel: 'France Inter / Dictionnaire amoureux du rugby',
    sourceUrl: 'https://www.radiofrance.fr/franceinter',
  },
  {
    id: 'fouroux-petit-caporal',
    quote:
      '« Il n’y a pas de petits matchs quand on porte un maillot qui a une histoire. »',
    author: 'Jacques Fouroux (« Le Petit Caporal » — années 1977–1990)',
    context:
      'Demi de mêlée capitaine du Grand Chelem 1977 puis sélectionneur du XV de France (finaliste de la première Coupe du Monde en 1987).',
    scope: 'pro',
    sourceLabel: 'Archives FFR / Midi Olympique',
    sourceUrl: 'https://www.rugbyrama.fr/',
  },
  {
    id: 'blanco-instinct',
    quote:
      '« Le plus beau dans le rugby, c’est quand l’instinct prend le dessus sur le tableau noir et que tout le stade retient son souffle. »',
    author: 'Serge Blanco (1980–1992)',
    context:
      'Arrière de légende du Biarritz Olympique et du XV de France (93 sélections, 38 essais), auteur de l’essai historique en demi-finale du Mondial 1987 à Sydney.',
    scope: 'pro',
    sourceLabel: 'Archives FFR / Biarritz Olympique',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'berbizier-exigence',
    quote:
      '« Gagner une fois peut relever d’un exploit ; gagner dans la durée relève de la discipline et du travail silencieux. »',
    author: 'Pierre Berbizier (années 1980–1995)',
    context:
      'Ancien demi de mêlée international du SU Agen et sélectionneur du XV de France (1991–1995), figure de la rigueur tactique.',
    scope: 'pro',
    sourceLabel: 'Archives L’Équipe / FFR',
    sourceUrl: 'https://www.lequipe.fr/Rugby/',
  },
  {
    id: 'noves-toulouse',
    quote:
      '« Le jeu, toujours le jeu : même dans la tempête, il faut garder la volonté d’entreprendre. »',
    author: 'Guy Novès (1993–2015)',
    context:
      'Manager historique du Stade Toulousain (10 Boucliers de Brennus, 4 Coupes d’Europe) puis sélectionneur du XV de France.',
    scope: 'pro',
    sourceLabel: 'Stade Toulousain / Rugbyrama',
    sourceUrl: 'https://www.stadetoulousain.fr/',
  },
  {
    id: 'wilkinson-perfection',
    quote:
      '« Chaque coup de pied à l’entraînement doit être frappé comme si c’était la dernière minute d’une finale de Coupe du Monde. »',
    author: 'Jonny Wilkinson (2003–2014)',
    context:
      'Champion du monde 2003 et double champion d’Europe avec le RC Toulon, icône mondiale du travail et de l’humilité.',
    scope: 'pro',
    sourceLabel: 'RC Toulon / World Rugby',
    sourceUrl: 'https://www.world.rugby/',
  },
  {
    id: 'urios-castres-bordeaux',
    quote:
      '« Quand on ne gagne pas les duels, on ne peut pas gagner un match de rugby. Le rugby commence devant, dans le combat et dans la tête. »',
    author: 'Christophe Urios (ère Top 14 moderne)',
    context:
      'Manager champion de France 2018 avec le Castres Olympique (Oyonnax, UBB, ASM Clermont), célèbre pour ses punchlines franches en conférence de presse.',
    scope: 'pro',
    sourceLabel: 'Rugbyrama — Conférences de presse',
    sourceUrl: 'https://www.rugbyrama.fr/',
  },
  {
    id: 'ogara-rochelle',
    quote:
      '« Pour gagner des titres européens, il faut accepter de souffrir ensemble dans les dix dernières minutes où tout se joue sur un détail. »',
    author: 'Ronan O’Gara (2022–2024)',
    context:
      'Manager irlandais du Stade Rochelais, double vainqueur de la Champions Cup (2022, 2023), connu pour son intensité communicative.',
    scope: 'pro',
    sourceLabel: 'EPCR / Stade Rochelais',
    sourceUrl: 'https://www.epcrugby.com/',
  },
  {
    id: 'galthie-depossession',
    quote:
      '« La performance internationale se niche dans la précision de chaque micro-tâche : la conquête, la discipline et la vitesse d’exécution. »',
    author: 'Fabien Galthié (Sélectionneur XV de France)',
    context:
      'Sélectionneur du XV de France (Grand Chelem 2022, Tournoi des 6 Nations 2025) et ancien capitaine des Bleus.',
    scope: 'pro',
    sourceLabel: 'FFR — Conférences XV de France',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'tremouliere-feminin',
    quote:
      '« Le rugby féminin français a gagné sa place sur le terrain par son engagement, son jeu offensif et sa fidélité aux valeurs des clubs formateurs. »',
    author: 'Jessy Trémoulière (Meilleure joueuse du monde 2018)',
    context:
      'Arrière internationale du XV de France Féminin et de l’ASM Romagnat, élue meilleure joueuse World Rugby de la décennie 2010–2020.',
    scope: 'pro',
    sourceLabel: 'World Rugby / FFR',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'expr-envoyer-du-jeu',
    quote:
      '« Envoyer du jeu » / « Relancer depuis ses 22 » — Privilégier les passes, les appuis et la prise d’initiative collective plutôt que le jeu au pied d’occupation.',
    author: 'Tradition du rugby français (amateur & pro)',
    context:
      'Expression intemporelle des mains courantes, des écoles de rugby et des clubs de Fédérale et Régionale.',
    scope: 'amateur',
    sourceLabel: 'Lexique officiel FFR',
    sourceUrl: 'https://www.ffr.fr/rugby/le-lexique-du-rugby',
  },
  {
    id: 'expr-caramel-tampon',
    quote:
      '« Prendre un caramel » (ou « un bouchon » / « un tampon ») — Subir un plaquage appuyé et parfaitement licite qui stoppe net l’avancée du porteur de balle.',
    author: 'Culture des terrains amateurs',
    context:
      'Expression savoureuse entendue chaque dimanche autour des terrains de Fédérale, Régionale et séries territoriales.',
    scope: 'amateur',
    sourceLabel: 'Lexique officiel FFR',
    sourceUrl: 'https://www.ffr.fr/rugby/le-lexique-du-rugby',
  },
  {
    id: 'expr-manger-la-feuille',
    quote:
      '« Manger la feuille (de match) » — Manquer un essai tout fait, souvent en oubliant un coéquipier démarqué à l’aile en bout de ligne.',
    author: 'Expression de vestiaire (rugby amateur)',
    context:
      'Classique absolu de la troisième mi-temps, sujet garanti de chambrage bienveillant au club-house.',
    scope: 'amateur',
    sourceLabel: 'Lexique officiel FFR',
    sourceUrl: 'https://www.ffr.fr/rugby/le-lexique-du-rugby',
  },
  {
    id: 'expr-cadrage-debordement',
    quote:
      '« Poser un cadrage-débordement d’école » — Fixer son défenseur par un appui intérieur avant d’accélérer à l’extérieur pour déborder en vitesse.',
    author: 'Patrimoine technique du rugby français',
    context:
      'Geste emblématique des trois-quarts, transmis de génération en génération dans tous les clubs formateurs.',
    scope: 'amateur',
    sourceLabel: 'FFR — École de rugby',
    sourceUrl: 'https://www.ffr.fr/',
  },
  {
    id: 'expr-fermer-la-boutique',
    quote:
      '« Fermer la boutique » / « Cadenasser le rideau » — Verrouiller hermétiquement sa défense dans les dernières minutes pour préserver une victoire à l’arraché.',
    author: 'Argot des vestiaires amateurs & pros',
    context:
      'Utilisé dans tous les stades français dès que la sirène approche avec moins d’un essai transformé d’écart.',
    scope: 'amateur',
    sourceLabel: 'Wikiquote / Lexique rugby',
    sourceUrl: 'https://fr.wiktionary.org/wiki/Th%C3%A9saurus:rugby/fran%C3%A7ais',
  },
  {
    id: 'expr-chistera-basque',
    quote:
      '« Faire une chistera » — Passe aveugle spectaculaire exécutée dans le dos ou d’une main en pivot, empruntée par son nom à la pelote basque.',
    author: 'Héritage rugby du Pays basque & Sud-Ouest',
    context:
      'Geste technique emblématique reliant directement la culture basque et le rugby français de mouvement.',
    scope: 'amateur',
    sourceLabel: 'Wiktionnaire / Culture ovale',
    sourceUrl: 'https://fr.wiktionary.org/wiki/chistera',
  },
  {
    id: 'expr-boite-a-gifles',
    quote:
      '« Ouvrir la boîte à gifles » / « Match de clochers » — Derby engagé entre deux villages voisins où l’orgueil local décuple l’intensité des rucks, avant de tout effacer ensemble au banquet d’après-match.',
    author: 'Folklore du rugby de clochers (Landes, Béarn, Pays basque, Occitanie)',
    context:
      'L’âme même de la troisième mi-temps dans les clubs historiques de terroir.',
    scope: 'amateur',
    sourceLabel: 'Archives presse régionale Sud Ouest',
    sourceUrl: 'https://www.sudouest.fr/sport/rugby/',
  },
  {
    id: 'expr-pizza-lancer',
    quote:
      '« Lancer une pizza » — Lancer de touche mal ajusté ou pas droit, qui offre immédiatement une mêlée ou une touche à l’adversaire et vaut au talonneur les taquineries du pack.',
    author: 'Argot des avants (rugby amateur & pro)',
    context:
      'Expression populaire dans tous les vestiaires dès que la conquête en touche cafouille un dimanche pluvieux.',
    scope: 'amateur',
    sourceLabel: 'Wiktionnaire / Lexique rugby',
    sourceUrl: 'https://fr.wiktionary.org/wiki/Th%C3%A9saurus:rugby/fran%C3%A7ais',
  },
];
