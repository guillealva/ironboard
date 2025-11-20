"use client";

import React, { useState, ChangeEvent, DragEvent, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { PlusCircle, Users, ShieldCheck, Coins, Edit3, Trash2, Eye, Package, Pencil, UploadCloud, Loader2, Minimize2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn, isMiniatureInjured } from '@/lib/utils';
import { usePrincipalWarband } from '@/contexts/PrincipalWarbandContext';
import { useWarbandData } from '@/contexts/WarbandDataContext';
import type { Warband, Miniature, ShopItem, WarbandRoster, RosterUnit } from '@/types/data';
import { RACES_LIST } from '@/types/data';
import { getAllWarbandRosters, getWarbandRosterByName, getWarbandRostersByRace } from '@/data/warbandRosters';
import { ScrollArea } from '@/components/ui/scroll-area';
import WarbandRosterContainer from '@/components/WarbandRosterContainer';
import { uploadImage } from '@/services/storageService';
import { useAuth } from '@/contexts/AuthContext';

const emptyWarbandForm: Omit<Warband, 'id' | 'miniatures' | 'inventory' | 'userId'> = {
  name: '',
  race: 'Human',
  description: '',
  imageUrl: '',
  treasure: 500, // Default starting treasure
  wyrdstoneShards: 0, // Default starting wyrdstone
  experience: 0, // Default starting experience
};

const emptyMiniatureForm: Omit<Miniature, 'id' | 'equippedItems' | 'experience' | 'currentWounds' | 'skills'> = {
  name: '',
  race: 'Human',
  M: 3, WS: 3, BS: 3, S: 3, T: 3, W: 1, I: 3, A: 1, Ld: 7,
  category: 'Hero',
  abilities: '',
  notes: '',
  injuries: '', // Add this line
  imageUrl: '',
  cost: 0,
};

export default function WarbandsPage() {
  const { currentUser } = useAuth();
  const { warbands, addWarband, updateWarband, deleteWarband, addMiniatureToWarband, updateMiniatureInWarband, deleteMiniatureFromWarband, isLoading: isWarbandDataLoading } = useWarbandData();
  const { principalWarbandId, setPrincipalWarbandId } = usePrincipalWarband();
  const { toast } = useToast();

  const [isAddWarbandDialogOpen, setIsAddWarbandDialogOpen] = useState(false);
  const [isEditWarbandDialogOpen, setIsEditWarbandDialogOpen] = useState(false);
  const [currentWarbandForm, setCurrentWarbandForm] = useState<Omit<Warband, 'id' | 'miniatures' | 'inventory' | 'userId'> | Warband>(emptyWarbandForm);
  const [warbandToDeleteId, setWarbandToDeleteId] = useState<string | null>(null);

  const [isRosterDialogOpen, setIsRosterDialogOpen] = useState(false);
  const [viewingWarbandRoster, setViewingWarbandRoster] = useState<Warband | null>(null);

  const [isAddMiniatureDialogOpen, setIsAddMiniatureDialogOpen] = useState(false);
  const [isEditMiniatureDialogOpen, setIsEditMiniatureDialogOpen] = useState(false);
  const [currentMiniatureForm, setCurrentMiniatureForm] = useState<Omit<Miniature, 'id' | 'equippedItems' | 'experience' | 'currentWounds' | 'skills'> | Miniature>(emptyMiniatureForm);
  const [miniatureToDelete, setMiniatureToDelete] = useState<{ warbandId: string; miniatureId: string } | null>(null);

  const [isDialogWarbandDragging, setIsDialogWarbandDragging] = useState(false);
  const dialogWarbandFileInputRef = useRef<HTMLInputElement>(null);
  const [selectedWarbandFile, setSelectedWarbandFile] = useState<File | null>(null);
  const [warbandImagePreview, setWarbandImagePreview] = useState<string | null>(null);

  const [isDialogMiniatureDragging, setIsDialogMiniatureDragging] = useState(false);
  const dialogMiniatureFileInputRef = useRef<HTMLInputElement>(null);
  const [selectedMiniatureFile, setSelectedMiniatureFile] = useState<File | null>(null);
  const [miniatureImagePreview, setMiniatureImagePreview] = useState<string | null>(null);

  const [recruitAnotherMiniature, setRecruitAnotherMiniature] = useState(false);

  const [isUploading, setIsUploading] = useState(false);

  const [availableRosterNames, setAvailableRosterNames] = useState<string[]>([]);
  const [selectedRosterSpecialRules, setSelectedRosterSpecialRules] = useState<string[]>([]);
  const [selectedRosterName, setSelectedRosterName] = useState<string>('');

  const [availableHeroTypes, setAvailableHeroTypes] = useState<RosterUnit[]>([]);
  const [availableHenchmanTypes, setAvailableHenchmanTypes] = useState<RosterUnit[]>([]);
  const [selectedUnitTitle, setSelectedUnitTitle] = useState<string>('');

  useEffect(() => {
    try {
      const rosters = getAllWarbandRosters();
      if (Array.isArray(rosters)) {
        const names = rosters.map(r => r.warbandName);
        setAvailableRosterNames(names);
      } else {
        console.error("WarbandsPage: Failed to load or parse warband rosters. `rosters` is not an array. Value received:", rosters);
        setAvailableRosterNames([]);
      }
    } catch (error) {
      console.error("WarbandsPage: Error in useEffect fetching rosters:", error);
      setAvailableRosterNames([]);
    }
  }, []);

  const handleOpenRosterDialog = (warband: Warband) => {
    setViewingWarbandRoster(warband);
    setIsRosterDialogOpen(true);
  };

  const handleCloseRosterDialog = () => {
    setIsRosterDialogOpen(false);
    setViewingWarbandRoster(null);
  };

  const handleWarbandInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const numericFields = ['treasure', 'experience', 'wyrdstoneShards'];
    if (numericFields.includes(name)) {
      setCurrentWarbandForm(prev => ({ ...prev, [name]: parseInt(value) || 0 }));
    } else {
      setCurrentWarbandForm(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleWarbandRaceChange = (value: string) => {
    setCurrentWarbandForm(prev => ({ ...prev, race: value }));
  };

  const handleWarbandDialogImageFile = useCallback((file: File) => {
    if (file && file.type.startsWith("image/")) {
      setSelectedWarbandFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setWarbandImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      toast({ variant: "destructive", title: "Invalid File Type", description: "Please upload an image file for the warband." });
    }
    setIsDialogWarbandDragging(false);
  }, [toast]);

  const handleMiniatureDialogImageFile = useCallback((file: File) => {
    if (file && file.type.startsWith("image/")) {
      setSelectedMiniatureFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setMiniatureImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      toast({ variant: "destructive", title: "Invalid File Type", description: "Please upload an image file for the miniature." });
    }
    setIsDialogMiniatureDragging(false);
  }, [toast]);

  const handleMiniatureInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const numericFields = ['M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld', 'cost'];
    setCurrentMiniatureForm(prev => ({ ...prev, [name]: numericFields.includes(name) ? parseInt(value) || 0 : value }));
  };

  const handleMiniatureRaceChange = (value: string) => {
    setCurrentMiniatureForm(prev => ({ ...prev, race: value }));
  };

  const handleDialogDrop = (
    event: React.DragEvent<HTMLDivElement>,
    fileHandler: (file: File) => void,
    setDraggingState: (isDragging: boolean) => void
  ) => {
    event.preventDefault();
    event.stopPropagation();
    setDraggingState(false);
    if (event.dataTransfer.files && event.dataTransfer.files[0]) {
      fileHandler(event.dataTransfer.files[0]);
    }
  };

  const handleDialogImageChange = (
    event: React.ChangeEvent<HTMLInputElement>,
    fileHandler: (file: File) => void
  ) => {
    if (event.target.files && event.target.files[0]) {
      fileHandler(event.target.files[0]);
    }
  };

  const handleDialogDragOver = (
    event: React.DragEvent<HTMLDivElement>,
    setDraggingState: (isDragging: boolean) => void
  ) => {
    event.preventDefault();
    event.stopPropagation();
    setDraggingState(true);
  };

  const handleDialogDragEnter = (
    event: React.DragEvent<HTMLDivElement>,
    setDraggingState: (isDragging: boolean) => void
  ) => {
    event.preventDefault();
    event.stopPropagation();
    setDraggingState(true);
  };

  const handleDialogDragLeave = (
    event: React.DragEvent<HTMLDivElement>,
    setDraggingState: (isDragging: boolean) => void
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.contains(event.relatedTarget as Node)) {
      return;
    }
    setDraggingState(false);
  };

  const handleAddWarband = async () => {
    setIsUploading(true);
    try {
      if (!currentUser) {
        toast({ variant: "destructive", title: "Authentication Error", description: "You must be logged in to create a warband." });
        setIsUploading(false);
        return;
      }

      let imageUrlToSave = currentWarbandForm.imageUrl || '';

      if (selectedWarbandFile) {
        const timestamp = new Date().getTime();
        const uniqueFileName = `${timestamp}-${selectedWarbandFile.name.replace(/\s+/g, '_')}`; // Sanitize filename
        const warbandNameForPath = (currentWarbandForm.name || 'unnamed_warband').replace(/\s+/g, '_'); // Sanitize warband name for path
        const imagePath = `warband_images/${currentUser.id}/${warbandNameForPath}/${uniqueFileName}`;

        try {
          const uploadResult = await uploadImage(selectedWarbandFile, imagePath);
          if (uploadResult.error || !uploadResult.downloadURL) {
            console.error("Error uploading warband image:", uploadResult.error);
            toast({ variant: "destructive", title: "Image Upload Failed", description: uploadResult.error?.message || "Could not upload the warband image. Please try again." });
            setIsUploading(false);
            return;
          }
          imageUrlToSave = uploadResult.downloadURL;
        } catch (error) { // Catch any unexpected error from uploadImage itself
          console.error("Unexpected error during image upload:", error);
          toast({ variant: "destructive", title: "Image Upload Failed", description: "An unexpected error occurred during image upload." });
          setIsUploading(false);
          return;
        }
      }

      const {
        id,
        miniatures,
        inventory,
        userId,
        ...formData
      } = currentWarbandForm as Warband;

      const dataForContextAdd: Omit<Warband, 'id' | 'miniatures' | 'inventory' | 'treasure' | 'userId' | 'wyrdstoneShards' | 'experience'> & { treasure?: number; experience?: number } = {
          name: currentWarbandForm.name,
          race: currentWarbandForm.race,
          description: currentWarbandForm.description || '',
          imageUrl: imageUrlToSave,
          treasure: Number(currentWarbandForm.treasure),
          experience: Number(currentWarbandForm.experience),
      };

      await addWarband(dataForContextAdd);

      toast({
        title: "Warband Mustered!",
        description: `${dataForContextAdd.name || 'Your new warband'} is ready for battle.`,
      });

      setIsAddWarbandDialogOpen(false);
      setCurrentWarbandForm(emptyWarbandForm);
      setSelectedWarbandFile(null);
      setWarbandImagePreview(null);
      setSelectedRosterName('');
      setSelectedRosterSpecialRules([]);

    } catch (error) {
      console.error("Error creating warband:", error);
      toast({
        variant: "destructive",
        title: "Creation Failed",
        description: error instanceof Error ? error.message : "Could not create the warband. Please try again.",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenEditWarbandDialog = (warband: Warband) => {
    setCurrentWarbandForm({ ...warband });
    setWarbandImagePreview(warband.imageUrl || null);
    setSelectedWarbandFile(null);
    setIsEditWarbandDialogOpen(true);
    setIsAddWarbandDialogOpen(false);
  };
  const handleSaveEditedWarband = async () => {
    if (!currentWarbandForm || !('id' in currentWarbandForm) || !currentWarbandForm.id) {
      toast({ variant: "destructive", title: "Error", description: "No warband selected for editing or ID missing." });
      return;
    }

    setIsUploading(true);
    let imageUrlToSave = currentWarbandForm.imageUrl;

    if (selectedWarbandFile) {
      try {
        const timestamp = new Date().getTime();
        const uniqueFileName = `${timestamp}-${selectedWarbandFile.name}`;
        imageUrlToSave = await uploadImage(selectedWarbandFile, `warband_images/${currentWarbandForm.id}/${uniqueFileName}`);
      } catch (error) {
        console.error("Error uploading warband image:", error);
        toast({ variant: "destructive", title: "Image Upload Failed", description: "Could not upload the new warband image. Please try again." });
        setIsUploading(false);
        return;
      }
    }

    const warbandToUpdate: Warband = {
      ...(currentWarbandForm as Warband),
      imageUrl: imageUrlToSave,
    };

    warbandToUpdate.treasure = Number(warbandToUpdate.treasure) || 0;
    warbandToUpdate.experience = Number(warbandToUpdate.experience) || 0;
    warbandToUpdate.wyrdstoneShards = Number(warbandToUpdate.wyrdstoneShards) || 0;

    try {
      await updateWarband(warbandToUpdate);
      toast({ title: "Warband Updated!", description: `${warbandToUpdate.name} has been successfully updated.` });
      setIsEditWarbandDialogOpen(false);
      setSelectedWarbandFile(null);
      setWarbandImagePreview(null);
      setCurrentWarbandForm(emptyWarbandForm);
    } catch (error) {
      console.error("Error saving warband:", error);
      toast({ variant: "destructive", title: "Save Failed", description: "Could not save warband changes." });
    } finally {
      setIsUploading(false);
    }
  };
  const openDeleteWarbandConfirmDialog = (id: string) => {
    setWarbandToDeleteId(id);
  };
  const handleDeleteWarbandConfirmed = async () => {
    if (!warbandToDeleteId) {
      toast({ variant: "destructive", title: "Error", description: "No warband selected for deletion." });
      return;
    }

    setIsUploading(true);

    try {
      if (principalWarbandId === warbandToDeleteId) {
        setPrincipalWarbandId(null);
        toast({ title: "Principal Warband Cleared", description: "The deleted warband was your principal warband." });
      }

      await deleteWarband(warbandToDeleteId);

      toast({ title: "Warband Disbanded!", description: "The warband has been successfully deleted." });
      setWarbandToDeleteId(null);

      if (viewingWarbandRoster && viewingWarbandRoster.id === warbandToDeleteId) {
        setViewingWarbandRoster(null);
      }

    } catch (error) {
      console.error("Error deleting warband:", error);
      toast({ variant: "destructive", title: "Deletion Failed", description: "Could not delete the warband." });
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenAddMiniatureDialog = () => {
    if (!viewingWarbandRoster) return;
    setSelectedUnitTitle('');
    setAvailableHeroTypes([]);
    setAvailableHenchmanTypes([]);
    setCurrentMiniatureForm({ ...emptyMiniatureForm, race: viewingWarbandRoster.race, notes: '', injuries: '' });
    setMiniatureImagePreview(null);
    setSelectedMiniatureFile(null);
    setIsDialogMiniatureDragging(false);
    setRecruitAnotherMiniature(false);
    let roster = getWarbandRosterByName(viewingWarbandRoster.name);
    if (!roster) {
      const rostersOfRace = getWarbandRostersByRace(viewingWarbandRoster.race);
      if (rostersOfRace.length > 0) {
        roster = rostersOfRace[0];
      }
    }
    if (roster) {
      setAvailableHeroTypes(roster.heroes || []);
      setAvailableHenchmanTypes(roster.henchmen || []);
    }
    setIsAddMiniatureDialogOpen(true);
  };

  const handleAddMiniatureToWarband = async () => {
    if (!viewingWarbandRoster || !currentUser) {
      toast({ variant: "destructive", title: "Error", description: "No warband selected or user not logged in." });
      return;
    }

    setIsUploading(true);
    try {
      let imageUrlToSave = currentMiniatureForm.imageUrl || '';

      if (selectedMiniatureFile) {
        const timestamp = new Date().getTime();
        const uniqueFileName = `${timestamp}-${selectedMiniatureFile.name.replace(/\s+/g, '_')}`;
        const miniatureNameForPath = (currentMiniatureForm.name || 'unnamed_miniature').replace(/\s+/g, '_');
        const imagePath = `miniature_images/${currentUser.id}/${viewingWarbandRoster.id}/${miniatureNameForPath}/${uniqueFileName}`;

        try {
          const uploadResult = await uploadImage(selectedMiniatureFile, imagePath);
          if (uploadResult.error || !uploadResult.downloadURL) {
            toast({ variant: "destructive", title: "Image Upload Failed", description: uploadResult.error?.message || "Could not upload image." });
            setIsUploading(false);
            return;
          }
          imageUrlToSave = uploadResult.downloadURL;
        } catch (error) {
          toast({ variant: "destructive", title: "Image Upload Failed", description: "An unexpected error occurred during image upload." });
          setIsUploading(false);
          return;
        }
      }

      const { id, equippedItems, experience, currentWounds, skills, ...formData } = currentMiniatureForm as Miniature;

      const miniatureData: Omit<Miniature, 'id' | 'equippedItems' | 'experience' | 'currentWounds' | 'skills'> = {
        ...formData,
        imageUrl: imageUrlToSave,
        race: formData.race || viewingWarbandRoster.race,
        cost: Number(formData.cost) || 0,
        abilities: formData.abilities || '',
        notes: formData.notes || '',
        injuries: formData.injuries || '',
      };
      await addMiniatureToWarband(viewingWarbandRoster.id, miniatureData);

      toast({
        title: "Miniature Recruited!",
        description: `${miniatureData.name || 'New recruit'} has joined ${viewingWarbandRoster.name}.`,
      });

      setCurrentMiniatureForm({ ...emptyMiniatureForm, race: viewingWarbandRoster.race, notes: '', injuries: '' });
      setSelectedMiniatureFile(null);
      setMiniatureImagePreview(null);
      setSelectedUnitTitle('');

      if (!recruitAnotherMiniature) {
        setIsAddMiniatureDialogOpen(false);
      }
      setRecruitAnotherMiniature(false);

    } catch (error) {
      toast({
        variant: "destructive",
        title: "Recruitment Failed",
        description: error instanceof Error ? error.message : "Could not add the miniature. Please try again.",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenEditMiniatureDialog = (miniature: Miniature) => {
    setCurrentMiniatureForm({ ...miniature });
    setMiniatureImagePreview(miniature.imageUrl || null);
    setSelectedMiniatureFile(null);
    setIsDialogMiniatureDragging(false);
    setIsEditMiniatureDialogOpen(true);
    setIsAddMiniatureDialogOpen(false);
  };

  const handleSaveEditedMiniature = async () => {
    if (!viewingWarbandRoster) {
      toast({ variant: "destructive", title: "Error", description: "No warband selected for editing the miniature." });
      return;
    }
    if (!('id' in currentMiniatureForm) || !currentMiniatureForm.id) {
      toast({ variant: "destructive", title: "Error", description: "No miniature selected for editing or ID missing." });
      return;
    }
    if (!currentUser) {
      toast({ variant: "destructive", title: "Authentication Error", description: "You must be logged in to edit miniatures." });
      return;
    }

    setIsUploading(true);
    let imageUrlToSave = currentMiniatureForm.imageUrl || '';

    try {
      if (selectedMiniatureFile) {
        const timestamp = new Date().getTime();
        const uniqueFileName = `${timestamp}-${selectedMiniatureFile.name.replace(/\s+/g, '_')}`;
        const miniatureNameForPath = (currentMiniatureForm.name || 'unnamed_miniature').replace(/\s+/g, '_');
        const imagePath = `miniature_images/${currentUser.id}/${viewingWarbandRoster.id}/${miniatureNameForPath}/${uniqueFileName}`;

        const uploadResult = await uploadImage(selectedMiniatureFile, imagePath);
        if (uploadResult.error || !uploadResult.downloadURL) {
          toast({ variant: "destructive", title: "Image Upload Failed", description: uploadResult.error?.message || "Could not upload the new miniature image." });
          setIsUploading(false);
          return;
        }
        imageUrlToSave = uploadResult.downloadURL;
      }

      const form = currentMiniatureForm as Miniature;

      const miniatureToUpdate: Miniature = {
        ...form,
        imageUrl: imageUrlToSave,
        M: Number(form.M) || 0,
        WS: Number(form.WS) || 0,
        BS: Number(form.BS) || 0,
        S: Number(form.S) || 0,
        T: Number(form.T) || 0,
        W: Number(form.W) || 0,
        I: Number(form.I) || 0,
        A: Number(form.A) || 0,
        Ld: Number(form.Ld) || 0,
        cost: Number(form.cost) || 0,
        experience: Number(form.experience) || 0,
        currentWounds: Number(form.currentWounds) || 0,
        skills: Array.isArray(form.skills) ? form.skills : [],
        equippedItems: Array.isArray(form.equippedItems) ? form.equippedItems : [],
        notes: form.notes || '',
        injuries: form.injuries || '',
      };

      await updateMiniatureInWarband(viewingWarbandRoster.id, miniatureToUpdate);

      toast({ title: "Miniature Updated!", description: `${miniatureToUpdate.name} has been successfully updated.` });
      setIsEditMiniatureDialogOpen(false);
      setSelectedMiniatureFile(null);
      setMiniatureImagePreview(null);
      setCurrentMiniatureForm(emptyMiniatureForm);

    } catch (error) {
      toast({ variant: "destructive", title: "Save Failed", description: "Could not save miniature changes. " + (error instanceof Error ? error.message : "") });
    } finally {
      setIsUploading(false);
    }
  };

  const openDeleteMiniatureConfirmDialog = (miniatureId: string) => {
    if (!viewingWarbandRoster) {
      toast({ variant: "destructive", title: "Error", description: "No warband selected to delete miniature from." });
      return;
    }
    setMiniatureToDelete({ warbandId: viewingWarbandRoster.id, miniatureId: miniatureId });
  };

  const handleDeleteMiniatureConfirmed = async () => {
    if (!miniatureToDelete) {
      toast({ variant: "destructive", title: "Error", description: "No miniature selected for deletion." });
      return;
    }

    setIsUploading(true);

    try {
      const { warbandId, miniatureId } = miniatureToDelete;
      await deleteMiniatureFromWarband(warbandId, miniatureId);

      toast({ title: "Miniature Dismissed!", description: "The miniature has been removed from your warband." });
      setMiniatureToDelete(null);

    } catch (error) {
      toast({
        variant: "destructive",
        title: "Deletion Failed",
        description: "Could not delete the miniature. " + (error instanceof Error ? error.message : "")
      });
    } finally {
      setIsUploading(false);
    }
  };

  console.log(`[WarbandsPage Render] isLoading: ${isWarbandDataLoading}, warbands.length: ${warbands.length}`);

  return (
    <div className="container mx-auto p-4 py-8 md:p-8 warbands-page-bg">
        <header className="mb-6 md:mb-10 flex flex-col sm:flex-row justify-between items-center">
          <div>
            <h1 className="text-4xl lg:text-5xl font-bold text-primary tracking-tight font-title flex items-center">
              <Users className="mr-3 h-10 w-10" /> Your Warbands
            </h1>
            <p className="text-lg text-muted-foreground mt-1 sm:mt-2">
              Manage your bands of warriors, their rosters, and their fortunes.
            </p>
          </div>
          <Button onClick={() => setIsAddWarbandDialogOpen(true)} className="mt-4 sm:mt-0 bg-accent hover:bg-accent/90 text-accent-foreground">
            <PlusCircle className="mr-2 h-5 w-5" /> Muster New Warband
          </Button>
        </header>

        {isWarbandDataLoading && <div className="text-center p-6"><Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" /><p>Loading your warbands...</p></div>}
        {!isWarbandDataLoading && warbands.length === 0 && (
          <Card className="text-center py-10 bg-card border-border">
            <CardHeader><CardTitle className="text-2xl text-muted-foreground font-title">No Warbands Assembled</CardTitle></CardHeader>
            <CardContent><p className="text-lg text-muted-foreground">{currentUser ? 'Click "Muster New Warband" to begin your legend!' : 'Log in to muster and manage your warbands.'}</p></CardContent>
          </Card>
        )}
        {!isWarbandDataLoading && warbands.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {warbands.map((wb) => {
              const miniaturesArray = Array.isArray(wb.miniatures) ? wb.miniatures : [];
              const hasInjuredMiniatures = miniaturesArray.some(isMiniatureInjured);
              return (
              <Card key={wb.id} className="overflow-hidden shadow-xl bg-card border-primary/30 flex flex-col">
                <CardHeader className="p-0 relative">
                   <Image src={wb.imageUrl || `https://placehold.co/300x200.png?text=${encodeURIComponent(wb.name)}`} alt={wb.name} width={300} height={180} className="w-full h-48 object-cover" data-ai-hint={`${wb.race || 'mixed'} warband group`} />
                </CardHeader>
                <CardContent className="p-4 flex-grow">
                  <CardTitle className="text-xl font-title text-primary mb-1 flex items-center">
                    {hasInjuredMiniatures && (<span className="text-red-500 inline-block mr-2 text-2xl leading-none" title="Contains injured miniatures">●</span>)}
                    {wb.name}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mb-1 capitalize">{wb.race}</p>
                  <p className="text-sm text-card-foreground mb-2 h-10 overflow-y-auto">{wb.description || 'No description provided.'}</p>
                  <div className="flex items-center text-lg font-semibold text-accent"> <Coins className="mr-2 h-5 w-5" /> {wb.treasure} gc </div>
                </CardContent>
                <CardFooter className="p-3 border-t border-border/50 flex-col space-y-2">
                  <Button onClick={() => handleOpenRosterDialog(wb)} variant="outline" className="w-full hover:border-primary hover:text-primary"> <Eye className="mr-2 h-4 w-4" /> View Roster & Inventory </Button>
                  <div className="flex w-full gap-2">
                    <Button onClick={() => setPrincipalWarbandId(wb.id)} variant={principalWarbandId === wb.id ? "default" : "outline"} className={cn("flex-1 transition-all", principalWarbandId === wb.id ? "bg-primary text-primary-foreground" : "border-primary text-primary hover:bg-primary/10")}> <ShieldCheck className="mr-2 h-4 w-4" /> {principalWarbandId === wb.id ? "Principal" : "Set Principal"} </Button>
                    <Button variant="outline" size="icon" onClick={() => handleOpenEditWarbandDialog(wb)} className="hover:border-accent hover:text-accent"> <Edit3 className="h-4 w-4" /> <span className="sr-only">Edit Warband</span> </Button>
                    <Button variant="outline" size="icon" onClick={() => openDeleteWarbandConfirmDialog(wb.id)} className="hover:border-destructive hover:text-destructive"> <Trash2 className="h-4 w-4" /> <span className="sr-only">Delete Warband</span> </Button>
                  </div>
                </CardFooter>
              </Card>
            );
          })}
          </div>
        )}
        <footer className="mt-12 text-center text-sm text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} Ironboard. All rights reserved by the dice gods.</p>
      </footer>

      {/* Roster Dialog */}
      <Dialog open={isRosterDialogOpen} onOpenChange={setIsRosterDialogOpen}>
        <DialogContent
          className="max-w-5xl w-[95vw] md:w-[90vw] lg:w-[80vw] xl:max-w-6xl h-[90vh] p-0 border-0 shadow-none overflow-hidden"
          showCloseButton={false}
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={handleCloseRosterDialog}
            aria-label="Close Roster"
            title="Close Roster"
            className="absolute top-4 right-4 z-[60] text-white hover:text-gray-300 bg-black/30 hover:bg-black/50 rounded-full"
          >
            <Minimize2 className="h-6 w-6" />
          </Button>
          <VisuallyHidden>
            <DialogTitle>Warband Roster</DialogTitle>
            <DialogDescription>
              View and edit your warband’s heroes, henchmen, and campaign info.
            </DialogDescription>
          </VisuallyHidden>
          {viewingWarbandRoster && <WarbandRosterContainer warbandId={viewingWarbandRoster.id} />}
        </DialogContent>
      </Dialog>

      {/* Warband Add/Edit Dialog */}
      <Dialog open={isAddWarbandDialogOpen || isEditWarbandDialogOpen} onOpenChange={(isOpen) => {
        if (!isOpen) {
          setCurrentWarbandForm(emptyWarbandForm);
          setSelectedWarbandFile(null);
          setWarbandImagePreview(null);
          setIsDialogWarbandDragging(false);
          setSelectedRosterName('');
          setSelectedRosterSpecialRules([]);
          if (isAddWarbandDialogOpen) setIsAddWarbandDialogOpen(false);
          if (isEditWarbandDialogOpen) setIsEditWarbandDialogOpen(false);
        } else {
          if (isAddWarbandDialogOpen && !isEditWarbandDialogOpen) {
            setCurrentWarbandForm(emptyWarbandForm);
            setSelectedRosterName('');
            setSelectedRosterSpecialRules([]);
            setSelectedWarbandFile(null);
            setWarbandImagePreview(null);
            setIsDialogWarbandDragging(false);
          }
        }
      }}>
        <DialogContent className="sm:max-w-md bg-card border-primary/50">
          <DialogHeader>
            <DialogTitle className="text-primary font-title">
              {isEditWarbandDialogOpen ? "Edit Warband Details" : "Muster New Warband"}
            </DialogTitle>
            <DialogDescription>
              {isEditWarbandDialogOpen ? `Modifying details for ${typeof currentWarbandForm === 'object' && currentWarbandForm && 'name' in currentWarbandForm ? currentWarbandForm.name : 'warband'}.` : "Assemble your forces and prepare for glory!"}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh] pr-2">
            <div className="grid gap-4 py-4">
              {/* Form fields... */}
            </div>
          </ScrollArea>
          <DialogFooter className="mt-2">
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button
              type="button"
              onClick={isEditWarbandDialogOpen ? handleSaveEditedWarband : handleAddWarband}
              disabled={isUploading || isWarbandDataLoading}
            >
              {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (isEditWarbandDialogOpen ? "Save Changes" : "Muster Warband")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Other dialogs... */}
    </div>
  );
}
