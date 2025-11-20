// src/types/data.ts

export interface User {
  id: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  role: 'admin' | 'user';
}

export interface ShopItem {
  id:string;
  name: string;
  description?: string;
  price: number; // Numeric price for calculations
  costRaw: string; // Display string for cost, e.g., "10 gc", "5+D6 gc"
  priceVariable?: string; // e.g., "D6", "2D6" if price is variable
  category: string;
  availability: string;
  grade: string;
  warbandRestriction: string;
  notes?: string;
  imageUrl?: string;
  dataAiHint?: string;
}

export interface CartItem extends ShopItem {
  quantity: number;
}

export type MiniatureRace = string; // Changed to string

export interface Miniature {
  id: string;
  name: string;
  race: string; // Changed to string
  M: number;
  WS: number;
  BS: number;
  S: number;
  T: number;
  W: number;
  I: number;
  A: number;
  Ld: number;
  category: 'Hero' | 'Henchman' | string;
  abilities?: string;
  imageUrl?: string;
  cost: number; // Cost to hire/recruit the miniature
  equippedItems: ShopItem[]; // Items currently equipped by this miniature
  experience: number;
  currentWounds: number;
  skills: string[];
  notes: string;
  injuries?: string;
}

export interface FactionReputation {
  id: string;
  name: string;
  points: number;
  imageUrl?: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface Warband {
  id:string;
  userId: string; // To link to a user
  name: string;
  race: string; // Changed to string
  miniatures: Miniature[];
  treasure: number; // Current gold coins
  inventory: ShopItem[]; // Purchased items not yet assigned to a miniature
  imageUrl?: string;
  description?: string;
  wyrdstoneShards: number;
  experience: number;
  xpTrack: boolean[]; // Array of 30 booleans
  achievements: Achievement[]; // Array of 5 achievements
  factionReputation: FactionReputation[]; // Array of 3 factions
}

export const RACES_LIST: string[] = ['Dwarf', 'Beastman', 'Elf', 'Human', 'Skaven', 'Undead', 'Orc', 'Goblin', 'Amazons', 'Chaos Dwarf', 'Dark Elves']; // Changed to string[] and added some examples, can be expanded

// For the stats block, e.g., {"M": 4, "WS": 4, ...}
export interface RosterUnitStats {
  M: number;
  WS: number;
  BS: number;
  S: number;
  T: number;
  W: number;
  I: number;
  A: number;
  Ld: number;
}

// For individual hero/henchman entries in the JSON
export interface RosterUnit {
  title: string;
  cost: number;
  stats: RosterUnitStats;
  maxAllowed: string | null; // e.g., "1", "0 – 2", or null
  equipment: string[]; // e.g., ["Heroines Equipment"]
  skills: string[];
  specialRules: string[];
}

// For equipment lists, e.g. "Heroines Hand-to-hand Combat": ["Dagger (1st free/2 gc)", ...]
export interface EquipmentRosterMap {
  [category: string]: string[]; // Key is category name, value is list of item strings
}

// Main interface for each object in mordheimwarbands.json
export interface WarbandRoster {
  url: string;
  warbandName: string;
  race: string; // Using string to accommodate diverse races like "Amazons", "Amazons (Lustria)"
  startingGold: number;
  specialRules: string[];
  heroes: RosterUnit[];
  henchmen: RosterUnit[];
  equipmentLists: EquipmentRosterMap;
  parsingNotes: string[];
}

// It's also good to have a type for the JSON file itself
export type WarbandRosterFile = WarbandRoster[];
