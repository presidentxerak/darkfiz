// The world bible of Darkfiz. All narrative text lives here (French).

export const COLLECTION_URL = 'https://xrp.cafe/collection/darkfiz';

export const INTRO = [
  "DARKFIZ",
  "",
  "Le Registre était lumière. Chaque transaction, une étoile ; chaque validateur, un gardien.",
  "Puis vint LE VIDE — une entité née d'un bloc orphelin, affamée de couleur.",
  "Il but le monde jusqu'à l'encre. Il ne resta que des fils blancs : le squelette du réel.",
  "",
  "Le château de Darkfiz fut scellé. Chacune de ses salles devint un coffre — un wallet —",
  "où dorment les dernières reliques colorées du Registre : les NFT.",
  "",
  "Tu es un MARCHEUR DE REGISTRE. Tu te tiens devant la herse, lame au côté.",
  "Trouve la CLÉ GENÈSE. Atteins le trône. Rallume le Registre.",
  "",
  "Les Oracles — fragments des anciens validateurs — t'attendent. Écoute-les. Réponds-leur.",
];

export const OUTRO = [
  "La Clé Genèse tourne dans la serrure du trône.",
  "Un seul battement — et la couleur revient comme une marée.",
  "Le Vide se dissout en poussière d'encre. Le Registre respire à nouveau.",
  "Darkfiz n'est plus une crypte. C'est une galerie. Et tu en es le gardien.",
];

// Lore fragments attached to rooms (shown on entering / on interact).
export const ROOM_LORE = {
  exterior: "Le vent ne fait aucun bruit ici. Les douves sont d'encre figée. La herse de Darkfiz t'attend, dents blanches contre le néant.",
  gatehouse: "La herse. Sur la pierre filaire, gravé : « Nul registre ne se ferme à celui qui se souvient de la première transaction. »",
  courtyard: "La cour intérieure. Des bannières fantômes pendent, vidées de leur blason. Au centre, un cadran solaire qui n'indique plus aucune heure.",
  guard_room: "Corps de garde. Les râteliers sont vides — sauf une clé de fer oubliée, et l'odeur du métal froid.",
  kitchen: "Les cuisines. Les marmites pendent comme des cloches muettes. Un couteau de chef brille encore sur le billot.",
  great_hall: "La Grande Salle. Ici se tenaient les festins des Validateurs. Les longues tables sont dressées pour des convives qui ne viendront plus.",
  armory: "L'Armurerie. Murs hérissés d'acier filaire. Une épée et une clé d'argent reposent sous une lucarne aveugle.",
  chapel: "La Chapelle du Registre. Un autel sans dieu, seulement un hash gravé. L'Oracle du Registre veille ici, parmi les premières reliques.",
  dungeon: "Le Donjon. L'air pèse. Des chaînes filaires cliquettent sans vent. Quelque chose rôde entre les piliers.",
  treasury: "Le Trésor. Coffres éventrés, monnaies dispersées comme des constellations tombées. Verrouillé — il faut le fer.",
  library: "La Bibliothèque. Mille grimoires, une seule vérité. L'Oracle de Genèse y garde l'énigme qui ouvre le trône.",
  crypt: "La Crypte. Les anciens validateurs gisent ici, scellés dans le marbre filaire. L'un d'eux ne dort pas vraiment.",
  oubliette: "L'Oubliette. On y jetait ceux dont on voulait effacer la transaction. Leurs ombres abstraites n'ont jamais accepté le double-spend de leur exil.",
  observatory: "L'Observatoire. Une lunette pointée vers un ciel d'encre. L'Oracle du Vide y mesure encore la distance entre deux blocs.",
  gallery: "La Galerie de Darkfiz. La plus grande chambre forte du château. Ici, les reliques colorées sont accrochées comme des soleils captifs.",
  wine_cellar: "La Cave. Des tonneaux scellés au hash. Le vin a tourné à l'encre. Une présence froide glisse entre les rangées.",
  throne: "La Salle du Trône. Au sommet des marches, le siège vide du Premier Validateur, et la serrure de la Clé Genèse.",
};

// Oracle dialogues + riddles. answer matching is case/accent-insensitive,
// and accepts any of the listed accepted strings.
export const ORACLES = {
  chapel: {
    name: "Oracle du Registre",
    color: 0x6bf0ff,
    lines: [
      "Marcheur. Tu portes encore de la couleur dans les yeux — bien.",
      "Chaque salle de ce château est un coffre, un wallet. Les reliques que tu vois accrochées sont les NFT de Darkfiz, derniers fragments colorés du Registre.",
      "Pour avancer vers le trône, il te faudra la Clé Genèse. Mais d'abord, prouve que tu comprends ce monde.",
    ],
    riddle: {
      question: "Je n'ai ni serrure ni porte, pourtant je garde une fortune. On me lit en lettres et en chiffres, je commence souvent par 'r'. Que suis-je ?",
      accepted: ["wallet", "un wallet", "adresse", "une adresse", "address", "portefeuille", "un portefeuille"],
      hint: "Chaque salle d'ici en est un. Il commence par 'r' sur le réseau XRP.",
      reward: "Bien vu. Prends cette vérité : les salles verrouillées cèdent au fer. Cherche la clé de fer dans le corps de garde.",
    },
  },
  library: {
    name: "Oracle de Genèse",
    color: 0xffd86b,
    lines: [
      "Tu es venu loin, Marcheur. Le trône est tout près — et pourtant infranchissable sans moi.",
      "Le Vide a effacé la couleur, mais il n'a jamais pu effacer le PREMIER bloc. Celui qui n'a aucun parent.",
      "Réponds, et la Clé Genèse sera tienne.",
    ],
    riddle: {
      question: "Je suis le premier de tous les blocs, celui qui n'a pas de père. Sans moi, aucune chaîne. Comment m'appelle-t-on ?",
      accepted: ["genesis", "le bloc genesis", "bloc genesis", "block genesis", "genese", "bloc genese", "genesis block", "le genesis"],
      hint: "C'est aussi le nom de la clé que tu cherches.",
      reward: "Oui. Le commencement de toute chose. Prends la CLÉ GENÈSE — le trône t'est désormais ouvert.",
      grantsKey: "genesis_key",
    },
  },
  observatory: {
    name: "Oracle du Vide",
    color: 0xb98bff,
    lines: [
      "Chhht. N'aie pas peur de moi. Je suis ce qu'il reste de celui qui comptait les étoiles-transactions.",
      "Le Vide n'est pas le mal. Le Vide est l'attente entre deux validations. Tu peux le traverser si tu ne le crains pas.",
      "Une dernière énigme, pour le plaisir des anciens.",
    ],
    riddle: {
      question: "Plus on m'utilise pour valider, plus je deviens rare et brûlé. Petite poussière d'un grand registre, comment me nomme-t-on sur ce réseau ?",
      accepted: ["xrp", "le xrp", "drop", "drops", "un drop", "ripple"],
      hint: "C'est le jeton natif du réseau. Trois lettres.",
      reward: "Juste. Garde l'œil ouvert : la Galerie de l'est cache la plus belle des reliques.",
    },
  },
};

// Standalone environmental riddles (inscriptions) — flavour, optional.
export const INSCRIPTIONS = [
  "« Ce qui est validé ne peut être défait. Ce qui est oublié attend toujours. »",
  "« Le double-spend est le seul péché. L'Oubliette est sa pénitence. »",
  "« Six confirmations, et l'âme est scellée. »",
];
