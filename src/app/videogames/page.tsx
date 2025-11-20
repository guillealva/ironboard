"use client";

import Link from 'next/link';
import Image from 'next/image';
import React, { useState, ChangeEvent, FormEvent, useEffect, useMemo, useRef, DragEvent, useCallback } from "react";
import { analyzeBattlefield, AnalyzeBattlefieldOutput } from "@/ai/flows/analyze-battlefield";
import { generateBattleTale, GenerateBattleTaleOutput } from "@/ai/flows/generate-battle-tale";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Shield, Leaf, Rat, User, Wand2, Loader2, Skull, Dices, Languages, Image as ImageIconLucide, BookOpen as BookOpenIcon, Maximize2, Minimize2 } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent } from "@/components/ui/dialog";

const CustomUploadCloudIconPath = '/assets/img/icons/UploadCloud.png';
const CustomShieldIconPath = '/assets/img/icons/Shield.png';

const WarriorRunGameIconPath = '/assets/img/icons/game.png';

interface RaceDisplayInfo {
  name: string;
  icon: React.ElementType;
  color: string;
}
type TransformedAnalysisOutput = Omit<AnalyzeBattlefieldOutput, 'ratCount'> & { skavenCount?: number };

const raceInfo: Record<'dwarfCount' | 'elfCount' | 'skavenCount' | 'humanCount' | 'beastmenCount', RaceDisplayInfo> = {
  dwarfCount: { name: "Dwarves", icon: Shield, color: "text-primary" },
  elfCount: { name: "Elves", icon: Leaf, color: "text-secondary-foreground" },
  skavenCount: { name: "Skavens", icon: Rat, color: "text-muted-foreground" },
  humanCount: { name: "Humans", icon: User, color: "text-foreground" },
  beastmenCount: { name: "Beastmen", icon: Skull, color: "text-destructive" },
};

export default function VideogamesPage() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [battlefieldDescription, setBattlefieldDescription] = useState<string>("");
  const [analysisResult, setAnalysisResult] = useState<TransformedAnalysisOutput | null>(null);
  const [battleTale, setBattleTale] = useState<GenerateBattleTaleOutput | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isGeneratingTale, setIsGeneratingTale] = useState<boolean>(false);
  const { toast } = useToast();
  const [selectedLanguage, setSelectedLanguage] = useState<string>('English');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isTaleFullscreen, setIsTaleFullscreen] = useState<boolean>(false);

  const processFile = useCallback((file: File) => {
    if (file && file.type.startsWith("image/")) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
      setAnalysisResult(null);
      setBattleTale(null);
    } else {
      toast({ variant: "destructive", title: "Invalid File Type", description: "Please upload an image file." });
    }
  }, [toast]);

  const handleImageChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  const handleDrop = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  }, [isDragging]);

  const handleDragEnter = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.contains(event.relatedTarget as Node)) {
      return;
    }
    setIsDragging(false);
  }, []);

  const handleDropZoneClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const convertFileToDataURI = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  }, []);

  const handleAnalyze = useCallback(async (event: FormEvent) => {
    event.preventDefault();
    if (!imageFile) {
      toast({ variant: "destructive", title: "No Image Selected", description: "Please upload an image of your battlefield." });
      return;
    }
    if (!battlefieldDescription.trim()) {
      toast({ variant: "destructive", title: "Missing Description", description: "Please describe the battlefield." });
      return;
    }
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setBattleTale(null);
    try {
      const dataUri = await convertFileToDataURI(imageFile);
      const resultFromAI = await analyzeBattlefield({ battlefieldImage: dataUri });
      const currentAnalysisResult: TransformedAnalysisOutput = {
        ...resultFromAI,
        skavenCount: resultFromAI.ratCount,
      };
      // @ts-ignore
      delete currentAnalysisResult.ratCount;
      setAnalysisResult(currentAnalysisResult);
      toast({ title: "Analysis Complete", description: "Miniature counts are ready." });
    } catch (error) {
      console.error("Error analyzing battlefield:", error);
      toast({ variant: "destructive", title: "Analysis Failed", description: "Could not analyze the image. Please try again." });
    } finally {
      setIsAnalyzing(false);
    }
  }, [imageFile, battlefieldDescription, convertFileToDataURI, toast]);

  const handleGenerateTale = useCallback(async () => {
    if (!analysisResult || !battlefieldDescription) {
      toast({ variant: "destructive", title: "Missing Information", description: "Analysis results or battlefield description are missing." });
      return;
    }
    setIsGeneratingTale(true);
    setBattleTale(null);
    try {
      const taleInput = {
        dwarfCount: analysisResult.dwarfCount || 0,
        elfCount: analysisResult.elfCount || 0,
        ratCount: analysisResult.skavenCount || 0,
        humanCount: analysisResult.humanCount || 0,
        beastmenCount: analysisResult.beastmenCount || 0,
        battlefieldDescription: battlefieldDescription,
        language: selectedLanguage,
      };
      const result = await generateBattleTale(taleInput);
      setBattleTale(result);
      toast({ title: "Battle Tale Generated!", description: "Your epic story awaits." });
    } catch (error) {
      console.error("Error generating battle tale:", error);
      toast({ variant: "destructive", title: "Tale Generation Failed", description: "Could not generate the story. Please try again." });
    } finally {
      setIsGeneratingTale(false);
    }
  }, [analysisResult, battlefieldDescription, selectedLanguage, toast]);

  const prevLanguageRef = useRef<string>();

  useEffect(() => {
    if (prevLanguageRef.current !== undefined && prevLanguageRef.current !== selectedLanguage) {
      if (battleTale && analysisResult && !isGeneratingTale) {
        handleGenerateTale();
      }
    }
    prevLanguageRef.current = selectedLanguage;
  }, [selectedLanguage, battleTale, analysisResult, isGeneratingTale, handleGenerateTale]);


  const games = [
    {
      title: 'Warrior Run',
      description: 'Test your mettle in a perilous dash for glory!',
      longDescription: 'A fast-paced game of skill and luck. Navigate treacherous paths and overcome obstacles.',
      href: '/game/warrior-run',
      icon: WarriorRunGameIconPath,
      isLucideIcon: false,
      imageUrl: null,
      status: 'available',
    },
  ];

  return (
    <div className="container mx-auto p-4 py-8 md:p-8 videogames-page-bg vs_content-pusher_padding_hack">
      <div className="text-center mb-10 md:mb-12">
        <h1 className="text-4xl lg:text-5xl font-title text-primary tracking-wider">
          Videogames Hub
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Explore available games and challenges.
        </p>
      </div>

      <div className="my-8">
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="item-chronicle" className="border-none">
            <AccordionTrigger className="p-0 hover:no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md">
              <Card className="shadow-xl rounded-xl overflow-hidden bg-card border-border chronicle-section-bg card-fantasy-border w-full">
                <CardHeader className="hover:bg-muted/30 transition-colors cursor-pointer flex flex-row items-center justify-between w-full p-4">
                  <div className="flex items-center">
                    <Image src={CustomUploadCloudIconPath} alt="Chronicle Battle Icon" width={28} height={28} className="mr-3" />
                    <div>
                      <CardTitle className="text-2xl text-card-foreground font-title">
                        Chronicle Your Battle
                      </CardTitle>
                      <CardDescription>Upload an image of your battlefield and describe the scene to begin.</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </AccordionTrigger>
            <AccordionContent className="pt-0">
              <Card className="shadow-xl rounded-xl rounded-t-none overflow-hidden bg-card border-border chronicle-section-bg card-fantasy-border border-t-0">
                <form onSubmit={handleAnalyze}>
                  <CardContent className="space-y-6 pt-6">
                    <div>
                      <label htmlFor="imageUploadTrigger" className="block text-sm font-medium text-card-foreground mb-1">
                        Battlefield Image
                      </label>
                      <div
                        id="imageUploadTrigger"
                        onClick={handleDropZoneClick}
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        className={cn(
                          "mt-1 flex justify-center items-center px-6 pt-5 pb-6 border-2 border-dashed rounded-md cursor-pointer aspect-[3/2] transition-colors",
                          isDragging ? "border-primary bg-primary/10" : "border-border hover:border-muted-foreground",
                          imagePreviewUrl ? "border-solid p-0" : ""
                        )}
                        role="button"
                        aria-label="Upload battlefield image"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleDropZoneClick();}}
                      >
                        <Input
                          id="imageUpload"
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="sr-only"
                          ref={fileInputRef}
                          aria-hidden="true"
                        />
                        {imagePreviewUrl ? (
                          <Image
                            src={imagePreviewUrl}
                            alt="Battlefield preview"
                            width={600}
                            height={400}
                            className="rounded-md object-contain max-h-full w-full"
                            data-ai-hint="battle scene"
                          />
                        ) : (
                          <div className="space-y-1 text-center">
                            <ImageIconLucide className={cn("mx-auto h-12 w-12", isDragging ? "text-primary" : "text-muted-foreground")} />
                            <div className="flex text-sm text-muted-foreground">
                              <span className={cn("font-medium", isDragging ? "text-primary" : "text-accent")}>Upload a file</span>
                              <p className="pl-1">or drag and drop</p>
                            </div>
                            <p className="text-xs text-muted-foreground">PNG, JPG, GIF up to 10MB</p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <label htmlFor="battlefieldDescription" className="block text-sm font-medium text-card-foreground mb-1">
                        Battlefield Description
                      </label>
                      <Textarea
                        id="battlefieldDescription"
                        value={battlefieldDescription}
                        onChange={(e) => setBattlefieldDescription(e.target.value)}
                        placeholder="e.g., A ruined castle on a stormy hill, dense forest with an ancient shrine..."
                        rows={4}
                        className="resize-none"
                        aria-describedby="description-hint"
                      />
                      <p id="description-hint" className="mt-1 text-xs text-muted-foreground">Describe the terrain, weather, and key features.</p>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button type="submit" variant="premium" disabled={isAnalyzing || !imageFile} className="w-full">
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Wand2 className="mr-2 h-4 w-4" />
                          Analyze Battlefield
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </form>
              </Card>
              {isAnalyzing && !analysisResult && (
                <Card className="shadow-xl rounded-xl bg-card border-border card-fantasy-border mt-4">
                  <CardContent className="p-6 flex flex-col items-center justify-center text-muted-foreground">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
                    <p className="text-lg">Analyzing battlefield, please wait...</p>
                    <p className="text-sm">This may take a moment.</p>
                  </CardContent>
                </Card>
              )}
            </AccordionContent>
          </AccordionItem>

          {analysisResult && Object.values(analysisResult).some(count => typeof count === 'number' && count > 0) && (
            <AccordionItem value="item-forces" className="border-none">
              <AccordionTrigger className="p-0 hover:no-underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md">
                <Card className="shadow-xl rounded-xl overflow-hidden bg-card border-border forces-assembled-card-bg card-fantasy-border w-full">
                  <CardHeader className="hover:bg-muted/30 transition-colors cursor-pointer flex flex-row items-center justify-between w-full p-4">
                    <div className="flex items-center">
                      <Image src={CustomShieldIconPath} alt="Forces Assembled Icon" width={28} height={28} className="mr-3" />
                      <div>
                        <CardTitle className="text-2xl text-card-foreground font-title">
                          Forces Assembled
                        </CardTitle>
                        <CardDescription>The legions tallied from the field of battle.</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              </AccordionTrigger>
              <AccordionContent className="pt-0">
                <Card className="shadow-xl rounded-xl rounded-t-none overflow-hidden bg-card border-border forces-assembled-card-bg card-fantasy-border border-t-0">
                  <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6">
                    {(Object.keys(analysisResult) as Array<keyof TransformedAnalysisOutput>)
                      .filter(key =>
                          raceInfo[key as keyof typeof raceInfo] &&
                          typeof analysisResult[key] === 'number' &&
                          (analysisResult[key] as number) > 0
                      )
                      .map((key) => {
                        const raceKey = key as keyof typeof raceInfo;
                        const race = raceInfo[raceKey];
                        const count = analysisResult[key] as number;
                        return (
                          <div key={key} className="p-4 bg-card border border-border rounded-lg flex items-center space-x-3 shadow-sm hover:shadow-md transition-shadow">
                            <race.icon className={`h-8 w-8 ${race.color}`} />
                            <div>
                              <p className={`text-sm font-semibold text-card-foreground`}>{race.name}</p>
                              <p className={`text-2xl font-bold ${race.color}`}>{String(count)}</p>
                            </div>
                          </div>
                        );
                      })}
                  </CardContent>
                  <CardFooter>
                    <Button onClick={handleGenerateTale} disabled={isGeneratingTale || !analysisResult} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
                      {isGeneratingTale ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Generating Tale...
                        </>
                      ) : (
                        <>
                          <BookOpenIcon className="mr-2 h-4 w-4" />
                          Generate Battle Tale
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
        {games.map((game) => (
          <Card
            key={game.title}
            className="flex flex-col bg-card border-border hover:border-primary transition-all card-fantasy-border"
          >
            <CardHeader>
              <div className="flex items-center mb-2">
                {game.isLucideIcon ? (
                  <game.icon className="h-7 w-7 mr-3 text-primary" />
                ) : (
                  <Image src={game.icon as string} alt={`${game.title} icon`} width={28} height={28} className="mr-3" />
                )}
                <CardTitle className="font-title text-2xl text-primary">{game.title}</CardTitle>
              </div>
              <CardDescription>{game.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex-grow space-y-4">
              <p className="text-sm text-muted-foreground">{game.longDescription}</p>
              {game.imageUrl && (
                <div className="mt-4 aspect-video relative rounded overflow-hidden">
                  <Image src={game.imageUrl} alt={game.title} layout="fill" objectFit="cover" />
                </div>
              )}
            </CardContent>
            <div className="p-4 pt-2">
              {game.status === 'available' ? (
                <Link href={game.href} legacyBehavior passHref>
                  <Button asChild className="w-full" variant="premium">
                    <a>Play {game.title}</a>
                  </Button>
                </Link>
              ) : (
                <Button disabled className="w-full">
                  Coming Soon
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
