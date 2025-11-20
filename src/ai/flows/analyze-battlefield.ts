
// This is an auto-generated file from Firebase Studio.

'use server';

/**
 * @fileOverview Analyzes a battlefield image to identify and count miniature races.
 *
 * - analyzeBattlefield - A function that handles the battlefield analysis process.
 * - AnalyzeBattlefieldInput - The input type for the analyzeBattlefield function.
 * - AnalyzeBattlefieldOutput - The return type for the analyzeBattlefield function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeBattlefieldInputSchema = z.object({
  battlefieldImage: z
    .string()
    .describe(
      "A photo of a wargame battlefield, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type AnalyzeBattlefieldInput = z.infer<typeof AnalyzeBattlefieldInputSchema>;

const AnalyzeBattlefieldOutputSchema = z.object({
  dwarfCount: z.number().describe('The number of dwarf miniatures in the image.'),
  elfCount: z.number().describe('The number of elf miniatures in the image.'),
  ratCount: z.number().describe('The number of Skaven (ratmen) miniatures in the image.'),
  humanCount: z.number().describe('The number of human miniatures in the image.'),
  beastmenCount: z.number().describe('The number of beastmen miniatures in the image.'),
});
export type AnalyzeBattlefieldOutput = z.infer<typeof AnalyzeBattlefieldOutputSchema>;

export async function analyzeBattlefield(input: AnalyzeBattlefieldInput): Promise<AnalyzeBattlefieldOutput> {
  return analyzeBattlefieldFlow(input);
}

const analyzeBattlefieldPrompt = ai.definePrompt({
  name: 'analyzeBattlefieldPrompt',
  input: {schema: AnalyzeBattlefieldInputSchema},
  output: {schema: AnalyzeBattlefieldOutputSchema},
  prompt: `You are an expert in analyzing wargame battlefield images. Your task is to identify and count the number of miniatures of different races in the provided image.

  Analyze the following image and identify the number of dwarf, elf, Skaven (ratmen), human, and beastmen miniatures. Beastmen are typically savage, horned humanoids with fur and cloven hooves. Skaven are humanoid rat-like creatures.

  Image: {{media url=battlefieldImage}}
  
  Return the counts for each race.
  `,
});

const analyzeBattlefieldFlow = ai.defineFlow(
  {
    name: 'analyzeBattlefieldFlow',
    inputSchema: AnalyzeBattlefieldInputSchema,
    outputSchema: AnalyzeBattlefieldOutputSchema,
  },
  async input => {
    try {
      const {output} = await analyzeBattlefieldPrompt(input);
      return output!;
    } catch (error) {
      console.error("Error in analyzeBattlefieldPrompt:", error);
      throw error;
    }
  }
);

