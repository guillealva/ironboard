
'use server';
/**
 * @fileOverview Generates a narrative battle report based on identified miniatures in an image.
 *
 * - generateBattleTale - A function that generates a battle tale based on miniature counts.
 * - GenerateBattleTaleInput - The input type for the generateBattleTale function.
 * - GenerateBattleTaleOutput - The return type for the generateBattleTale function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateBattleTaleInputSchema = z.object({
  dwarfCount: z.number().describe('The number of dwarf miniatures in the image.'),
  elfCount: z.number().describe('The number of elf miniatures in the image.'),
  ratCount: z.number().describe('The number of Skaven (ratmen) miniatures in the image.'),
  humanCount: z.number().describe('The number of human miniatures in the image.'),
  beastmenCount: z.number().describe('The number of beastmen miniatures in the image.'),
  battlefieldDescription: z
    .string()
    .describe('A description of the battlefield environment.'),
  language: z.string().describe('The target language for the battle report (e.g., "English", "Spanish", "Russian").')
});
export type GenerateBattleTaleInput = z.infer<typeof GenerateBattleTaleInputSchema>;

const GenerateBattleTaleOutputSchema = z.object({
  battleReport: z.string().describe('A narrative battle report based on the miniatures.'),
});
export type GenerateBattleTaleOutput = z.infer<typeof GenerateBattleTaleOutputSchema>;

export async function generateBattleTale(input: GenerateBattleTaleInput): Promise<GenerateBattleTaleOutput> {
  return generateBattleTaleFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateBattleTalePrompt',
  input: {schema: GenerateBattleTaleInputSchema},
  output: {schema: GenerateBattleTaleOutputSchema},
  prompt: `You are a fantasy novelist. Generate a narrative battle report based on the miniatures identified.
  The battle report should be written in {{language}}.

  There are {{dwarfCount}} dwarves, {{elfCount}} elves, {{ratCount}} Skaven (ratmen), {{humanCount}} humans, and {{beastmenCount}} beastmen.

  The battlefield is described as: {{battlefieldDescription}}

  Create a title, introduction, body and epilogue for the battle report.
  Focus on making the battle report engaging and fun to read.
  Do not mention that the story is based on a wargame with miniatures, but write it as if it were a real battle.
  Remember that dwarves are stout and strong, elves are nimble and magical, Skaven are sneaky and numerous, humans are adaptable and versatile, and beastmen are savage and brutal, often wielding crude weapons.
  Use these traits to help craft the story.
  The names of the leaders should be names appropriate to their race. For instance, the human leader might be named something like "General Armitage", the dwarf leader "Grimbeard", the elven leader "Silvanus", the Skaven leader "Skritch", and the beastman leader "Ghorok Wildhorn".
  Ensure all names and narrative elements are appropriate for the {{language}} requested.
  `,
});

const generateBattleTaleFlow = ai.defineFlow(
  {
    name: 'generateBattleTaleFlow',
    inputSchema: GenerateBattleTaleInputSchema,
    outputSchema: GenerateBattleTaleOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

