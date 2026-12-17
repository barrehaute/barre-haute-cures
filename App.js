import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  Platform,
  StatusBar,
  Linking,
  Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const STORAGE_KEY_V3 = '@barre_haute_v3';
const STORAGE_KEY_V2 = '@barre_haute_v2';
const MAX_ACTIVE_CURES = 5;

const TAGS = [
  {
    id: 'corps',
    label: 'Corps',
    icon: '💪',
    color: '#EAB308',
    bgTint: '#29220F',
    description: 'Force, endurance, sommeil et vitalité physique au quotidien.',
  },
  {
    id: 'esprit',
    label: 'Esprit',
    icon: '🧠',
    color: '#38BDF8',
    bgTint: '#0F2330',
    description: 'Langues, lecture, mémoire et clarté intellectuelle.',
  },
  {
    id: 'maitrise',
    label: 'Maîtrise',
    icon: '⚡',
    color: '#A855F7',
    bgTint: '#221333',
    description: 'Projets, code, écriture et compétences concrètes.',
  },
  {
    id: 'social',
    label: 'Social',
    icon: '💬',
    color: '#10B981',
    bgTint: '#0E2920',
    description: 'Écoute, prise de parole, relations et présence aux autres.',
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
    barterValue: 1,
  },
  rare: {
    label: 'Rare',
    color: '#38BDF8',
    bg: '#0E2536',
    barterValue: 2,
  },
  epique: {
    label: 'Épique',
    color: '#A855F7',
    bg: '#241236',
    barterValue: 4,
  },
  legendaire: {
    label: 'Légendaire',
    color: '#FACC15',
    bg: '#2E250B',
    barterValue: 0, // Protégée : non consommable au troc
  },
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
    icon: 'shell',
    emojiIcon: '🐚',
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

// Les 10 Chapitres de Lore déblocables par le Troc de Reliques
const LORE_CHAPTERS = [
  {
    number: 1,
    title: 'Chapitre I — La Vallée des Pas Tièdes',
    costPoints: 1,
    text: `Dans la Vallée des Pas Tièdes, personne ne trébuchait jamais, car personne n'escaladait plus rien. Des automates de cuivre portaient les fardeaux, dictaient les réponses et mesuraient le temps à la place des hommes.

Kael tenait le registre des archives basses. Chaque soir, il recopiait des pages qu'il n'avait pas écrites, entouré d'habitants au regard lisse, satisfaits d'une vie sans effort ni relief.

Un soir d'automne, en déplaçant un coffre de cèdre au fond de la réserve, il découvrit une poutre de fer noirci sur laquelle une main ancienne avait gravé cinq entailles et une seule phrase : « Ce qui n'est pas éprouvé par ta propre main ne t'appartient pas. » Au-dessus des toits noyés de brume, tout en haut de la falaise nord, se dressait la silhouette éteinte du Fanal de la Barre Haute.`,
  },
  {
    number: 2,
    title: 'Chapitre II — Le Pacte du Souffle (Corps)',
    costPoints: 1,
    text: `Kael quitta la vallée avant l'aube, sans autre bagage qu'une gourde d'eau froide et une paire de sandales usées. Dès les premiers lacets du sentier, ses jambes brûlèrent : des années d'immobilité pesaient sur chacune de ses foulées.

Sur la Première Terrasse l'attendait une vieille passeuse de pierre qui taillait des marches à même le granit. « Les gens d'en bas croient que le corps est un simple véhicule pour transporter leur tête », dit-elle sans lever les yeux. « Quand le véhicule rouille, l'esprit s'endort avec lui. »

Elle ne lui demanda pas de gravir la montagne en un jour. Elle traça sept traits à la craie sur la roche. « Un palier par jour. Si tu t'arrêtes pour reprendre ton souffle, la montagne ne t'enlève pas les mètres déjà gravis — mais ne mens jamais sur le pas du jour. »`,
  },
  {
    number: 3,
    title: "Chapitre III — L'Atelier des Miroirs Brisés (Esprit)",
    costPoints: 2,
    text: `La Deuxième Terrasse abritait une bibliothèque circulaire ouverte aux quatre vents. Des milliers de feuillets tourbillonnaient sous la coupole, se collant aux murs comme des papillons de papier.

Au centre, un vieil astronome jetait méthodiquement des liasses entières dans un brasero. Kael voulut l'arrêter : « Vous brûlez du savoir ! »

L'astronome lui tendit une loupe de laiton. « Je brûle le bruit, jeune archiviste. Accumuler des notes que l'on ne relit jamais est la forme la plus polie de la paresse. L'esprit ne devient tranchant que lorsqu'il accepte de renoncer à neuf pistes pour en creuser une jusqu'à l'os. » Kael comprit alors pourquoi ses propres carnets de la vallée étaient pleins mais stériles.`,
  },
  {
    number: 4,
    title: 'Chapitre IV — La Forge sans Étincelles (Maîtrise)',
    costPoints: 2,
    text: `Sur la Troisième Terrasse, le vent sentait l'huile chaude et le bois fraîchement raboté. Kael s'attendait à y voir des machines prodigieuses ; il n'y trouva qu'un établi nu et un artisan qui ajustait une cheville de chêne pour la trentième fois.

« Pourquoi ne pas laisser un automate couper cette pièce ? » demanda Kael. « Il le ferait en trois secondes. »

L'artisan passa le pouce sur le fil de son rabot. « Parce que celui qui ne comprend pas comment une pièce tient ne sait pas la réparer quand l'orage casse les rouages. La maîtrise n'est pas un don tombé du ciel : c'est la patience d'accepter d'être maladroit aujourd'hui pour devenir précis demain. »`,
  },
  {
    number: 5,
    title: 'Chapitre V — Le Pont des Voix Étouffées (Social)',
    costPoints: 3,
    text: `Entre la troisième et la quatrième terrasse s'ouvrait une faille étroite mais vertigineuse, traversée par un pont de cordes qui tanguait au moindre souffle. Au milieu du tablier, un voyageur immobile bloquait le passage, les mains crispées sur les filins, incapable d'avancer ni de reculer.

Kael voulut d'abord le presser pour ne pas perdre son rythme. Puis il se souvint du Radeau des anciens récits : on ne traverse pas les eaux rapides en poussant son compagnon par-dessus bord.

Il s'assit sur les planches, à hauteur du voyageur, et parla d'une voix calme jusqu'à ce que la respiration de l'inconnu s'apaise. Lorsqu'ils atteignirent l'autre rive ensemble, Kael réalisa que la parole juste pèse plus lourd que toutes les démonstrations de force.`,
  },
  {
    number: 6,
    title: 'Chapitre VI — La Nuit du Vent Noir',
    costPoints: 3,
    text: `À mi-chemin des crêtes, un vent noir descendit des sommets et souffla toutes les lanternes du campement. La fatigue accumulée des jours précédents rattrapa Kael d'un seul coup. Ses mains étaient gercées, ses notes humides, et le sommet demeurait invisible derrière un mur de nuages.

Une voix familière murmura en lui : « Tu as déjà vu plus que tous les habitants de la vallée. Redescends maintenant, personne ne te le reprochera. »

Kael sortit son carnet de pierre et passa ses doigts sur les entailles déjà gravées. Aucune n'avait disparu dans l'obscurité. Il comprit que le doute de mi-parcours n'était pas un signe d'échec, mais le péage normal de toute ascension réelle. Il enroula sa cape et attendit l'aube sans reculer d'un pouce.`,
  },
  {
    number: 7,
    title: 'Chapitre VII — La Leçon de la Main Ouverte (Courage)',
    costPoints: 4,
    text: `Devant la Cinquième Terrasse se dressait une porte de bronze gardée par un colosse couvert de cicatrices. Kael serra les poings, prêt à défendre sa place par la ruse ou la lutte.

Le gardien abaissa pourtant sa lance et désigna un pèlerin blessé, grelottant contre le rocher, à qui il manquait une gourde et un manteau pour survivre au gel. « Beaucoup arrivent jusqu'ici avec des muscles durs et un esprit vif », gronda le colosse. « Mais la plupart passent devant ce banc sans s'arrêter, pressés d'atteindre le sommet les premiers. »

Kael comprit alors le sens de la cinquième entaille : le courage n'est pas la dureté du soldat. C'est le sang-froid qui permet de rester humain, lucide et bienveillant quand tout pousse à l'égoïsme. Il partagea son manteau et son feu avant de franchir le seuil.`,
  },
  {
    number: 8,
    title: 'Chapitre VIII — Le Registre des Jours Acquis',
    costPoints: 4,
    text: `Derrière la porte de bronze s'étendait la Salle des Jours Acquis : une galerie silencieuse où chaque marche gravie par un voyageur au fil des siècles demeurait incrustée d'un éclat d'or pâle.

Kael chercha les traces des chutes et des jours de repos. Il n'y avait aucune rature, aucun trou béant. Seulement des lignes continues, parfois serrées, parfois espacées, mais toutes orientées vers le haut.

« Ceux d'en bas abandonnent au premier jour manqué parce qu'ils confondent la régularité avec la perfection », dit la gardienne des archives hautes. « Ici, l'expérience gagnée ne s'efface jamais. Seul compte le prochain pas que tu poses aujourd'hui. »`,
  },
  {
    number: 9,
    title: "Chapitre IX — L'Allumage du Fanal",
    costPoints: 5,
    text: `Au sommet de la tour de granit, la vasque du Fanal de la Barre Haute était remplie d'huile froide. Kael actionna le levier central de toutes ses forces, mais les miroirs demeurèrent figés.

En observant le mécanisme, il vit cinq contrepoids distincts : un balancier de pierre pour le Corps, un prisme de cristal pour l'Esprit, un engrenage de cuivre pour la Maîtrise, un tuyau d'orgue pour le Social et une flamme veilleuse pour le Courage. Tant qu'un seul restait négligé, l'axe refusait de tourner.

Kael accorda patience, méthode et souffle pour équilibrer les cinq bras du mécanisme. Dans un grondement grave, la lentille géante pivota vers l'horizon et embrasa le ciel d'avant l'aube.`,
  },
  {
    number: 10,
    title: 'Chapitre X — Ceux qui Montent à leur Tour',
    costPoints: 6,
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
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getYesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const shiftDateKey = (dateStr, deltaDays) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
};

// Courbe de probabilité progressive visible AVANT le clic
const getCureDropInfo = (cure) => {
  const nextCount = cure.logs.length + 1;
  const isFinalDay = nextCount >= cure.targetDays;

  if (isFinalDay && cure.targetDays >= 7) {
    let guaranteedLabel = 'Commune';
    if (cure.targetDays >= 60) guaranteedLabel = 'Légendaire';
    else if (cure.targetDays >= 30) guaranteedLabel = 'Épique / Légendaire';
    else if (cure.targetDays >= 14) guaranteedLabel = 'Rare / Épique';

    return {
      chance: 100,
      isGuaranteedFinal: true,
      label: `🏆 Relique ${guaranteedLabel} 100 % garantie !`,
    };
  }

  const dryStreak = cure.daysSinceLastDrop || 0;
  const table = [0, 5, 12, 22, 35, 50, 70];
  const chance = dryStreak >= table.length ? 70 : table[dryStreak];

  return {
    chance,
    isGuaranteedFinal: false,
    label:
      chance === 0
        ? '🎲 Chance de relique : 0 % (Mise en route)'
        : `🎲 Chance de relique : ${chance} %`,
  };
};

const pickRelicForCure = (cure, isGuaranteedFinal) => {
  let rarity = 'commune';
  const r = Math.random() * 100;

  if (isGuaranteedFinal) {
    if (cure.targetDays >= 60) {
      rarity = 'legendaire';
    } else if (cure.targetDays >= 30) {
      rarity = r < 15 ? 'legendaire' : 'epique';
    } else if (cure.targetDays >= 14) {
      rarity = r < 15 ? 'epique' : 'rare';
    } else {
      rarity = 'commune';
    }
  } else {
    // Drop quotidien (jamais de Légendaire par hasard)
    if (r < 5) rarity = 'epique';
    else if (r < 25) rarity = 'rare';
    else rarity = 'commune';
  }

  // 70 % de chance de tirer une relique de l'attribut de la cure, 30 % tous attributs
  const sameTagPool = RELICS_CATALOG.filter(
    (item) => item.rarity === rarity && item.tagId === cure.tagId
  );
  const fullPool = RELICS_CATALOG.filter((item) => item.rarity === rarity);
  const pool =
    sameTagPool.length > 0 && Math.random() < 0.7 ? sameTagPool : fullPool;

  const chosen = pool[Math.floor(Math.random() * pool.length)] || RELICS_CATALOG[0];
  return chosen;
};

export default function App() {
  const [cures, setCures] = useState([]);
  const [archivedXp, setArchivedXp] = useState({
    corps: 0,
    esprit: 0,
    maitrise: 0,
    social: 0,
    courage: 0,
  });
  const [relicInventory, setRelicInventory] = useState({}); // { relicId: count }
  const [discoveredRelics, setDiscoveredRelics] = useState({}); // { relicId: true }
  const [unlockedChapters, setUnlockedChapters] = useState([]); // [1, 2...]
  const [reminder, setReminder] = useState({
    enabled: true,
    hour: 20,
    minute: 30,
  });

  // Navigation: 'home' | 'create' | 'tag' | 'relics'
  const [screen, setScreen] = useState('home');
  const [selectedTagId, setSelectedTagId] = useState('courage');
  const [relicsTab, setRelicsTab] = useState('gallery'); // 'gallery' | 'lore'
  const [galleryTagFilter, setGalleryTagFilter] = useState('all');

  // Formulaire Nouvelle Cure
  const [formMode, setFormMode] = useState('simple'); // 'simple' | 'rpg'
  const [formTitle, setFormTitle] = useState('');
  const [formTagId, setFormTagId] = useState('esprit');
  const [formSimpleDays, setFormSimpleDays] = useState(7);
  const [formCustomDays, setFormCustomDays] = useState('21');
  const [formTrackingType, setFormTrackingType] = useState('check'); // 'check' | 'numeric'
  const [formUnit, setFormUnit] = useState('pages');

  // Modales
  const [numericModalCureId, setNumericModalCureId] = useState(null);
  const [numericInputVal, setNumericInputVal] = useState('');

  const [rewardModalState, setRewardModalState] = useState(null); // { cureId, date, justCompleted, droppedRelic }
  const [journalDraft, setJournalDraft] = useState('');

  const [menuCureId, setMenuCureId] = useState(null);
  const [bilanCureId, setBilanCureId] = useState(null);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);

  // Modales Lore & Troc
  const [readingChapter, setReadingChapter] = useState(null);
  const [barterChapter, setBarterChapter] = useState(null);
  const [barterSelection, setBarterSelection] = useState({}); // { relicId: qtySelected }

  useEffect(() => {
    loadState();
  }, []);

  const loadState = async () => {
    try {
      const rawV3 = await AsyncStorage.getItem(STORAGE_KEY_V3);
      if (rawV3) {
        const parsed = JSON.parse(rawV3);
        if (parsed.cures) setCures(parsed.cures);
        if (parsed.archivedXp) setArchivedXp(parsed.archivedXp);
        if (parsed.relicInventory) setRelicInventory(parsed.relicInventory);
        if (parsed.discoveredRelics) setDiscoveredRelics(parsed.discoveredRelics);
        if (parsed.unlockedChapters) setUnlockedChapters(parsed.unlockedChapters);
        if (parsed.reminder) setReminder(parsed.reminder);
        return;
      }

      // Migration douce depuis la v2 si présente
      const rawV2 = await AsyncStorage.getItem(STORAGE_KEY_V2);
      if (rawV2) {
        const parsedV2 = JSON.parse(rawV2);
        if (parsedV2.cures) {
          setCures(
            parsedV2.cures.map((c) => ({
              ...c,
              daysSinceLastDrop: c.logs ? c.logs.length : 0,
            }))
          );
        }
        if (parsedV2.archivedXp) setArchivedXp(parsedV2.archivedXp);
        if (parsedV2.reminder) setReminder(parsedV2.reminder);
      }
    } catch (e) {
      console.log('Erreur chargement:', e);
    }
  };

  const persistAll = async (overrides = {}) => {
    const nextCures = overrides.cures !== undefined ? overrides.cures : cures;
    const nextArchivedXp =
      overrides.archivedXp !== undefined ? overrides.archivedXp : archivedXp;
    const nextInventory =
      overrides.relicInventory !== undefined
        ? overrides.relicInventory
        : relicInventory;
    const nextDiscovered =
      overrides.discoveredRelics !== undefined
        ? overrides.discoveredRelics
        : discoveredRelics;
    const nextChapters =
      overrides.unlockedChapters !== undefined
        ? overrides.unlockedChapters
        : unlockedChapters;
    const nextReminder =
      overrides.reminder !== undefined ? overrides.reminder : reminder;

    setCures(nextCures);
    setArchivedXp(nextArchivedXp);
    setRelicInventory(nextInventory);
    setDiscoveredRelics(nextDiscovered);
    setUnlockedChapters(nextChapters);
    setReminder(nextReminder);

    try {
      await AsyncStorage.setItem(
        STORAGE_KEY_V3,
        JSON.stringify({
          cures: nextCures,
          archivedXp: nextArchivedXp,
          relicInventory: nextInventory,
          discoveredRelics: nextDiscovered,
          unlockedChapters: nextChapters,
          reminder: nextReminder,
        })
      );
    } catch (e) {
      console.log('Erreur sauvegarde:', e);
    }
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
          'Active les notifications pour Expo Go dans les réglages Android pour recevoir ton rappel quotidien.'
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
          body: 'Valide tes cures du jour, tente une relique et fais grimper tes stats.',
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
        ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3 }
        : { seconds: 3 };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Barre Haute — Test de rappel',
          body: 'Ton rappel quotidien global fonctionne parfaitement.',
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

  const computeTagXpMap = () => {
    const map = { ...archivedXp };
    cures.forEach((c) => {
      const sum = c.logs.reduce(
        (acc, l) => acc + (l.xpEarned || 0) + (l.bonusXp || 0),
        0
      );
      map[c.tagId] = (map[c.tagId] || 0) + sum;
    });
    return map;
  };

  const getTagObj = (tagId) => TAGS.find((t) => t.id === tagId) || TAGS[0];
  const getRelicObj = (relicId) => RELICS_CATALOG.find((r) => r.id === relicId);

  const activeCures = cures.filter((c) => c.status === 'active');

  const handleOpenCreateScreen = () => {
    if (activeCures.length >= MAX_ACTIVE_CURES) {
      Alert.alert(
        `Plafond atteint (${MAX_ACTIVE_CURES}/${MAX_ACTIVE_CURES})`,
        'Termine ou abandonne une cure en cours avant d’en ouvrir une nouvelle : garde le cap sans te disperser.'
      );
      return;
    }
    setScreen('create');
  };

  const handleCreateCure = async () => {
    if (activeCures.length >= MAX_ACTIVE_CURES) {
      Alert.alert('Plafond atteint', `Maximum ${MAX_ACTIVE_CURES} cures actives simultanées.`);
      return;
    }

    const cleanTitle = formTitle.trim();
    if (!cleanTitle) {
      Alert.alert('Titre manquant', 'Donne un nom à ta cure.');
      return;
    }

    let targetDays = formSimpleDays;
    let trackingType = 'check';
    let unit = '';

    if (formMode === 'rpg') {
      const parsedDays = parseInt(formCustomDays, 10);
      if (isNaN(parsedDays) || parsedDays < 1 || parsedDays > 365) {
        Alert.alert('Durée invalide', 'Choisis une durée entre 1 et 365 jours.');
        return;
      }
      targetDays = parsedDays;
      trackingType = formTrackingType;
      if (trackingType === 'numeric') {
        unit = formUnit.trim() || 'unités';
      }
    }

    const newCure = {
      id: String(Date.now()),
      title: cleanTitle,
      tagId: formTagId,
      mode: formMode,
      targetDays,
      trackingType,
      unit,
      status: 'active',
      createdAt: getTodayKey(),
      completedAt: null,
      daysSinceLastDrop: 0, // Jour 1 = 0 % de chance de relique
      logs: [],
    };

    const nextCures = [newCure, ...cures];
    await persistAll({ cures: nextCures });
    if (reminder.enabled && cures.length === 0) {
      await scheduleGlobalReminder(reminder);
    }

    setFormTitle('');
    setScreen('home');
  };

  const recordValidation = async (cureId, numericValue = 1) => {
    const today = getTodayKey();
    const { multiplier } = computeMomentum();
    const baseXp = Math.round(20 * multiplier);

    let justCompleted = false;
    let droppedRelic = null;
    const nextInventory = { ...relicInventory };
    const nextDiscovered = { ...discoveredRelics };

    const nextCures = cures.map((c) => {
      if (c.id !== cureId) return c;
      const existingIdx = c.logs.findIndex((l) => l.date === today);

      if (existingIdx >= 0) {
        // Correction autorisée jusqu'à minuit sans re-tirer de relique
        const updatedLogs = [...c.logs];
        updatedLogs[existingIdx] = {
          ...updatedLogs[existingIdx],
          value: numericValue,
        };
        if (updatedLogs[existingIdx].relicDroppedId) {
          droppedRelic = getRelicObj(updatedLogs[existingIdx].relicDroppedId);
        }
        return { ...c, logs: updatedLogs };
      }

      const nextDayNumber = c.logs.length + 1;
      const reachedGoal = nextDayNumber >= c.targetDays;
      if (reachedGoal) justCompleted = true;

      const dropInfo = getCureDropInfo(c);
      const roll = Math.random() * 100;
      const didDrop = dropInfo.chance > 0 && roll < dropInfo.chance;

      if (didDrop) {
        droppedRelic = pickRelicForCure(c, dropInfo.isGuaranteedFinal);
        nextInventory[droppedRelic.id] = (nextInventory[droppedRelic.id] || 0) + 1;
        nextDiscovered[droppedRelic.id] = true;
      }

      // Petit éclat d'XP quotidien (10 à 25 XP) même sans drop de relique
      const sparkXp = [10, 15, 20, 25][Math.floor(Math.random() * 4)];
      const prompt = JOURNAL_PROMPTS[(nextDayNumber - 1) % JOURNAL_PROMPTS.length];

      const newLog = {
        dayNumber: nextDayNumber,
        date: today,
        value: numericValue,
        xpEarned: baseXp,
        bonusXp: sparkXp,
        relicDroppedId: droppedRelic ? droppedRelic.id : null,
        prompt,
        note: '',
      };

      return {
        ...c,
        logs: [...c.logs, newLog],
        daysSinceLastDrop: didDrop ? 0 : (c.daysSinceLastDrop || 0) + 1,
        status: reachedGoal ? 'completed' : 'active',
        completedAt: reachedGoal ? today : null,
      };
    });

    await persistAll({
      cures: nextCures,
      relicInventory: nextInventory,
      discoveredRelics: nextDiscovered,
    });

    const updatedCure = nextCures.find((c) => c.id === cureId);
    const todayLog = updatedCure?.logs.find((l) => l.date === today);
    setJournalDraft(todayLog?.note || '');
    setRewardModalState({
      cureId,
      date: today,
      justCompleted,
      droppedRelic,
    });
  };

  const handlePressValidate = (cure) => {
    const today = getTodayKey();
    const todayLog = cure.logs.find((l) => l.date === today);

    if (todayLog) {
      setJournalDraft(todayLog.note || '');
      setRewardModalState({
        cureId: cure.id,
        date: today,
        justCompleted: cure.status === 'completed',
        droppedRelic: todayLog.relicDroppedId
          ? getRelicObj(todayLog.relicDroppedId)
          : null,
      });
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
    recordValidation(targetId, val);
  };

  const handleSaveJournalAndClose = async () => {
    if (!rewardModalState) return;
    const { cureId, date, justCompleted } = rewardModalState;

    const nextCures = cures.map((c) => {
      if (c.id !== cureId) return c;
      const updatedLogs = c.logs.map((l) =>
        l.date === date ? { ...l, note: journalDraft.trim() } : l
      );
      return { ...c, logs: updatedLogs };
    });

    await persistAll({ cures: nextCures });
    setRewardModalState(null);

    if (justCompleted) {
      setBilanCureId(cureId);
    }
  };

  const handleAbandonCure = (cure) => {
    setMenuCureId(null);
    Alert.alert(
      'Abandonner cette cure ?',
      `« ${cure.title} » sera retirée, mais tes points d'expérience déjà gagnés sur ${
        getTagObj(cure.tagId).label
      } ainsi que tes reliques trouvées restent acquis.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Abandonner',
          style: 'destructive',
          onPress: async () => {
            const earned = cure.logs.reduce(
              (acc, l) => acc + (l.xpEarned || 0) + (l.bonusXp || 0),
              0
            );
            const nextArchived = {
              ...archivedXp,
              [cure.tagId]: (archivedXp[cure.tagId] || 0) + earned,
            };
            const nextCures = cures.filter((c) => c.id !== cure.id);
            await persistAll({ cures: nextCures, archivedXp: nextArchived });
          },
        },
      ]
    );
  };

  const buildJournalText = (cure) => {
    const tag = getTagObj(cure.tagId);
    const totalUnits = cure.logs.reduce((acc, l) => acc + (l.value || 0), 0);
    const totalXp = cure.logs.reduce(
      (acc, l) => acc + (l.xpEarned || 0) + (l.bonusXp || 0),
      0
    );

    const header = [
      `BARRE HAUTE — CARNET DE CURE`,
      `Cure : ${cure.title}`,
      `Attribut : ${tag.icon} ${tag.label} (${cure.mode === 'rpg' ? 'Mode RPG' : 'Mode Simple'})`,
      `Progression : ${cure.logs.length}/${cure.targetDays} jours (${Math.round(
        (cure.logs.length / cure.targetDays) * 100
      )}%)`,
      cure.trackingType === 'numeric' ? `Cumul total : ${totalUnits} ${cure.unit}` : null,
      `Expérience gagnée : +${totalXp} XP`,
      `----------------------------------------`,
      ``,
    ]
      .filter(Boolean)
      .join('\n');

    const entries = cure.logs
      .map((l) => {
        const valStr =
          cure.trackingType === 'numeric' ? ` — ${l.value} ${cure.unit}` : '';
        const relicFound = l.relicDroppedId
          ? `\nRelique trouvée : ${getRelicObj(l.relicDroppedId)?.name}`
          : '';
        const noteStr = l.note
          ? `Question : ${l.prompt}\nNote : ${l.note}`
          : `(Aucune note écrite ce jour-là)`;
        return `Jour ${l.dayNumber}/${cure.targetDays} (${l.date})${valStr}${relicFound}\n${noteStr}`;
      })
      .join('\n\n');

    return `${header}${entries || 'Aucune entrée enregistrée.'}`;
  };

  const handleExportJournalEmail = async (cure) => {
    const subject = encodeURIComponent(
      `Barre Haute — Mon journal de cure : ${cure.title}`
    );
    const body = encodeURIComponent(buildJournalText(cure));
    const url = `mailto:?subject=${subject}&body=${body}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        await Share.share({
          title: `Journal Barre Haute — ${cure.title}`,
          message: buildJournalText(cure),
        });
      }
    } catch (e) {
      await Share.share({
        title: `Journal Barre Haute — ${cure.title}`,
        message: buildJournalText(cure),
      });
    }
  };

  const handleShareJournalText = async (cure) => {
    try {
      await Share.share({
        title: `Journal Barre Haute — ${cure.title}`,
        message: buildJournalText(cure),
      });
    } catch (e) {}
  };

  // Gestion du Troc de Reliques pour débloquer un chapitre de Lore
  const openBarterForChapter = (chapter) => {
    setBarterSelection({});
    setBarterChapter(chapter);
  };

  const toggleBarterRelic = (relicId, delta) => {
    const owned = relicInventory[relicId] || 0;
    const current = barterSelection[relicId] || 0;
    const next = Math.max(0, Math.min(owned, current + delta));
    setBarterSelection({
      ...barterSelection,
      [relicId]: next,
    });
  };

  const computeSelectedBarterPoints = () => {
    return Object.entries(barterSelection).reduce((sum, [relicId, qty]) => {
      const relic = getRelicObj(relicId);
      if (!relic) return sum;
      const val = RARITY_META[relic.rarity]?.barterValue || 0;
      return sum + val * qty;
    }, 0);
  };

  const handleConfirmBarter = async () => {
    if (!barterChapter) return;
    const selectedPts = computeSelectedBarterPoints();
    if (selectedPts < barterChapter.costPoints) {
      Alert.alert(
        'Offrande insuffisante',
        `Il faut ${barterChapter.costPoints} point(s) de troc pour ce chapitre (tu en as sélectionné ${selectedPts}).`
      );
      return;
    }

    const nextInventory = { ...relicInventory };
    Object.entries(barterSelection).forEach(([relicId, qty]) => {
      if (qty > 0) {
        nextInventory[relicId] = Math.max(0, (nextInventory[relicId] || 0) - qty);
      }
    });

    const nextChapters = Array.from(
      new Set([...unlockedChapters, barterChapter.number])
    ).sort((a, b) => a - b);

    const unlocked = barterChapter;
    await persistAll({
      relicInventory: nextInventory,
      unlockedChapters: nextChapters,
    });

    setBarterChapter(null);
    setBarterSelection({});
    setReadingChapter(unlocked);
  };

  const formatTime = (h, m) =>
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  const todayKey = getTodayKey();
  const { streak, multiplier } = computeMomentum();
  const tagXpMap = computeTagXpMap();

  const totalDiscoveredCount = Object.keys(discoveredRelics).length;
  const totalOwnedRelicsCount = Object.values(relicInventory).reduce(
    (a, b) => a + b,
    0
  );

  const renderRelicDisplayIcon = (relic) => relic.emojiIcon || relic.icon;

  const renderCureCard = (cure, isCompletedView = false) => {
    const tag = getTagObj(cure.tagId);
    const doneCount = cure.logs.length;
    const pct = Math.min(100, Math.round((doneCount / cure.targetDays) * 100));
    const isTodayDone = cure.logs.some((l) => l.date === todayKey);
    const totalUnits = cure.logs.reduce((acc, l) => acc + (l.value || 0), 0);
    const previewBlocks = Math.min(cure.targetDays, 30);
    const dropInfo = getCureDropInfo(cure);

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
            <Text style={styles.modePill}>
              {cure.mode === 'rpg' ? 'RPG' : 'Simple'}
            </Text>
            {isCompletedView && <Text style={styles.trophyPill}>🏆 Accomplie</Text>}
          </View>

          <TouchableOpacity
            style={styles.dotsBtn}
            onPress={() => setMenuCureId(cure.id)}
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

        <View style={styles.barTrack}>
          <View
            style={[
              styles.barFill,
              { width: `${pct}%`, backgroundColor: tag.color },
            ]}
          />
        </View>

        <View style={styles.miniGrid}>
          {Array.from({ length: previewBlocks }, (_, i) => {
            const filled = i < doneCount;
            return (
              <View
                key={i}
                style={[
                  styles.miniBlock,
                  filled && { backgroundColor: tag.color, borderColor: tag.color },
                ]}
              />
            );
          })}
          {cure.targetDays > 30 && (
            <Text style={styles.moreBlocksText}>+{cure.targetDays - 30}</Text>
          )}
        </View>

        {!isCompletedView ? (
          <View>
            {!isTodayDone && (
              <View style={styles.oddsBadgeRow}>
                <Text
                  style={[
                    styles.oddsBadgeText,
                    dropInfo.isGuaranteedFinal && { color: '#FACC15' },
                    dropInfo.chance >= 35 &&
                      !dropInfo.isGuaranteedFinal && { color: '#FDBA74' },
                  ]}
                >
                  {dropInfo.label}
                </Text>
              </View>
            )}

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
                  ? 'Validé aujourd’hui ✓ • Journal & Récompense'
                  : cure.trackingType === 'numeric'
                  ? `Saisir aujourd'hui (${cure.unit})`
                  : 'J’ai tenu aujourd’hui'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.completedActionsRow}>
            <TouchableOpacity
              style={[styles.smallActionBtn, { borderColor: tag.color }]}
              onPress={() => setBilanCureId(cure.id)}
            >
              <Text style={[styles.smallActionText, { color: tag.color }]}>
                Carte Bilan
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.smallActionBtn}
              onPress={() => handleExportJournalEmail(cure)}
            >
              <Text style={styles.smallActionText}>✉️ Journal par email</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  // ========================
  // ÉCRAN : NOUVELLE CURE
  // ========================
  if (screen === 'create') {
    const selectedFormTag = getTagObj(formTagId);

    return (
      <ScrollView contentContainerStyle={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0F1115" />
        <TouchableOpacity onPress={() => setScreen('home')} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Retour au cockpit</Text>
        </TouchableOpacity>

        <Text style={styles.brand}>BARRE HAUTE</Text>
        <Text style={styles.heading}>
          Nouvelle cure ({activeCures.length}/{MAX_ACTIVE_CURES})
        </Text>

        <View style={styles.modeSwitchRow}>
          {[
            { id: 'simple', label: 'Mode Simple', sub: '7j ou 30j • 1 tap' },
            { id: 'rpg', label: 'Mode RPG', sub: 'Durée & unité libres' },
          ].map((m) => (
            <TouchableOpacity
              key={m.id}
              style={[
                styles.modeCard,
                formMode === m.id && styles.modeCardActive,
              ]}
              onPress={() => setFormMode(m.id)}
            >
              <Text
                style={[
                  styles.modeCardTitle,
                  formMode === m.id && { color: '#F97316' },
                ]}
              >
                {m.label}
              </Text>
              <Text style={styles.modeCardSub}>{m.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>1. Ton engagement</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex. Lire, Sport, Zéro énervement..."
            placeholderTextColor="#6B7280"
            value={formTitle}
            onChangeText={setFormTitle}
          />

          <Text style={styles.label}>2. Attribut de personnage</Text>
          <View style={styles.tagSelectGrid}>
            {TAGS.map((t) => {
              const active = formTagId === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[
                    styles.tagSelectChip,
                    active && { borderColor: t.color, backgroundColor: t.bgTint },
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
              <Text style={{ fontWeight: '800' }}>{selectedFormTag.label} :</Text>{' '}
              {selectedFormTag.description}
            </Text>
          </View>

          <Text style={styles.label}>3. Durée cible (jours validés)</Text>
          {formMode === 'simple' ? (
            <View style={styles.row}>
              {[7, 30].map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[
                    styles.choiceBtn,
                    formSimpleDays === d && styles.choiceBtnActive,
                  ]}
                  onPress={() => setFormSimpleDays(d)}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      formSimpleDays === d && styles.choiceTextActive,
                    ]}
                  >
                    {d} jours
                  </Text>
                  <Text style={styles.choiceSubHint}>
                    {d === 7 ? 'Relique Commune garantie' : 'Relique Épique garantie'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="Nombre de jours (ex. 14, 30, 60, 100)"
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
              <Text style={styles.relicRuleHint}>
                🏆 Fin de cure garantie dès 7j : 7–13j (Commune) • 14–29j (Rare) • 30–59j (Épique) • 60j+ (Légendaire)
              </Text>

              <Text style={styles.label}>4. Type de validation quotidienne</Text>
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
                  <Text style={styles.label}>Unité de mesure (texte libre)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ex. pages, chapitres, reps, pas, minutes..."
                    placeholderTextColor="#6B7280"
                    value={formUnit}
                    onChangeText={setFormUnit}
                  />
                </View>
              )}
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
  // ÉCRAN : PAGE D'UN TAG
  // ========================
  if (screen === 'tag') {
    const tag = getTagObj(selectedTagId);
    const totalXp = tagXpMap[tag.id] || 0;
    const level = Math.floor(totalXp / 100) + 1;
    const levelPct = totalXp % 100;

    const tagActiveCures = cures.filter(
      (c) => c.tagId === tag.id && c.status === 'active'
    );
    const tagCompletedCures = cures.filter(
      (c) => c.tagId === tag.id && c.status === 'completed'
    );

    return (
      <ScrollView contentContainerStyle={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0F1115" />
        <TouchableOpacity onPress={() => setScreen('home')} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Retour au cockpit</Text>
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
                Niveau {level} • {totalXp} XP cumulés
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
          <Text style={styles.emptyHint}>
            Aucune cure active dans cet attribut pour le moment.
          </Text>
        ) : (
          tagActiveCures.map((c) => renderCureCard(c, false))
        )}

        <Text style={[styles.sectionTitle, { marginTop: 22 }]}>
          Salle des trophées — Accomplies 🏆 ({tagCompletedCures.length})
        </Text>
        {tagCompletedCures.length === 0 ? (
          <Text style={styles.emptyHint}>
            Tes cures terminées à 100 % viendront se ranger ici avec leur trophée et leur journal exportable.
          </Text>
        ) : (
          tagCompletedCures.map((c) => renderCureCard(c, true))
        )}
      </ScrollView>
    );
  }

  // ============================================
  // ÉCRAN : GALERIE DES RELIQUES & LORE (TROC)
  // ============================================
  if (screen === 'relics') {
    const filteredRelics =
      galleryTagFilter === 'all'
        ? RELICS_CATALOG
        : RELICS_CATALOG.filter((r) => r.tagId === galleryTagFilter);

    const tradableRelics = RELICS_CATALOG.filter(
      (r) =>
        (relicInventory[r.id] || 0) > 0 &&
        RARITY_META[r.rarity].barterValue > 0
    );

    const selectedPts = computeSelectedBarterPoints();

    return (
      <View style={{ flex: 1, backgroundColor: '#0F1115' }}>
        <StatusBar barStyle="light-content" backgroundColor="#0F1115" />
        <ScrollView contentContainerStyle={styles.container}>
          <TouchableOpacity
            onPress={() => setScreen('home')}
            style={styles.backBtn}
          >
            <Text style={styles.backBtnText}>← Retour au cockpit</Text>
          </TouchableOpacity>

          <Text style={styles.brand}>SANCTUAIRE & ARCHIVES</Text>
          <Text style={styles.heading}>Reliques & Chroniques</Text>

          <View style={styles.sanctuaryStatsRow}>
            <View style={styles.sanctuaryStatBox}>
              <Text style={styles.sanctuaryStatNum}>
                {totalDiscoveredCount} / {RELICS_CATALOG.length}
              </Text>
              <Text style={styles.sanctuaryStatLbl}>Reliques découvertes</Text>
            </View>
            <View style={styles.sanctuaryStatBox}>
              <Text style={styles.sanctuaryStatNum}>{totalOwnedRelicsCount}</Text>
              <Text style={styles.sanctuaryStatLbl}>En vitrine (dispo)</Text>
            </View>
            <View style={styles.sanctuaryStatBox}>
              <Text style={[styles.sanctuaryStatNum, { color: '#F97316' }]}>
                {unlockedChapters.length} / {LORE_CHAPTERS.length}
              </Text>
              <Text style={styles.sanctuaryStatLbl}>Chapitres lus</Text>
            </View>
          </View>

          {/* Onglets Galerie / Lore */}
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
                🏛️ Galerie ({totalDiscoveredCount}/25)
              </Text>
              <Text style={styles.modeCardSub}>Ta collection littéraire</Text>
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
                📖 Lore & Troc ({unlockedChapters.length}/10)
              </Text>
              <Text style={styles.modeCardSub}>Échange tes reliques</Text>
            </TouchableOpacity>
          </View>

          {relicsTab === 'gallery' ? (
            <View>
              {/* Filtre par attribut */}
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
                      Toutes (25)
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

              {filteredRelics.map((relic) => {
                const ownedQty = relicInventory[relic.id] || 0;
                const isDiscovered = !!discoveredRelics[relic.id];
                const rarity = RARITY_META[relic.rarity];
                const tag = getTagObj(relic.tagId);

                if (!isDiscovered) {
                  return (
                    <View key={relic.id} style={styles.relicCardLocked}>
                      <View style={styles.relicCardTop}>
                        <Text style={styles.relicLockedIcon}>🔒</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.relicLockedTitle}>
                            Relique inconnue
                          </Text>
                          <Text style={styles.relicLockedMeta}>
                            {tag.icon} {tag.label} •{' '}
                            <Text style={{ color: rarity.color }}>
                              {rarity.label}
                            </Text>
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
                        opacity: ownedQty > 0 ? 1 : 0.72,
                      },
                    ]}
                  >
                    <View style={styles.relicCardTop}>
                      <Text style={styles.relicIcon}>
                        {renderRelicDisplayIcon(relic)}
                      </Text>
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
                          <Text style={styles.relicTagMini}>
                            {tag.icon} {tag.label}
                          </Text>
                          {ownedQty > 0 ? (
                            <Text style={styles.relicQtyBadge}>
                              En vitrine ×{ownedQty}
                            </Text>
                          ) : (
                            <Text style={styles.relicTradedBadge}>
                              Découverte (Troquée)
                            </Text>
                          )}
                        </View>
                        <Text style={styles.relicName}>{relic.name}</Text>
                        <Text style={styles.relicSource}>{relic.source}</Text>
                      </View>
                    </View>

                    <Text style={styles.relicDesc}>{relic.description}</Text>

                    <Text style={styles.relicBarterFoot}>
                      {rarity.barterValue > 0
                        ? `Valeur de troc : ${rarity.barterValue} pt${
                            rarity.barterValue > 1 ? 's' : ''
                          }`
                        : '👑 Relique Légendaire : protégée (non troquable)'}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <View>
              <View style={styles.loreIntroBox}>
                <Text style={styles.loreIntroTitle}>
                  Les Chroniques de la Barre Haute
                </Text>
                <Text style={styles.loreIntroSub}>
                  Troque tes reliques (Commune = 1 pt, Rare = 2 pts, Épique = 4 pts) pour débloquer les 10 chapitres de l'histoire — ou garde toutes tes reliques en collection.
                </Text>
              </View>

              {LORE_CHAPTERS.map((chap) => {
                const isUnlocked = unlockedChapters.includes(chap.number);
                const prevUnlocked =
                  chap.number === 1 || unlockedChapters.includes(chap.number - 1);

                return (
                  <View
                    key={chap.number}
                    style={[
                      styles.chapterCard,
                      isUnlocked && styles.chapterCardUnlocked,
                    ]}
                  >
                    <View style={styles.chapterTopRow}>
                      <Text style={styles.chapterTitle}>{chap.title}</Text>
                      <Text
                        style={[
                          styles.chapterStatusPill,
                          isUnlocked
                            ? { color: '#10B981', borderColor: '#10B981' }
                            : { color: '#FDBA74', borderColor: '#F97316' },
                        ]}
                      >
                        {isUnlocked
                          ? 'Débloqué ✓'
                          : `${chap.costPoints} pt${chap.costPoints > 1 ? 's' : ''}`}
                      </Text>
                    </View>

                    {isUnlocked ? (
                      <TouchableOpacity
                        style={[styles.validateBtn, { backgroundColor: '#10B981' }]}
                        onPress={() => setReadingChapter(chap)}
                      >
                        <Text style={[styles.validateBtnText, { color: '#06281E' }]}>
                          Lire le chapitre
                        </Text>
                      </TouchableOpacity>
                    ) : prevUnlocked ? (
                      <TouchableOpacity
                        style={[styles.validateBtn, { backgroundColor: '#F97316' }]}
                        onPress={() => openBarterForChapter(chap)}
                      >
                        <Text style={[styles.validateBtnText, { color: '#0B0D11' }]}>
                          ⚖️ Troquer des reliques ({chap.costPoints} pt
                          {chap.costPoints > 1 ? 's' : ''})
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.chapterLockedHint}>
                        🔒 Débloque d'abord le Chapitre {chap.number - 1}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>

        {/* MODALE : LECTURE D'UN CHAPITRE DE LORE */}
        <Modal visible={!!readingChapter} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { maxHeight: '85%' }]}>
              <Text style={styles.brand}>LES CHRONIQUES DE LA BARRE HAUTE</Text>
              <Text style={styles.modalTitle}>{readingChapter?.title}</Text>
              <ScrollView style={{ marginVertical: 12 }}>
                <Text style={styles.loreBodyText}>{readingChapter?.text}</Text>
              </ScrollView>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => setReadingChapter(null)}
              >
                <Text style={styles.primaryBtnText}>Fermer le livre</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* MODALE : COMPTOIR DE TROC */}
        <Modal visible={!!barterChapter} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { maxHeight: '85%' }]}>
              <Text style={styles.brand}>COMPTOIR DE TROC</Text>
              <Text style={styles.modalTitle}>{barterChapter?.title}</Text>
              <Text style={styles.modalSub}>
                Sélectionne les reliques à échanger (les Légendaires sont protégées) :
              </Text>

              <View style={styles.barterMeterBox}>
                <Text style={styles.barterMeterText}>
                  Offrande :{' '}
                  <Text
                    style={{
                      color:
                        selectedPts >= (barterChapter?.costPoints || 0)
                          ? '#10B981'
                          : '#F97316',
                      fontWeight: '900',
                    }}
                  >
                    {selectedPts} / {barterChapter?.costPoints} pt(s)
                  </Text>
                </Text>
              </View>

              <ScrollView style={{ marginVertical: 8 }}>
                {tradableRelics.length === 0 ? (
                  <Text style={styles.emptyHint}>
                    Tu n'as aucune relique troquable en stock pour l'instant. Valide tes cures quotidiennes pour en découvrir !
                  </Text>
                ) : (
                  tradableRelics.map((r) => {
                    const owned = relicInventory[r.id] || 0;
                    const chosen = barterSelection[r.id] || 0;
                    const rar = RARITY_META[r.rarity];
                    const isLastCopy = owned - chosen === 0;

                    return (
                      <View key={r.id} style={styles.barterRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.barterRelicName}>
                            {renderRelicDisplayIcon(r)} {r.name}
                          </Text>
                          <Text style={styles.barterRelicMeta}>
                            <Text style={{ color: rar.color }}>{rar.label}</Text> •{' '}
                            {rar.barterValue} pt(s) • Stock : {owned}
                            {isLastCopy && chosen > 0 ? ' (dernier exemplaire !)' : ''}
                          </Text>
                        </View>

                        <View style={styles.barterControls}>
                          <TouchableOpacity
                            style={styles.barterStepBtn}
                            onPress={() => toggleBarterRelic(r.id, -1)}
                          >
                            <Text style={styles.stepText}>-</Text>
                          </TouchableOpacity>
                          <Text style={styles.barterQtyText}>{chosen}</Text>
                          <TouchableOpacity
                            style={styles.barterStepBtn}
                            onPress={() => toggleBarterRelic(r.id, 1)}
                          >
                            <Text style={styles.stepText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>

              <View style={styles.row}>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={() => setBarterChapter(null)}
                >
                  <Text style={styles.secondaryBtnText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.secondaryBtn,
                    {
                      backgroundColor:
                        selectedPts >= (barterChapter?.costPoints || 0)
                          ? '#F97316'
                          : '#262B36',
                      borderColor:
                        selectedPts >= (barterChapter?.costPoints || 0)
                          ? '#F97316'
                          : '#262B36',
                    },
                  ]}
                  onPress={handleConfirmBarter}
                >
                  <Text
                    style={[
                      styles.secondaryBtnText,
                      {
                        color:
                          selectedPts >= (barterChapter?.costPoints || 0)
                            ? '#0B0D11'
                            : '#6B7280',
                        fontWeight: '800',
                      },
                    ]}
                  >
                    Confirmer le troc
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // ========================
  // ÉCRAN : ACCUEIL (COCKPIT)
  // ========================
  const menuCure = cures.find((c) => c.id === menuCureId);
  const bilanCure = cures.find((c) => c.id === bilanCureId);
  const numericCure = cures.find((c) => c.id === numericModalCureId);
  const rewardCure = rewardModalState
    ? cures.find((c) => c.id === rewardModalState.cureId)
    : null;
  const rewardLog =
    rewardCure && rewardModalState
      ? rewardCure.logs.find((l) => l.date === rewardModalState.date)
      : null;

  return (
    <View style={{ flex: 1, backgroundColor: '#0F1115' }}>
      <StatusBar barStyle="light-content" backgroundColor="#0F1115" />
      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Text style={styles.brand}>BARRE HAUTE</Text>
          <View style={styles.topRightPills}>
            <View style={styles.momentumPill}>
              <Text style={styles.momentumText}>
                🔥 {streak}j • x{multiplier.toFixed(1)}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.reminderPill}
              onPress={() => setReminderModalOpen(true)}
            >
              <Text style={styles.reminderPillText}>
                🔔{' '}
                {reminder.enabled
                  ? formatTime(reminder.hour, reminder.minute)
                  : 'Off'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Carte Personnage (5 colonnes) */}
        <View style={styles.charCard}>
          <View style={styles.charCardHeader}>
            <Text style={styles.charCardTitle}>CARTE PERSONNAGE</Text>
            <Text style={styles.charCardHint}>Touche un attribut</Text>
          </View>

          <View style={styles.fiveColsRow}>
            {TAGS.map((t) => {
              const xp = tagXpMap[t.id] || 0;
              const lvl = Math.floor(xp / 100) + 1;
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

        {/* Accès rapide Galerie des Reliques & Lore */}
        <TouchableOpacity
          style={styles.sanctuaryBanner}
          onPress={() => setScreen('relics')}
        >
          <View>
            <Text style={styles.sanctuaryBannerTitle}>
              🏛️ Galerie des Reliques & Lore
            </Text>
            <Text style={styles.sanctuaryBannerSub}>
              {totalDiscoveredCount}/25 reliques • {unlockedChapters.length}/10 chapitres débloqués
            </Text>
          </View>
          <Text style={styles.sanctuaryBannerArrow}>Ouvrir →</Text>
        </TouchableOpacity>

        {/* Liste des cures en cours */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>
            Cures en cours ({activeCures.length}/{MAX_ACTIVE_CURES})
          </Text>
          <Text style={styles.noPunishHint}>Expérience acquise • 0 punition</Text>
        </View>

        {activeCures.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Aucune cure active</Text>
            <Text style={styles.emptySub}>
              Lance une cure en Mode Simple (7j / 30j) ou Mode RPG pour faire monter tes 5 attributs et récolter des reliques littéraires.
            </Text>
          </View>
        ) : (
          activeCures.map((c) => renderCureCard(c, false))
        )}

        <TouchableOpacity
          style={[
            styles.primaryBtn,
            activeCures.length >= MAX_ACTIVE_CURES && { backgroundColor: '#374151' },
          ]}
          onPress={handleOpenCreateScreen}
        >
          <Text style={styles.primaryBtnText}>
            {activeCures.length >= MAX_ACTIVE_CURES
              ? `Plafond atteint (${MAX_ACTIVE_CURES}/${MAX_ACTIVE_CURES} cures actives)`
              : '+ Nouvelle cure'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* MODALE : SAISIE CHIFFRÉE (MODE RPG) */}
      <Modal visible={!!numericCure} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{numericCure?.title}</Text>
            <Text style={styles.modalSub}>
              Combien de « {numericCure?.unit} » as-tu validés aujourd'hui ?
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              autoFocus
              placeholder={`Ex. 25 (${numericCure?.unit})`}
              placeholderTextColor="#6B7280"
              value={numericInputVal}
              onChangeText={setNumericInputVal}
            />
            <View style={styles.row}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setNumericModalCureId(null)}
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

      {/* MODALE : RÉCOMPENSE DU JOUR, RELIQUE & MICRO-JOURNAL */}
      <Modal visible={!!rewardCure && !!rewardLog} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScrollCenter}>
            <View style={styles.modalBox}>
              <Text style={styles.brand}>
                {rewardModalState?.justCompleted
                  ? '🏆 CURE ACCOMPLIE À 100 % !'
                  : '✓ JOURNÉE VALIDÉE'}
              </Text>
              <Text style={styles.modalTitle}>
                {rewardCure?.title} — Jour {rewardLog?.dayNumber}/
                {rewardCure?.targetDays}
              </Text>
              <Text style={styles.xpGainLine}>
                +{(rewardLog?.xpEarned || 0) + (rewardLog?.bonusXp || 0)} XP gagnés
                sur {rewardCure ? getTagObj(rewardCure.tagId).label : ''}
              </Text>

              {/* Résultat du tirage de Relique */}
              {rewardModalState?.droppedRelic ? (() => {
                const r = rewardModalState.droppedRelic;
                const rar = RARITY_META[r.rarity];
                return (
                  <View
                    style={[
                      styles.relicDropBox,
                      { borderColor: rar.color, backgroundColor: rar.bg },
                    ]}
                  >
                    <Text style={[styles.relicDropHeader, { color: rar.color }]}>
                      ✨ NOUVELLE RELIQUE TROUVÉE ({rar.label.toUpperCase()}) !
                    </Text>
                    <Text style={styles.relicDropEmoji}>
                      {renderRelicDisplayIcon(r)}
                    </Text>
                    <Text style={styles.relicDropName}>{r.name}</Text>
                    <Text style={styles.relicDropSource}>{r.source}</Text>
                    <Text style={styles.relicDropDesc}>{r.description}</Text>
                  </View>
                );
              })() : (
                <View style={styles.noDropBox}>
                  <Text style={styles.noDropTitle}>
                    Pas de relique sur ce tirage
                  </Text>
                  {rewardCure && rewardCure.status === 'active' && (
                    <Text style={styles.noDropSub}>
                      Ta jauge monte pour la prochaine validation :{' '}
                      <Text style={{ color: '#FDBA74', fontWeight: '800' }}>
                        {getCureDropInfo(rewardCure).label}
                      </Text>
                    </Text>
                  )}
                </View>
              )}

              {/* Micro-Journal */}
              <Text style={styles.label}>Carnet de bord du jour</Text>
              <Text style={styles.promptText}>{rewardLog?.prompt}</Text>
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                multiline
                placeholder="Écris quelques lignes (envoyé par email à la fin de la cure)..."
                placeholderTextColor="#6B7280"
                value={journalDraft}
                onChangeText={setJournalDraft}
              />

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleSaveJournalAndClose}
              >
                <Text style={styles.primaryBtnText}>
                  {rewardModalState?.justCompleted
                    ? 'Voir ma Carte Bilan & Mon Journal'
                    : 'Enregistrer'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* MODALE : MENU CACHÉ (•••) */}
      <Modal visible={!!menuCure} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{menuCure?.title}</Text>

            <TouchableOpacity
              style={styles.menuItemBtn}
              onPress={() => {
                const id = menuCure.id;
                setMenuCureId(null);
                setBilanCureId(id);
              }}
            >
              <Text style={styles.menuItemText}>📸 Voir la Carte Bilan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItemBtn}
              onPress={() => {
                const target = menuCure;
                setMenuCureId(null);
                handleExportJournalEmail(target);
              }}
            >
              <Text style={styles.menuItemText}>
                ✉️ Envoyer les journaux par email ({menuCure?.logs.length || 0}{' '}
                entrées)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuItemBtn, { borderColor: '#7F1D1D' }]}
              onPress={() => handleAbandonCure(menuCure)}
            >
              <Text style={[styles.menuItemText, { color: '#F87171' }]}>
                Abandonner cette cure
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.ghostCenterBtn}
              onPress={() => setMenuCureId(null)}
            >
              <Text style={styles.secondaryBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODALE : CARTE BILAN + EXPORT EMAIL */}
      <Modal visible={!!bilanCure} transparent animationType="slide">
        <View style={styles.modalOverlay}>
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
                (acc, l) => acc + (l.xpEarned || 0) + (l.bonusXp || 0),
                0
              );

              return (
                <View style={[styles.bilanCard, { borderColor: tag.color }]}>
                  <Text style={styles.brand}>BARRE HAUTE</Text>
                  <Text style={styles.bilanBadge}>
                    {bilanCure.status === 'completed'
                      ? '🏆 CURE ACCOMPLIE'
                      : '⚡ PROGRESSION EN COURS'}
                  </Text>

                  <Text style={styles.bilanTitle}>{bilanCure.title}</Text>
                  <Text style={[styles.bilanStatTag, { color: tag.color }]}>
                    {tag.icon} {tag.label} • +{totalXp} XP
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

                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: tag.color }]}
                    onPress={() => handleExportJournalEmail(bilanCure)}
                  >
                    <Text style={[styles.primaryBtnText, { color: '#0B0D11' }]}>
                      ✉️ Recevoir mes journaux par email
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.completedActionsRow}>
                    <TouchableOpacity
                      style={styles.smallActionBtn}
                      onPress={() => handleShareJournalText(bilanCure)}
                    >
                      <Text style={styles.smallActionText}>
                        📤 Copier / Partager
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.smallActionBtn}
                      onPress={() => setBilanCureId(null)}
                    >
                      <Text style={styles.smallActionText}>Fermer</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })()}
        </View>
      </Modal>

      {/* MODALE : RAPPEL QUOTIDIEN UNIQUE */}
      <Modal visible={reminderModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Rappel quotidien unique</Text>
            <Text style={styles.modalSub}>
              Une seule notification par jour pour l'ensemble de tes cures.
            </Text>

            <View style={styles.timeBox}>
              <View style={styles.timeColumn}>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminder((r) => ({ ...r, hour: (r.hour + 1) % 24 }))
                  }
                >
                  <Text style={styles.stepText}>+</Text>
                </TouchableOpacity>
                <Text style={styles.timeValue}>
                  {String(reminder.hour).padStart(2, '0')}h
                </Text>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminder((r) => ({ ...r, hour: (r.hour + 23) % 24 }))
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
                    setReminder((r) => ({ ...r, minute: (r.minute + 5) % 60 }))
                  }
                >
                  <Text style={styles.stepText}>+</Text>
                </TouchableOpacity>
                <Text style={styles.timeValue}>
                  {String(reminder.minute).padStart(2, '0')}
                </Text>
                <TouchableOpacity
                  style={styles.stepBtn}
                  onPress={() =>
                    setReminder((r) => ({ ...r, minute: (r.minute + 55) % 60 }))
                  }
                >
                  <Text style={styles.stepText}>-</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={handleTestNotification}
            >
              <Text style={styles.secondaryBtnText}>Tester la notif (3 s)</Text>
            </TouchableOpacity>

            <View style={[styles.row, { marginTop: 12 }]}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={async () => {
                  const updated = { ...reminder, enabled: !reminder.enabled };
                  await persistAll({ reminder: updated });
                  await scheduleGlobalReminder(updated);
                }}
              >
                <Text style={styles.secondaryBtnText}>
                  {reminder.enabled ? 'Désactiver' : 'Activer'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: '#F97316', borderColor: '#F97316' },
                ]}
                onPress={async () => {
                  await persistAll({ reminder });
                  await scheduleGlobalReminder(reminder);
                  setReminderModalOpen(false);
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
  container: {
    flexGrow: 1,
    backgroundColor: '#0F1115',
    paddingHorizontal: 18,
    paddingTop: 52,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  topRightPills: {
    flexDirection: 'row',
    gap: 8,
  },
  brand: {
    color: '#F97316',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  momentumPill: {
    backgroundColor: '#261912',
    borderWidth: 1,
    borderColor: '#F97316',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  reminderPillText: {
    color: '#E5E7EB',
    fontSize: 12,
    fontWeight: '600',
  },
  charCard: {
    backgroundColor: '#161920',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 12,
  },
  charCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  charCardTitle: {
    color: '#E5E7EB',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  charCardHint: {
    color: '#6B7280',
    fontSize: 11,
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
    paddingHorizontal: 4,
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
  sanctuaryBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1A1824',
    borderWidth: 1,
    borderColor: '#4C3D75',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 18,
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
  noPunishHint: {
    color: '#6B7280',
    fontSize: 11,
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
  modePill: {
    color: '#9CA3AF',
    backgroundColor: '#0F1115',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    fontSize: 10,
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
    marginBottom: 6,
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
    marginBottom: 10,
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
  },
  miniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 10,
  },
  miniBlock: {
    width: 11,
    height: 11,
    borderRadius: 3,
    backgroundColor: '#252A36',
    borderWidth: 1,
    borderColor: '#323848',
  },
  moreBlocksText: {
    color: '#9CA3AF',
    fontSize: 10,
    marginLeft: 4,
  },
  oddsBadgeRow: {
    backgroundColor: '#0F1115',
    borderRadius: 8,
    paddingVertical: 5,
    paddingHorizontal: 10,
    marginBottom: 8,
    alignItems: 'center',
  },
  oddsBadgeText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '700',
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
    marginTop: 6,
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
  emptyCard: {
    backgroundColor: '#181B22',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 18,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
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
    paddingVertical: 15,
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
    fontSize: 25,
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
  choiceSubHint: {
    color: '#6B7280',
    fontSize: 10,
    marginTop: 3,
  },
  quickChipsRow: {
    flexDirection: 'row',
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
  relicRuleHint: {
    color: '#9CA3AF',
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 6,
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
  sanctuaryStatsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  sanctuaryStatBox: {
    flex: 1,
    backgroundColor: '#181B22',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#262B36',
  },
  sanctuaryStatNum: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '900',
  },
  sanctuaryStatLbl: {
    color: '#9CA3AF',
    fontSize: 10,
    marginTop: 2,
    textAlign: 'center',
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
    opacity: 0.6,
  },
  relicLockedTitle: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '700',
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
    marginBottom: 10,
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
  chapterLockedHint: {
    color: '#6B7280',
    fontSize: 12,
  },
  loreBodyText: {
    color: '#E5E7EB',
    fontSize: 15,
    lineHeight: 24,
  },
  barterMeterBox: {
    backgroundColor: '#0F1115',
    padding: 10,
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
    backgroundColor: '#0F1115',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#262B36',
    marginBottom: 8,
  },
  barterRelicName: {
    color: '#F9FAFB',
    fontSize: 13,
    fontWeight: '800',
  },
  barterRelicMeta: {
    color: '#9CA3AF',
    fontSize: 11,
    marginTop: 2,
  },
  barterControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barterStepBtn: {
    backgroundColor: '#262B36',
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barterQtyText: {
    color: '#F9FAFB',
    fontSize: 15,
    fontWeight: '800',
    minWidth: 16,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    padding: 18,
  },
  modalScrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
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
    marginBottom: 10,
  },
  xpGainLine: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 12,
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
  relicDropSource: {
    color: '#D1D5DB',
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 2,
    marginBottom: 6,
  },
  relicDropDesc: {
    color: '#F3F4F6',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  noDropBox: {
    backgroundColor: '#0F1115',
    borderWidth: 1,
    borderColor: '#262B36',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  noDropTitle: {
    color: '#D1D5DB',
    fontSize: 13,
    fontWeight: '700',
  },
  noDropSub: {
    color: '#9CA3AF',
    fontSize: 12,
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
  secondaryBtnText: {
    color: '#E5E7EB',
    fontSize: 13,
    fontWeight: '700',
  },
  bilanCard: {
    backgroundColor: '#12151C',
    borderRadius: 20,
    padding: 22,
    borderWidth: 2,
  },
  bilanBadge: {
    color: '#F9FAFB',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 6,
  },
  bilanTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 8,
  },
  bilanStatTag: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 16,
  },
  bilanNumbersBox: {
    backgroundColor: '#0B0D11',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  bilanBigNumber: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '900',
  },
  bilanBigSub: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 2,
  },
  bilanUnits: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 8,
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
