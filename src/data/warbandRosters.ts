// src/data/warbandRosters.ts
import mordheimWarbandsData from './mordheimwarbands.json';
import type { WarbandRoster, WarbandRosterFile } from '@/types/data'; // Adjust path if necessary

// Type assertion to ensure the imported JSON matches our defined structure
const allWarbandRosters: WarbandRoster[] = mordheimWarbandsData as WarbandRosterFile;

export const getAllWarbandRosters = (): WarbandRoster[] => {
  return allWarbandRosters;
};

export const getWarbandRosterByName = (name: string): WarbandRoster | undefined => {
  return allWarbandRosters.find(roster => roster.warbandName.toLowerCase() === name.toLowerCase());
};

export const getWarbandRostersByRace = (race: string): WarbandRoster[] => {
  return allWarbandRosters.filter(roster => roster.race.toLowerCase() === race.toLowerCase());
};

// Example of how you might get a specific hero type from a roster
export const getHeroFromRoster = (roster: WarbandRoster, heroTitle: string) => {
  return roster.heroes.find(hero => hero.title.toLowerCase() === heroTitle.toLowerCase());
};

export const getHenchmanFromRoster = (roster: WarbandRoster, henchmanTitle: string) => {
  return roster.henchmen.find(henchman => henchman.title.toLowerCase() === henchmanTitle.toLowerCase());
};
