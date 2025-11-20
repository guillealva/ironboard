import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Miniature } from '@/types/data';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const isMiniatureInjured = (miniature?: Miniature | null): boolean => {
  if (!miniature) return false;
  const hasInjuryText = miniature.injuries && miniature.injuries.trim() !== ''; // Changed from miniature.notes
  const hasReducedWounds = miniature.currentWounds !== undefined &&
                           miniature.W !== undefined &&
                           miniature.currentWounds < miniature.W;
  return hasInjuryText || hasReducedWounds;
};

export const getStatModifierString = (
  notes: string | undefined | null,
  statKey: 'M'|'WS'|'BS'|'S'|'T'|'I'|'A'|'Ld'
): string | null => {
  if (!notes) return null;

  // Using a simplified approach for patterns, focusing on common +/-1 variations
  // Making patterns case-insensitive by converting notes to uppercase for comparison.
  const noteUpperCase = notes.toUpperCase();

  const positivePatterns: string[] = [];
  const negativePatterns: string[] = [];

  // Populate patterns based on statKey
  // Using arrays of strings to search for.
  // Example: For 'S', patterns could be "-1S", "-1 STRENGTH", "S -1"
  switch (statKey) {
    case 'M':
      negativePatterns.push(...["-1M", "MOVE -1"]);
      break;
    case 'WS':
      negativePatterns.push(...["-1WS", "WS -1"]);
      break;
    case 'BS':
      negativePatterns.push(...["-1BS", "BS -1"]);
      break;
    case 'S':
      negativePatterns.push(...["-1S", "STR -1", "-1 STRENGTH"]);
      break;
    case 'T':
      negativePatterns.push(...["-1T", "TOUGH -1", "-1 TOUGHNESS"]);
      break;
    case 'I':
      negativePatterns.push(...["-1I", "INIT -1", "-1 INITIATIVE"]);
      break;
    case 'A':
      negativePatterns.push(...["-1A", "ATT -1", "-1 ATTACK"]);
      break;
    case 'Ld':
      negativePatterns.push(...["-1LD", "LEAD -1", "-1 LEADERSHIP"]);
      positivePatterns.push(...["+1LD", "LEAD +1", "+1 LEADERSHIP"]);
      break;
  }

  for (const pattern of positivePatterns) {
    if (noteUpperCase.includes(pattern.toUpperCase())) {
      return `+1${statKey}`; // Standardize positive
    }
  }
  for (const pattern of negativePatterns) {
    if (noteUpperCase.includes(pattern.toUpperCase())) {
      return `-1${statKey}`; // Standardize negative
    }
  }

  return null;
};
