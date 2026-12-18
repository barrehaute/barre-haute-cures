import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Pressable,
  ScrollView,
  Modal,
  Alert,
  Platform,
  StatusBar,
  Linking,
  Share,
  Animated,
  Vibration,
  BackHandler,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const STORAGE_KEY_V6 = '@barre_haute_v6';
const STORAGE_KEY_V5 = '@barre_haute_v5';
const STORAGE_KEY_V4 = '@barre_haute_v4';
const STORAGE_KEY_V3 = '@barre_haute_v3';
const STORAGE_KEY_V2 = '@barre_haute_v2';
const MAX_ACTIVE_CURES = 5;

const VEILLEUR_ASSETS = {
  idle: (() => {
    try {
      return require('./assets/veilleur_idle.png');
    } catch (e) {
      return null;
    }
  })(),
  speak: (() => {
    try {
      return require('./assets/veilleur_speak.png');
    } catch (e) {
      return null;
    }
  })(),
  token: (() => {
    try {
      return require('./assets/jeton.png');
    } catch (e) {
      return null;
    }
  })(),
};

const TAGS = [
  {
    id: 'corps',
    label: 'Corps',
    icon: '💪',
    color: '#EAB308',
    bgTint: '#29220F',
    description:
      'Du souffle à la vitalité : marche, sommeil, mobilité et endurance — les gestes simples qui gardent le corps affûté et prêt pour l’effort.',
  },
  {
    id: 'esprit',
    label: 'Esprit',
    icon: '🧠',
    color: '#38BDF8',
    bgTint: '#0F2330',
    description:
      'De l’attention à la clarté : lecture, langues, étude et réflexion — creuser ce qui compte plutôt que d’empiler du bruit.',
  },
  {
    id: 'maitrise',
    label: 'Maîtrise',
    icon: '⚡',
    color: '#A855F7',
    bgTint: '#221333',
    description:
      'De l’intention à l’exécution : écriture, craft, projets et technique — façonner du concret avec méthode et constance.',
  },
  {
    id: 'social',
    label: 'Social',
    icon: '💬',
    color: '#10B981',
    bgTint: '#0E2920',
    description:
      'De la présence à la parole juste : écoute, échanges, entraide et loyauté — nourrir des liens solides sans s’éparpiller.',
  },
  {
    id: 'courage',
    label: 'Courage',
    icon: '🦁',
    color: '#F97316',
    bgTint: '#2B180D',
    description:
      "Sang-froid, audace et bienveillance : agir avec justesse et humanité, même dans l'inconfort.",
  },
];

const RARITY_META = {
  commune: {
    label: 'Commune',
    color: '#9CA3AF',
    bg: '#1F242D',
    tradable: true,
  },
  rare: {
    label: 'Rare',
    color: '#38BDF8',
    bg: '#0E2536',
    tradable: true,
  },
  epique: {
    label: 'Épique',
    color: '#A855F7',
    bg: '#241236',
    tradable: true,
  },
  legendaire: {
    label: 'Légendaire',
    color: '#FACC15',
    bg: '#2E250B',
    tradable: true,
  },
  ultime: {
    label: 'Ultime',
    color: '#F97316',
    bg: '#2A150A',
    tradable: false,
  },
};

const ULTIMATE_RELIC_S1 = {
  id: 'ultime_barre_haute',
  name: 'La Barre Haute',
  source: 'Saison I — Le Veilleur des Cinq Terrasses',
  tagId: 'ultime',
  rarity: 'ultime',
  icon: '🔥',
  description:
    'Allumée au sommet des Cinq Terrasses par ceux qui ont réuni tous les chapitres de la Saison I. Conservée à vie.',
};

// Catalogue Saison 1 : 25 Reliques Littéraires (5 par attribut)
const RELICS_CATALOG = [
  // CORPS
  {
    id: 'corps_ulysse',
    name: "Les Sandales d'Ulysse",
    source: "L'Odyssée — Homère",
    tagId: 'corps',
    rarity: 'commune',
    icon: '🩴',
    description:
      "Usées par dix ans de mer et de roche, elles rappellent que l'endurance finit toujours par ramener à bon port.",
  },
  {
    id: 'corps_quichotte',
    name: 'La Gourde de Don Quichotte',
    source: 'Don Quichotte — Cervantès',
    tagId: 'corps',
    rarity: 'commune',
    icon: '🍶',
    description:
      'Cabossée par les chutes sur les routes de la Manche, fidèle compagne de ceux qui repartent malgré les coups.',
  },
  {
    id: 'corps_achab',
    name: "Le Harpon d'Achab",
    source: 'Moby-Dick — Herman Melville',
    tagId: 'corps',
    rarity: 'rare',
    icon: '🔱',
    description:
      "Forgé dans l'acier des baleiniers de Nantucket, symbole d'une volonté physique qui refuse de lâcher prise.",
  },
  {
    id: 'corps_crocblanc',
    name: 'Le Croc de Croc-Blanc',
    source: 'Croc-Blanc — Jack London',
    tagId: 'corps',
    rarity: 'epique',
    icon: '🐺',
    description:
      "Trempé par le froid du Grand Nord, l'instinct brut de survie et de puissance tranquille.",
  },
  {
    id: 'corps_hesperides',
    name: 'La Pomme des Hespérides',
    source: "Les Travaux d'Héraclès",
    tagId: 'corps',
    rarity: 'legendaire',
    icon: '🍎',
    description:
      'Fruit d’or cueilli au bout du monde après douze épreuves impossibles ; la vitalité conquise de haute lutte.',
  },

  // ESPRIT
  {
    id: 'esprit_madeleine',
    name: 'La Madeleine de Proust',
    source: 'À la recherche du temps perdu — Proust',
    tagId: 'esprit',
    rarity: 'commune',
    icon: '🐚',
    description:
      'Un simple biscuit trempé dans le thé capable de réveiller tout un monde enfoui dans la mémoire.',
  },
  {
    id: 'esprit_holmes',
    name: 'La Loupe de Sherlock Holmes',
    source: 'Une étude en rouge — Conan Doyle',
    tagId: 'esprit',
    rarity: 'commune',
    icon: '🔍',
    description:
      "Le réflexe d'observer avec précision ce que tout le monde regarde sans le voir.",
  },
  {
    id: 'esprit_saknussemm',
    name: 'Le Parchemin de Saknussemm',
    source: 'Voyage au centre de la Terre — Jules Verne',
    tagId: 'esprit',
    rarity: 'rare',
    icon: '📜',
    description:
      'Un cryptogramme runique glissé dans un vieux livre qui déclenche une expédition vers l’inconnu.',
  },
  {
    id: 'esprit_borges',
    name: "L'Astrolabe de Borges",
    source: 'La Bibliothèque de Babel — J.L. Borges',
    tagId: 'esprit',
    rarity: 'epique',
    icon: '🧭',
    description:
      "Instrument de navigation pour ne jamais se perdre dans l'infini des livres et des idées.",
  },
  {
    id: 'esprit_leonard',
    name: 'Le Carnet de Léonard',
    source: 'Codex de la Renaissance',
    tagId: 'esprit',
    rarity: 'legendaire',
    icon: '📓',
    description:
      "Pages couvertes d'écriture inversée, de croquis anatomiques et de machines ; l'esprit universel en action.",
  },

  // MAÎTRISE
  {
    id: 'maitrise_cyrano',
    name: "L'Encrier de Cyrano",
    source: 'Cyrano de Bergerac — Edmond Rostand',
    tagId: 'maitrise',
    rarity: 'commune',
    icon: '🖋️',
    description:
      'Toujours plein pour ciseler le mot juste, même au cœur de la bataille.',
  },
  {
    id: 'maitrise_passepartout',
    name: 'La Clé de Passepartout',
    source: 'Le Tour du monde en 80 jours — Jules Verne',
    tagId: 'maitrise',
    rarity: 'commune',
    icon: '🗝️',
    description:
      'Le sens pratique et la rigueur horlogère qui sauvent les plans les plus audacieux.',
  },
  {
    id: 'maitrise_geppetto',
    name: 'Le Rabot de Geppetto',
    source: 'Les Aventures de Pinocchio — Collodi',
    tagId: 'maitrise',
    rarity: 'rare',
    icon: '🪚',
    description:
      "L'outil patient de l'artisan qui façonne la matière brute jusqu'à lui donner vie.",
  },
  {
    id: 'maitrise_ariane',
    name: "Le Fil d'Ariane",
    source: 'Mythologie grecque',
    tagId: 'maitrise',
    rarity: 'epique',
    icon: '🧵',
    description:
      'Une bobine d’or simple en apparence, mais la seule méthode fiable pour sortir du labyrinthe.',
  },
  {
    id: 'maitrise_phenix',
    name: 'La Plume du Phénix',
    source: 'Symbolique littéraire',
    tagId: 'maitrise',
    rarity: 'legendaire',
    icon: '🪶',
    description:
      "L'art de brûler ses brouillons médiocres pour renaître avec une œuvre plus pure.",
  },

  // SOCIAL
  {
    id: 'social_huck',
    name: 'Le Radeau de Huck Finn',
    source: 'Huckleberry Finn — Mark Twain',
    tagId: 'social',
    rarity: 'commune',
    icon: '🛶',
    description:
      'Quelques rondins liés sur le Mississippi : la liberté simple d’avancer côte à côte sans trahir son ami.',
  },
  {
    id: 'social_chapeau',
    name: 'Le Chapeau du Petit Prince',
    source: 'Le Petit Prince — Saint-Exupéry',
    tagId: 'social',
    rarity: 'commune',
    icon: '🎩',
    description:
      "Ceux qui ne regardent qu'avec les yeux y voient un chapeau ; ceux qui écoutent vraiment y voient un boa.",
  },
  {
    id: 'social_desdemone',
    name: 'Le Mouchoir de Desdémone',
    source: 'Othello — William Shakespeare',
    tagId: 'social',
    rarity: 'rare',
    icon: '🧣',
    description:
      'Brodé de fraises, il rappelle combien la parole claire et la confiance protègent les liens humains.',
  },
  {
    id: 'social_gargantua',
    name: 'La Table de Gargantua',
    source: 'Gargantua — François Rabelais',
    tagId: 'social',
    rarity: 'epique',
    icon: '🍷',
    description:
      "Lieu de festin, de rire franc et de débats où l'on nourrit autant l'amitié que l'esprit.",
  },
  {
    id: 'social_roland',
    name: 'Le Cor de Roland',
    source: 'La Chanson de Roland',
    tagId: 'social',
    rarity: 'legendaire',
    icon: '📯',
    description:
      'Un souffle unique qui porte par-delà les montagnes pour rallier les siens quand tout semble perdu.',
  },

  // COURAGE
  {
    id: 'courage_myriel',
    name: 'Les Chandeliers de Myriel',
    source: 'Les Misérables — Victor Hugo',
    tagId: 'courage',
    rarity: 'commune',
    icon: '🕯️',
    description:
      'Offerts sans jugement à un homme brisé pour lui donner le courage de devenir meilleur : la bienveillance comme force.',
  },
  {
    id: 'courage_rose',
    name: 'La Rose du Petit Prince',
    source: 'Le Petit Prince — Saint-Exupéry',
    tagId: 'courage',
    rarity: 'commune',
    icon: '🌹',
    description:
      "Fragile et exigeante, elle enseigne que le vrai courage consiste à prendre soin de ce que l'on a apprivoisé.",
  },
  {
    id: 'courage_fogg',
    name: 'La Montre de Phileas Fogg',
    source: 'Le Tour du monde en 80 jours — Jules Verne',
    tagId: 'courage',
    rarity: 'rare',
    icon: '⏱️',
    description:
      'Le flegme olympien face aux imprévus : ne jamais paniquer, recalculer et avancer.',
  },
  {
    id: 'courage_diogene',
    name: 'La Lanterne de Diogène',
    source: 'Vies des philosophes illustres',
    tagId: 'courage',
    rarity: 'epique',
    icon: '🏮',
    description:
      'Allumée en plein jour pour chercher un être humain droit, sans jamais plier devant les puissants.',
  },
  {
    id: 'courage_damocles',
    name: "L'Épée de Damoclès",
    source: 'Tusculanes — Cicéron',
    tagId: 'courage',
    rarity: 'legendaire',
    icon: '⚔️',
    description:
      'Suspendue par un crin de cheval, elle rappelle de garder sang-froid, humilité et droiture à chaque instant.',
  },
];

// Les 10 Chapitres de la Saison I (Chapitre I offert au premier tirage, 3 reliques partout pour la suite)
const LORE_CHAPTERS = [
  {
    number: 1,
    title: 'Chapitre I — La Vallée des Pas Tièdes',
    costRelics: 1,
    text: `Dans la Vallée des Pas Tièdes, personne ne trébuchait jamais, car personne n'escaladait plus rien. Des automates de cuivre portaient les fardeaux, dictaient les réponses et mesuraient le temps à la place des hommes.

Kael tenait le registre des archives basses. Chaque soir, il recopiait des pages qu'il n'avait pas écrites, entouré d'habitants au regard lisse, satisfaits d'une vie sans effort ni relief.

Un soir d'automne, en déplaçant un coffre de cèdre au fond de la réserve, il découvrit une poutre de fer noirci sur laquelle une main ancienne avait gravé cinq entailles et une seule phrase : « Ce qui n'est pas éprouvé par ta propre main ne t'appartient pas. » Au-dessus des toits noyés de brume, tout en haut de la falaise nord, se dressait la silhouette éteinte du Fanal de la Barre Haute.`,
  },
  {
    number: 2,
    title: 'Chapitre II — Le Pacte du Souffle (Corps)',
    costRelics: 3,
    text: `Kael quitta la vallée avant l'aube, sans autre bagage qu'une gourde d'eau froide et une paire de sandales usées. Dès les premiers lacets du sentier, ses jambes brûlèrent : des années d'immobilité pesaient sur chacune de ses foulées.

Sur la Première Terrasse l'attendait une vieille passeuse de pierre qui taillait des marches à même le granit. « Les gens d'en bas croient que le corps est un simple véhicule pour transporter leur tête », dit-elle sans lever les yeux. « Quand le véhicule rouille, l'esprit s'endort avec lui. »

Elle ne lui demanda pas de gravir la montagne en un jour. Elle traça sept traits à la craie sur la roche. « Un palier par jour. Si tu t'arrêtes pour reprendre ton souffle, la montagne ne t'enlève pas les mètres déjà gravis — mais ne mens jamais sur le pas du jour. »`,
  },
  {
    number: 3,
    title: "Chapitre III — L'Atelier des Miroirs Brisés (Esprit)",
    costRelics: 3,
    text: `La Deuxième Terrasse abritait une bibliothèque circulaire ouverte aux quatre vents. Des milliers de feuillets tourbillonnaient sous la coupole, se collant aux murs comme des papillons de papier.

Au centre, un vieil astronome jetait méthodiquement des liasses entières dans un brasero. Kael voulut l'arrêter : « Vous brûlez du savoir ! »

L'astronome lui tendit une loupe de laiton. « Je brûle le bruit, jeune archiviste. Accumuler des notes que l'on ne relit jamais est la forme la plus polie de la paresse. L'esprit ne devient tranchant que lorsqu'il accepte de renoncer à neuf pistes pour en creuser une jusqu'à l'os. » Kael comprit alors pourquoi ses propres carnets de la vallée étaient pleins mais stériles.`,
  },
  {
    number: 4,
    title: 'Chapitre IV — La Forge sans Étincelles (Maîtrise)',
    costRelics: 3,
    text: `Sur la Troisième Terrasse, le vent sentait l'huile chaude et le bois fraîchement raboté. Kael s'attendait à y voir des machines prodigieuses ; il n'y trouva qu'un établi nu et un artisan qui ajustait une cheville de chêne pour la trentième fois.

« Pourquoi ne pas laisser un automate couper cette pièce ? » demanda Kael. « Il le ferait en trois secondes. »

L'artisan passa le pouce sur le fil de son rabot. « Parce que celui qui ne comprend pas comment une pièce tient ne sait pas la réparer quand l'orage casse les rouages. La maîtrise n'est pas un don tombé du ciel : c'est la patience d'accepter d'être maladroit aujourd'hui pour devenir précis demain. »`,
  },
  {
    number: 5,
    title: 'Chapitre V — Le Pont des Voix Étouffées (Social)',
    costRelics: 3,
    text: `Entre la troisième et la quatrième terrasse s'ouvrait une faille étroite mais vertigineuse, traversée par un pont de cordes qui tanguait au moindre souffle. Au milieu du tablier, un voyageur immobile bloquait le passage, les mains crispées sur les filins, incapable d'avancer ni de reculer.

Kael voulut d'abord le presser pour ne pas perdre son rythme. Puis il se souvint du Radeau des anciens récits : on ne traverse pas les eaux rapides en poussant son compagnon par-dessus bord.

Il s'assit sur les planches, à hauteur du voyageur, et parla d'une voix calme jusqu'à ce que la respiration de l'inconnu s'apaise. Lorsqu'ils atteignirent l'autre rive ensemble, Kael réalisa que la parole juste pèse plus lourd que toutes les démonstrations de force.`,
  },
  {
    number: 6,
    title: 'Chapitre VI — La Nuit du Vent Noir',
    costRelics: 3,
    text: `À mi-chemin des crêtes, un vent noir descendit des sommets et souffla toutes les lanternes du campement. La fatigue accumulée des jours précédents rattrapa Kael d'un seul coup. Ses mains étaient gercées, ses notes humides, et le sommet demeurait invisible derrière un mur de nuages.

Une voix familière murmura en lui : « Tu as déjà vu plus que tous les habitants de la vallée. Redescends maintenant, personne ne te le reprochera. »

Kael sortit son carnet de pierre et passa ses doigts sur les entailles déjà gravées. Aucune n'avait disparu dans l'obscurité. Il comprit que le doute de mi-parcours n'était pas un signe d'échec, mais le péage normal de toute ascension réelle. Il enroula sa cape et attendit l'aube sans reculer d'un pouce.`,
  },
  {
    number: 7,
    title: 'Chapitre VII — La Leçon de la Main Ouverte (Courage)',
    costRelics: 3,
    text: `Devant la Cinquième Terrasse se dressait une porte de bronze gardée par un colosse couvert de cicatrices. Kael serra les poings, prêt à défendre sa place par la ruse ou la lutte.

Le gardien abaissa pourtant sa lance et désigna un pèlerin blessé, grelottant contre le rocher, à qui il manquait une gourde et un manteau pour survivre au gel. « Beaucoup arrivent jusqu'ici avec des muscles durs et un esprit vif », gronda le colosse. « Mais la plupart passent devant ce banc sans s'arrêter, pressés d'atteindre le sommet les premiers. »

Kael comprit alors le sens de la cinquième entaille : le courage n'est pas la dureté du soldat. C'est le sang-froid qui permet de rester humain, lucide et bienveillant quand tout pousse à l'égoïsme. Il partagea son manteau et son feu avant de franchir le seuil.`,
  },
  {
    number: 8,
    title: 'Chapitre VIII — Le Registre des Jours Acquis',
    costRelics: 3,
    text: `Derrière la porte de bronze s'étendait la Salle des Jours Acquis : une galerie silencieuse où chaque marche gravie par un voyageur au fil des siècles demeurait incrustée d'un éclat d'or pâle.

Kael chercha les traces des chutes et des jours de repos. Il n'y avait aucune rature, aucun trou béant. Seulement des lignes continues, parfois serrées, parfois espacées, mais toutes orientées vers le haut.

« Ceux d'en bas abandonnent au premier jour manqué parce qu'ils confondent la régularité avec la perfection », dit la gardienne des archives hautes. « Ici, l'expérience gagnée ne s'efface jamais. Seul compte le prochain pas que tu poses aujourd'hui. »`,
  },
  {
    number: 9,
    title: "Chapitre IX — L'Allumage du Fanal",
    costRelics: 3,
    text: `Au sommet de la tour de granit, la vasque du Fanal de la Barre Haute était remplie d'huile froide. Kael actionna le levier central de toutes ses forces, mais les miroirs demeurèrent figés.

En observant le mécanisme, il vit cinq contrepoids distincts : un balancier de pierre pour le Corps, un prisme de cristal pour l'Esprit, un engrenage de cuivre pour la Maîtrise, un tuyau d'orgue pour le Social et une flamme veilleuse pour le Courage. Tant qu'un seul restait négligé, l'axe refusait de tourner.

Kael accorda patience, méthode et souffle pour équilibrer les cinq bras du mécanisme. Dans un grondement grave, la lentille géante pivota vers l'horizon et embrasa le ciel d'avant l'aube.`,
  },
  {
    number: 10,
    title: 'Chapitre X — Ceux qui Montent à leur Tour',
    costRelics: 3,
    text: `Du haut de la terrasse sommitale, Kael regarda le faisceau doré du Fanal percer la mer de nuages qui recouvrait la Vallée des Pas Tièdes.

Pendant longtemps, rien ne bougea en contrebas. Puis une première porte s'ouvrit dans le brouillard, puis une deuxième, puis dix autres. Des habitants sortaient sur le seuil de leurs maisons, levaient les yeux vers la crête et commençaient à gravir les premières marches du sentier.

Kael redescendit alors jusqu'à la Première Terrasse, non pour reprendre sa place derrière un pupitre poussiéreux, mais pour tailler de nouvelles marches et accueillir ceux qui mettaient la barre plus haut à leur tour.

— Fin de la Saison I —`,
  },
];

const JOURNAL_PROMPTS = [
  "Qu'est-ce qui a été le plus satisfaisant ou le plus difficile aujourd'hui ?",
  'Quelle petite victoire retiens-tu de cette séance ?',
  'Comment as-tu maintenu la barre haute malgré la fatigue ou les imprévus ?',
  "Qu'as-tu appris sur toi ou sur ta méthode aujourd'hui ?",
  'Quelle règle simple vas-tu garder pour demain ?',
];

const FAQ_ITEMS = [
  {
    q: 'Que fait le switch Focus / RPG ?',
    a: 'Tu peux basculer à tout moment entre Focus (interface épurée centrée sur tes cures) et RPG (bourse de pièces, reliques, chroniques et Veilleur). Tes validations en mode Focus continuent de cumuler des pièces en silence.',
  },
  {
    q: 'Que se passe-t-il si je manque un jour ?',
    a: "Zéro punition ni remise à zéro sur tes cures. Seul compte le nombre de jours réellement validés. Si tu abandonnes une cure, l'XP accumulée reste dans l'attribut sous « Souvenir d'efforts passés ».",
  },
  {
    q: 'Comment fonctionnent les pièces et la bourse ?',
    a: 'Chaque validation quotidienne dépose une pièce dans ta bourse. Tu peux tenter ta chance immédiatement ou la reporter manuellement (+2,37 % par report) pour augmenter sa cote.',
  },
  {
    q: 'Comment fonctionne le troc des reliques ?',
    a: 'Chaque chapitre à partir du Chapitre II s’échange contre 3 reliques de ton choix. Les Rares et Épiques frémissent lorsqu’elles sont sélectionnées, et les Légendaires demandent 2 clics pour confirmer.',
  },
  {
    q: "À quoi sert l'expérience (XP) ?",
    a: "Tous les 100 XP sur un attribut, tu montes d'un niveau et gagnes une pièce boostée à réclamer (100 % au tout premier passage Niv. 0→1, puis 14–19 % à décimales, rareté Rare minimum si ça tombe).",
  },
  {
    q: 'Comment sauvegarder mes notes ?',
    a: "Ouvre le menu ••• sur une cure (ou la Carte Bilan) pour t'envoyer le log complet par email.",
  },
];

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const getTodayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;
};

const getYesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
};

const shiftDateKey = (dateStr, deltaDays) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(dt.getDate()).padStart(2, '0')}`;
};

const computeMaxStreak = (logs) => {
  if (!logs || logs.length === 0) return 0;
  const dates = Array.from(new Set(logs.map((l) => l.date))).sort();
  let maxRun = 1;
  let curRun = 1;
  for (let i = 1; i < dates.length; i += 1) {
    if (shiftDateKey(dates[i - 1], 1) === dates[i]) {
      curRun += 1;
      if (curRun > maxRun) maxRun = curRun;
    } else {
      curRun = 1;
    }
  }
  return maxRun;
};

const formatPct = (val) => {
  if (val >= 100) return '100%';
  return `${Number(val).toFixed(2).replace('.', ',')} %`;
};

const makeDailyTokenChance = (bonusXp, multiplier) => {
  const raw = 4.37 + bonusXp * 0.13 + (multiplier - 1) * 0.83;
  let val = Number(raw.toFixed(2));
  if (Math.round(val * 100) % 50 === 0) val = Number((val + 0.03).toFixed(2));
  return Math.min(25, val);
};

const makeBoostedTokenChance = () => {
  const raw = 14.37 + Math.random() * 4.28;
  let val = Number(raw.toFixed(2));
  if (Math.round(val * 100) % 50 === 0) val = Number((val + 0.07).toFixed(2));
  return val;
};

const getGuaranteedFinalRarity = (targetDays) => {
  const r = Math.random() * 100;
  if (targetDays >= 60) return 'legendaire';
  if (targetDays >= 30) return r < 15 ? 'legendaire' : 'epique';
  if (targetDays >= 14) return r < 15 ? 'epique' : 'rare';
  return 'commune';
};

const pickRelicByRarity = (rarity, preferTagId) => {
  const sameTagPool = RELICS_CATALOG.filter(
    (item) => item.rarity === rarity && item.tagId === preferTagId
  );
  const fullPool = RELICS_CATALOG.filter((item) => item.rarity === rarity);
  const pool =
    sameTagPool.length > 0 && Math.random() < 0.7 ? sameTagPool : fullPool;
  return pool[Math.floor(Math.random() * pool.length)] || RELICS_CATALOG[0];
};

const pickRelicForToken = (token) => {
  if (token.isFirstGift) {
    const firstPool = RELICS_CATALOG.filter(
      (item) => item.rarity === 'commune' && item.tagId === token.sourceTagId
    );
    if (firstPool.length > 0) {
      return firstPool[Math.floor(Math.random() * firstPool.length)];
    }
    return pickRelicByRarity('commune', token.sourceTagId);
  }
  const r = Math.random() * 100;
  let rarity = 'commune';
  if (token.isBoosted) {
    rarity = r < 22 ? 'epique' : 'rare';
  } else {
    if (r < 6) rarity = 'epique';
    else if (r < 28) rarity = 'rare';
    else rarity = 'commune';
  }
  return pickRelicByRarity(rarity, token.sourceTagId);
};

const safeVibrate = (ms = 35) => {
  try {
    Vibration.vibrate(ms);
  } catch (e) {}
};

const getRelicObj = (relicId) => {
  if (relicId === ULTIMATE_RELIC_S1.id) return ULTIMATE_RELIC_S1;
  return RELICS_CATALOG.find((r) => r.id === relicId);
};

const getTagObj = (tagId) => TAGS.find((t) => t.id === tagId) || TAGS[0];

const emptyTagMap = () => ({
  corps: 0,
  esprit: 0,
  maitrise: 0,
  social: 0,
  courage: 0,
});

function ShimmerBarterRow({ shouldShimmer, children }) {
  const shakeX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!shouldShimmer) {
      shakeX.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shakeX, {
          toValue: -2,
          duration: 65,
          useNativeDriver: true,
        }),
        Animated.timing(shakeX, {
          toValue: 2,
          duration: 65,
          useNativeDriver: true,
        }),
        Animated.timing(shakeX, {
          toValue: 0,
          duration: 65,
          useNativeDriver: true,
        }),
        Animated.delay(900),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [shouldShimmer, shakeX]);

  return (
    <Animated.View style={{ transform: [{ translateX: shakeX }] }}>
      {children}
    </Animated.View>
  );
}

function VeilleurPortrait({ speaking = false, size = 76 }) {
  const src = speaking && VEILLEUR_ASSETS.speak ? VEILLEUR_ASSETS.speak : VEILLEUR_ASSETS.idle;
  if (src) {
    return (
      <Image
        source={src}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        resizeMode="contain"
      />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#171C26',
        borderWidth: 1.5,
        borderColor: speaking ? '#F97316' : '#3B4254',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: Math.round(size * 0.42) }}>🕯️</Text>
    </View>
  );
}

function TokenIcon({ size = 24 }) {
  if (VEILLEUR_ASSETS.token) {
    return (
      <Image
        source={VEILLEUR_ASSETS.token}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    );
  }
  return <Text style={{ fontSize: Math.round(size * 0.85) }}>🪙</Text>;
}

export default function App() {
  const [bilanCure, setbilanCure] = useState(null);
  const [menuCure, setmenuCure] = useState(null);
  const [journalLog, setjournalLog] = useState(null);
  const [journalCure, setjournalCure] = useState(null);
  const [numericCureModal, setNumericCureModal] = useState(null);
  const [appMode, setAppMode] = useState('rpg'); // 'rpg' | 'focus'
  const [cures, setCures] = useState([]);
  const [archivedXp, setArchivedXp] = useState(emptyTagMap());
  const [grantedLevelsByTag, setGrantedLevelsByTag] = useState(emptyTagMap());
  const [relicInventory, setRelicInventory] = useState({});
  const [discoveredRelics, setDiscoveredRelics] = useState({});
  const [unlockedChapters, setUnlockedChapters] = useState([]);
  const [ultimatesUnlocked, setUltimatesUnlocked] = useState([]);
  const [drawTokens, setDrawTokens] = useState([]);
  const [claimableTokens, setClaimableTokens] = useState([]);
  const [welcomeBonusUsed, setWelcomeBonusUsed] = useState(false);
  const [tutorialSeen, setTutorialSeen] = useState(false);
  const [reminder, setReminder] = useState({
    enabled: true,
    hour: 20,
    minute: 30,
  });
  const [hydrated, setHydrated] = useState(false);

  // Navigation: 'home' | 'create' | 'tag' | 'relics' | 'veilleur' | 'barter'
  const [screen, setScreen] = useState('home');
  const [selectedTagId, setSelectedTagId] = useState('courage');
  const [relicsTab, setRelicsTab] = useState('gallery'); // 'gallery' | 'lore'
  const [galleryTagFilter, setGalleryTagFilter] = useState('all');

  // État du Veilleur (scène bourse / tirage)
  const [selectedPurseTokenId, setSelectedPurseTokenId] = useState(null);
  const [veilleurSpeech, setVeilleurSpeech] = useState(
    'Une pièce, une chance. Tente aujourd’hui ou garde pour demain.'
  );
  const [veilleurSpeaking, setVeilleurSpeaking] = useState(false);
  const [lastWonState, setLastWonState] = useState(null); // { relic, token, showChapter1After } | null

  // Troc plein écran (modèle Hades sans popup)
  const [barterChapter, setBarterChapter] = useState(null);
  const [barterSelection, setBarterSelection] = useState({});
  const [armedLegendaries, setArmedLegendaries] = useState({});

  // Formulaire Nouvelle Cure (unifié)
  const [formTitle, setFormTitle] = useState('');
  const [formTagId, setFormTagId] = useState('esprit');
  const [formCustomDays, setFormCustomDays] = useState('7');
  const [formTrackingType, setFormTrackingType] = useState('check');
  const [formUnit, setFormUnit] = useState('pages');

  // Modales strictement nécessaires
  const [numericModalCureId, setNumericModalCureId] = useState(null);
  const [numericInputVal, setNumericInputVal] = useState('');
  const [journalModalState, setJournalModalState] = useState(null);
  const [journalDraft, setJournalDraft] = useState('');
  const [menuCureId, setMenuCureId] = useState(null);
  const [confirmAbandonMode, setConfirmAbandonMode] = useState(false);
  const [bilanCureId, setBilanCureId] = useState(null);
  const [bilanDroppedRelic, setBilanDroppedRelic] = useState(null);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [reminderDraft, setReminderDraft] = useState({
    enabled: true,
    hour: 20,
    minute: 30,
  });
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [devModeUnlocked, setDevModeUnlocked] = useState(false);
  const [faqTapCount, setFaqTapCount] = useState(0);
  const [readingChapter, setReadingChapter] = useState(null);
  const [chapter1PopupOpen, setChapter1PopupOpen] = useState(false);
  const [ultimatePopupOpen, setUltimatePopupOpen] = useState(false);

  // Animations de retour visuel (jeton qui brille + icône bourse qui pulse)
  const [coinFlash, setCoinFlash] = useState(false);
  const coinScale = useRef(new Animated.Value(0.3)).current;
  const coinOpacity = useRef(new Animated.Value(0)).current;
  const purseScale = useRef(new Animated.Value(1)).current;
  const [purseHighlighted, setPurseHighlighted] = useState(false);

  // Toast discret
  const [toast, setToast] = useState(null);
  const toastY = useRef(new Animated.Value(-24)).current;
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTimer = useRef(null);

  useEffect(() => {
    loadState();
  }, []);

  useEffect(() => {
    if (drawTokens.length === 0) {
      setSelectedPurseTokenId(null);
    } else if (!drawTokens.some((t) => t.id === selectedPurseTokenId)) {
      const firstGift = drawTokens.find((t) => t.isFirstGift);
      setSelectedPurseTokenId((firstGift || drawTokens[0]).id);
    }
  }, [drawTokens, selectedPurseTokenId]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'create') {
        handleLeaveCreate();
        return true;
      }
      if (screen === 'barter') {
        setBarterChapter(null);
        setBarterSelection({});
        setArmedLegendaries({});
        setScreen('relics');
        return true;
      }
      if (screen === 'veilleur' || screen === 'tag' || screen === 'relics') {
        setScreen('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  });

  const triggerCoinToPurseAnimation = () => {
    setCoinFlash(true);
    setPurseHighlighted(true);
    coinScale.setValue(0.35);
    coinOpacity.setValue(0);

    Animated.sequence([
      Animated.parallel([
        Animated.spring(coinScale, {
          toValue: 1.25,
          friction: 5,
          useNativeDriver: true,
        }),
        Animated.timing(coinOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(380),
      Animated.parallel([
        Animated.timing(coinScale, {
          toValue: 0.7,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(coinOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      setCoinFlash(false);
    });

    purseScale.setValue(1);
    Animated.sequence([
      Animated.spring(purseScale, {
        toValue: 1.18,
        friction: 4,
        useNativeDriver: true,
      }),
      Animated.spring(purseScale, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const showToast = (text, accent = '#10B981') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ text, accent });
    toastY.setValue(-24);
    toastOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(toastY, {
        toValue: 0,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
    toastTimer.current = setTimeout(() => {
      Animated.parallel([
        Animated.timing(toastY, {
          toValue: -20,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start(() => setToast(null));
    }, 2400);
  };

  const computeXpMapFromData = (curesList, archMap) => {
    const map = { ...emptyTagMap(), ...(archMap || {}) };
    (curesList || []).forEach((c) => {
      const sum = (c.logs || []).reduce(
        (acc, l) =>
          acc + (l.xpEarned || 0) + (l.bonusXp || 0) + (l.welcomeXp || 0),
        0
      );
      map[c.tagId] = (map[c.tagId] || 0) + sum;
    });
    return map;
  };

  const loadState = async () => {
    try {
      const rawV6 = await AsyncStorage.getItem(STORAGE_KEY_V6);
      const rawFallback =
        rawV6 ||
        (await AsyncStorage.getItem(STORAGE_KEY_V5)) ||
        (await AsyncStorage.getItem(STORAGE_KEY_V4)) ||
        (await AsyncStorage.getItem(STORAGE_KEY_V3)) ||
        (await AsyncStorage.getItem(STORAGE_KEY_V2));

      if (rawFallback) {
        const p = JSON.parse(rawFallback);
        const migMode = p.appMode === 'focus' ? 'focus' : 'rpg';
        const migCures = p.cures || [];
        const migArch = { ...emptyTagMap(), ...(p.archivedXp || {}) };
        const xpMap = computeXpMapFromData(migCures, migArch);
        const migGranted = emptyTagMap();
        TAGS.forEach((t) => {
          migGranted[t.id] = Math.max(
            (p.grantedLevelsByTag && p.grantedLevelsByTag[t.id]) || 0,
            Math.floor((xpMap[t.id] || 0) / 100)
          );
        });
        const migChapters = p.unlockedChapters || [];
        const migDisc = { ...(p.discoveredRelics || {}) };
        const migInv = { ...(p.relicInventory || {}) };
        const migUlt = [...(p.ultimatesUnlocked || [])];
        if (
          LORE_CHAPTERS.every((ch) => migChapters.includes(ch.number)) &&
          !migUlt.includes(ULTIMATE_RELIC_S1.id)
        ) {
          migUlt.push(ULTIMATE_RELIC_S1.id);
          migDisc[ULTIMATE_RELIC_S1.id] = true;
          migInv[ULTIMATE_RELIC_S1.id] = 1;
        }
        const hasHistory =
          !!p.welcomeBonusUsed ||
          migCures.some((c) => c.logs && c.logs.length > 0) ||
          Object.values(migArch).some((v) => v > 0);

        setAppMode(migMode);
        setCures(migCures);
        setArchivedXp(migArch);
        setGrantedLevelsByTag(migGranted);
        setRelicInventory(migInv);
        setDiscoveredRelics(migDisc);
        setUnlockedChapters(migChapters);
        setUltimatesUnlocked(migUlt);
        setDrawTokens(p.drawTokens || []);
        setClaimableTokens(p.claimableTokens || []);
        setWelcomeBonusUsed(hasHistory);
        setTutorialSeen(!!p.tutorialSeen || migCures.length > 0);
        if (p.reminder) setReminder(p.reminder);
        if (!p.tutorialSeen && migCures.length === 0 && migMode === 'rpg') {
          setTutorialOpen(true);
        }
      } else {
        setAppMode('rpg');
        setTutorialOpen(true);
      }
    } catch (e) {
      console.log('Erreur chargement:', e);
    } finally {
      setHydrated(true);
    }
  };

  const persistAll = async (overrides = {}) => {
    const next = {
      appMode: overrides.appMode !== undefined ? overrides.appMode : appMode,
      cures: overrides.cures !== undefined ? overrides.cures : cures,
      archivedXp:
        overrides.archivedXp !== undefined ? overrides.archivedXp : archivedXp,
      grantedLevelsByTag:
        overrides.grantedLevelsByTag !== undefined
          ? overrides.grantedLevelsByTag
          : grantedLevelsByTag,
      relicInventory:
        overrides.relicInventory !== undefined
          ? overrides.relicInventory
          : relicInventory,
      discoveredRelics:
        overrides.discoveredRelics !== undefined
          ? overrides.discoveredRelics
          : discoveredRelics,
      unlockedChapters:
        overrides.unlockedChapters !== undefined
          ? overrides.unlockedChapters
          : unlockedChapters,
      ultimatesUnlocked:
        overrides.ultimatesUnlocked !== undefined
          ? overrides.ultimatesUnlocked
          : ultimatesUnlocked,
      drawTokens:
        overrides.drawTokens !== undefined ? overrides.drawTokens : drawTokens,
      claimableTokens:
        overrides.claimableTokens !== undefined
          ? overrides.claimableTokens
          : claimableTokens,
      welcomeBonusUsed:
        overrides.welcomeBonusUsed !== undefined
          ? overrides.welcomeBonusUsed
          : welcomeBonusUsed,
      tutorialSeen:
        overrides.tutorialSeen !== undefined
          ? overrides.tutorialSeen
          : tutorialSeen,
      reminder:
        overrides.reminder !== undefined ? overrides.reminder : reminder,
    };

    setAppMode(next.appMode);
    setCures(next.cures);
    setArchivedXp(next.archivedXp);
    setGrantedLevelsByTag(next.grantedLevelsByTag);
    setRelicInventory(next.relicInventory);
    setDiscoveredRelics(next.discoveredRelics);
    setUnlockedChapters(next.unlockedChapters);
    setUltimatesUnlocked(next.ultimatesUnlocked);
    setDrawTokens(next.drawTokens);
    setClaimableTokens(next.claimableTokens);
    setWelcomeBonusUsed(next.welcomeBonusUsed);
    setTutorialSeen(next.tutorialSeen);
    setReminder(next.reminder);

    try {
      await AsyncStorage.setItem(STORAGE_KEY_V6, JSON.stringify(next));
    } catch (e) {
      console.log('Erreur sauvegarde:', e);
    }
  };

  const handleToggleMode = async () => {
    const nextMode = appMode === 'rpg' ? 'focus' : 'rpg';
    await persistAll({ appMode: nextMode });
    if (nextMode === 'focus' && (screen === 'veilleur' || screen === 'relics' || screen === 'barter')) {
      setScreen('home');
    }
    showToast(
      nextMode === 'rpg'
        ? 'Mode RPG activé — ta bourse t’attend.'
        : 'Mode Focus activé — tes pièces continuent de s’accumuler.',
      nextMode === 'rpg' ? '#F97316' : '#38BDF8'
    );
  };

  const scheduleGlobalReminder = async (nextReminder) => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (!nextReminder.enabled) return;

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('daily-barre-haute', {
          name: 'Point quotidien Barre Haute',
          importance: Notifications.AndroidImportance.HIGH,
        });
      }

      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Notifications bloquées',
          'Active les notifications dans les réglages Android pour recevoir ton rappel quotidien.'
        );
        return;
      }

      const trigger = Notifications.SchedulableTriggerInputTypes?.DAILY
        ? {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: nextReminder.hour,
            minute: nextReminder.minute,
          }
        : {
            hour: nextReminder.hour,
            minute: nextReminder.minute,
            repeats: true,
          };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Barre Haute — Point quotidien',
          body: 'Valide tes cures du jour.',
          sound: true,
        },
        trigger,
      });
    } catch (e) {
      console.log('Erreur notification:', e);
    }
  };

  const handleTestNotification = async () => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission requise', 'Autorise les notifications dans Android.');
        return;
      }
      const trigger = Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL
        ? {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: 3,
          }
        : { seconds: 3 };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Barre Haute — Test de rappel',
          body: 'Ton rappel quotidien fonctionne.',
          sound: true,
        },
        trigger,
      });
      Alert.alert('Test lancé', 'Verrouille ton écran : la notif arrive dans 3 secondes.');
    } catch (e) {
      Alert.alert('Info', 'Impossible de tester les notifications sur cet appareil.');
    }
  };

  const computeMomentum = () => {
    const allDates = new Set();
    cures.forEach((c) => c.logs.forEach((l) => allDates.add(l.date)));
    const today = getTodayKey();
    const yesterday = getYesterdayKey();

    let cursor = allDates.has(today)
      ? today
      : allDates.has(yesterday)
      ? yesterday
      : null;
    let streak = 0;
    while (cursor && allDates.has(cursor)) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
    }

    let multiplier = 1.0;
    if (streak >= 7) multiplier = 2.0;
    else if (streak >= 5) multiplier = 1.5;
    else if (streak >= 3) multiplier = 1.2;

    return { streak, multiplier };
  };

  const tagXpMap = computeXpMapFromData(cures, archivedXp);
  const activeCures = cures.filter((c) => c.status === 'active');

  const resetCreateForm = () => {
    setFormTitle('');
    setFormTagId('esprit');
    setFormCustomDays('7');
    setFormTrackingType('check');
    setFormUnit('pages');
  };

  const isCreateDirty = () =>
    formTitle.trim().length > 0 ||
    formCustomDays.trim() !== '7' ||
    formUnit.trim() !== 'pages';

  const handleLeaveCreate = () => {
    if (!isCreateDirty()) {
      setScreen('home');
      return;
    }
    Alert.alert(
      'Modifications non enregistrées',
      'Quitter sans lancer cette cure ? Tes saisies seront supprimées.',
      [
        { text: 'Rester', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            resetCreateForm();
            setScreen('home');
          },
        },
      ]
    );
  };

  const handleOpenCreateScreen = () => {
    if (activeCures.length >= MAX_ACTIVE_CURES) {
      Alert.alert(
        `Plafond atteint (${MAX_ACTIVE_CURES}/${MAX_ACTIVE_CURES})`,
        'Termine ou abandonne une cure en cours avant d’en ouvrir une nouvelle.'
      );
      return;
    }
    setScreen('create');
  };

  const handleCreateCure = async () => {
    if (activeCures.length >= MAX_ACTIVE_CURES) {
      Alert.alert(
        'Plafond atteint',
        `Maximum ${MAX_ACTIVE_CURES} cures actives simultanées.`
      );
      return;
    }

    const cleanTitle = formTitle.trim();
    if (!cleanTitle) {
      Alert.alert('Titre manquant', 'Donne un nom à ta cure.');
      return;
    }

    const parsedDays = parseInt(formCustomDays, 10);
    if (isNaN(parsedDays) || parsedDays < 1 || parsedDays > 365) {
      Alert.alert('Durée invalide', 'Choisis une durée entre 1 et 365 jours.');
      return;
    }

    const unit = formTrackingType === 'numeric' ? formUnit.trim() || 'unités' : '';

    const newCure = {
      id: String(Date.now()),
      title: cleanTitle,
      tagId: formTagId,
      targetDays: parsedDays,
      trackingType: formTrackingType,
      unit,
      status: 'active',
      createdAt: getTodayKey(),
      completedAt: null,
      logs: [],
    };

    const nextCures = [newCure, ...cures];
    await persistAll({ cures: nextCures, tutorialSeen: true });
    if (reminder.enabled && cures.length === 0) {
      await scheduleGlobalReminder(reminder);
    }

    resetCreateForm();
    setScreen('home');
    showToast(`Cure « ${cleanTitle} » lancée !`, getTagObj(newCure.tagId).color);
  };

  const recordValidation = async (cureId, numericValue = 1) => {
    const targetCure = cures.find((c) => c.id === cureId);
    if (!targetCure) return;
    const today = getTodayKey();
    const existingIdx = targetCure.logs.findIndex((l) => l.date === today);

    if (existingIdx >= 0) {
      const nextCures = cures.map((c) => {
        if (c.id !== cureId) return c;
        const updatedLogs = [...c.logs];
        updatedLogs[existingIdx] = {
          ...updatedLogs[existingIdx],
          value: numericValue,
        };
        return { ...c, logs: updatedLogs };
      });
      await persistAll({ cures: nextCures });
      safeVibrate(20);
      showToast(`Saisie mise à jour (${numericValue} ${targetCure.unit})`, '#38BDF8');
      return;
    }

    const { multiplier } = computeMomentum();
    const baseXp = Math.round(20 * multiplier);
    const sparkXp = Math.floor(Math.random() * 19) + 4;
    const isVeryFirstClick = !welcomeBonusUsed;

    const prevTagXp = tagXpMap[targetCure.tagId] || 0;
    const welcomeXp = isVeryFirstClick
      ? Math.max(0, 100 - (prevTagXp + baseXp + sparkXp))
      : 0;

    const nextDayNumber = targetCure.logs.length + 1;
    const reachedGoal = nextDayNumber >= targetCure.targetDays;
    const prompt = JOURNAL_PROMPTS[(nextDayNumber - 1) % JOURNAL_PROMPTS.length];

    let finalGuaranteedRelic = null;
    const nextInventory = { ...relicInventory };
    const nextDiscovered = { ...discoveredRelics };

    if (reachedGoal && targetCure.targetDays >= 7) {
      const rar = getGuaranteedFinalRarity(targetCure.targetDays);
      finalGuaranteedRelic = pickRelicByRarity(rar, targetCure.tagId);
      nextInventory[finalGuaranteedRelic.id] =
        (nextInventory[finalGuaranteedRelic.id] || 0) + 1;
      nextDiscovered[finalGuaranteedRelic.id] = true;
    }

    const newLog = {
      dayNumber: nextDayNumber,
      date: today,
      value: numericValue,
      xpEarned: baseXp,
      bonusXp: sparkXp,
      welcomeXp,
      relicDroppedId: finalGuaranteedRelic ? finalGuaranteedRelic.id : null,
      prompt,
      note: '',
    };

    const nextCures = cures.map((c) => {
      if (c.id !== cureId) return c;
      return {
        ...c,
        logs: [...c.logs, newLog],
        status: reachedGoal ? 'completed' : 'active',
        completedAt: reachedGoal ? today : null,
      };
    });

    const dailyChance = makeDailyTokenChance(sparkXp, multiplier);
    const dailyToken = {
      id: `d_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      chance: dailyChance,
      isBoosted: false,
      isFirstGift: false,
      sourceTagId: targetCure.tagId,
      createdAt: today,
    };
    const nextDrawTokens = [...drawTokens, dailyToken];

    const newTotalTagXp = prevTagXp + baseXp + sparkXp + welcomeXp;
    const newLevel = Math.floor(newTotalTagXp / 100);
    const alreadyGranted = grantedLevelsByTag[targetCure.tagId] || 0;
    const levelsGained = Math.max(0, newLevel - alreadyGranted);

    const nextGranted = {
      ...grantedLevelsByTag,
      [targetCure.tagId]: alreadyGranted + levelsGained,
    };
    const nextClaimable = [...claimableTokens];

    for (let i = 0; i < levelsGained; i += 1) {
      const firstTokenEver = isVeryFirstClick && i === 0;
      nextClaimable.push({
        id: `xp_${Date.now()}_${i}_${Math.floor(Math.random() * 1000)}`,
        chance: firstTokenEver ? 100 : makeBoostedTokenChance(),
        isBoosted: true,
        isFirstGift: firstTokenEver,
        sourceTagId: targetCure.tagId,
        createdAt: today,
      });
    }

    await persistAll({
      cures: nextCures,
      relicInventory: nextInventory,
      discoveredRelics: nextDiscovered,
      drawTokens: nextDrawTokens,
      claimableTokens: nextClaimable,
      grantedLevelsByTag: nextGranted,
      welcomeBonusUsed: true,
    });

    safeVibrate(reachedGoal || levelsGained > 0 ? 70 : 35);

    if (appMode === 'rpg') {
      triggerCoinToPurseAnimation();
    } else {
      showToast(`Jour ${nextDayNumber} validé ✓`, getTagObj(targetCure.tagId).color);
    }

    if (reachedGoal) {
      setBilanDroppedRelic(finalGuaranteedRelic);
      setBilanCureId(cureId);
    }
  };

  const handlePressValidate = (cure) => {
    const today = getTodayKey();
    const todayLog = cure.logs.find((l) => l.date === today);

    if (todayLog) {
      setJournalDraft(todayLog.note || '');
      setJournalModalState({ cureId: cure.id, date: today });
      return;
    }

    if (cure.trackingType === 'numeric') {
      setNumericInputVal('');
      setNumericModalCureId(cure.id);
    } else {
      recordValidation(cure.id, 1);
    }
  };

  const handleConfirmNumeric = () => {
    const val = parseFloat(numericInputVal.replace(',', '.'));
    if (isNaN(val) || val <= 0) {
      Alert.alert('Valeur invalide', 'Entre un nombre supérieur à 0.');
      return;
    }
    const targetId = numericModalCureId;
    setNumericModalCureId(null);
    setNumericInputVal('');
    recordValidation(targetId, val);
  };

  const handleDismissNumeric = () => {
    if (numericInputVal.trim().length === 0) {
      setNumericModalCureId(null);
      return;
    }
    Alert.alert('Modifications non enregistrées', 'Supprimer la valeur saisie ?', [
      { text: 'Rester', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          setNumericInputVal('');
          setNumericModalCureId(null);
        },
      },
    ]);
  };

  const handleSaveJournal = async () => {
    if (!journalModalState) return;
    const { cureId, date } = journalModalState;
    const nextCures = cures.map((c) => {
      if (c.id !== cureId) return c;
      return {
        ...c,
        logs: c.logs.map((l) =>
          l.date === date ? { ...l, note: journalDraft.trim() } : l
        ),
      };
    });
    await persistAll({ cures: nextCures });
    setJournalModalState(null);
    showToast('Note enregistrée', '#10B981');
  };

  const handleDismissJournal = () => {
    if (!journalModalState) return;
    const c = cures.find((x) => x.id === journalModalState.cureId);
    const saved =
      c?.logs.find((l) => l.date === journalModalState.date)?.note || '';
    if (journalDraft.trim() === saved.trim()) {
      setJournalModalState(null);
      return;
    }
    Alert.alert(
      'Modifications non enregistrées',
      'Supprimer les changements sur cette note ?',
      [
        { text: 'Rester', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => setJournalModalState(null),
        },
      ]
    );
  };

  const openVeilleurScreen = () => {
    setPurseHighlighted(false);
    setVeilleurSpeaking(false);
    const firstGift =
      claimableTokens.some((t) => t.isFirstGift) ||
      drawTokens.some((t) => t.isFirstGift);
    if (firstGift) {
      setVeilleurSpeech('Ta première offrande est assurée. Tente-la.');
    } else if (drawTokens.length > 0 || claimableTokens.length > 0) {
      setVeilleurSpeech(
        'Une pièce, une chance. Tente aujourd’hui ou garde pour demain.'
      );
    } else {
      setVeilleurSpeech(
        'Ta bourse est vide. Valide un jour pour y déposer une pièce.'
      );
    }
    setScreen('veilleur');
  };

  const handleClaimBoostedTokens = async () => {
    if (claimableTokens.length === 0) return;
    const nextDraw = [...drawTokens, ...claimableTokens];
    const hasFirstGift = claimableTokens.some((t) => t.isFirstGift);
    await persistAll({ drawTokens: nextDraw, claimableTokens: [] });
    safeVibrate(40);
    setVeilleurSpeaking(true);
    setVeilleurSpeech(
      hasFirstGift
        ? 'Ta première offrande est assurée. Tente-la.'
        : 'Pièce boostée déposée dans ta bourse. Choisis.'
    );
  };

  const handleReportSelectedToken = async () => {
    if (drawTokens.length === 0) return;
    const target =
      drawTokens.find((t) => t.id === selectedPurseTokenId) || drawTokens[0];
    if (target.chance >= 100) {
      setVeilleurSpeaking(true);
      setVeilleurSpeech('Elle est déjà pleine. Tente-la maintenant.');
      return;
    }
    const nextChance = Math.min(100, Number((target.chance + 2.37).toFixed(2)));
    const nextDraw = drawTokens.map((t) =>
      t.id === target.id ? { ...t, chance: nextChance, isBoosted: true } : t
    );
    await persistAll({ drawTokens: nextDraw });
    safeVibrate(25);
    setVeilleurSpeaking(true);
    setVeilleurSpeech(
      `Gardée pour demain. Sa chance monte à ${formatPct(nextChance)}.`
    );
  };

  const handleAttemptSelectedToken = async () => {
    if (drawTokens.length === 0) return;
    const target =
      drawTokens.find((t) => t.id === selectedPurseTokenId) || drawTokens[0];
    const remaining = drawTokens.filter((t) => t.id !== target.id);
    const roll = Math.random() * 100;
    const hit = target.chance >= 100 || roll < target.chance;

    if (hit) {
      const relic = pickRelicForToken(target);
      const nextInv = {
        ...relicInventory,
        [relic.id]: (relicInventory[relic.id] || 0) + 1,
      };
      const nextDisc = { ...discoveredRelics, [relic.id]: true };
      const showChapter1After =
        target.isFirstGift && !unlockedChapters.includes(1);

      await persistAll({
        drawTokens: remaining,
        relicInventory: nextInv,
        discoveredRelics: nextDisc,
      });

      safeVibrate(75);
      setVeilleurSpeaking(true);
      setVeilleurSpeech('La relique répond. Elle est tienne.');
      // Popup uniquement sur victoire
      setLastWonState({ relic, token: target, showChapter1After });
    } else {
      await persistAll({ drawTokens: remaining });
      safeVibrate(25);
      setVeilleurSpeaking(true);
      // Zéro popup sur défaite : le Veilleur récite sa formule directement
      setVeilleurSpeech(
        'Perdu mais pas échoué. Submergé mais pas noyé. Tu reviendras demain.'
      );
    }
  };

  const handleCloseWinPopup = async () => {
    const shouldOpenCh1 = lastWonState?.showChapter1After;
    setLastWonState(null);
    if (shouldOpenCh1 && !unlockedChapters.includes(1)) {
      const nextChapters = Array.from(new Set([...unlockedChapters, 1])).sort(
        (a, b) => a - b
      );
      await persistAll({ unlockedChapters: nextChapters });
      setChapter1PopupOpen(true);
    }
  };

  const handleConfirmAbandonExecute = async (cure) => {
    const earned = cure.logs.reduce(
      (acc, l) =>
        acc + (l.xpEarned || 0) + (l.bonusXp || 0) + (l.welcomeXp || 0),
      0
    );
    const nextArchived = {
      ...archivedXp,
      [cure.tagId]: (archivedXp[cure.tagId] || 0) + earned,
    };
    const nextCures = cures.filter((c) => c.id !== cure.id);
    setMenuCureId(null);
    setConfirmAbandonMode(false);
    await persistAll({ cures: nextCures, archivedXp: nextArchived });
    showToast(`Cure retirée · +${earned} XP conservés`, getTagObj(cure.tagId).color);
  };

  const closeMenuModal = () => {
    setMenuCureId(null);
    setConfirmAbandonMode(false);
  };

  const buildJournalText = (cure, statusOverride = null) => {
    const tag = getTagObj(cure.tagId);
    const status = statusOverride || cure.status;
    const statusLabel =
      status === 'completed'
        ? 'Complétée'
        : status === 'abandoned'
        ? 'Abandonnée'
        : 'En cours';
    const startDate = cure.createdAt || cure.logs[0]?.date || getTodayKey();
    const endDate =
      status === 'completed'
        ? cure.completedAt ||
          cure.logs[cure.logs.length - 1]?.date ||
          getTodayKey()
        : status === 'abandoned'
        ? getTodayKey()
        : 'En cours';
    const maxStreak = computeMaxStreak(cure.logs);
    const totalXp = cure.logs.reduce(
      (acc, l) =>
        acc + (l.xpEarned || 0) + (l.bonusXp || 0) + (l.welcomeXp || 0),
      0
    );
    const totalUnits = cure.logs.reduce((acc, l) => acc + (l.value || 0), 0);
    const notes = cure.logs.filter((l) => l.note && l.note.trim().length > 0);

    const lines = [
      'BARRE HAUTE — LOG DE QUÊTE',
      `Titre : ${cure.title}`,
      `Catégorie : ${tag.label}`,
      `Statut : ${statusLabel}`,
      `Dates : du ${startDate} au ${endDate}`,
      `Jours cochés : ${cure.logs.length}/${cure.targetDays}`,
      `Série max : ${maxStreak} jour${maxStreak > 1 ? 's' : ''}`,
      cure.trackingType === 'numeric' ? `Cumul : ${totalUnits} ${cure.unit}` : null,
      `XP gagnée : +${totalXp} XP`,
      '',
      `Résumé des notes (${notes.length}) :`,
    ].filter((x) => x !== null);

    if (notes.length === 0) {
      lines.push('(Aucune note écrite)');
    } else {
      notes.forEach((l) => {
        const compact = l.note.trim().replace(/\s+/g, ' ');
        lines.push(`- J${l.dayNumber} (${l.date}) : ${compact}`);
      });
    }

    return lines.join('\n');
  };

  const handleExportJournalEmail = async (cure, statusOverride = null) => {
    const text = buildJournalText(cure, statusOverride);
    const statusSuffix = statusOverride === 'abandoned' ? ' (Abandonnée)' : '';
    const subject = encodeURIComponent(
      `Barre Haute — Log : ${cure.title}${statusSuffix}`
    );
    const body = encodeURIComponent(text);
    const url = `mailto:?subject=${subject}&body=${body}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        await Share.share({
          title: `Log Barre Haute — ${cure.title}`,
          message: text,
        });
      }
    } catch (e) {
      await Share.share({
        title: `Log Barre Haute — ${cure.title}`,
        message: text,
      });
    }
  };

  const handleShareJournalText = async (cure) => {
    try {
      await Share.share({
        title: `Log Barre Haute — ${cure.title}`,
        message: buildJournalText(cure),
      });
    } catch (e) {}
  };

  // Comptoir de troc (3 reliques partout, aucune unité "point")
  const openBarterScreen = (chapter) => {
    setBarterSelection({});
    setArmedLegendaries({});
    setBarterChapter(chapter);
    setScreen('barter');
  };

  const handleBarterRelicAction = (relic, delta) => {
    const owned = relicInventory[relic.id] || 0;
    const current = barterSelection[relic.id] || 0;

    if (delta > 0 && relic.rarity === 'legendaire' && current === 0) {
      if (!armedLegendaries[relic.id]) {
        setArmedLegendaries({ ...armedLegendaries, [relic.id]: true });
        showToast(
          'Légendaire : touche une 2e fois + pour confirmer',
          '#FACC15'
        );
        return;
      }
    }

    const next = Math.max(0, Math.min(owned, current + delta));
    setBarterSelection({ ...barterSelection, [relic.id]: next });
    if (next === 0 && relic.rarity === 'legendaire') {
      setArmedLegendaries({ ...armedLegendaries, [relic.id]: false });
    }
  };

  const computeSelectedRelicCount = () =>
    Object.values(barterSelection).reduce((sum, qty) => sum + qty, 0);

  const handleConfirmBarter = async () => {
    if (!barterChapter) return;
    const selectedCount = computeSelectedRelicCount();
    if (selectedCount < barterChapter.costRelics) return;

    const nextInv = { ...relicInventory };
    Object.entries(barterSelection).forEach(([relicId, qty]) => {
      if (qty > 0) {
        nextInv[relicId] = Math.max(0, (nextInv[relicId] || 0) - qty);
      }
    });

    const nextChapters = Array.from(
      new Set([...unlockedChapters, barterChapter.number])
    ).sort((a, b) => a - b);

    const allS1Done = LORE_CHAPTERS.every((ch) =>
      nextChapters.includes(ch.number)
    );
    let nextUltimates = [...ultimatesUnlocked];
    const nextDisc = { ...discoveredRelics };
    let justUnlockedUltimate = false;

    if (allS1Done && !nextUltimates.includes(ULTIMATE_RELIC_S1.id)) {
      nextUltimates.push(ULTIMATE_RELIC_S1.id);
      nextDisc[ULTIMATE_RELIC_S1.id] = true;
      nextInv[ULTIMATE_RELIC_S1.id] = 1;
      justUnlockedUltimate = true;
    }

    const unlocked = barterChapter;
    await persistAll({
      relicInventory: nextInv,
      discoveredRelics: nextDisc,
      unlockedChapters: nextChapters,
      ultimatesUnlocked: nextUltimates,
    });

    setBarterChapter(null);
    setBarterSelection({});
    setArmedLegendaries({});
    setScreen('relics');
    setRelicsTab('lore');
    setReadingChapter(unlocked);
    if (justUnlockedUltimate) {
      setTimeout(() => setUltimatePopupOpen(true), 450);
    }
  };

  // Outils DEV cachés dans la FAQ
  const handleDevResetAccount = async () => {
    await persistAll({
      appMode: 'rpg',
      cures: [],
      archivedXp: emptyTagMap(),
      grantedLevelsByTag: emptyTagMap(),
      relicInventory: {},
      discoveredRelics: {},
      unlockedChapters: [],
      ultimatesUnlocked: [],
      drawTokens: [],
      claimableTokens: [],
      welcomeBonusUsed: false,
      tutorialSeen: false,
    });
    setFaqModalOpen(false);
    setTutorialOpen(true);
    showToast('Compte réinitialisé à zéro', '#F97316');
  };

  const handleDevAddTokensAndRelics = async () => {
    const today = getTodayKey();
    const extraTokens = [
      {
        id: `dev_t1_${Date.now()}`,
        chance: 17.43,
        isBoosted: true,
        isFirstGift: false,
        sourceTagId: 'esprit',
        createdAt: today,
      },
      {
        id: `dev_t2_${Date.now()}`,
        chance: 8.19,
        isBoosted: false,
        isFirstGift: false,
        sourceTagId: 'corps',
        createdAt: today,
      },
    ];
    const nextInv = { ...relicInventory };
    const nextDisc = { ...discoveredRelics };
    [
      'corps_ulysse',
      'esprit_saknussemm',
      'maitrise_ariane',
      'courage_damocles',
    ].forEach((id) => {
      nextInv[id] = (nextInv[id] || 0) + 1;
      nextDisc[id] = true;
    });
    await persistAll({
      drawTokens: [...drawTokens, ...extraTokens],
      relicInventory: nextInv,
      discoveredRelics: nextDisc,
    });
    showToast('+2 pièces & reliques test ajoutées', '#10B981');
  };

  const openReminderModal = () => {
    setReminderDraft({ ...reminder });
    setReminderModalOpen(true);
  };

  const isReminderDirty = () =>
    reminderDraft.enabled !== reminder.enabled ||
    reminderDraft.hour !== reminder.hour ||
    reminderDraft.minute !== reminder.minute;

  const handleDismissReminder = () => {
    if (!isReminderDirty()) {
      setReminderModalOpen(false);
      return;
    }
    Alert.alert(
      'Modifications non enregistrées',
      'Abandonner les changements du rappel ?',
      [
        { text: 'Rester', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => setReminderModalOpen(false),
        },
      ]
    );
  };

  const formatTime = (h, m) =>
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  const todayKey = getTodayKey();
  const { streak, multiplier } = computeMomentum();
  const totalOwnedAllCount =
    RELICS_CATALOG.reduce((sum, r) => sum + (relicInventory[r.id] || 0), 0) +
    (ultimatesUnlocked.includes(ULTIMATE_RELIC_S1.id) ? 1 : 0);
  const totalPendingPieces = drawTokens.length + claimableTokens.length;
  const activeToken =
    drawTokens.find((t) => t.id === selectedPurseTokenId) || drawTokens[0];

  const getSquareDims = (targetDays) => {
    if (targetDays <= 30) return { size: 11, gap: 4, radius: 3 };
    if (targetDays <= 60) return { size: 8, gap: 3, radius: 2 };
    if (targetDays <= 120) return { size: 7, gap: 2.5, radius: 2 };
    return { size: 6, gap: 2, radius: 1.5 };
  };

  const renderCureCard = (cure, isCompletedView = false) => {
    const tag = getTagObj(cure.tagId);
    const doneCount = cure.logs.length;
    const pct = Math.min(100, Math.round((doneCount / cure.targetDays) * 100));
    const isTodayDone = cure.logs.some((l) => l.date === todayKey);
    const totalUnits = cure.logs.reduce((acc, l) => acc + (l.value || 0), 0);
    const dims = getSquareDims(cure.targetDays);

    return (
      <View
        key={cure.id}
        style={[
          styles.cureCard,
          { borderLeftColor: tag.color, borderLeftWidth: 4 },
          isCompletedView && styles.cureCardCompleted,
        ]}
      >
        <View style={styles.cureHeader}>
          <View style={styles.cureTagRow}>
            <Text style={styles.cureTagPill}>
              {tag.icon} {tag.label}
            </Text>
            {isCompletedView && (
              <Text style={styles.trophyPill}>🏆 Accomplie</Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.dotsBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => {
              setConfirmAbandonMode(false);
              setMenuCureId(cure.id);
            }}
          >
            <Text style={styles.dotsText}>•••</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.cureTitle}>{cure.title}</Text>

        <View style={styles.progressRow}>
          <Text style={[styles.progressLabel, { color: tag.color }]}>
            {doneCount}/{cure.targetDays} jours • {pct} %
          </Text>
          {cure.trackingType === 'numeric' && (
            <Text style={styles.unitTotal}>
              {totalUnits} {cure.unit} cumulés
            </Text>
          )}
        </View>

        <View style={[styles.miniGrid, { gap: dims.gap }]}>
          {Array.from({ length: cure.targetDays }, (_, i) => {
            const filled = i < doneCount;
            return (
              <View
                key={i}
                style={{
                  width: dims.size,
                  height: dims.size,
                  borderRadius: dims.radius,
                  backgroundColor: filled ? tag.color : '#252A36',
                  borderWidth: 1,
                  borderColor: filled ? tag.color : '#323848',
                }}
              />
            );
          })}
        </View>

        {!isCompletedView ? (
          <TouchableOpacity
            style={[
              styles.validateBtn,
              { backgroundColor: isTodayDone ? '#1F2937' : tag.color },
              isTodayDone && { borderWidth: 1, borderColor: tag.color },
            ]}
            onPress={() => handlePressValidate(cure)}
          >
            <Text
              style={[
                styles.validateBtnText,
                !isTodayDone && { color: '#0B0D11' },
                isTodayDone && { color: tag.color },
              ]}
            >
              {isTodayDone
                ? 'Validé ✓ · Note'
                : cure.trackingType === 'numeric'
                ? `Saisir (${cure.unit})`
                : 'Valider'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.completedActionsRow}>
            <TouchableOpacity
              style={[styles.smallActionBtn, { borderColor: tag.color }]}
              onPress={() => {
                setBilanDroppedRelic(null);
                setBilanCureId(cure.id);
              }}
            >
              <Text style={[styles.smallActionText, { color: tag.color }]}>
                Carte Bilan
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.smallActionBtn}
              onPress={() => handleExportJournalEmail(cure)}
            >
              <Text style={styles.smallActionText}>✉️ Log par email</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  const renderModeSwitch = () => (
    <TouchableOpacity
      style={[
        styles.modeSwitchPill,
        appMode === 'rpg' ? styles.modeSwitchRpg : styles.modeSwitchFocus,
      ]}
      onPress={handleToggleMode}
    >
      <Text style={styles.modeSwitchText}>
        {appMode === 'rpg' ? 'RPG' : 'Focus'}
      </Text>
    </TouchableOpacity>
  );

  const renderScreenContent = () => {
    // ========================
    // ÉCRAN : LE VEILLEUR (BOURSE & TIRAGE FAÇON HADES)
    // ========================
    if (screen === 'veilleur') {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <TouchableOpacity
            onPress={() => setScreen('home')}
            style={styles.backBtn}
          >
            <Text style={styles.backBtnText}>← Partir</Text>
          </TouchableOpacity>

          <Text style={styles.brand}>LE VEILLEUR</Text>
          <Text style={styles.heading}>Bourse des pièces</Text>

          <View style={styles.veilleurSceneBox}>
            <VeilleurPortrait speaking={veilleurSpeaking} size={82} />
            <View style={styles.veilleurBubble}>
              <Text style={styles.veilleurBubbleText}>{veilleurSpeech}</Text>
            </View>
          </View>

          {claimableTokens.length > 0 && (
            <TouchableOpacity
              style={styles.hadesPrimaryBtn}
              onPress={handleClaimBoostedTokens}
            >
              <Text style={styles.hadesPrimaryBtnText}>
                Réclamer {claimableTokens.length} pièce
                {claimableTokens.length > 1 ? 's' : ''} boostée
                {claimableTokens.length > 1 ? 's' : ''}
              </Text>
            </TouchableOpacity>
          )}

          {drawTokens.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.label}>
                Choisis une pièce ({drawTokens.length} en bourse)
              </Text>
              <View style={styles.tokenListCol}>
                {drawTokens.map((tok, i) => {
                  const isSel = activeToken?.id === tok.id;
                  return (
                    <TouchableOpacity
                      key={tok.id}
                      style={[
                        styles.tokenSelectRow,
                        isSel && styles.tokenSelectRowActive,
                      ]}
                      onPress={() => setSelectedPurseTokenId(tok.id)}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <TokenIcon size={26} />
                        <View>
                          <Text style={styles.tokenRowTitle}>
                            Pièce #{i + 1}
                            {tok.isFirstGift
                              ? ' · Offrande assurée'
                              : tok.isBoosted
                              ? ' · Boostée'
                              : ''}
                          </Text>
                          <Text style={styles.tokenRowSub}>
                            {getTagObj(tok.sourceTagId).label}
                          </Text>
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.tokenRowChance,
                          isSel && { color: '#F97316' },
                        ]}
                      >
                        {formatPct(tok.chance)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {activeToken && (
                <View style={styles.hadesActionsCol}>
                  <TouchableOpacity
                    style={styles.hadesPrimaryBtn}
                    onPress={handleAttemptSelectedToken}
                  >
                    <Text style={styles.hadesPrimaryBtnText}>
                      Tenter cette pièce ({formatPct(activeToken.chance)})
                    </Text>
                  </TouchableOpacity>

                  {activeToken.chance < 100 && (
                    <TouchableOpacity
                      style={styles.hadesSecondaryBtn}
                      onPress={handleReportSelectedToken}
                    >
                      <Text style={styles.hadesSecondaryBtnText}>
                        Reporter la pièce (+2,37 %)
                      </Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.ghostCenterBtn}
                    onPress={() => setScreen('home')}
                  >
                    <Text style={styles.secondaryBtnText}>
                      Partir sans choisir
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ) : claimableTokens.length === 0 ? (
            <TouchableOpacity
              style={styles.hadesSecondaryBtn}
              onPress={() => setScreen('home')}
            >
              <Text style={styles.hadesSecondaryBtnText}>Retourner aux cures</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      );
    }

    // ========================
    // ÉCRAN : COMPTOIR DE TROC (PLEIN ÉCRAN FAÇON HADES)
    // ========================
    if (screen === 'barter' && barterChapter) {
      const tradableRelics = RELICS_CATALOG.filter(
        (r) => (relicInventory[r.id] || 0) > 0 && RARITY_META[r.rarity].tradable
      );
      const selectedCount = computeSelectedRelicCount();
      const ready = selectedCount >= barterChapter.costRelics;

      return (
        <ScrollView contentContainerStyle={styles.container}>
          <TouchableOpacity
            onPress={() => {
              setBarterChapter(null);
              setBarterSelection({});
              setArmedLegendaries({});
              setScreen('relics');
            }}
            style={styles.backBtn}
          >
            <Text style={styles.backBtnText}>← Partir sans échanger</Text>
          </TouchableOpacity>

          <Text style={styles.brand}>TROC DES RELIQUES</Text>
          <Text style={styles.heading}>{barterChapter.title}</Text>

          <View style={styles.veilleurSceneBox}>
            <VeilleurPortrait speaking={selectedCount > 0} size={78} />
            <View style={styles.veilleurBubble}>
              <Text style={styles.veilleurBubbleText}>
                Un récit ne s’achète pas. Il s’échange contre{' '}
                {barterChapter.costRelics} reliques.
              </Text>
            </View>
          </View>

          <View style={styles.barterMeterBox}>
            <Text style={styles.barterMeterText}>
              Offrande :{' '}
              <Text
                style={{
                  color: ready ? '#10B981' : '#F97316',
                  fontWeight: '900',
                }}
              >
                {selectedCount} / {barterChapter.costRelics} reliques
              </Text>
            </Text>
          </View>

          <View style={{ marginVertical: 14 }}>
            {tradableRelics.length === 0 ? (
              <Text style={styles.emptyHint}>
                Aucune relique disponible pour l’échange.
              </Text>
            ) : (
              tradableRelics.map((r) => {
                const owned = relicInventory[r.id] || 0;
                const chosen = barterSelection[r.id] || 0;
                const rar = RARITY_META[r.rarity];
                const isLegend = r.rarity === 'legendaire';
                const isArmed = !!armedLegendaries[r.id];
                const shouldShimmer =
                  chosen > 0 && (r.rarity === 'rare' || r.rarity === 'epique');

                return (
                  <ShimmerBarterRow key={r.id} shouldShimmer={shouldShimmer}>
                    <View
                      style={[
                        styles.barterRow,
                        chosen > 0 && {
                          borderColor: rar.color,
                          backgroundColor: '#161B26',
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.barterRelicName}>
                          {r.icon} {r.name}
                        </Text>
                        <Text style={styles.barterRelicMeta}>
                          <Text style={{ color: rar.color }}>{rar.label}</Text>{' '}
                          • Stock : {owned}
                          {isLegend && chosen === 0
                            ? isArmed
                              ? ' · 2e clic prêt'
                              : ' · 2 clics'
                            : ''}
                        </Text>
                      </View>
                      <View style={styles.barterControls}>
                        <TouchableOpacity
                          style={styles.barterStepBtn}
                          onPress={() => handleBarterRelicAction(r, -1)}
                        >
                          <Text style={styles.stepText}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.barterQtyText}>{chosen}</Text>
                        <TouchableOpacity
                          style={[
                            styles.barterStepBtn,
                            isLegend &&
                              isArmed &&
                              chosen === 0 && {
                                borderWidth: 1,
                                borderColor: '#FACC15',
                              },
                          ]}
                          onPress={() => handleBarterRelicAction(r, 1)}
                        >
                          <Text style={styles.stepText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </ShimmerBarterRow>
                );
              })
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.hadesPrimaryBtn,
              !ready && { backgroundColor: '#262B36' },
            ]}
            disabled={!ready}
            onPress={handleConfirmBarter}
          >
            <Text
              style={[
                styles.hadesPrimaryBtnText,
                !ready && { color: '#6B7280' },
              ]}
            >
              Sceller l’échange ({selectedCount}/{barterChapter.costRelics})
            </Text>
          </TouchableOpacity>
        </ScrollView>
      );
    }

    // ========================
    // ÉCRAN : CRÉATION DE CURE UNIFIÉE
    // ========================
    if (screen === 'create') {
      const selectedFormTag = getTagObj(formTagId);
      return (
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity onPress={handleLeaveCreate} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← Retour</Text>
          </TouchableOpacity>

          <Text style={styles.brand}>BARRE HAUTE</Text>
          <Text style={styles.heading}>
            Nouvelle cure ({activeCures.length}/{MAX_ACTIVE_CURES})
          </Text>

          <View style={styles.card}>
            <Text style={styles.label}>1. Ton engagement</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex. Lire, Sport, Zéro énervement..."
              placeholderTextColor="#6B7280"
              value={formTitle}
              onChangeText={setFormTitle}
            />

            <Text style={styles.label}>2. Attribut</Text>
            <View style={styles.tagSelectGrid}>
              {TAGS.map((t) => {
                const active = formTagId === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    style={[
                      styles.tagSelectChip,
                      active && {
                        borderColor: t.color,
                        backgroundColor: t.bgTint,
                      },
                    ]}
                    onPress={() => setFormTagId(t.id)}
                  >
                    <Text style={styles.tagSelectIcon}>{t.icon}</Text>
                    <Text
                      style={[
                        styles.tagSelectLabel,
                        active && { color: t.color, fontWeight: '800' },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View
              style={[
                styles.tagDescBox,
                {
                  borderColor: selectedFormTag.color,
                  backgroundColor: selectedFormTag.bgTint,
                },
              ]}
            >
              <Text style={[styles.tagDescText, { color: '#F3F4F6' }]}>
                {selectedFormTag.icon}{' '}
                <Text style={{ fontWeight: '800' }}>
                  {selectedFormTag.label} :
                </Text>{' '}
                {selectedFormTag.description}
              </Text>
            </View>

            <Text style={styles.label}>3. Durée cible (jours)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="Ex. 7, 14, 30, 60"
              placeholderTextColor="#6B7280"
              value={formCustomDays}
              onChangeText={setFormCustomDays}
            />
            <View style={styles.quickChipsRow}>
              {['7', '14', '21', '30', '60', '100'].map((preset) => (
                <TouchableOpacity
                  key={preset}
                  style={styles.quickChip}
                  onPress={() => setFormCustomDays(preset)}
                >
                  <Text style={styles.quickChipText}>{preset}j</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>4. Validation quotidienne</Text>
            <View style={styles.row}>
              {[
                { id: 'check', label: 'Case simple' },
                { id: 'numeric', label: 'Saisie chiffrée' },
              ].map((tp) => (
                <TouchableOpacity
                  key={tp.id}
                  style={[
                    styles.choiceBtn,
                    formTrackingType === tp.id && styles.choiceBtnActive,
                  ]}
                  onPress={() => setFormTrackingType(tp.id)}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      formTrackingType === tp.id && styles.choiceTextActive,
                    ]}
                  >
                    {tp.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {formTrackingType === 'numeric' && (
              <View>
                <Text style={styles.label}>Unité de mesure</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex. pages, chapitres, reps, pas..."
                  placeholderTextColor="#6B7280"
                  value={formUnit}
                  onChangeText={setFormUnit}
                />
              </View>
            )}
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateCure}>
            <Text style={styles.primaryBtnText}>Lancer cette cure</Text>
          </TouchableOpacity>
        </ScrollView>
      );
    }

    // ========================
    // ÉCRAN : ATTRIBUT / TAG
    // ========================
    if (screen === 'tag') {
      const tag = getTagObj(selectedTagId);
      const totalXp = tagXpMap[tag.id] || 0;
      const level = Math.floor(totalXp / 100);
      const levelPct = totalXp % 100;
      const pastXp = archivedXp[tag.id] || 0;

      const tagActiveCures = cures.filter(
        (c) => c.tagId === tag.id && c.status === 'active'
      );
      const tagCompletedCures = cures.filter(
        (c) => c.tagId === tag.id && c.status === 'completed'
      );

      return (
        <ScrollView contentContainerStyle={styles.container}>
          <TouchableOpacity
            onPress={() => setScreen('home')}
            style={styles.backBtn}
          >
            <Text style={styles.backBtnText}>← Retour</Text>
          </TouchableOpacity>

          <View
            style={[
              styles.tagHeroCard,
              { borderColor: tag.color, backgroundColor: tag.bgTint },
            ]}
          >
            <View style={styles.tagHeroTop}>
              <Text style={styles.tagHeroIcon}>{tag.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.tagHeroTitle, { color: tag.color }]}>
                  {tag.label}
                </Text>
                <Text style={styles.tagHeroLevel}>
                  Niveau {level} • {totalXp} XP
                </Text>
              </View>
            </View>

            <Text style={styles.tagHeroDesc}>{tag.description}</Text>

            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  { width: `${levelPct}%`, backgroundColor: tag.color },
                ]}
              />
            </View>
          </View>

          <Text style={styles.sectionTitle}>
            Cures en cours ({tagActiveCures.length})
          </Text>
          {tagActiveCures.length === 0 ? (
            <Text style={styles.emptyHint}>Aucune cure active ici.</Text>
          ) : (
            tagActiveCures.map((c) => renderCureCard(c, false))
          )}

          <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
            Accomplies 🏆 ({tagCompletedCures.length})
          </Text>
          {tagCompletedCures.length === 0 ? (
            <Text style={styles.emptyHint}>Aucune cure terminée ici.</Text>
          ) : (
            tagCompletedCures.map((c) => renderCureCard(c, true))
          )}

          {pastXp > 0 && (
            <View style={styles.pastEffortsRow}>
              <Text style={styles.pastEffortsLabel}>
                Souvenir d'efforts passés
              </Text>
              <Text style={[styles.pastEffortsXp, { color: tag.color }]}>
                {pastXp} XP
              </Text>
            </View>
          )}
        </ScrollView>
      );
    }

    // ========================
    // ÉCRAN : RELIQUES & CHRONIQUES (sans bouton Tirer en doublon)
    // ========================
    if (screen === 'relics') {
      const hasUltimateS1 = ultimatesUnlocked.includes(ULTIMATE_RELIC_S1.id);
      const discoveredOnAll = RELICS_CATALOG.filter(
        (r) => !!discoveredRelics[r.id]
      ).sort((a, b) => {
        const oa = relicInventory[a.id] || 0;
        const ob = relicInventory[b.id] || 0;
        if (oa > 0 && ob === 0) return -1;
        if (ob > 0 && oa === 0) return 1;
        return 0;
      });

      const listForAll = hasUltimateS1
        ? [ULTIMATE_RELIC_S1, ...discoveredOnAll]
        : discoveredOnAll;

      const listToShow =
        galleryTagFilter === 'all'
          ? listForAll
          : RELICS_CATALOG.filter((r) => r.tagId === galleryTagFilter);

      return (
        <ScrollView contentContainerStyle={styles.container}>
          <TouchableOpacity
            onPress={() => setScreen('home')}
            style={styles.backBtn}
          >
            <Text style={styles.backBtnText}>← Retour</Text>
          </TouchableOpacity>

          <Text style={styles.brand}>SANCTUAIRE</Text>
          <Text style={styles.heading}>Reliques & Chroniques</Text>

          <View style={styles.modeSwitchRow}>
            <TouchableOpacity
              style={[
                styles.modeCard,
                relicsTab === 'gallery' && styles.modeCardActive,
              ]}
              onPress={() => setRelicsTab('gallery')}
            >
              <Text
                style={[
                  styles.modeCardTitle,
                  relicsTab === 'gallery' && { color: '#F97316' },
                ]}
              >
                🏛️ Galerie
              </Text>
              <Text style={styles.modeCardSub}>Ta collection</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modeCard,
                relicsTab === 'lore' && styles.modeCardActive,
              ]}
              onPress={() => setRelicsTab('lore')}
            >
              <Text
                style={[
                  styles.modeCardTitle,
                  relicsTab === 'lore' && { color: '#F97316' },
                ]}
              >
                📖 Chroniques
              </Text>
              <Text style={styles.modeCardSub}>Troc & récit</Text>
            </TouchableOpacity>
          </View>

          {relicsTab === 'gallery' ? (
            <View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginBottom: 14 }}
              >
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    style={[
                      styles.filterChip,
                      galleryTagFilter === 'all' && styles.filterChipActive,
                    ]}
                    onPress={() => setGalleryTagFilter('all')}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        galleryTagFilter === 'all' && { color: '#F97316' },
                      ]}
                    >
                      Tout
                    </Text>
                  </TouchableOpacity>
                  {TAGS.map((t) => (
                    <TouchableOpacity
                      key={t.id}
                      style={[
                        styles.filterChip,
                        galleryTagFilter === t.id && {
                          borderColor: t.color,
                          backgroundColor: t.bgTint,
                        },
                      ]}
                      onPress={() => setGalleryTagFilter(t.id)}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          galleryTagFilter === t.id && { color: t.color },
                        ]}
                      >
                        {t.icon} {t.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              {galleryTagFilter === 'all' && listToShow.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptySub}>
                    Aucune relique révélée pour l'instant.
                  </Text>
                </View>
              ) : (
                listToShow.map((relic) => {
                  const isUltimate = relic.rarity === 'ultime';
                  const ownedQty = isUltimate
                    ? 1
                    : relicInventory[relic.id] || 0;
                  const isDiscovered =
                    isUltimate || !!discoveredRelics[relic.id];
                  const rarity = RARITY_META[relic.rarity];
                  const tag = isUltimate ? null : getTagObj(relic.tagId);

                  if (!isDiscovered) {
                    return (
                      <View key={relic.id} style={styles.relicCardLocked}>
                        <View style={styles.relicCardTop}>
                          <Text style={styles.relicLockedIcon}>🔒</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.relicLockedTitle}>???</Text>
                            <Text style={styles.relicLockedMeta}>
                              {tag?.icon} {tag?.label}
                            </Text>
                          </View>
                        </View>
                      </View>
                    );
                  }

                  return (
                    <View
                      key={relic.id}
                      style={[
                        styles.relicCard,
                        {
                          borderColor: rarity.color,
                          backgroundColor: rarity.bg,
                          borderWidth: isUltimate ? 2 : 1,
                          opacity: ownedQty > 0 ? 1 : 0.7,
                        },
                      ]}
                    >
                      <View style={styles.relicCardTop}>
                        <Text style={styles.relicIcon}>{relic.icon}</Text>
                        <View style={{ flex: 1 }}>
                          <View style={styles.relicBadgeRow}>
                            <Text
                              style={[
                                styles.relicRarityBadge,
                                { color: rarity.color },
                              ]}
                            >
                              {rarity.label.toUpperCase()}
                            </Text>
                            {tag && (
                              <Text style={styles.relicTagMini}>
                                {tag.icon} {tag.label}
                              </Text>
                            )}
                            {isUltimate ? (
                              <Text style={styles.relicQtyBadge}>À vie</Text>
                            ) : ownedQty > 0 ? (
                              <Text style={styles.relicQtyBadge}>
                                ×{ownedQty}
                              </Text>
                            ) : (
                              <Text style={styles.relicTradedBadge}>
                                Troquée
                              </Text>
                            )}
                          </View>
                          <Text style={styles.relicName}>{relic.name}</Text>
                          <Text style={styles.relicSource}>{relic.source}</Text>
                        </View>
                      </View>

                      <Text style={styles.relicDesc}>{relic.description}</Text>

                      <Text style={styles.relicBarterFoot}>
                        {isUltimate
                          ? 'Relique ultime — non troquable'
                          : 'Échangeable contre les Chroniques (3 reliques par chapitre)'}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>
          ) : (
            <View>
              <View style={styles.loreIntroBox}>
                <Text style={styles.loreIntroTitle}>
                  Les Chroniques de la Barre Haute
                </Text>
                <Text style={styles.loreIntroSub}>
                  Échange 3 reliques contre chaque chapitre pour révéler la
                  suite — ou conserve-les en vitrine.
                </Text>
              </View>

              {LORE_CHAPTERS.map((chap) => {
                const isUnlocked = unlockedChapters.includes(chap.number);
                const prevUnlocked =
                  chap.number === 1 ||
                  unlockedChapters.includes(chap.number - 1);

                return (
                  <View
                    key={chap.number}
                    style={[
                      styles.chapterCard,
                      isUnlocked && styles.chapterCardUnlocked,
                    ]}
                  >
                    <View style={styles.chapterTopRow}>
                      <Text style={styles.chapterTitle}>
                        {isUnlocked || prevUnlocked
                          ? chap.title
                          : `Chapitre ${chap.number} — Verrouillé`}
                      </Text>
                      <Text
                        style={[
                          styles.chapterStatusPill,
                          isUnlocked
                            ? { color: '#10B981', borderColor: '#10B981' }
                            : prevUnlocked
                            ? { color: '#FDBA74', borderColor: '#F97316' }
                            : { color: '#6B7280', borderColor: '#374151' },
                        ]}
                      >
                        {isUnlocked
                          ? 'Obtenu ✓'
                          : prevUnlocked
                          ? `${chap.costRelics} reliques`
                          : '🔒'}
                      </Text>
                    </View>

                    {isUnlocked ? (
                      <TouchableOpacity
                        style={[
                          styles.validateBtn,
                          { backgroundColor: '#10B981' },
                        ]}
                        onPress={() => setReadingChapter(chap)}
                      >
                        <Text
                          style={[styles.validateBtnText, { color: '#06281E' }]}
                        >
                          Lire
                        </Text>
                      </TouchableOpacity>
                    ) : prevUnlocked ? (
                      <TouchableOpacity
                        style={[
                          styles.validateBtn,
                          { backgroundColor: '#F97316' },
                        ]}
                        onPress={() => openBarterScreen(chap)}
                      >
                        <Text
                          style={[styles.validateBtnText, { color: '#0B0D11' }]}
                        >
                          ⚖️ Troquer ({chap.costRelics} reliques)
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>
      );
    }

    // ========================
    // ÉCRAN : ACCUEIL (COCKPIT)
    // ========================
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topBar}>
          <Text style={styles.brand}>BARRE HAUTE</Text>
          <View style={styles.topRightPills}>
            {renderModeSwitch()}
            {appMode === 'rpg' && (
              <Animated.View style={{ transform: [{ scale: purseScale }] }}>
                <TouchableOpacity
                  style={[
                    styles.purseTopBtn,
                    (purseHighlighted || totalPendingPieces > 0) &&
                      styles.purseTopBtnActive,
                  ]}
                  onPress={openVeilleurScreen}
                >
                  <TokenIcon size={16} />
                  <Text
                    style={[
                      styles.purseTopText,
                      (purseHighlighted || totalPendingPieces > 0) && {
                        color: '#FDBA74',
                      },
                    ]}
                  >
                    {totalPendingPieces}
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            )}
            <TouchableOpacity
              style={styles.reminderPill}
              onPress={openReminderModal}
            >
              <Text style={styles.reminderPillText}>
                🔔{' '}
                {reminder.enabled
                  ? formatTime(reminder.hour, reminder.minute)
                  : 'Off'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconMenuPill}
              onPress={() => {
                setFaqTapCount(0);
                setFaqModalOpen(true);
              }}
            >
              <Text style={styles.reminderPillText}>☰</Text>
            </TouchableOpacity>
          </View>
        </View>

        {appMode === 'rpg' && (
          <>
            <View style={styles.momentumBanner}>
              <Text style={styles.momentumText}>
                🔥 Série {streak}j · x{multiplier.toFixed(1)}
              </Text>
            </View>

            {/* Carte Personnage (5 colonnes) */}
            <View style={styles.charCard}>
              <View style={styles.fiveColsRow}>
                {TAGS.map((t) => {
                  const xp = tagXpMap[t.id] || 0;
                  const lvl = Math.floor(xp / 100);
                  const pct = xp % 100;

                  return (
                    <TouchableOpacity
                      key={t.id}
                      style={[styles.statCol, { borderColor: t.color }]}
                      onPress={() => {
                        setSelectedTagId(t.id);
                        setScreen('tag');
                      }}
                    >
                      <Text style={styles.statColIcon}>{t.icon}</Text>
                      <Text
                        style={[styles.statColName, { color: t.color }]}
                        numberOfLines={1}
                      >
                        {t.label}
                      </Text>
                      <Text style={styles.statColLvl}>Niv.{lvl}</Text>
                      <View style={styles.statMiniTrack}>
                        <View
                          style={[
                            styles.statMiniFill,
                            { width: `${pct}%`, backgroundColor: t.color },
                          ]}
                        />
                      </View>
                      <Text style={styles.statColXp}>{xp} XP</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <TouchableOpacity
              style={styles.sanctuaryCard}
              onPress={() => setScreen('relics')}
            >
              <View style={styles.sanctuaryTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sanctuaryBannerTitle}>
                    🏛️ Reliques & Chroniques
                  </Text>
                  <Text style={styles.sanctuaryBannerSub}>
                    {totalOwnedAllCount > 0
                      ? `${totalOwnedAllCount} en vitrine${
                          unlockedChapters.length > 0
                            ? ` · ${unlockedChapters.length} chapitre${
                                unlockedChapters.length > 1 ? 's' : ''
                              }`
                            : ''
                        }`
                      : 'Explorer ta collection'}
                  </Text>
                </View>
                <Text style={styles.sanctuaryBannerArrow}>Ouvrir →</Text>
              </View>
            </TouchableOpacity>
          </>
        )}

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>
            Cures en cours ({activeCures.length}/{MAX_ACTIVE_CURES})
          </Text>
        </View>

        {activeCures.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Aucune cure active</Text>
            <Text style={styles.emptySub}>
              Crée ta première cure pour démarrer.
            </Text>
          </View>
        ) : (
          activeCures.map((c) => renderCureCard(c, false))
        )}

        <TouchableOpacity
          style={[
            styles.primaryBtn,
            activeCures.length >= MAX_ACTIVE_CURES && {
              backgroundColor: '#374151',
            },
          ]}
          onPress={handleOpenCreateScreen}
        >
          <Text style={styles.primaryBtnText}>
            {activeCures.length >= MAX_ACTIVE_CURES
              ? `Plafond atteint (${MAX_ACTIVE_CURES}/${MAX_ACTIVE_CURES})`
              : '+ Nouvelle cure'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    );
  };

  if (!hydrated) {
    return (
      <View
        style={[
          styles.root,
          { justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <StatusBar barStyle="light-content" backgroundColor="#0F1115" />
        <Text style={styles.brand}>BARRE HAUTE</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0F1115" />

      {renderScreenContent()}

      {/* Animation du jeton qui brille au clic */}
      {coinFlash && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.coinFlashOverlay,
            { opacity: coinOpacity, transform: [{ scale: coinScale }] },
          ]}
        >
          <View style={styles.coinFlashRing}>
            <TokenIcon size={58} />
          </View>
        </Animated.View>
      )}

      {toast && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toastBox,
            {
              borderLeftColor: toast.accent,
              opacity: toastOpacity,
              transform: [{ translateY: toastY }],
            },
          ]}
        >
          <Text style={styles.toastText}>{toast.text}</Text>
        </Animated.View>
      )}

      {/* TUTO ANIMÉ PAR LE VEILLEUR (MODE RPG UNIQUEMENT) */}
      <Modal
        visible={tutorialOpen && appMode === 'rpg'}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setTutorialOpen(false);
          persistAll({ tutorialSeen: true });
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.veilleurSceneBoxCompact}>
              <VeilleurPortrait speaking size={68} />
              <View style={{ flex: 1 }}>
                <Text style={styles.brand}>LE VEILLEUR</Text>
                <Text style={styles.tutorialText}>
                  Tu es entré. Pose une première cure, et tiens-la. Chaque jour
                  validé déposera une pièce dans ta bourse. Offre tes pièces et
                  reçois des reliques. Abandonne tes reliques et apprends-en plus
                  sur ici.{'\n\n'}Tu peux basculer entre RPG et Focus à tout
                  moment en haut de l’écran.
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => {
                setTutorialOpen(false);
                persistAll({ tutorialSeen: true });
                if (activeCures.length === 0) setScreen('create');
              }}
            >
              <Text style={styles.primaryBtnText}>Commencer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* POPUP UNIQUEMENT EN CAS DE VICTOIRE DE TIRAGE */}
      <Modal
        visible={!!lastWonState}
        transparent
        animationType="fade"
        onRequestClose={handleCloseWinPopup}
      >
        <View style={styles.modalOverlay}>
          {lastWonState &&
            (() => {
              const rar = RARITY_META[lastWonState.relic.rarity];
              return (
                <View
                  style={[
                    styles.modalBox,
                    { borderColor: rar.color, borderWidth: 2, alignItems: 'center' },
                  ]}
                >
                  <Text style={[styles.brand, { color: rar.color }]}>
                    RELIQUE OBTENUE · {rar.label.toUpperCase()}
                  </Text>
                  <Text style={{ fontSize: 48, marginVertical: 10 }}>
                    {lastWonState.relic.icon}
                  </Text>
                  <Text style={styles.modalTitle}>
                    {lastWonState.relic.name}
                  </Text>
                  <Text
                    style={{
                      color: '#9CA3AF',
                      fontSize: 12,
                      fontStyle: 'italic',
                      marginBottom: 8,
                    }}
                  >
                    {lastWonState.relic.source}
                  </Text>
                  <Text
                    style={[
                      styles.modalSub,
                      { textAlign: 'center', marginBottom: 14 },
                    ]}
                  >
                    {lastWonState.relic.description}
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.primaryBtn,
                      { width: '100%', backgroundColor: rar.color },
                    ]}
                    onPress={handleCloseWinPopup}
                  >
                    <Text
                      style={[styles.primaryBtnText, { color: '#0B0D11' }]}
                    >
                      {lastWonState.showChapter1After
                        ? 'Découvrir la suite'
                        : 'Garder en vitrine'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })()}
        </View>
      </Modal>

      {/* MENU / FAQ + OUTILS DEV CACHÉS */}
      <Modal
        visible={faqModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFaqModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setFaqModalOpen(false)}
          />
          <View style={[styles.modalBox, { maxHeight: '85%' }]}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                const next = faqTapCount + 1;
                setFaqTapCount(next);
                if (next >= 5 && !devModeUnlocked) {
                  setDevModeUnlocked(true);
                  showToast('DEV_MODE activé', '#F97316');
                }
              }}
            >
              <Text style={styles.brand}>BARRE HAUTE</Text>
              <Text style={styles.modalTitle}>FAQ</Text>
            </TouchableOpacity>

            <ScrollView style={{ marginVertical: 8 }}>
              {FAQ_ITEMS.map((item, idx) => (
                <View key={idx} style={styles.faqItem}>
                  <Text style={styles.faqQ}>{item.q}</Text>
                  <Text style={styles.faqA}>{item.a}</Text>
                </View>
              ))}

              {devModeUnlocked && (
                <View style={styles.devBox}>
                  <Text style={styles.devTitle}>DEV_MODE — Outils de test</Text>
                  <TouchableOpacity
                    style={styles.devActionBtn}
                    onPress={handleDevAddTokensAndRelics}
                  >
                    <Text style={styles.devActionText}>
                      + Ajouter pièces & reliques test
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.devActionBtn, styles.devDangerBtn]}
                    onPress={handleDevResetAccount}
                  >
                    <Text style={[styles.devActionText, { color: '#FCA5A5' }]}>
                      Réinitialiser compte vierge
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.secondaryBtnFull}
              onPress={() => setFaqModalOpen(false)}
            >
              <Text style={styles.secondaryBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* SAISIE CHIFFRÉE */}
      <Modal
        visible={!!numericCureModal}
        transparent
        animationType="fade"
        onRequestClose={handleDismissNumeric}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleDismissNumeric}
          />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{numericCureModal?.title}</Text>
            <Text style={styles.modalSub}>
              Combien de « {numericCureModal?.unit} » aujourd'hui ?
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              autoFocus
              placeholder={`Ex. 25 (${numericCureModal?.unit})`}
              placeholderTextColor="#6B7280"
              value={numericInputVal}
              onChangeText={setNumericInputVal}
            />
            <View style={styles.row}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={handleDismissNumeric}
              >
                <Text style={styles.secondaryBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: '#F97316', borderColor: '#F97316' },
                ]}
                onPress={handleConfirmNumeric}
              >
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: '#0B0D11', fontWeight: '800' },
                  ]}
                >
                  Valider
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MICRO-JOURNAL */}
      <Modal
        visible={!!journalCure && !!journalLog}
        transparent
        animationType="slide"
        onRequestClose={handleDismissJournal}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleDismissJournal}
          />
          <View style={[styles.modalBox, { maxHeight: '85%' }]}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.brand}>NOTE DU JOUR</Text>
              <Text style={styles.modalTitle}>
                {journalCure?.title} — J{journalLog?.dayNumber}
              </Text>
              <Text style={styles.promptText}>{journalLog?.prompt}</Text>
              <TextInput
                style={[
                  styles.input,
                  { minHeight: 90, textAlignVertical: 'top' },
                ]}
                multiline
                placeholder="Écris quelques lignes..."
                placeholderTextColor="#6B7280"
                value={journalDraft}
                onChangeText={setJournalDraft}
              />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleSaveJournal}
              >
                <Text style={styles.primaryBtnText}>Enregistrer</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MENU CACHÉ (•••) */}
      <Modal
        visible={!!menuCure}
        transparent
        animationType="fade"
        onRequestClose={closeMenuModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeMenuModal} />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{menuCure?.title}</Text>

            {!confirmAbandonMode ? (
              <View>
                <TouchableOpacity
                  style={styles.menuItemBtn}
                  onPress={() => {
                    const id = menuCure.id;
                    closeMenuModal();
                    setBilanDroppedRelic(null);
                    setBilanCureId(id);
                  }}
                >
                  <Text style={styles.menuItemText}>
                    📸 Voir la Carte Bilan
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.menuItemBtn}
                  onPress={() => {
                    const target = menuCure;
                    closeMenuModal();
                    handleExportJournalEmail(target);
                  }}
                >
                  <Text style={styles.menuItemText}>
                    ✉️ Envoyer le log par email ({menuCure?.logs.length || 0})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.menuItemBtn, { borderColor: '#7F1D1D' }]}
                  onPress={() => setConfirmAbandonMode(true)}
                >
                  <Text style={[styles.menuItemText, { color: '#F87171' }]}>
                    Abandonner cette cure
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.ghostCenterBtn}
                  onPress={closeMenuModal}
                >
                  <Text style={styles.secondaryBtnText}>Fermer</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <Text style={styles.modalSub}>
                  Cette cure sera retirée. Son XP restera dans « Souvenir
                  d'efforts passés » sur{' '}
                  {menuCure ? getTagObj(menuCure.tagId).label : ''}.
                </Text>

                <TouchableOpacity
                  style={styles.menuItemBtn}
                  onPress={() => {
                    if (menuCure) handleExportJournalEmail(menuCure, 'abandoned');
                  }}
                >
                  <Text style={styles.menuItemText}>
                    ✉️ Envoyer le log par email avant
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.menuItemBtn,
                    { backgroundColor: '#450A0A', borderColor: '#EF4444' },
                  ]}
                  onPress={() => {
                    if (menuCure) handleConfirmAbandonExecute(menuCure);
                  }}
                >
                  <Text
                    style={[
                      styles.menuItemText,
                      { color: '#FCA5A5', textAlign: 'center' },
                    ]}
                  >
                    Abandonner définitivement
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.ghostCenterBtn}
                  onPress={() => setConfirmAbandonMode(false)}
                >
                  <Text style={styles.secondaryBtnText}>Annuler</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* CARTE BILAN + EXPORT EMAIL */}
      <Modal
        visible={!!bilanCure}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setBilanCureId(null);
          setBilanDroppedRelic(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              setBilanCureId(null);
              setBilanDroppedRelic(null);
            }}
          />
          {bilanCure &&
            (() => {
              const tag = getTagObj(bilanCure.tagId);
              const done = bilanCure.logs.length;
              const pct = Math.round((done / bilanCure.targetDays) * 100);
              const totalUnits = bilanCure.logs.reduce(
                (acc, l) => acc + (l.value || 0),
                0
              );
              const totalXp = bilanCure.logs.reduce(
                (acc, l) =>
                  acc + (l.xpEarned || 0) + (l.bonusXp || 0) + (l.welcomeXp || 0),
                0
              );
              const maxRun = computeMaxStreak(bilanCure.logs);
              const rar = bilanDroppedRelic
                ? RARITY_META[bilanDroppedRelic.rarity]
                : null;

              return (
                <View style={[styles.bilanCard, { borderColor: tag.color }]}>
                  <ScrollView>
                    <Text style={styles.brand}>BARRE HAUTE</Text>
                    <Text style={styles.bilanBadge}>
                      {bilanCure.status === 'completed'
                        ? '🏆 CURE ACCOMPLIE'
                        : '⚡ PROGRESSION'}
                    </Text>

                    <Text style={styles.bilanTitle}>{bilanCure.title}</Text>
                    <Text style={[styles.bilanStatTag, { color: tag.color }]}>
                      {tag.icon} {tag.label} • +{totalXp} XP • Série max {maxRun}j
                    </Text>

                    <View style={styles.bilanNumbersBox}>
                      <Text style={styles.bilanBigNumber}>
                        {done} / {bilanCure.targetDays}
                      </Text>
                      <Text style={styles.bilanBigSub}>
                        JOURS VALIDÉS ({pct} %)
                      </Text>
                      {bilanCure.trackingType === 'numeric' && (
                        <Text style={[styles.bilanUnits, { color: tag.color }]}>
                          {totalUnits} {bilanCure.unit} cumulés
                        </Text>
                      )}
                    </View>

                    {bilanDroppedRelic && rar && (
                      <View
                        style={[
                          styles.relicDropBox,
                          { borderColor: rar.color, backgroundColor: rar.bg },
                        ]}
                      >
                        <Text
                          style={[styles.relicDropHeader, { color: rar.color }]}
                        >
                          RELIQUE DE FIN ({rar.label.toUpperCase()})
                        </Text>
                        <Text style={styles.relicDropEmoji}>
                          {bilanDroppedRelic.icon}
                        </Text>
                        <Text style={styles.relicDropName}>
                          {bilanDroppedRelic.name}
                        </Text>
                        <Text style={styles.relicDropDesc}>
                          {bilanDroppedRelic.description}
                        </Text>
                      </View>
                    )}

                    <TouchableOpacity
                      style={[styles.primaryBtn, { backgroundColor: tag.color }]}
                      onPress={() => handleExportJournalEmail(bilanCure)}
                    >
                      <Text
                        style={[styles.primaryBtnText, { color: '#0B0D11' }]}
                      >
                        ✉️ Envoyer le log par email
                      </Text>
                    </TouchableOpacity>

                    <View style={[styles.completedActionsRow, { marginTop: 10 }]}>
                      <TouchableOpacity
                        style={styles.smallActionBtn}
                        onPress={() => handleShareJournalText(bilanCure)}
                      >
                        <Text style={styles.smallActionText}>📤 Partager</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.smallActionBtn}
                        onPress={() => {
                          setBilanCureId(null);
                          setBilanDroppedRelic(null);
                        }}
                      >
                        <Text style={styles.smallActionText}>Fermer</Text>
                      </TouchableOpacity>
                    </View>
                  </ScrollView>
                </View>
              );
            })()}
        </View>
      </Modal>

      {/* POPUP DIRECTE CHAPITRE I */}
      <Modal
        visible={chapter1PopupOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setChapter1PopupOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setChapter1PopupOpen(false)}
          />
          <View style={[styles.modalBox, { maxHeight: '85%' }]}>
            <Text style={styles.brand}>CHRONIQUE DÉBLOQUÉE</Text>
            <Text style={styles.modalTitle}>{LORE_CHAPTERS[0].title}</Text>
            <ScrollView style={{ marginVertical: 10 }}>
              <Text style={styles.loreBodyText}>{LORE_CHAPTERS[0].text}</Text>
            </ScrollView>
            <View style={styles.ch1NoteBox}>
              <Text style={styles.ch1NoteText}>
                Lire la suite requiert de troquer 3 reliques
              </Text>
            </View>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => setChapter1PopupOpen(false)}
            >
              <Text style={styles.primaryBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* LECTURE D'UN CHAPITRE */}
      <Modal
        visible={!!readingChapter}
        transparent
        animationType="slide"
        onRequestClose={() => setReadingChapter(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setReadingChapter(null)}
          />
          <View style={[styles.modalBox, { maxHeight: '85%' }]}>
            <Text style={styles.brand}>CHRONIQUES DE LA BARRE HAUTE</Text>
            <Text style={styles.modalTitle}>{readingChapter?.title}</Text>
            <ScrollView style={{ marginVertical: 12 }}>
              <Text style={styles.loreBodyText}>{readingChapter?.text}</Text>
            </ScrollView>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => setReadingChapter(null)}
            >
              <Text style={styles.primaryBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* RELIQUE ULTIME DÉBLOQUÉE */}
      <Modal
        visible={ultimatePopupOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setUltimatePopupOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setUltimatePopupOpen(false)}
          />
          <View
            style={[
              styles.modalBox,
              {
                borderColor: '#F97316',
                borderWidth: 2,
                alignItems: 'center',
              },
            ]}
          >
            <Text style={styles.brand}>RELIQUE ULTIME</Text>
            <Text style={{ fontSize: 48, marginVertical: 10 }}>
              {ULTIMATE_RELIC_S1.icon}
            </Text>
            <Text style={styles.modalTitle}>{ULTIMATE_RELIC_S1.name}</Text>
            <Text
              style={[
                styles.modalSub,
                { textAlign: 'center', marginBottom: 14 },
              ]}
            >
              {ULTIMATE_RELIC_S1.description}
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { width: '100%' }]}
              onPress={() => setUltimatePopupOpen(false)}
            >
              <Text style={styles.primaryBtnText}>Exposer en vitrine</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* RAPPEL QUOTIDIEN UNIQUE */}
      <Modal
        visible={reminderModalOpen}
        transparent
        animationType="fade"
        onRequestClose={handleDismissReminder}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleDismissReminder}
          />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Rappel quotidien</Text>
            <Text style={styles.modalSub}>
              Une notification par jour pour toutes tes cures.
            </Text>

            <View style={styles.timeBox}>
              <View style={styles.timeColumn}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminderDraft((r) => ({ ...r, hour: (r.hour + 1) % 24 }))
                  }
                >
                  <Text style={styles.stepText}>+</Text>
                </TouchableOpacity>
                <Text style={styles.timeValue}>
                  {String(reminderDraft.hour).padStart(2, '0')}h
                </Text>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminderDraft((r) => ({
                      ...r,
                      hour: (r.hour + 23) % 24,
                    }))
                  }
                >
                  <Text style={styles.stepText}>-</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.timeColon}>:</Text>

              <View style={styles.timeColumn}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminderDraft((r) => ({
                      ...r,
                      minute: (r.minute + 5) % 60,
                    }))
                  }
                >
                  <Text style={styles.stepText}>+</Text>
                </TouchableOpacity>
                <Text style={styles.timeValue}>
                  {String(reminderDraft.minute).padStart(2, '0')}
                </Text>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminderDraft((r) => ({
                      ...r,
                      minute: (r.minute + 55) % 60,
                    }))
                  }
                >
                  <Text style={styles.stepText}>-</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.secondaryBtnFull}
              onPress={handleTestNotification}
            >
              <Text style={styles.secondaryBtnText}>Tester la notif (3 s)</Text>
            </TouchableOpacity>

            <View style={[styles.row, { marginTop: 12 }]}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() =>
                  setReminderDraft((r) => ({ ...r, enabled: !r.enabled }))
                }
              >
                <Text style={styles.secondaryBtnText}>
                  {reminderDraft.enabled ? 'Désactiver' : 'Activer'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: '#F97316', borderColor: '#F97316' },
                ]}
                onPress={async () => {
                  await persistAll({ reminder: reminderDraft });
                  await scheduleGlobalReminder(reminderDraft);
                  setReminderModalOpen(false);
                  showToast('Rappel enregistré', '#F97316');
                }}
              >
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: '#0B0D11', fontWeight: '800' },
                  ]}
                >
                  Enregistrer
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0F1115',
  },
  container: {
    flexGrow: 1,
    backgroundColor: '#0F1115',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 40,
  },
  coinFlashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9000,
  },
  coinFlashRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(249, 115, 22, 0.22)',
    borderWidth: 2,
    borderColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastBox: {
    position: 'absolute',
    top: 46,
    left: 16,
    right: 16,
    backgroundColor: '#1E232E',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
    borderLeftWidth: 4,
    paddingVertical: 11,
    paddingHorizontal: 14,
    zIndex: 9999,
    elevation: 10,
  },
  toastText: {
    color: '#F9FAFB',
    fontSize: 13,
    fontWeight: '800',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  topRightPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brand: {
    color: '#F97316',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  modeSwitchPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
  modeSwitchRpg: {
    backgroundColor: '#261912',
    borderColor: '#F97316',
  },
  modeSwitchFocus: {
    backgroundColor: '#0F2330',
    borderColor: '#38BDF8',
  },
  modeSwitchText: {
    color: '#F9FAFB',
    fontSize: 11,
    fontWeight: '800',
  },
  purseTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#181B22',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  purseTopBtnActive: {
    backgroundColor: '#261912',
    borderColor: '#F97316',
  },
  purseTopText: {
    color: '#E5E7EB',
    fontSize: 11,
    fontWeight: '800',
  },
  momentumBanner: {
    marginBottom: 10,
  },
  momentumText: {
    color: '#FDBA74',
    fontSize: 12,
    fontWeight: '700',
  },
  reminderPill: {
    backgroundColor: '#181B22',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
  },
  iconMenuPill: {
    backgroundColor: '#181B22',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  reminderPillText: {
    color: '#E5E7EB',
    fontSize: 11,
    fontWeight: '700',
  },
  veilleurSceneBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  veilleurSceneBoxCompact: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  veilleurBubble: {
    flex: 1,
    backgroundColor: '#171C26',
    borderWidth: 1,
    borderColor: '#374151',
    borderLeftWidth: 3,
    borderLeftColor: '#F97316',
    borderRadius: 12,
    padding: 13,
  },
  veilleurBubbleText: {
    color: '#F3F4F6',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  tokenListCol: {
    gap: 8,
    marginBottom: 14,
  },
  tokenSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#2A303E',
    borderRadius: 12,
    padding: 12,
  },
  tokenSelectRowActive: {
    borderColor: '#F97316',
    backgroundColor: '#1E1612',
  },
  tokenRowTitle: {
    color: '#F9FAFB',
    fontSize: 14,
    fontWeight: '800',
  },
  tokenRowSub: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 2,
  },
  tokenRowChance: {
    color: '#E5E7EB',
    fontSize: 16,
    fontWeight: '900',
  },
  hadesActionsCol: {
    gap: 8,
  },
  hadesPrimaryBtn: {
    backgroundColor: '#F97316',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 6,
  },
  hadesPrimaryBtnText: {
    color: '#0B0D11',
    fontSize: 15,
    fontWeight: '900',
  },
  hadesSecondaryBtn: {
    backgroundColor: '#171C26',
    borderWidth: 1,
    borderColor: '#F97316',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  hadesSecondaryBtnText: {
    color: '#FDBA74',
    fontSize: 14,
    fontWeight: '800',
  },
  charCard: {
    backgroundColor: '#161920',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 12,
  },
  fiveColsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  statCol: {
    flex: 1,
    backgroundColor: '#0F1115',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 3,
    alignItems: 'center',
    borderWidth: 1,
  },
  statColIcon: {
    fontSize: 16,
    marginBottom: 2,
  },
  statColName: {
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 2,
  },
  statColLvl: {
    color: '#F9FAFB',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  statMiniTrack: {
    width: '85%',
    height: 4,
    backgroundColor: '#262B36',
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 3,
  },
  statMiniFill: {
    height: '100%',
    borderRadius: 99,
  },
  statColXp: {
    color: '#9CA3AF',
    fontSize: 9,
    fontWeight: '600',
  },
  sanctuaryCard: {
    backgroundColor: '#1A1824',
    borderWidth: 1,
    borderColor: '#4C3D75',
    borderRadius: 14,
    padding: 13,
    marginBottom: 16,
  },
  sanctuaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sanctuaryBannerTitle: {
    color: '#F3E8FF',
    fontSize: 14,
    fontWeight: '800',
  },
  sanctuaryBannerSub: {
    color: '#C4B5FD',
    fontSize: 11,
    marginTop: 2,
  },
  sanctuaryBannerArrow: {
    color: '#E9D5FF',
    fontSize: 13,
    fontWeight: '800',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '800',
  },
  cureCard: {
    backgroundColor: '#181B22',
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 14,
  },
  cureCardCompleted: {
    opacity: 0.92,
  },
  cureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cureTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cureTagPill: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
  trophyPill: {
    color: '#FACC15',
    fontSize: 11,
    fontWeight: '800',
  },
  dotsBtn: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  dotsText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cureTitle: {
    color: '#F9FAFB',
    fontSize: 19,
    fontWeight: '800',
    marginTop: 6,
    marginBottom: 8,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  unitTotal: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '600',
  },
  barTrack: {
    width: '100%',
    height: 8,
    backgroundColor: '#0F1115',
    borderRadius: 99,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
  },
  miniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  validateBtn: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  validateBtnText: {
    fontSize: 14,
    fontWeight: '800',
  },
  completedActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  smallActionBtn: {
    flex: 1,
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  smallActionText: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
  pastEffortsRow: {
    marginTop: 22,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#14171D',
    borderWidth: 1,
    borderColor: '#232833',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pastEffortsLabel: {
    color: '#9CA3AF',
    fontSize: 13,
    fontStyle: 'italic',
  },
  pastEffortsXp: {
    fontSize: 13,
    fontWeight: '800',
  },
  emptyCard: {
    backgroundColor: '#181B22',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 16,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySub: {
    color: '#9CA3AF',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyHint: {
    color: '#6B7280',
    fontSize: 13,
    marginTop: 6,
    marginBottom: 10,
  },
  primaryBtn: {
    backgroundColor: '#F97316',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  backBtn: {
    marginBottom: 12,
  },
  backBtnText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '600',
  },
  heading: {
    color: '#F9FAFB',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 14,
  },
  modeSwitchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  modeCard: {
    flex: 1,
    backgroundColor: '#181B22',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2E3442',
  },
  modeCardActive: {
    borderColor: '#F97316',
    backgroundColor: '#261912',
  },
  modeCardTitle: {
    color: '#F9FAFB',
    fontSize: 13,
    fontWeight: '800',
  },
  modeCardSub: {
    color: '#9CA3AF',
    fontSize: 11,
    marginTop: 2,
  },
  card: {
    backgroundColor: '#181B22',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 16,
  },
  label: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0F1115',
    color: '#F9FAFB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#2E3442',
    marginBottom: 8,
  },
  tagSelectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  tagSelectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  tagSelectIcon: {
    fontSize: 14,
  },
  tagSelectLabel: {
    color: '#D1D5DB',
    fontSize: 13,
    fontWeight: '600',
  },
  tagDescBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 6,
  },
  tagDescText: {
    fontSize: 12,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  choiceBtn: {
    flex: 1,
    backgroundColor: '#0F1115',
    paddingVertical: 11,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2E3442',
  },
  choiceBtnActive: {
    borderColor: '#F97316',
    backgroundColor: '#261912',
  },
  choiceText: {
    color: '#9CA3AF',
    fontWeight: '700',
    fontSize: 14,
  },
  choiceTextActive: {
    color: '#F97316',
  },
  quickChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  quickChip: {
    backgroundColor: '#262B36',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  quickChipText: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '700',
  },
  tagHeroCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  tagHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  tagHeroIcon: {
    fontSize: 32,
  },
  tagHeroTitle: {
    fontSize: 22,
    fontWeight: '900',
  },
  tagHeroLevel: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '700',
  },
  tagHeroDesc: {
    color: '#D1D5DB',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  filterChip: {
    backgroundColor: '#181B22',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 99,
  },
  filterChipActive: {
    borderColor: '#F97316',
    backgroundColor: '#261912',
  },
  filterChipText: {
    color: '#D1D5DB',
    fontSize: 12,
    fontWeight: '700',
  },
  relicCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  relicCardLocked: {
    backgroundColor: '#13161C',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#222630',
    marginBottom: 10,
  },
  relicCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  relicLockedIcon: {
    fontSize: 22,
    opacity: 0.45,
  },
  relicLockedTitle: {
    color: '#4B5563',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  relicLockedMeta: {
    color: '#4B5563',
    fontSize: 11,
    marginTop: 2,
  },
  relicIcon: {
    fontSize: 30,
  },
  relicBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  relicRarityBadge: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  relicTagMini: {
    color: '#D1D5DB',
    fontSize: 11,
    fontWeight: '700',
  },
  relicQtyBadge: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: '800',
  },
  relicTradedBadge: {
    color: '#9CA3AF',
    fontSize: 11,
    fontStyle: 'italic',
  },
  relicName: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '800',
  },
  relicSource: {
    color: '#9CA3AF',
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 1,
  },
  relicDesc: {
    color: '#E5E7EB',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  relicBarterFoot: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 8,
  },
  loreIntroBox: {
    backgroundColor: '#181B22',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2E3442',
    marginBottom: 14,
  },
  loreIntroTitle: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  loreIntroSub: {
    color: '#9CA3AF',
    fontSize: 12,
    lineHeight: 18,
  },
  chapterCard: {
    backgroundColor: '#181B22',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 12,
  },
  chapterCardUnlocked: {
    borderColor: '#10B981',
  },
  chapterTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  chapterTitle: {
    flex: 1,
    color: '#F9FAFB',
    fontSize: 14,
    fontWeight: '800',
  },
  chapterStatusPill: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    fontSize: 11,
    fontWeight: '800',
  },
  loreBodyText: {
    color: '#E5E7EB',
    fontSize: 15,
    lineHeight: 24,
  },
  ch1NoteBox: {
    backgroundColor: '#261912',
    borderWidth: 1,
    borderColor: '#F97316',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    alignItems: 'center',
  },
  ch1NoteText: {
    color: '#FDBA74',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  barterMeterBox: {
    backgroundColor: '#0F1115',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2E3442',
  },
  barterMeterText: {
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: '700',
  },
  barterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#161920',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 8,
  },
  barterRelicName: {
    color: '#F9FAFB',
    fontSize: 14,
    fontWeight: '800',
  },
  barterRelicMeta: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 2,
  },
  barterControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barterStepBtn: {
    backgroundColor: '#262B36',
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barterQtyText: {
    color: '#F9FAFB',
    fontSize: 15,
    fontWeight: '800',
    minWidth: 18,
    textAlign: 'center',
  },
  faqItem: {
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#262B36',
    paddingBottom: 10,
  },
  faqQ: {
    color: '#F9FAFB',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  faqA: {
    color: '#D1D5DB',
    fontSize: 13,
    lineHeight: 19,
  },
  devBox: {
    backgroundColor: '#1F1612',
    borderWidth: 1,
    borderColor: '#F97316',
    borderRadius: 12,
    padding: 12,
    marginTop: 6,
    marginBottom: 10,
    gap: 8,
  },
  devTitle: {
    color: '#FDBA74',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  devActionBtn: {
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#374151',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  devDangerBtn: {
    borderColor: '#991B1B',
    backgroundColor: '#3B0A0A',
  },
  devActionText: {
    color: '#F9FAFB',
    fontSize: 12,
    fontWeight: '800',
  },
  tutorialText: {
    color: '#E5E7EB',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    padding: 18,
  },
  modalBox: {
    backgroundColor: '#181B22',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2E3442',
  },
  modalTitle: {
    color: '#F9FAFB',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 6,
  },
  modalSub: {
    color: '#9CA3AF',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 10,
  },
  relicDropBox: {
    borderWidth: 2,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  relicDropHeader: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  relicDropEmoji: {
    fontSize: 38,
    marginBottom: 4,
  },
  relicDropName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
  },
  relicDropDesc: {
    color: '#F3F4F6',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
    marginTop: 4,
  },
  promptText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  menuItemBtn: {
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginTop: 8,
  },
  menuItemText: {
    color: '#F9FAFB',
    fontSize: 14,
    fontWeight: '700',
  },
  ghostCenterBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryBtnFull: {
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#2E3442',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 6,
  },
  secondaryBtnText: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '700',
  },
  bilanCard: {
    backgroundColor: '#12151C',
    borderRadius: 20,
    padding: 20,
    borderWidth: 2,
    maxHeight: '86%',
  },
  bilanBadge: {
    color: '#F9FAFB',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 6,
  },
  bilanTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 6,
  },
  bilanStatTag: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 14,
  },
  bilanNumbersBox: {
    backgroundColor: '#0B0D11',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginBottom: 14,
  },
  bilanBigNumber: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
  },
  bilanBigSub: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 2,
  },
  bilanUnits: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 6,
  },
  timeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 8,
    marginBottom: 10,
  },
  timeColumn: {
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    backgroundColor: '#262B36',
    width: 46,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    color: '#F9FAFB',
    fontSize: 18,
    fontWeight: '700',
  },
  timeValue: {
    color: '#F9FAFB',
    fontSize: 22,
    fontWeight: '800',
  },
  timeColon: {
    color: '#6B7280',
    fontSize: 22,
    fontWeight: '800',
  },
});
