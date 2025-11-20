// src/app/post-battle/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Image from 'next/image'; // Added for warrior display
import { useWarbandData } from '@/contexts/WarbandDataContext';
import { usePrincipalWarband } from '@/contexts/PrincipalWarbandContext';
import type { Miniature, Warband } from '@/types/data';
import { useToast } from "@/hooks/use-toast";

interface ResolvedInjuryType {
  type: string;
  notes: string;
  isDead?: boolean;
  statChanges?: Partial<Pick<Miniature, 'M' | 'WS' | 'BS' | 'S' | 'T' | 'A' | 'I' | 'Ld'>>;
  newCurrentWounds?: number;
}

const SHOW_POST_BATTLE = false;

export default function PostBattlePage() {
  if (!SHOW_POST_BATTLE) {
    return (
      <div className="container mx-auto p-6 text-center">
        <h1 className="text-2xl font-title text-primary">Post-Battle is coming soon</h1>
        <p className="mt-2 text-muted-foreground">This section is temporarily hidden while we upgrade it.</p>
      </div>
    );
  }
  const { warbands, isLoading: warbandsLoading, updateMiniatureInWarband, deleteMiniatureFromWarband, updateWarband } = useWarbandData();
  const { principalWarbandId } = usePrincipalWarband();
  const { toast } = useToast();

  const [principalWarband, setPrincipalWarband] = useState<Warband | null>(null);
  const [principalMiniatures, setPrincipalMiniatures] = useState<Miniature[]>([]);

  // Global selected miniature for post-battle
  const [selectedPostBattleMiniatureId, setSelectedPostBattleMiniatureId] = useState<string | null>(null);

  // State for Injuries
  const [selectedInjuryMiniatureId, setSelectedInjuryMiniatureId] = useState(''); // To be synced
  const [selectedInjuryMiniature, setSelectedInjuryMiniature] = useState<Miniature | null>(null); // To be synced
  // const [warriorType, setWarriorType] = useState<'Hero' | 'Henchman'>('Hero'); // Removed: To be derived from selectedPostBattleMiniature.category
  const [injuryResult, setInjuryResult] = useState('');
  const [rollDetails, setRollDetails] = useState('');
  const [resolvedInjuryEffect, setResolvedInjuryEffect] = useState<ResolvedInjuryType | null>(null);
  const [isInjuryApplied, setIsInjuryApplied] = useState(false);

  // State for Experience Points
  // const [selectedXpMiniatureId, setSelectedXpMiniatureId] = useState(''); // Removed: Use selectedPostBattleMiniatureId
  // const [selectedXpMiniature, setSelectedXpMiniature] = useState<Miniature | null>(null); // Removed: Use selectedPostBattleMiniature
  const [xpSurvived, setXpSurvived] = useState(false);
  const [xpLeaderSurvived, setXpLeaderSurvived] = useState(false);
  const [xpEnemiesOOA, setXpEnemiesOOA] = useState(0);
  const [calculatedXp, setCalculatedXp] = useState(0);
  const [showXpResult, setShowXpResult] = useState(false);
  const [isXpApplied, setIsXpApplied] = useState(false);

  // State for Exploration & Income
  const [survivingHeroes, setSurvivingHeroes] = useState(0);
  const [wyrdstoneFound, setWyrdstoneFound] = useState(0);
  const [showWyrdstoneResult, setShowWyrdstoneResult] = useState(false);
  const [explorationRollDetails, setExplorationRollDetails] = useState('');
  const [isWyrdstoneApplied, setIsWyrdstoneApplied] = useState(false);

  const [shardsToSell, setShardsToSell] = useState(0);
  const [goldEarnedFromSale, setGoldEarnedFromSale] = useState(0);
  const [saleRollDetails, setSaleRollDetails] = useState('');
  const [showSaleResult, setShowSaleResult] = useState(false);
  const [finalTreasureForDisplay, setFinalTreasureForDisplay] = useState(0);
  const [finalShardsForDisplay, setFinalShardsForDisplay] = useState(0);


  useEffect(() => {
    if (principalWarbandId && warbands.length > 0) {
      const currentPrincipalWarband = warbands.find(wb => wb.id === principalWarbandId);
      setPrincipalWarband(currentPrincipalWarband || null);
      setPrincipalMiniatures(currentPrincipalWarband ? currentPrincipalWarband.miniatures : []);
    } else {
      setPrincipalWarband(null);
      setPrincipalMiniatures([]);
    }
  }, [warbands, principalWarbandId]);

  // Derived state for the globally selected miniature's data
  const selectedPostBattleMiniature = React.useMemo(() => {
    if (!selectedPostBattleMiniatureId) return null;
    return principalMiniatures.find(m => m.id === selectedPostBattleMiniatureId) || null;
  }, [selectedPostBattleMiniatureId, principalMiniatures]);

  const handleInjuryRoll = () => {
    // Use selectedPostBattleMiniature for category, selectedInjuryMiniature for existing state consistency
    if (!selectedPostBattleMiniature || !selectedInjuryMiniature) {
      setInjuryResult('Please select a warrior using the main selector.'); 
      setRollDetails(''); 
      setResolvedInjuryEffect(null); 
      setIsInjuryApplied(false); 
      return;
    }

    setIsInjuryApplied(false); 
    setResolvedInjuryEffect(null);
    const warriorName = selectedPostBattleMiniature.name;
    let currentEffect: ResolvedInjuryType | null = null;
    let resultText = ''; 
    let detailsText = '';
    const d6 = () => Math.floor(Math.random() * 6) + 1;

    const isHeroType = selectedPostBattleMiniature.category === 'Hero';

    if (isHeroType) {
      const roll1 = d6(); 
      const roll2 = d6(); 
      const totalRoll = roll1 + roll2;
      detailsText = `Hero ${warriorName} rolled: ${roll1} + ${roll2} = ${totalRoll}. `;
      switch (totalRoll) {
        case 2: case 3: resultText = 'DEAD'; currentEffect = { type: 'Dead', notes: 'DEAD', isDead: true }; break;
        case 4: resultText = 'Multiple Injuries (Roll D3+1 more times - simplified)'; currentEffect = { type: 'MultipleInjuries', notes: resultText }; break;
        case 5:
          const sir = d6(); 
          detailsText += ` Serious Injury sub-roll: ${sir}.`;
          if (sir <= 2) { resultText = 'Serious Injury: -1 Strength (min 1)'; currentEffect = { type: 'SeriousInjury_S', notes: resultText, statChanges: { S: -1 } }; }
          else if (sir <= 4) { resultText = 'Serious Injury: -1 Toughness (min 1)'; currentEffect = { type: 'SeriousInjury_T', notes: resultText, statChanges: { T: -1 } }; }
          else { resultText = 'Serious Injury: -1 Attack (min 1)'; currentEffect = { type: 'SeriousInjury_A', notes: resultText, statChanges: { A: -1 } }; }
          break;
        case 6: resultText = 'Leg Wound: -1 Movement (min 1)'; currentEffect = { type: 'LegWound', notes: resultText, statChanges: { M: -1 } }; break;
        case 7: resultText = 'Arm Wound: -1 WS or -1 BS (player choice)'; currentEffect = { type: 'ArmWound', notes: resultText, statChanges: { WS: -1 } }; break; // Player choice needs UI
        case 8: resultText = 'Head Wound: -1 Initiative (min 1)'; currentEffect = { type: 'HeadWound', notes: resultText, statChanges: { I: -1 } }; break;
        case 9: resultText = 'Full Recovery'; currentEffect = { type: 'FullRecovery', notes: resultText, newCurrentWounds: selectedPostBattleMiniature.W }; break;
        case 10: resultText = 'Impressive Scar: +1 Ld (max 10)'; currentEffect = { type: 'ImpressiveScar', notes: resultText, statChanges: { Ld: 1 } }; break;
        case 11: case 12: resultText = 'Full Recovery'; currentEffect = { type: 'FullRecovery', notes: resultText, newCurrentWounds: selectedPostBattleMiniature.W }; break;
        default: resultText = 'Unexpected roll!'; currentEffect = { type: 'Unexpected', notes: resultText };
      }
    } else { // Henchman or any other non-Hero category (default)
      const roll = d6(); 
      detailsText = `${selectedPostBattleMiniature.category} ${warriorName} rolled: ${roll}. (Using Henchman Table) `;
      switch (roll) {
        case 1: resultText = 'DEAD'; currentEffect = { type: 'Dead', notes: 'DEAD', isDead: true }; break;
        case 2: resultText = 'Serious Injury: -1 Wound'; currentEffect = { type: 'Hench_SeriousWound', notes: resultText }; break; // Effectively means they might die if W becomes 0
        case 3: resultText = 'Leg Wound: -1 M (min 1)'; currentEffect = { type: 'LegWound', notes: resultText, statChanges: { M: -1 } }; break;
        case 4: resultText = 'Arm Wound: -1 WS or -1 BS'; currentEffect = { type: 'ArmWound', notes: resultText, statChanges: { WS: -1 } }; break; // Player choice needs UI
        case 5: resultText = 'Head Wound: -1 I (min 1)'; currentEffect = { type: 'HeadWound', notes: resultText, statChanges: { I: -1 } }; break;
        case 6: resultText = 'Soldier On: Full Recovery'; currentEffect = { type: 'SoldierOn', notes: resultText, newCurrentWounds: selectedPostBattleMiniature.W }; break;
        default: resultText = 'Unexpected roll!'; currentEffect = { type: 'Unexpected', notes: resultText };
      }
    }
    setRollDetails(detailsText); 
    setInjuryResult(resultText); 
    setResolvedInjuryEffect(currentEffect);
  };

  const handleApplyInjury = async () => {
    if (!selectedInjuryMiniature || !resolvedInjuryEffect || !principalWarbandId) {
      toast({ title: "Error", description: "No warrior or injury effect to apply.", variant: "destructive" }); return;
    }
    if (isInjuryApplied) {
      toast({ title: "Already Applied", description: "This injury has been applied.", variant: "default" }); return;
    }
    let updatedMini: Miniature = { ...selectedInjuryMiniature };
    let isDead = resolvedInjuryEffect.isDead || false;

    if (resolvedInjuryEffect.statChanges) {
      for (const key in resolvedInjuryEffect.statChanges) {
        const statKey = key as keyof NonNullable<ResolvedInjuryType['statChanges']>;
        const change = resolvedInjuryEffect.statChanges[statKey] || 0;
        if (statKey === 'Ld') updatedMini[statKey] = Math.min(10, Math.max(1, (updatedMini[statKey] || 0) + change));
        else updatedMini[statKey] = Math.max(1, (updatedMini[statKey] || 0) + change);
      }
    }
    if (resolvedInjuryEffect.type === 'Hench_SeriousWound') {
      updatedMini.currentWounds = Math.max(0, updatedMini.currentWounds - 1);
      if (updatedMini.currentWounds === 0) isDead = true;
    }
    if (resolvedInjuryEffect.type === 'FullRecovery' || resolvedInjuryEffect.type === 'SoldierOn') {
      updatedMini.currentWounds = updatedMini.W;
    } else if (resolvedInjuryEffect.newCurrentWounds !== undefined) {
      updatedMini.currentWounds = resolvedInjuryEffect.newCurrentWounds;
      if (updatedMini.currentWounds <= 0 && updatedMini.W > 0) isDead = true;
    }
    updatedMini.injuries = resolvedInjuryEffect.notes;

    try {
      if (isDead) {
        await deleteMiniatureFromWarband(principalWarbandId, updatedMini.id);
        toast({ title: "Warrior Died", description: `${updatedMini.name} removed.`, variant: "destructive" });
        setSelectedInjuryMiniatureId(''); setSelectedInjuryMiniature(null); setResolvedInjuryEffect(null);
      } else {
        await updateMiniatureInWarband(principalWarbandId, updatedMini);
        toast({ title: "Injury Applied", description: `Changes saved for ${updatedMini.name}.` });
        setSelectedInjuryMiniature(updatedMini);
      }
      setIsInjuryApplied(true);
    } catch (error) {
      console.error("Error applying injury:", error);
      toast({ variant: "destructive", title: "Failed to Apply Injury", description: String(error) });
    }
  };

  const handleXpCalculation = () => {
    setIsXpApplied(false);
    if (!selectedPostBattleMiniature) { 
      alert("Please select a warrior using the main selector for XP calculation.");
      setCalculatedXp(0); setShowXpResult(false); return;
    }
    let currentXp = 0;
    if (xpSurvived) currentXp += 1;
    currentXp += Number(xpEnemiesOOA) || 0;
    if (xpLeaderSurvived) currentXp += 1;
    setCalculatedXp(currentXp); setShowXpResult(true);
  };

  const handleApplyXp = async () => {
    if (!selectedPostBattleMiniature || !showXpResult || !principalWarbandId ) {
      toast({ title: "Cannot Apply XP", description: "Ensure a warrior is selected and XP is calculated.", variant: "destructive" }); return;
    }
    if (isXpApplied) {
      toast({ title: "XP already applied for this calculation." }); return;
    }
     if (calculatedXp < 0) {
        toast({ title: "Invalid XP", description: "Calculated XP is negative.", variant: "destructive" }); return;
    }
    const updatedMini: Miniature = {
      ...selectedPostBattleMiniature,
      experience: (selectedPostBattleMiniature.experience || 0) + calculatedXp,
    };
    // The local selectedXpMiniature state is gone, so we need to ensure the principalMiniatures array
    // (and thus selectedPostBattleMiniature derived from it) is updated if we want to see the change immediately
    // in the UI without re-selecting. This happens via the updateMiniatureInWarband call which should trigger
    // a refresh of warbands data, cascading to principalMiniatures.
    console.log(`XP for ${updatedMini.name} is now ${updatedMini.experience}. Check for advancement.`);
    try {
      await updateMiniatureInWarband(principalWarbandId, updatedMini);
      toast({ title: "XP Applied!", description: `${calculatedXp} XP added to ${updatedMini.name}. Total: ${updatedMini.experience} XP.` });
      // setSelectedXpMiniature(updatedMini); // Removed: selectedPostBattleMiniature will update via context/props
      setIsXpApplied(true);
    } catch (error) {
      console.error("Error applying XP:", error);
      toast({ variant: "destructive", title: "Failed to Apply XP", description: String(error) });
    }
  };

  const handleWyrdstoneRoll = () => {
    setIsWyrdstoneApplied(false);
    const numHeroes = Number(survivingHeroes) || 0;
    if (numHeroes <= 0) {
      alert("Please enter a valid number of surviving heroes (1 or more).");
      setShowWyrdstoneResult(false); setExplorationRollDetails(''); setWyrdstoneFound(0); return;
    }
    let shards = 0; const rolls: number[] = [];
    const d6 = () => Math.floor(Math.random() * 6) + 1;
    for (let i = 0; i < numHeroes; i++) { const roll = d6(); rolls.push(roll); if (roll >= 4) shards++; }
    setExplorationRollDetails(`Rolls: ${rolls.join(', ')}`); setWyrdstoneFound(shards); setShowWyrdstoneResult(true);
  };

  const handleApplyWyrdstone = async () => {
    if (!principalWarbandId || !showWyrdstoneResult) {
      toast({ title: "Cannot Apply Wyrdstone", description: "Ensure exploration roll is made.", variant: "destructive" }); return;
    }
    if (isWyrdstoneApplied) {
      toast({ title: "Wyrdstone already applied for this roll." }); return;
    }
    if (wyrdstoneFound < 0) {
        toast({ title: "Invalid Amount", description: "Cannot add negative wyrdstone.", variant: "destructive" }); return;
    }
    const currentWarband = warbands.find(wb => wb.id === principalWarbandId);
    if (!currentWarband) {
      toast({ title: "Error", description: "Principal warband not found.", variant: "destructive" }); return;
    }
    const newTotalWyrdstone = (currentWarband.wyrdstoneShards || 0) + wyrdstoneFound;
    try {
      await updateWarband({ id: principalWarbandId, wyrdstoneShards: newTotalWyrdstone });
      toast({ title: "Wyrdstone Added!", description: `${wyrdstoneFound} shard(s) added to stash. Total: ${newTotalWyrdstone}.` });
      setIsWyrdstoneApplied(true);
      // Update local principalWarband state to reflect change immediately
      setPrincipalWarband(prev => prev ? { ...prev, wyrdstoneShards: newTotalWyrdstone } : null);
    } catch (error) {
      console.error("Error adding wyrdstone:", error);
      toast({ variant: "destructive", title: "Failed to Add Wyrdstone", description: String(error) });
    }
  };

  const handleSellWyrdstone = async (sellerType: 'merchant' | 'blackHand') => {
    if (!principalWarband || !principalWarbandId) {
      toast({ title: "Error", description: "Principal warband not loaded.", variant: "destructive" }); return;
    }
    if (shardsToSell <= 0) {
      toast({ title: "No Shards to Sell", description: "Please enter a valid number of shards.", variant: "destructive" }); return;
    }
    if (shardsToSell > (principalWarband.wyrdstoneShards || 0)) {
      toast({ title: "Not Enough Shards", description: `You only have ${principalWarband.wyrdstoneShards || 0} shards.`, variant: "destructive" }); return;
    }

    let totalGoldEarned = 0;
    const priceRolls: string[] = [];
    const d6 = () => Math.floor(Math.random() * 6) + 1;

    for (let i = 0; i < shardsToSell; i++) {
      const basePrice = d6();
      let finalPrice = basePrice;
      let rollDetail = `${basePrice}gc`;

      if (sellerType === 'blackHand') {
        finalPrice += 5;
        rollDetail = `${finalPrice}gc (${basePrice}+5)`;
      }
      totalGoldEarned += finalPrice;
      priceRolls.push(rollDetail);
    }

    setGoldEarnedFromSale(totalGoldEarned);
    const sellerName = sellerType === 'blackHand' ? 'Black Hand' : 'Merchant';
    setSaleRollDetails(`Prices per shard (${sellerName}): ${priceRolls.join(', ')}.`);

    const newWyrdstoneCount = (principalWarband.wyrdstoneShards || 0) - shardsToSell;
    const newTreasureCount = (principalWarband.treasure || 0) + totalGoldEarned;

    setFinalTreasureForDisplay(newTreasureCount); // For accurate display in current render
    setFinalShardsForDisplay(newWyrdstoneCount); // For accurate display

    try {
      await updateWarband({
        id: principalWarbandId,
        wyrdstoneShards: newWyrdstoneCount,
        treasure: newTreasureCount
      });
      toast({
        title: "Wyrdstone Sold!",
        description: `Sold ${shardsToSell} shard(s) for ${totalGoldEarned}gc.`
      });
      setPrincipalWarband(prev => prev ? {...prev, wyrdstoneShards: newWyrdstoneCount, treasure: newTreasureCount } : null);
      setShardsToSell(0);
      setShowSaleResult(true); // Show result only after successful save
    } catch (error) {
      toast({ variant: "destructive", title: "Failed to Sell Wyrdstone", description: String(error) });
      setShowSaleResult(false); // Don't show results if save failed
    }
  };


  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 py-8">
      <header className="mb-6 md:mb-10">
        <h1 className="text-4xl lg:text-5xl font-bold text-primary tracking-tight font-title">Post-Battle Sequence</h1>
        <p className="text-lg text-muted-foreground mt-1 sm:mt-2">Resolve the aftermath of your skirmish.</p>
      </header>

      {/* Global Warrior Selector and Display Area */}
      <div className="flex flex-col md:flex-row gap-6 mb-8 p-4 border rounded-lg shadow-sm bg-card">
        {/* Global Warrior Selector Area */}
        <div className="flex-1 space-y-2 md:w-1/3">
          <Label htmlFor="globalWarriorSelect" className="text-lg font-semibold">Select Warrior for Post-Battle</Label>
          <Select
            value={selectedPostBattleMiniatureId || ''}
            onValueChange={(value) => {
              setSelectedPostBattleMiniatureId(value);
              const mini = principalMiniatures.find(m => m.id === value);
              // Sync with existing injury and XP states
              setSelectedInjuryMiniatureId(value || ''); // Keep for Injury section until it's fully refactored
              setSelectedInjuryMiniature(mini || null);   // Keep for Injury section
              // setSelectedXpMiniatureId(value || ''); // Removed
              // setSelectedXpMiniature(mini || null);   // Removed

              // Reset dependent states
              setInjuryResult(''); setRollDetails(''); setResolvedInjuryEffect(null); setIsInjuryApplied(false);
              setCalculatedXp(0); setShowXpResult(false); setIsXpApplied(false);
              // Also reset XP specific inputs
              setXpSurvived(false);
              setXpLeaderSurvived(false);
              setXpEnemiesOOA(0);
              // Potentially reset other states like warriorType if it depends on the selected miniature's category - warriorType state is now removed.
              // if (mini) {
              // Example: setWarriorType(mini.category === 'Hero' || mini.category === 'Henchman' ? mini.category : 'Hero');
              // } else {
              // setWarriorType('Hero');
              // }
            }}
            disabled={warbandsLoading || principalMiniatures.length === 0}
          >
            <SelectTrigger id="globalWarriorSelect" className="bg-background">
              <SelectValue placeholder="Select a warrior..." />
            </SelectTrigger>
            <SelectContent>
              {principalMiniatures.length === 0 && <SelectItem value="-" disabled>No miniatures available</SelectItem>}
              {principalMiniatures.map(mini => (
                <SelectItem key={mini.id} value={mini.id}>
                  {mini.name} ({mini.race}) - {mini.category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
           {selectedPostBattleMiniatureId && !selectedPostBattleMiniature && <p className="text-xs text-orange-500">Loading warrior details...</p>}
        </div>

        {/* Selected Warrior Display Area */}
        <div className="flex-1 md:w-2/3 p-4 bg-background/50 rounded-md border">
          {selectedPostBattleMiniature ? (
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded overflow-hidden border shadow">
                <Image
                  src={selectedPostBattleMiniature.imageUrl || '/images/placeholder-mini.png'}
                  alt={selectedPostBattleMiniature.name}
                  fill
                  style={{ objectFit: 'cover' }}
                  sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
                />
              </div>
              <div className="flex-grow">
                <h3 className="text-xl font-bold text-primary">{selectedPostBattleMiniature.name}</h3>
                <p className="text-sm text-muted-foreground">{selectedPostBattleMiniature.race} - {selectedPostBattleMiniature.category}</p>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-x-2 gap-y-1 mt-2 text-sm">
                  {['M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld'].map(stat => (
                    <div key={stat} className="flex flex-col items-center p-1 bg-muted rounded-sm">
                      <span className="font-semibold">{stat}</span>
                      <span>{selectedPostBattleMiniature[stat as keyof Miniature]}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-sm">
                  Wounds: {selectedPostBattleMiniature.currentWounds} / {selectedPostBattleMiniature.W}
                </p>
                {selectedPostBattleMiniature.equippedItems && selectedPostBattleMiniature.equippedItems.length > 0 && (
                  <div className="mt-2">
                    <h4 className="text-xs font-semibold">Equipped:</h4>
                    <ul className="list-disc list-inside text-xs">
                      {selectedPostBattleMiniature.equippedItems.map(item => <li key={item.id}>{item.name}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">No warrior selected or details not available.</p>
          )}
        </div>
      </div>

      {warbandsLoading && <p>Loading warband data...</p>}
      {!warbandsLoading && !principalWarbandId && <p className="text-orange-500">No principal warband selected.</p>}
      {!warbandsLoading && principalWarbandId && !principalWarband && <p className="text-orange-500">Loading principal warband details...</p>}
      {!warbandsLoading && principalWarbandId && principalWarband && principalMiniatures.length === 0 && !selectedPostBattleMiniatureId && <p className="text-orange-500">Principal warband has no miniatures.</p>}

      {/* Main content cards area */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        {/* Injuries Card */}
        <Card className="md:col-span-1">
          <CardHeader><CardTitle className="text-2xl font-title text-accent">Injuries</CardTitle></CardHeader>
          <CardContent>
            {!selectedPostBattleMiniatureId && <p className="text-muted-foreground">Select a warrior above to manage injuries.</p>}
            {selectedPostBattleMiniatureId && !selectedInjuryMiniature && <p className="text-muted-foreground">Loading injury details for selected warrior...</p>}
            {selectedPostBattleMiniatureId && selectedInjuryMiniature && (
            <div className="space-y-4">
              {/* Warrior Selection for Injury is now implicitly handled by global selector */}
              {/* <p className="text-sm font-medium">Managing Injury for: <span className="text-primary">{selectedInjuryMiniature?.name}</span></p> */}
               <div className="grid grid-cols-1 sm:grid-cols-1 gap-4 items-end"> {/* Changed to single column as type selector is removed */}
                 <div>
                    <Label>Warrior</Label>
                    <Input 
                      value={selectedInjuryMiniature?.name ? `${selectedInjuryMiniature.name} (${selectedInjuryMiniature.category || 'N/A'})` : 'No warrior selected'} 
                      readOnly 
                      disabled 
                      className="bg-muted"
                    />
                 </div>
                {/* Warrior Type RadioGroup removed */}
              </div>
              <Button onClick={handleInjuryRoll} className="w-full sm:w-auto mt-4" disabled={!selectedInjuryMiniatureId || !selectedInjuryMiniature}>
                Roll for Injury for {selectedInjuryMiniature?.name}
              </Button>
              {rollDetails && (
                <div className="mt-4 p-3 bg-muted/50 rounded-md">
                  <p className="font-semibold text-sm">{rollDetails}</p>
                  <p className="text-lg text-primary">{injuryResult}</p>
                  {resolvedInjuryEffect && !isInjuryApplied && selectedInjuryMiniatureId && selectedInjuryMiniature && (
                    <Button onClick={handleApplyInjury} className="mt-2 w-full sm:w-auto" variant="destructive">Apply Injury to {selectedInjuryMiniature?.name}</Button>
                  )}
                  {isInjuryApplied && <p className="mt-2 text-green-600 font-semibold">Injury has been applied to {selectedInjuryMiniature?.name || 'warrior'}.</p>}
                </div>
              )}
            </div>
            )} {/* End conditional rendering for injury content */}
          </CardContent>
        </Card>

        {/* Experience Card */}
        <Card className="md:col-span-1">
          <CardHeader><CardTitle className="text-2xl font-title text-accent">Experience Points</CardTitle></CardHeader>
          <CardContent>
            {!selectedPostBattleMiniatureId && <p className="text-muted-foreground">Select a warrior above to assign experience.</p>}
            {selectedPostBattleMiniatureId && !selectedPostBattleMiniature && <p className="text-muted-foreground">Loading XP details for selected warrior...</p>}
            {selectedPostBattleMiniatureId && selectedPostBattleMiniature && (
            <div className="space-y-4">
              <div>
                <Label>Warrior</Label>
                <Input value={`${selectedPostBattleMiniature.name} (Current XP: ${selectedPostBattleMiniature.experience})`} readOnly disabled className="bg-muted"/>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox id="xpSurvived" checked={xpSurvived}
                  onCheckedChange={(cs) => { setXpSurvived(!!cs); setShowXpResult(false); setIsXpApplied(false); }}
                  disabled={!selectedPostBattleMiniature} />
                <Label htmlFor="xpSurvived" className={!selectedPostBattleMiniature ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer"}>Survived battle?</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox id="xpLeaderSurvived" checked={xpLeaderSurvived}
                  onCheckedChange={(cs) => { setXpLeaderSurvived(!!cs); setShowXpResult(false); setIsXpApplied(false); }}
                  disabled={!selectedPostBattleMiniature} />
                <Label htmlFor="xpLeaderSurvived" className={!selectedPostBattleMiniature ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer"}>Leader survived?</Label>
              </div>
              <div className="space-y-1">
                <Label htmlFor="xpEnemiesOOA" className={!selectedPostBattleMiniature ? "text-muted-foreground" : ""}>Enemies Out of Action</Label>
                <Input id="xpEnemiesOOA" type="number" value={xpEnemiesOOA}
                  onChange={(e) => { setXpEnemiesOOA(parseInt(e.target.value,10)||0); setShowXpResult(false); setIsXpApplied(false); }}
                  min="0" className="w-auto" disabled={!selectedPostBattleMiniature} />
              </div>
              <Button onClick={handleXpCalculation} className="w-full sm:w-auto" disabled={!selectedPostBattleMiniature}>Calculate XP for {selectedPostBattleMiniature.name}</Button>
              {showXpResult && selectedPostBattleMiniature && (
                <div className="mt-4 p-3 bg-muted/50 rounded-md">
                  <p className="font-semibold text-sm">XP Calculated for {selectedPostBattleMiniature.name}:</p>
                  <p className="text-lg text-primary">{calculatedXp} XP</p>
                  {!isXpApplied && calculatedXp >= 0 && (
                    <Button onClick={handleApplyXp} className="mt-2 w-full sm:w-auto">Confirm & Add XP to {selectedPostBattleMiniature.name}</Button>
                  )}
                  {isXpApplied && <p className="mt-2 text-green-600 font-semibold">XP has been applied for this calculation.</p>}
                </div>
              )}
            </div>
            )} {/* End conditional rendering for XP content */}
          </CardContent>
        </Card>

        {/* Exploration & Income Card - Spans full width on medium screens and up */}
        <Card className="md:col-span-2">
          <CardHeader><CardTitle className="text-2xl font-title text-accent">Exploration & Income</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-6">
              {/* Find Wyrdstone Section */}
              <div className="md:w-1/2 space-y-4">
                <h4 className="font-semibold text-lg">Find Wyrdstone</h4>
                <div className="space-y-1">
                  <Label htmlFor="survivingHeroes">Number of Surviving Heroes</Label>
                    <Input id="survivingHeroes" type="number" value={survivingHeroes}
                      onChange={(e) => {
                        setSurvivingHeroes(parseInt(e.target.value,10)||0);
                        setShowWyrdstoneResult(false);
                        setIsWyrdstoneApplied(false);
                      }}
                      min="0" className="w-auto" />
                </div>
                <Button onClick={handleWyrdstoneRoll} className="w-full sm:w-auto">Roll for Wyrdstone</Button>
                {showWyrdstoneResult && (
                  <div className="mt-4 p-3 bg-muted/50 rounded-md">
                    {explorationRollDetails && <p className="font-semibold text-sm">{explorationRollDetails}</p>}
                    <p className="text-lg text-primary">Wyrdstone Shards Found: {wyrdstoneFound}</p>
                    {!isWyrdstoneApplied && wyrdstoneFound >= 0 && (
                       <Button onClick={handleApplyWyrdstone} className="mt-2 w-full sm:w-auto">
                         Confirm & Add {wyrdstoneFound} Shard(s) to Stash
                       </Button>
                    )}
                    {isWyrdstoneApplied && <p className="mt-2 text-green-600 font-semibold">Wyrdstone has been added to stash for this roll.</p>}
                  </div>
                )}
              </div>

              {/* Sell Wyrdstone Sub-section */}
              <div className="md:w-1/2 space-y-4">
                <h4 className="font-semibold text-lg">Sell Wyrdstone</h4>
                <div className="flex items-center">
                  <Image src="/assets/img/icons/stone.png" alt="Wyrdstone Shard" width={32} height={32} className="mr-2" />
                  <span className="font-bold text-primary text-xl">{principalWarband?.wyrdstoneShards || 0}</span>
                </div>
                {/* New Shards to Sell Selector */}
                <div className="flex items-center justify-center my-4 space-x-3">
                  <button
                    onClick={() => {
                      setShardsToSell(prev => Math.max(0, prev - 1));
                      setShowSaleResult(false);
                    }}
                    disabled={shardsToSell === 0}
                    className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-8 h-8 text-red-600">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M18 12H6" />
                    </svg>
                  </button>
                  <span className="text-3xl font-title text-accent text-green-600 mx-4 tabular-nums">
                    {shardsToSell}
                  </span>
                  <button
                    onClick={() => {
                      setShardsToSell(prev => Math.min(principalWarband?.wyrdstoneShards || 0, prev + 1));
                      setShowSaleResult(false);
                    }}
                    disabled={shardsToSell >= (principalWarband?.wyrdstoneShards || 0) || !principalWarband}
                    className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-8 h-8 text-green-600">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m6-6H6" />
                    </svg>
                  </button>
                </div>
                <div className="flex w-full pt-2">
                  <button
                    onClick={() => handleSellWyrdstone('merchant')}
                    disabled={shardsToSell <= 0 || shardsToSell > (principalWarband?.wyrdstoneShards || 0) || !principalWarband}
                    className="w-1/2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 rounded-l-md"
                  >
                    <Image src="/assets/img/buttons/merchant_button.png" alt="Sell to Merchant" width={150} height={50} style={{ objectFit: 'contain', width: '100%' }} />
                  </button>
                  <button
                    onClick={() => handleSellWyrdstone('blackHand')}
                    disabled={shardsToSell <= 0 || shardsToSell > (principalWarband?.wyrdstoneShards || 0) || !principalWarband}
                    className="w-1/2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 rounded-r-md"
                  >
                    <Image src="/assets/img/buttons/blackhand_button.png" alt="Sell to Black Hand" width={150} height={50} style={{ objectFit: 'contain', width: '100%' }} />
                  </button>
                </div>
                {showSaleResult && (
                  <div className="mt-4 p-3 bg-muted/50 rounded-md">
                    {saleRollDetails && <p className="font-semibold text-sm">{saleRollDetails}</p>}
                    <p className="text-lg text-primary">Gold Earned: {goldEarnedFromSale}gc</p>
                    <p className="text-sm">New Treasury: {finalTreasureForDisplay}gc. Shards Remaining: {finalShardsForDisplay}</p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <footer className="mt-12 text-center text-sm text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} Ironboard. Resolve your battles.</p>
      </footer>
    </div>
  );
}
