
/**
 * @fileOverview Example database of miniatures and initial warbands.
 */
import type { Miniature, Warband, MiniatureRace } from '@/types/data';

export const initialWarbands: Warband[] = [
  {
    id: 'warband-dwarfs-1',
    userId: 'user-placeholder-1', // Placeholder for future user association
    name: 'Grudge Bearers Expedition',
    race: 'Dwarf',
    treasure: 500,
    inventory: [],
    description: 'A hardy band of Dwarfs seeking to reclaim lost glories.',
    imageUrl: 'https://placehold.co/300x200.png?text=Dwarf+Warband',
    miniatures: [
      {
        id: 'dwarf1',
        name: 'Grom Stonebeard',
        race: 'Dwarf',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Hard to Kill, Resilient',
        imageUrl: 'https://placehold.co/100x100.png?text=Grom',
        cost: 50, // Example cost
        equippedItems: [],
      },
      {
        id: 'dwarf2',
        name: 'Borin Ironfist',
        race: 'Dwarf',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Axemaster, Grudge Settler',
        imageUrl: 'https://placehold.co/100x100.png?text=Borin',
        cost: 45, // Example cost
        equippedItems: [],
      },
      {
        id: 'dwarf3',
        name: 'Helga Shieldmaiden',
        race: 'Dwarf',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Shieldwall, Fearless',
        imageUrl: 'https://placehold.co/100x100.png?text=Helga',
        cost: 40, // Example cost
        equippedItems: [],
      },
      {
        id: 'dwarf4',
        name: 'Durin Deepdelver',
        race: 'Dwarf',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Expert Miner, Tunnel Fighter',
        imageUrl: 'https://placehold.co/100x100.png?text=Durin',
        cost: 35, // Example cost
        equippedItems: [],
      },
    ],
  },
  {
    id: 'warband-beastmen-1',
    userId: 'user-placeholder-2', // Placeholder
    name: 'Wild Herd of the Dark Forest',
    race: 'Beastman',
    treasure: 500,
    inventory: [],
    description: 'Savage Beastmen raiding from the corrupted depths of the woods.',
    imageUrl: 'https://placehold.co/300x200.png?text=Beastman+Warband',
    miniatures: [
      {
        id: 'beastman1',
        name: 'Ghor Wildhoof',
        race: 'Beastman',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Primal Fury, Ambush',
        imageUrl: 'https://placehold.co/100x100.png?text=Ghor',
        cost: 40, // Example cost
        equippedItems: [],
      },
      {
        id: 'beastman2',
        name: 'Krazak Hornsnapper',
        race: 'Beastman',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Brute Force, Intimidating Presence',
        imageUrl: 'https://placehold.co/100x100.png?text=Krazak',
        cost: 35, // Example cost
        equippedItems: [],
      },
      {
        id: 'beastman3',
        name: 'Morghur the Twisted',
        race: 'Beastman',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Corrupting Influence, Bestial Savagery',
        imageUrl: 'https://placehold.co/100x100.png?text=Morghur',
        cost: 50, // Example cost
        equippedItems: [],
      },
      {
        id: 'beastman4',
        name: 'Ungrol Foulhide',
        race: 'Beastman',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Sneaky Git, Poisoned Attacks (Conceptual)',
        imageUrl: 'https://placehold.co/100x100.png?text=Ungrol',
        cost: 30, // Example cost
        equippedItems: [],
      },
    ],
  },
  {
    id: 'warband-elves-1',
    userId: 'user-placeholder-1', // Placeholder
    name: 'Shadow Sentinels',
    race: 'Elf',
    treasure: 500,
    inventory: [],
    description: 'Graceful and deadly, these Elves strike from the shadows.',
    imageUrl: 'https://placehold.co/300x200.png?text=Elf+Warband',
    miniatures: [
      {
        id: 'elf1',
        name: 'Elara Meadowlight',
        race: 'Elf',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Swift Strike, Forest Walker',
        imageUrl: 'https://placehold.co/100x100.png?text=Elara',
        cost: 45, // Example cost
        equippedItems: [],
      },
    ]
  },
  {
    id: 'warband-humans-1',
    userId: 'user-placeholder-2', // Placeholder
    name: 'Reikland Mercenaries',
    race: 'Human',
    treasure: 500,
    inventory: [],
    description: 'A versatile company of human soldiers for hire.',
    imageUrl: 'https://placehold.co/300x200.png?text=Human+Warband',
    miniatures: [
       {
        id: 'human1',
        name: 'Sergeant Marcus Cole',
        race: 'Human',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Disciplined, Versatile',
        imageUrl: 'https://placehold.co/100x100.png?text=Marcus',
        cost: 30, // Example cost
        equippedItems: [],
      },
    ]
  },
  {
    id: 'warband-skaven-1',
    userId: 'user-placeholder-1', // Placeholder
    name: 'Clan Eshin Infiltrators',
    race: 'Skaven',
    treasure: 500,
    inventory: [],
    description: 'Sneaky and numerous, these ratmen excel at subterfuge.',
    imageUrl: 'https://placehold.co/300x200.png?text=Skaven+Warband',
    miniatures: [
      {
        id: 'skaven1',
        name: 'Skritch Gutterrunner',
        race: 'Skaven',
        M: 3,
        WS: 3,
        BS: 3,
        S: 3,
        T: 3,
        W: 3,
        I: 3,
        A: 3,
        Ld: 3,
        abilities: 'Scurry Away, численное преимущество (Numerous)',
        imageUrl: 'https://placehold.co/100x100.png?text=Skritch',
        cost: 25, // Example cost
        equippedItems: [],
      },
    ]
  }
];

export const getMiniatureByIdFromAllWarbands = (warbandsData: Warband[], id: string | null): Miniature | undefined => {
  if (!id) return undefined;
  for (const warband of warbandsData) {
    const foundMini = warband.miniatures.find(mini => mini.id === id);
    if (foundMini) return foundMini;
  }
  return undefined;
};

export const getAllMiniaturesForCombat = (warbandsData: Warband[]): Miniature[] => {
    return warbandsData.flatMap(warband => warband.miniatures);
};
