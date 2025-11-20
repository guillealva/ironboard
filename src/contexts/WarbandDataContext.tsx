"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import type { Warband, Miniature, ShopItem, MiniatureRace } from '@/types/data';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './AuthContext';
import { db as firestoreInstance } from '@/lib/firebase';
import * as firestore from 'firebase/firestore';

interface WarbandDataContextType {
  warbands: Warband[];
  addWarband: (newWarbandData: Omit<Warband, 'id' | 'miniatures' | 'inventory' | 'treasure' | 'userId' | 'wyrdstoneShards' | 'experience'> & { treasure?: number; experience?: number }) => Promise<string | null>;
  updateWarband: (updatedWarband: Partial<Warband> & { id: string }) => Promise<void>;
  deleteWarband: (warbandId: string) => Promise<void>;
  addMiniatureToWarband: (warbandId: string, miniatureData: Omit<Miniature, 'id' | 'experience' | 'currentWounds' | 'skills'>) => Promise<void>;
  updateMiniatureInWarband: (warbandId: string, updatedMiniature: Miniature) => Promise<void>;
  deleteMiniatureFromWarband: (warbandId: string, miniatureId: string) => Promise<void>;
  updateWarbandTreasure: (warbandId: string, newTreasure: number) => Promise<void>;
  addItemsToWarbandInventory: (warbandId: string, itemsToAdd: ShopItem[]) => Promise<void>;
  equipItemToMiniature: (warbandId: string, miniatureId: string, itemToEquip: ShopItem, inventoryItemIndex: number) => Promise<void>;
  updateWarbandXP: (warbandId: string, newXpTrack: boolean[]) => Promise<void>;
  updateWarbandFactionReputation: (warbandId: string, newFactionReputation: any[]) => Promise<void>;
  updateWarbandAchievements: (warbandId: string, newAchievements: any[]) => Promise<void>;
  isLoading: boolean;
  isFirebaseReady: boolean; 
}

const WarbandDataContext = createContext<WarbandDataContextType | undefined>(undefined);

export const WarbandDataProvider = ({ children }: { children: ReactNode }) => {
  const [warbands, setWarbands] = useState<Warband[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { currentUser, loading: authLoading, isFirebaseReady: authFirebaseReady } = useAuth();

  useEffect(() => {
    if (!authFirebaseReady || !firestoreInstance || authLoading) {
      setIsLoading(authLoading);
      if (!authLoading) setWarbands([]);
      return;
    }

    if (!currentUser) {
      setWarbands([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const warbandsColRef = firestore.collection(firestoreInstance, "warbands");
    const q = firestore.query(warbandsColRef, firestore.where("userId", "==", currentUser.id));

    const unsubscribe = firestore.onSnapshot(q, (querySnapshot) => {
      const fetchedWarbands: Warband[] = [];
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        fetchedWarbands.push({
          id: docSnap.id,
          userId: data.userId || currentUser.id, 
          name: data.name || 'Unnamed Warband',
          race: data.race || 'Human', 
          miniatures: Array.isArray(data.miniatures) ? data.miniatures.map((mini: any) => ({
            id: mini.id || `mini-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`, 
            name: mini.name || 'Unnamed Mini',
            race: mini.race || 'Human',
            category: mini.category || 'Hero',
            M: Number(mini.M) || 0,
            WS: Number(mini.WS) || 0,
            BS: Number(mini.BS) || 0,
            S: Number(mini.S) || 0,
            T: Number(mini.T) || 0,
            W: Number(mini.W) || 0,
            I: Number(mini.I) || 0,
            A: Number(mini.A) || 0,
            Ld: Number(mini.Ld) || 0,
            abilities: mini.abilities || '',
            imageUrl: mini.imageUrl || `https://placehold.co/100x100.png?text=${(mini.name || 'M').charAt(0)}`,
            dataAiHint: mini.dataAiHint || `${mini.race || 'miniature'} character`,
            cost: Number(mini.cost) || 0,
            equippedItems: Array.isArray(mini.equippedItems) ? mini.equippedItems : [],
            experience: Number(mini.experience) || 0,
            currentWounds: Number(mini.currentWounds) || Number(mini.W) || 0,
            skills: Array.isArray(mini.skills) ? mini.skills : [],
            notes: mini.notes || '',
            injuries: mini.injuries || '',
          })) : [],
          treasure: Number(data.treasure) || 0,
          inventory: Array.isArray(data.inventory) ? data.inventory : [],
          imageUrl: data.imageUrl || `https://placehold.co/300x200.png?text=${encodeURIComponent(data.name || 'Warband')}`,
          description: data.description || '',
          wyrdstoneShards: Number(data.wyrdstoneShards) || 0,
          experience: Number(data.experience) || 0,
          xpTrack: Array.isArray(data.xpTrack) && data.xpTrack.length === 30 ? data.xpTrack : Array(30).fill(false),
          achievements: Array.isArray(data.achievements) && data.achievements.length === 5 ? data.achievements : [
            { id: 'ach1', title: 'First Blood', description: 'Win your first battle.', unlocked: false },
            { id: 'ach2', title: 'Veteran', description: 'Reach 10 experience points.', unlocked: false },
            { id: 'ach3', title: 'Treasurer', description: 'Amass 100 gold coins.', unlocked: false },
            { id: 'ach4', title: 'Explorer', description: 'Discover 5 wyrdstone shards.', unlocked: false },
            { id: 'ach5', title: 'Legend', description: 'Reach 25 experience points.', unlocked: false },
          ],
          factionReputation: Array.isArray(data.factionReputation) && data.factionReputation.length === 3 ? data.factionReputation.map(f => ({...f, imageUrl: f.imageUrl || `https://placehold.co/80x80.png?text=${f.name.charAt(0)}`})) : [
            { id: 'city_guards', name: 'City Guards', points: 0, imageUrl: 'https://placehold.co/80x80.png?text=Guard' },
            { id: 'remaining_children', name: 'The Remaining Children', points: 0, imageUrl: 'https://placehold.co/80x80.png?text=Child' },
            { id: 'fighters_guild', name: 'Fighters Guild', points: 0, imageUrl: 'https://placehold.co/80x80.png?text=Guild' },
          ],
        } as Warband);
      });
      setWarbands(fetchedWarbands);
      setIsLoading(false);
    }, (error) => {
      console.error("WarbandDataContext: Error listening to warbands collection:", error);
      toast({ variant: "destructive", title: "Real-time Error", description: "Could not listen for warband updates." });
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser, authLoading, toast, authFirebaseReady]);


  const addWarband = useCallback(async (newWarbandData: Omit<Warband, 'id' | 'miniatures' | 'inventory' | 'treasure' | 'userId' | 'wyrdstoneShards' | 'experience'> & { treasure?: number; experience?: number }) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) {
      toast({ variant: "destructive", title: "Not Logged In or DB Error", description: "Action requires login and database connection." });
      return null;
    }
    const warbandToAdd: Omit<Warband, 'id'> = {
      ...newWarbandData,
      userId: currentUser.id,
      miniatures: [],
      inventory: [],
      treasure: newWarbandData.treasure !== undefined ? Number(newWarbandData.treasure) : 500,
      imageUrl: newWarbandData.imageUrl || `https://placehold.co/300x200.png?text=${encodeURIComponent(newWarbandData.name || 'Warband')}`,
      description: newWarbandData.description || '',
      wyrdstoneShards: 0,
      experience: 0,
      xpTrack: Array(30).fill(false),
      achievements: [
        { id: 'ach1', title: 'First Blood', description: 'Win your first battle.', unlocked: false },
        { id: 'ach2', title: 'Veteran', description: 'Reach 10 experience points.', unlocked: false },
        { id: 'ach3', title: 'Treasurer', description: 'Amass 100 gold coins.', unlocked: false },
        { id: 'ach4', title: 'Explorer', description: 'Discover 5 wyrdstone shards.', unlocked: false },
        { id: 'ach5', title: 'Legend', description: 'Reach 25 experience points.', unlocked: false },
      ],
      factionReputation: [
        { id: 'city_guards', name: 'City Guards', points: 0, imageUrl: 'https://placehold.co/80x80.png?text=Guard' },
        { id: 'remaining_children', name: 'The Remaining Children', points: 0, imageUrl: 'https://placehold.co/80x80.png?text=Child' },
        { id: 'fighters_guild', name: 'Fighters Guild', points: 0, imageUrl: 'https://placehold.co/80x80.png?text=Guild' },
      ]
    };
    setIsLoading(true);
    try {
      const docRef = await firestore.addDoc(firestore.collection(firestoreInstance, "warbands"), warbandToAdd);
      setWarbands(prevWarbands => [...prevWarbands, { id: docRef.id, ...warbandToAdd } as Warband]);
      toast({ title: "Warband Mustered!", description: `${newWarbandData.name} is ready for battle.` });
      return docRef.id;
    } catch (error) {
      console.error("Error adding warband to Firestore:", error);
      toast({ variant: "destructive", title: "Creation Failed", description: "Could not create warband." });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, toast, authFirebaseReady]);

  const updateWarband = useCallback(async (updatedWarbandData: Partial<Warband> & { id: string }) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
    const warbandToUpdate = warbands.find(wb => wb.id === updatedWarbandData.id);
    if (!warbandToUpdate || warbandToUpdate.userId !== currentUser.id) {
      toast({ variant: "destructive", title: "Unauthorized", description: "You can only update your own warbands." });
      return;
    }
    
    const { id, ...dataToUpdate } = updatedWarbandData;
    if (dataToUpdate.treasure !== undefined) dataToUpdate.treasure = Number(dataToUpdate.treasure);
    if (dataToUpdate.wyrdstoneShards !== undefined) dataToUpdate.wyrdstoneShards = Number(dataToUpdate.wyrdstoneShards);
    if (dataToUpdate.experience !== undefined) dataToUpdate.experience = Number(dataToUpdate.experience);
    if (dataToUpdate.miniatures && !Array.isArray(dataToUpdate.miniatures)) dataToUpdate.miniatures = [];
    else if (dataToUpdate.miniatures) {
        dataToUpdate.miniatures = dataToUpdate.miniatures.map(mini => ({
            ...mini,
            experience: Number(mini.experience) || 0,
            currentWounds: Number(mini.currentWounds) || Number(mini.W) || 0,
            skills: Array.isArray(mini.skills) ? mini.skills : [],
            notes: mini.notes || '',
            equippedItems: Array.isArray(mini.equippedItems) ? mini.equippedItems : [],
        }));
    }
    if (dataToUpdate.inventory && !Array.isArray(dataToUpdate.inventory)) dataToUpdate.inventory = [];


    setIsLoading(true);
    try {
      const warbandDocRef = firestore.doc(firestoreInstance, "warbands", id);
      await firestore.updateDoc(warbandDocRef, dataToUpdate);
      setWarbands(prevWarbands =>
        prevWarbands.map(wb => (wb.id === id ? { ...wb, ...dataToUpdate } as Warband : wb))
      ); 
      toast({ title: "Warband Updated", description: `${dataToUpdate.name || warbandToUpdate.name} details revised.` });
    } catch (error) {
      console.error("Error updating warband in Firestore:", error);
      toast({ variant: "destructive", title: "Update Failed", description: "Could not update warband." });
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);

  const deleteWarband = useCallback(async (warbandId: string) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
    const warbandToDelete = warbands.find(wb => wb.id === warbandId);
    if (!warbandToDelete || warbandToDelete.userId !== currentUser.id) {
        toast({ variant: "destructive", title: "Unauthorized", description: "You can only delete your own warbands." });
        return;
    }
    setIsLoading(true);
    try {
      await firestore.deleteDoc(firestore.doc(firestoreInstance, "warbands", warbandId));
      setWarbands(prevWarbands => prevWarbands.filter(wb => wb.id !== warbandId)); 
      toast({ title: "Warband Disbanded", variant: "destructive" });
    } catch (error) {
       console.error("Error deleting warband from Firestore:", error);
       toast({ variant: "destructive", title: "Deletion Failed", description: "Could not delete warband." });
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);

  const addMiniatureToWarband = useCallback(async (warbandId: string, miniatureData: Omit<Miniature, 'id' | 'experience' | 'currentWounds' | 'skills'>) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
    const warband = warbands.find(wb => wb.id === warbandId);
    if (!warband || warband.userId !== currentUser.id) {
        toast({ variant: "destructive", title: "Recruitment Failed: Invalid Warband", description: "The selected warband could not be found or you're not authorized to modify it." }); return;
    }
    const miniatureCost = miniatureData.cost === undefined ? 0 : Number(miniatureData.cost);
    if (warband.treasure < miniatureCost) {
        toast({ variant: "destructive", title: "Recruitment Failed: Insufficient Treasure", description: `Your warband has ${warband.treasure}gc, but needs ${miniatureCost}gc to recruit this miniature.` });
        return;
    }
    const newMiniature: Miniature = {
        ...miniatureData,
        id: `mini-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`, 
        equippedItems: miniatureData.equippedItems || [], 
        cost: miniatureCost,
        imageUrl: miniatureData.imageUrl || `https://placehold.co/100x100.png?text=${encodeURIComponent(miniatureData.name.charAt(0) || 'M')}`,
        dataAiHint: miniatureData.dataAiHint || `${miniatureData.race} character`,
        experience: 0,
        currentWounds: Number(miniatureData.W) || 0,
        skills: [],
        notes: miniatureData.notes || '',
        injuries: miniatureData.injuries || '',
    };
    setIsLoading(true);
    try {
        const warbandDocRef = firestore.doc(firestoreInstance, "warbands", warbandId);
        await firestore.updateDoc(warbandDocRef, {
            miniatures: firestore.arrayUnion(newMiniature),
            treasure: warband.treasure - miniatureCost
        });
        setWarbands(prev => prev.map(wb => wb.id === warbandId ? {
            ...wb,
            miniatures: [...wb.miniatures, newMiniature],
            treasure: wb.treasure - miniatureCost
        } : wb));
        toast({ title: "Miniature Recruited!", description: `${newMiniature.name} joined ${warband.name}. Cost: ${miniatureCost}gc.` });
    } catch (error) {
        console.error("Error adding miniature to Firestore:", error);
        toast({ variant: "destructive", title: "Recruitment Failed" });
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);

  const updateMiniatureInWarband = useCallback(async (warbandId: string, updatedMiniature: Miniature) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
    const warband = warbands.find(wb => wb.id === warbandId);
    if (!warband || warband.userId !== currentUser.id) {
        toast({ variant: "destructive", title: "Unauthorized", description: "Cannot modify this warband's miniatures." }); return;
    }
    const updatedMiniaturesArray = warband.miniatures.map(mini =>
        mini.id === updatedMiniature.id ? {
            ...updatedMiniature,
            cost: Number(updatedMiniature.cost) || 0,
            experience: Number(updatedMiniature.experience) || 0,
            currentWounds: Number(updatedMiniature.currentWounds) || Number(updatedMiniature.W) || 0,
            skills: Array.isArray(updatedMiniature.skills) ? updatedMiniature.skills : [],
            notes: updatedMiniature.notes || '',
            injuries: updatedMiniature.injuries || '',
            equippedItems: Array.isArray(updatedMiniature.equippedItems) ? updatedMiniature.equippedItems : [],
        } : mini
    );
    try {
        const warbandDocRef = firestore.doc(firestoreInstance, "warbands", warbandId);
        await firestore.updateDoc(warbandDocRef, { miniatures: updatedMiniaturesArray });
        setWarbands(prev => prev.map(wb => wb.id === warbandId ? { ...wb, miniatures: updatedMiniaturesArray } : wb));
    } catch (error) {
        console.error("Error updating miniature in Firestore:", error);
        toast({ variant: "destructive", title: "Update Failed" });
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);

  const deleteMiniatureFromWarband = useCallback(async (warbandId: string, miniatureId: string) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
    const warband = warbands.find(wb => wb.id === warbandId);
    if (!warband || warband.userId !== currentUser.id) {
        toast({ variant: "destructive", title: "Unauthorized", description: "Cannot modify this warband's miniatures." }); return;
    }
    const miniatureToReturn = warband.miniatures.find(mini => mini.id === miniatureId);
    const costToReturn = miniatureToReturn ? Number(miniatureToReturn.cost) : 0;

    const updatedMiniaturesArray = warband.miniatures.filter(mini => mini.id !== miniatureId);
    setIsLoading(true);
    try {
        const warbandDocRef = firestore.doc(firestoreInstance, "warbands", warbandId);
        await firestore.updateDoc(warbandDocRef, {
            miniatures: updatedMiniaturesArray,
            treasure: warband.treasure + costToReturn 
        });
        setWarbands(prev => prev.map(wb => wb.id === warbandId ? { 
            ...wb, 
            miniatures: updatedMiniaturesArray,
            treasure: wb.treasure + costToReturn
        } : wb)); 
        toast({ title: "Miniature Dismissed", description: `Cost of ${costToReturn}gc returned to treasury.`, variant: "default" });
    } catch (error) {
        console.error("Error deleting miniature from Firestore:", error);
        toast({ variant: "destructive", title: "Deletion Failed" });
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);

  const updateWarbandTreasure = useCallback(async (warbandId: string, newTreasure: number) => {
     if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
     const warbandToUpdate = warbands.find(wb => wb.id === warbandId);
     if (!warbandToUpdate || warbandToUpdate.userId !== currentUser.id) {
        toast({ variant: "destructive", title: "Unauthorized", description: "Cannot update treasure for this warband." });
        return;
    }
    setIsLoading(true);
    try {
      const warbandDocRef = firestore.doc(firestoreInstance, "warbands", warbandId);
      await firestore.updateDoc(warbandDocRef, { treasure: Number(newTreasure) });
      setWarbands(prevWarbands =>
        prevWarbands.map(wb => (wb.id === warbandId ? { ...wb, treasure: Number(newTreasure) } : wb)) 
      );
    } catch (error) {
      console.error("Error updating treasure in Firestore:", error);
      toast({ variant: "destructive", title: "Treasure Update Failed" });
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);

  const addItemsToWarbandInventory = useCallback(async (warbandId: string, itemsToAdd: ShopItem[]) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
    const warbandToUpdate = warbands.find(wb => wb.id === warbandId);
    if (!warbandToUpdate || warbandToUpdate.userId !== currentUser.id) {
        toast({ variant: "destructive", title: "Unauthorized", description: "Cannot add items to this inventory." });
        return;
    }
    setIsLoading(true);
    try {
      const warbandDocRef = firestore.doc(firestoreInstance, "warbands", warbandId);
      await firestore.updateDoc(warbandDocRef, { inventory: firestore.arrayUnion(...itemsToAdd) });
      setWarbands(prevWarbands =>
        prevWarbands.map(wb => (wb.id === warbandId ? { ...wb, inventory: [...wb.inventory, ...itemsToAdd] } : wb)) 
      );
    } catch (error) {
      console.error("Error adding items to inventory in Firestore:", error);
      toast({ variant: "destructive", title: "Inventory Update Failed" });
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);

  const equipItemToMiniature = useCallback(async (warbandId: string, miniatureId: string, itemToEquip: ShopItem, inventoryItemIndex: number) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
    const warband = warbands.find(wb => wb.id === warbandId);
    if (!warband || warband.userId !== currentUser.id) {
      toast({ variant: "destructive", title: "Unauthorized", description: "Cannot equip items in this warband." });
      return;
    }
    
    const newInventory = [...warband.inventory];
    if (inventoryItemIndex < 0 || inventoryItemIndex >= newInventory.length || newInventory[inventoryItemIndex].id !== itemToEquip.id) {
      console.error("Equip Error: Item mismatch or index out of bounds.", {inventoryItemIndex, itemToEquipId: itemToEquip.id, inventory: newInventory});
      toast({variant: "destructive", title: "Equip Error", description: "Item not found in inventory at expected position."});
      return;
    }
    newInventory.splice(inventoryItemIndex, 1); 

    const finalMiniatures = warband.miniatures.map(mini => {
        if (mini.id === miniatureId) {
            return {
                ...mini,
                equippedItems: [...(mini.equippedItems || []), itemToEquip] 
            };
        }
        return mini;
    });

    setIsLoading(true);
    try {
      const warbandDocRef = firestore.doc(firestoreInstance, "warbands", warbandId);
      await firestore.updateDoc(warbandDocRef, {
        inventory: newInventory,
        miniatures: finalMiniatures
      });
      
      setWarbands(prevWarbands => prevWarbands.map(wb => {
        if (wb.id === warbandId) {
          return { ...wb, inventory: newInventory, miniatures: finalMiniatures };
        }
        return wb;
      }));
      toast({ title: "Item Equipped", description: `${itemToEquip.name} equipped to ${warband.miniatures.find(m=>m.id === miniatureId)?.name}.` });
    } catch (error) {
      console.error("Error equipping item in Firestore:", error);
      toast({ variant: "destructive", title: "Equip Failed" });
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);

  const updateWarbandXP = useCallback(async (warbandId: string, newXpTrack: boolean[]) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
    const warbandToUpdate = warbands.find(wb => wb.id === warbandId);
    if (!warbandToUpdate || warbandToUpdate.userId !== currentUser.id) {
        toast({ variant: "destructive", title: "Unauthorized", description: "Cannot update XP for this warband." });
        return;
    }
    const newExperience = newXpTrack.filter(Boolean).length;
    setIsLoading(true);
    try {
      const warbandDocRef = firestore.doc(firestoreInstance, "warbands", warbandId);
      await firestore.updateDoc(warbandDocRef, { xpTrack: newXpTrack, experience: newExperience });
      setWarbands(prevWarbands =>
        prevWarbands.map(wb => (wb.id === warbandId ? { ...wb, xpTrack: newXpTrack, experience: newExperience } : wb))
      );
    } catch (error) {
      console.error("Error updating XP in Firestore:", error);
      toast({ variant: "destructive", title: "XP Update Failed" });
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);

  const updateWarbandFactionReputation = useCallback(async (warbandId: string, newFactionReputation: any[]) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
    const warbandToUpdate = warbands.find(wb => wb.id === warbandId);
    if (!warbandToUpdate || warbandToUpdate.userId !== currentUser.id) {
        toast({ variant: "destructive", title: "Unauthorized", description: "Cannot update reputation for this warband." });
        return;
    }
    setIsLoading(true);
    try {
      const warbandDocRef = firestore.doc(firestoreInstance, "warbands", warbandId);
      await firestore.updateDoc(warbandDocRef, { factionReputation: newFactionReputation });
      setWarbands(prevWarbands =>
        prevWarbands.map(wb => (wb.id === warbandId ? { ...wb, factionReputation: newFactionReputation } : wb))
      );
    } catch (error) {
      console.error("Error updating faction reputation in Firestore:", error);
      toast({ variant: "destructive", title: "Reputation Update Failed" });
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);

  const updateWarbandAchievements = useCallback(async (warbandId: string, newAchievements: any[]) => {
    if (!currentUser || !firestoreInstance || !authFirebaseReady) { toast({ variant: "destructive", title: "Unauthorized or DB Error" }); return; }
    const warbandToUpdate = warbands.find(wb => wb.id === warbandId);
    if (!warbandToUpdate || warbandToUpdate.userId !== currentUser.id) {
        toast({ variant: "destructive", title: "Unauthorized", description: "Cannot update achievements for this warband." });
        return;
    }
    setIsLoading(true);
    try {
      const warbandDocRef = firestore.doc(firestoreInstance, "warbands", warbandId);
      await firestore.updateDoc(warbandDocRef, { achievements: newAchievements });
      setWarbands(prevWarbands =>
        prevWarbands.map(wb => (wb.id === warbandId ? { ...wb, achievements: newAchievements } : wb))
      );
    } catch (error) {
      console.error("Error updating achievements in Firestore:", error);
      toast({ variant: "destructive", title: "Achievements Update Failed" });
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, warbands, toast, authFirebaseReady]);


  return (
    <WarbandDataContext.Provider value={{
        warbands,
        addWarband,
        updateWarband,
        deleteWarband,
        addMiniatureToWarband,
        updateMiniatureInWarband,
        deleteMiniatureFromWarband,
        updateWarbandTreasure,
        addItemsToWarbandInventory,
        equipItemToMiniature,
        updateWarbandXP,
        updateWarbandFactionReputation,
        updateWarbandAchievements,
        isLoading: authLoading || isLoading, 
        isFirebaseReady: authFirebaseReady && !!firestoreInstance, 
      }}>
      {children}
    </WarbandDataContext.Provider>
  );
};

export const useWarbandData = (): WarbandDataContextType => {
  const context = useContext(WarbandDataContext);
  if (context === undefined) {
    throw new Error('useWarbandData must be used within a WarbandDataProvider');
  }
  return context;
};
