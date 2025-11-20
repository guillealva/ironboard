
"use client";

import React, { useState, useMemo, ChangeEvent, DragEvent, useRef, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle, Edit3, Trash2, Search, Coins, Image as ImageIconPlaceholder, Filter, Plus, ShoppingCart as ShoppingCartIconLucide, LayoutGrid, List, Loader2, AlertTriangle, UploadCloud } from 'lucide-react';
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
  AlertDialogTitle as AlertDialogTitleComponent, // Renamed to avoid conflict
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { ShopItem } from '@/types/data';
import { useCart } from '@/contexts/CartContext';
import CartSheet from '@/components/CartSheet';
import { useAuth } from '@/contexts/AuthContext';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  createShopItem,
  deleteShopItem,
  fetchShopItems,
  ShopItemInput,
  updateShopItem,
  uploadShopItemImage,
} from '@/services/shopService';

const CustomCartIconPath = '/assets/img/icons/cart.png';
const EmporiumBrandImagePath = '/assets/img/emporium.png';



const emptyShopItemForm: Omit<ShopItem, 'id'> = {
  name: '',
  description: '',
  price: 0,
  costRaw: '0 gc',
  category: 'Misc',
  availability: 'Common',
  grade: '1a',
  warbandRestriction: 'No warband restriction',
  imageUrl: '',
  dataAiHint: 'shop item'
};

type ViewMode = 'grid' | 'list';

export default function ShopPage() {
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [currentItemForm, setCurrentItemForm] = useState<Omit<ShopItem, 'id'> | ShopItem>(emptyShopItemForm);
  const [itemToDeleteId, setItemToDeleteId] = useState<string | null>(null);
  const { toast } = useToast();
  const { addItemToCart, itemCount } = useCart();
  const { currentUser, loading: authLoading, isFirebaseReady } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedGrade, setSelectedGrade] = useState('All');
  const [sortOption, setSortOption] = useState('name-asc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [isDialogItemDragging, setIsDialogItemDragging] = useState(false);
  const dialogItemFileInputRef = useRef<HTMLInputElement>(null);
  const [selectedShopItemFile, setSelectedShopItemFile] = useState<File | null>(null);
  const [shopItemImagePreview, setShopItemImagePreview] = useState<string | null>(null);

  const [isCartSheetOpen, setIsCartSheetOpen] = useState(false);
  const shouldLoadShop = isFirebaseReady && !authLoading && !!currentUser;

  const {
    data: items = [],
    isLoading: isLoadingItems,
  } = useQuery<ShopItem[]>({
    queryKey: ["shopItems"],
    queryFn: fetchShopItems,
    enabled: shouldLoadShop,
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error Loading Shop",
        description: `Could not fetch items. (${error?.message || "Unknown error"}).`,
      });
    },
  });

  const isLoadingShopItems = shouldLoadShop && isLoadingItems;

  const createItemMutation = useMutation({
    mutationFn: (item: ShopItemInput) => createShopItem(item),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["shopItems"] });
      toast({ title: "Item Added", description: "New item is now on sale." });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Add Failed",
        description: `Could not add item. ${error?.message || "Unknown error."}`,
      });
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<ShopItemInput> }) =>
      updateShopItem(id, updates),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["shopItems"] });
      toast({ title: "Item Updated", description: "Changes saved." });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: `Could not update item. ${error?.message || "Unknown error."}`,
      });
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: (id: string) => deleteShopItem(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["shopItems"] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Deletion Failed",
        description: `Could not delete item. ${error?.message || "Unknown error."}`,
      });
    },
  });

  const isProcessingItem = createItemMutation.isPending || updateItemMutation.isPending || deleteItemMutation.isPending;


  const categories = useMemo(() => {
    if (items.length === 0) return ['All'];
    const allCategories = items.map(item => item.category);
    return ['All', ...Array.from(new Set(allCategories)).sort()];
  }, [items]);

  const grades = useMemo(() => {
    if (items.length === 0) return ['All'];
    const allGrades = items.map(item => item.grade);
    return ['All', ...Array.from(new Set(allGrades)).sort()];
  }, [items]);

  const filteredAndSortedItems = useMemo(() => {
    if (isLoadingShopItems && items.length === 0 && isFirebaseReady && !authLoading) return [];
    
    let filtered = items.filter(item => {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = item.name.toLowerCase().includes(searchLower) ||
                            (item.description && item.description.toLowerCase().includes(searchLower)) ||
                            item.category.toLowerCase().includes(searchLower) ||
                            item.warbandRestriction.toLowerCase().includes(searchLower);
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesGrade = selectedGrade === 'All' || item.grade === selectedGrade;
      return matchesSearch && matchesCategory && matchesGrade;
    });

    switch (sortOption) {
      case 'name-asc':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-desc':
        filtered.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case 'price-asc':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        filtered.sort((a, b) => b.price - a.price);
        break;
    }
    return filtered;
  }, [items, searchTerm, selectedCategory, selectedGrade, sortOption, isLoadingShopItems, isFirebaseReady, authLoading]);


  const handleItemFormInputChange = useCallback((e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setCurrentItemForm(prev => ({ ...prev, [name]: name === 'price' ? parseFloat(value) || 0 : value }));
  }, []);

  const handleItemFormSelectChange = useCallback((name: keyof (Omit<ShopItem, 'id'> | ShopItem)) => (value: string) => {
    setCurrentItemForm(prev => ({...prev, [name]: value}));
  }, []);

  const handleDialogShopItemImageFile = useCallback((file: File) => {
    if (file && file.type.startsWith("image/")) {
      setSelectedShopItemFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setShopItemImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      toast({ variant: "destructive", title: "Invalid File Type", description: "Please upload an image file." });
    }
    setIsDialogItemDragging(false);
  }, [toast]);

  const handleDialogItemDrop = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault(); event.stopPropagation(); setIsDialogItemDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) handleDialogShopItemImageFile(file);
  }, [handleDialogShopItemImageFile]);

  const handleDialogItemImageChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) handleDialogShopItemImageFile(file);
  }, [handleDialogShopItemImageFile]);

  const handleDialogItemDragOver = useCallback((event: DragEvent<HTMLDivElement>) => { event.preventDefault(); event.stopPropagation(); if (!isDialogItemDragging) setIsDialogItemDragging(true); }, [isDialogItemDragging]);
  const handleDialogItemDragEnter = useCallback((event: DragEvent<HTMLDivElement>) => { event.preventDefault(); event.stopPropagation(); setIsDialogItemDragging(true);}, []);
  const handleDialogItemDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault(); event.stopPropagation();
    if (event.currentTarget.contains(event.relatedTarget as Node)) return;
    setIsDialogItemDragging(false);
  }, []);
  const handleDialogItemDropZoneClick = useCallback(() => { dialogItemFileInputRef.current?.click(); }, []);

  const renderDialogImageUploader = useCallback(() => (
    <div
      onClick={handleDialogItemDropZoneClick} onDrop={handleDialogItemDrop} onDragOver={handleDialogItemDragOver}
      onDragEnter={handleDialogItemDragEnter} onDragLeave={handleDialogItemDragLeave}
      className={cn(
        "mt-1 flex justify-center items-center p-2 border-2 border-dashed rounded-md cursor-pointer aspect-square w-32 h-32 transition-colors",
        isDialogItemDragging ? "border-primary bg-primary/10" : "border-border hover:border-muted-foreground",
        shopItemImagePreview || currentItemForm.imageUrl ? "border-solid p-0" : ""
      )} role="button" aria-label="Upload item image" tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleDialogItemDropZoneClick();}}
    >
      <Input type="file" accept="image/*" onChange={handleDialogItemImageChange} className="sr-only" ref={dialogItemFileInputRef} aria-hidden="true" disabled={isProcessingItem}/>
      {shopItemImagePreview || currentItemForm.imageUrl ? (
        <Image src={shopItemImagePreview || currentItemForm.imageUrl!} alt={currentItemForm.name || "Item preview"} width={120} height={120} className="rounded-md object-contain max-h-full w-full" data-ai-hint={currentItemForm.dataAiHint || "item image"} />
      ) : (
        <div className="space-y-1 text-center">
          <UploadCloud className={cn("mx-auto h-10 w-10", isDialogItemDragging ? "text-primary" : "text-muted-foreground")} />
          <div className="flex flex-col text-xs text-muted-foreground">
            <span className={cn("font-medium", isDialogItemDragging ? "text-primary" : "text-accent")}>Upload</span>
            <span>or D&D</span>
          </div>
        </div>
      )}
    </div>
  ), [isDialogItemDragging, currentItemForm.imageUrl, currentItemForm.name, currentItemForm.dataAiHint, handleDialogItemDropZoneClick, handleDialogItemDrop, handleDialogItemDragOver, handleDialogItemDragEnter, handleDialogItemDragLeave, handleDialogItemImageChange, shopItemImagePreview, isProcessingItem]);

  const handleAddItem = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin' || !isFirebaseReady) {
      toast({ variant: "destructive", title: "Unauthorized or DB Error", description: "Admin role and database connection required." });
      return;
    }
    if (!currentItemForm.name.trim()) {
      toast({ variant: "destructive", title: "Validation Error", description: "Item name cannot be empty." });
      return;
    }

    let imageUrl = currentItemForm.imageUrl || '';
    if (selectedShopItemFile) {
      const result = await uploadShopItemImage(selectedShopItemFile, currentItemForm.name);
      if (result.downloadURL) {
        imageUrl = result.downloadURL;
      } else {
        toast({ variant: "destructive", title: "Image Upload Failed", description: result.error?.message || "Could not upload item image." });
        return;
      }
    }

    const itemToAdd: ShopItemInput = {
      ...(currentItemForm as ShopItemInput),
      price: Number(currentItemForm.price) || 0,
      imageUrl: imageUrl || `https://placehold.co/150x150.png?text=${encodeURIComponent(currentItemForm.name || 'New Item')}`,
      dataAiHint: currentItemForm.dataAiHint || `${currentItemForm.category || 'shop'} item`,
    };
    // Remove id if it leaked into the form
    // @ts-ignore
    delete itemToAdd.id;

    try {
      await createItemMutation.mutateAsync(itemToAdd);
      setIsAddDialogOpen(false);
      setCurrentItemForm(emptyShopItemForm);
      setSelectedShopItemFile(null);
      setShopItemImagePreview(null);
    } catch {
      // toast handled in mutation onError
    }
  }, [currentUser, currentItemForm, toast, isFirebaseReady, selectedShopItemFile, createItemMutation]);

  const handleOpenEditDialog = useCallback((item: ShopItem) => {
    if (!currentUser || currentUser.role !== 'admin' || !isFirebaseReady) {
      toast({ variant: "destructive", title: "Unauthorized", description: "Only admins can edit items and Firebase must be ready." });
      return;
    }
    setCurrentItemForm({...item});
    setShopItemImagePreview(item.imageUrl || null);
    setSelectedShopItemFile(null);
    setIsDialogItemDragging(false);
    setIsEditDialogOpen(true);
  }, [currentUser, toast, isFirebaseReady]);

  const handleSaveEditedItem = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin' || !isFirebaseReady) {
      toast({ variant: "destructive", title: "Unauthorized or DB Error" });
      return;
    }
    if (!('id' in currentItemForm) || !currentItemForm.id || !currentItemForm.name.trim()) {
      toast({ variant: "destructive", title: "Validation Error", description: "Item ID and name are required." });
      return;
    }
    
    let imageUrl = currentItemForm.imageUrl || '';
    if (selectedShopItemFile) {
      const result = await uploadShopItemImage(selectedShopItemFile, currentItemForm.name);
      if (result.downloadURL) {
        imageUrl = result.downloadURL;
      } else {
        toast({ variant: "destructive", title: "Image Upload Failed", description: result.error?.message || "Could not upload new item image." });
        return;
      }
    }

    const { id, ...dataToUpdate } = currentItemForm as ShopItem; // Ensure id is correctly typed
    const finalDataToUpdate: Partial<ShopItemInput> = {
      ...dataToUpdate,
      price: Number(dataToUpdate.price) || 0,
      imageUrl: imageUrl || `https://placehold.co/150x150.png?text=${encodeURIComponent(dataToUpdate.name || 'Item')}`,
      dataAiHint: dataToUpdate.dataAiHint || `${dataToUpdate.category || 'shop'} item`,
    };

    try {
      await updateItemMutation.mutateAsync({ id, updates: finalDataToUpdate });
      setIsEditDialogOpen(false);
      setCurrentItemForm(emptyShopItemForm);
      setSelectedShopItemFile(null);
      setShopItemImagePreview(null);
    } catch {
      // toast handled in mutation onError
    }
  }, [currentUser, currentItemForm, toast, isFirebaseReady, selectedShopItemFile, updateItemMutation]);

  const openDeleteConfirmDialog = useCallback((itemId: string) => {
    if (!currentUser || currentUser.role !== 'admin' || !isFirebaseReady) {
      toast({ variant: "destructive", title: "Unauthorized", description: "Only admins can delete items and Firebase must be ready." });
      return;
    }
    setItemToDeleteId(itemId);
  }, [currentUser, toast, isFirebaseReady]);

  const handleDeleteItem = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin' || !isFirebaseReady) {
      toast({ variant: "destructive", title: "Unauthorized or DB Error" });
      setItemToDeleteId(null);
      return;
    }
    if (itemToDeleteId) {
      const itemName = items.find(item => item.id === itemToDeleteId)?.name || "The item";
      try {
        await deleteItemMutation.mutateAsync(itemToDeleteId);
        toast({ title: "Item Removed", description: `${itemName} has been removed from sale.` });
      } catch {
        // toast handled in mutation onError
      }
    }
    setItemToDeleteId(null);
  }, [currentUser, itemToDeleteId, items, toast, isFirebaseReady, deleteItemMutation]);


  const handleDialogClose = useCallback(() => {
      setCurrentItemForm(emptyShopItemForm);
      setSelectedShopItemFile(null);
      setShopItemImagePreview(null);
      setIsDialogItemDragging(false);
      if (isAddDialogOpen) setIsAddDialogOpen(false);
      if (isEditDialogOpen) setIsEditDialogOpen(false);
  }, [isAddDialogOpen, isEditDialogOpen]);


  if (authLoading && !isFirebaseReady) {
    return (
      <div className="container mx-auto p-8 text-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
        <p className="mt-2 text-lg text-muted-foreground">Initializing Emporium Systems...</p>
      </div>
    );
  }
  
  if (!isFirebaseReady && !authLoading) {
  return (
    <div className="container mx-auto p-8 text-center">
      <Card className="max-w-md mx-auto bg-destructive/10 border-destructive">
        {/* THE CHANGE IS ON THE NEXT LINE: */}
        <CardHeader><CardTitle className="text-destructive font-title flex items-center"><AlertTriangle className="mr-2" />Database Configuration Error</CardTitle></CardHeader>
        <CardContent><p className="text-destructive-foreground">The Emporium cannot be loaded. Please ensure Firebase is configured correctly. Check console logs for details from &apos;Firebase Lib&apos; and &apos;AuthContext&apos;.</p></CardContent>
      </Card>
    </div>
  );
}

  return (
    <div className="container mx-auto p-4 py-8 md:p-8 shop-page-bg">
      <header className="mb-8 md:mb-12 flex flex-col sm:flex-row justify-between items-start sm:items-center">
        <div className="flex flex-row items-center">
          <Image src={EmporiumBrandImagePath} alt="The Emporium" width={350} height={88} className="object-contain mr-4" />
          <p className="text-lg text-muted-foreground">
            Purveyors of fine goods and questionable artifacts for the discerning adventurer.
          </p>
        </div>
        <div className="flex items-center space-x-2 mt-4 sm:mt-0">
          {currentUser && currentUser.role === 'admin' && (
            <Button
              onClick={() => { 
                setCurrentItemForm(emptyShopItemForm); 
                setSelectedShopItemFile(null);
                setShopItemImagePreview(null);
                setIsDialogItemDragging(false); 
                setIsAddDialogOpen(true); 
              }}
              className="bg-accent hover:bg-accent/90 text-accent-foreground py-3 px-5"
              disabled={isProcessingItem || isLoadingShopItems || !isFirebaseReady || authLoading}
            >
              {isProcessingItem ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <PlusCircle className="mr-2 h-5 w-5" />}
              Add New Item
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={() => setIsCartSheetOpen(true)}
            className="relative glow-on-hover_green h-14 w-14 text-primary hover:bg-primary/10 p-0"
            aria-label="Open Shopping Cart"
            title="Shopping Cart"
            disabled={!isFirebaseReady || authLoading}
          >
            <Image src={CustomCartIconPath} alt="Shopping Cart" width={32} height={32} className="object-contain" />
            {itemCount > 0 && (
              <span className="absolute top-0 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-xs font-bold text-destructive-foreground">
                {itemCount}
              </span>
            )}
          </Button>
        </div>
      </header>

      <Card className="mb-8 bg-card border-border p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <Label htmlFor="search-item" className="text-sm font-medium text-card-foreground">Search Items</Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="search-item"
                type="text"
                placeholder="Search by name, description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
                disabled={!isFirebaseReady || authLoading || isLoadingShopItems}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="category-filter" className="text-sm font-medium text-card-foreground">Category</Label>
            <Select value={selectedCategory} onValueChange={setSelectedCategory} disabled={isLoadingShopItems || categories.length <=1 || !isFirebaseReady || authLoading}>
              <SelectTrigger id="category-filter">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="grade-filter" className="text-sm font-medium text-card-foreground">Grade</Label>
            <Select value={selectedGrade} onValueChange={setSelectedGrade} disabled={isLoadingShopItems || grades.length <=1 || !isFirebaseReady || authLoading}>
              <SelectTrigger id="grade-filter">
                <SelectValue placeholder="Filter by grade" />
              </SelectTrigger>
              <SelectContent>
                {grades.map(grd => <SelectItem key={grd} value={grd}>{grd}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="sort-items" className="text-sm font-medium text-card-foreground">Sort By</Label>
            <Select value={sortOption} onValueChange={setSortOption} disabled={isLoadingShopItems || !isFirebaseReady || authLoading}>
              <SelectTrigger id="sort-items">
                <SelectValue placeholder="Sort items" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                <SelectItem value="price-asc">Price (Low-High)</SelectItem>
                <SelectItem value="price-desc">Price (High-Low)</SelectItem>
              </SelectContent>
            </Select>
          </div>
           <div>
            <Label className="text-sm font-medium text-card-foreground">View As</Label>
            <div className="flex items-center space-x-1 mt-1">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="icon"
                onClick={() => setViewMode('grid')}
                aria-label="Grid View"
                title="Grid View"
                className="h-9 w-9"
                disabled={!isFirebaseReady || authLoading || isLoadingShopItems}
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="icon"
                onClick={() => setViewMode('list')}
                aria-label="List View"
                title="List View"
                className="h-9 w-9"
                disabled={!isFirebaseReady || authLoading || isLoadingShopItems}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {(isLoadingShopItems && isFirebaseReady && !authLoading) && ( 
        <div className="text-center py-10 p-4"><Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" /> <p className="mt-2 text-muted-foreground">Fetching wares from the far lands...</p></div>
      )}

      {!isLoadingShopItems && filteredAndSortedItems.length === 0 && isFirebaseReady && !authLoading && (
        <Card className="text-center py-10 bg-card border-border">
         <CardHeader><CardTitle className="text-2xl text-muted-foreground font-title">No Wares Match Your Inquiry</CardTitle></CardHeader>
          <CardContent>
            <p className="text-lg text-muted-foreground">Perhaps adjust your search, or the Emporium is truly bare of such treasures.</p>
            <ShoppingCartIconLucide className="mx-auto mt-4 h-16 w-16 text-muted-foreground/50" />
            {!currentUser && <p className="text-sm text-amber-400 mt-2">Log in to view shop items.</p>}
             {currentUser && currentUser.role === 'admin' && items.length === 0 && (
              <p className="text-sm text-amber-500 mt-2">Admin: The shop is empty. Add some items!</p>
            )}
          </CardContent>
        </Card>
      )}

      {viewMode === 'grid' && !isLoadingShopItems && filteredAndSortedItems.length > 0 && isFirebaseReady && !authLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredAndSortedItems.map(item => (
            <Card key={item.id} className="overflow-hidden shadow-lg bg-card border-border hover:shadow-primary/20 transition-shadow duration-300 flex flex-col">
              <CardHeader className="p-0 relative">
                <Image
                  src={item.imageUrl || `https://placehold.co/300x200.png?text=${encodeURIComponent(item.name)}`}
                  alt={item.name}
                  width={300}
                  height={200}
                  className="w-full h-48 object-cover"
                  data-ai-hint={item.dataAiHint || `${item.category} item`}
                  priority={false}
                />
              </CardHeader>
              <CardContent className="p-4 flex-grow">
                <CardTitle className="text-xl text-primary mb-1 font-title">{item.name}</CardTitle>
                <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">{item.category}</p>
                <p className="text-xxs text-muted-foreground mb-2">Grade: {item.grade} | Availability: {item.availability}</p>
                <CardDescription className="text-sm text-card-foreground mb-3 h-20 overflow-y-auto styled-scrollbar">
                  {item.warbandRestriction !== "No warband restriction" && (<strong className="block mb-1 text-xs">Restriction: {item.warbandRestriction}</strong>)}
                  <span className="text-xs">{item.notes || item.description}</span>
                </CardDescription>
                <div className="flex items-center text-lg font-semibold text-accent">
                  <Coins className="mr-2 h-5 w-5" /> {item.costRaw} ({item.price} gc)
                </div>
              </CardContent>
              <CardFooter className="p-4 border-t border-border/50 flex-col items-stretch space-y-2">
                <Button className="w-full bg-primary hover:bg-primary/90" onClick={() => addItemToCart(item)} disabled={!isFirebaseReady || authLoading || isProcessingItem}>
                  {isProcessingItem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />} Add to Cart
                </Button>
                {currentUser && currentUser.role === 'admin' && (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleOpenEditDialog(item)} className="flex-1 hover:border-primary hover:text-primary" disabled={!isFirebaseReady || authLoading || isProcessingItem}>
                      <Edit3 className="mr-1.5 h-4 w-4" /> Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openDeleteConfirmDialog(item.id)} className="flex-1 hover:border-destructive hover:text-destructive" disabled={!isFirebaseReady || authLoading || isProcessingItem}>
                      {isProcessingItem && itemToDeleteId === item.id ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Trash2 className="mr-1.5 h-4 w-4" />} Delete
                    </Button>
                  </div>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {viewMode === 'list' && !isLoadingShopItems && filteredAndSortedItems.length > 0 && isFirebaseReady && !authLoading && (
        <div className="space-y-4">
          {filteredAndSortedItems.map(item => (
            <Card key={item.id} className="overflow-hidden shadow-md bg-card border-border hover:shadow-primary/20 transition-shadow duration-300">
              <div className="flex p-4">
                <div className="flex-shrink-0 mr-4">
                  <Image
                    src={item.imageUrl || `https://placehold.co/100x100.png?text=${encodeURIComponent(item.name.charAt(0))}`}
                    alt={item.name}
                    width={100}
                    height={100}
                    className="rounded object-cover border border-border aspect-square"
                    data-ai-hint={item.dataAiHint || `${item.category} item list`}
                    priority={false}
                  />
                </div>
                <div className="flex-grow space-y-1">
                  <CardTitle className="text-xl text-primary font-title">{item.name}</CardTitle>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">{item.category}</p>
                  <p className="text-xs text-muted-foreground">
                    Grade: {item.grade} | Availability: {item.availability}
                  </p>
                   {item.warbandRestriction !== "No warband restriction" && (
                    <p className="text-xs text-card-foreground"><strong className="font-semibold">Restriction:</strong> {item.warbandRestriction}</p>
                  )}
                  {(item.notes || item.description) && (
                    <p className="text-xs text-muted-foreground italic overflow-y-auto max-h-12 styled-scrollbar"><strong className="font-semibold">Notes/Desc:</strong> {item.notes || item.description}</p>
                  )}
                </div>
                <div className="flex flex-col items-end space-y-2 ml-4 w-40 flex-shrink-0">
                  <div className="text-md font-semibold text-accent flex items-center">
                    <Coins className="mr-1 h-4 w-4" /> {item.costRaw} ({item.price} gc)
                  </div>
                  <Button size="sm" className="w-full bg-primary hover:bg-primary/90" onClick={() => addItemToCart(item)} disabled={!isFirebaseReady || authLoading || isProcessingItem}>
                     {isProcessingItem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />} Add to Cart
                  </Button>
                  {currentUser && currentUser.role === 'admin' && (
                    <div className="flex gap-2 w-full">
                      <Button variant="outline" size="sm" onClick={() => handleOpenEditDialog(item)} className="flex-1" disabled={!isFirebaseReady || authLoading || isProcessingItem}>
                        <Edit3 className="mr-1.5 h-3 w-3" /> Edit
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openDeleteConfirmDialog(item.id)} className="flex-1 hover:border-destructive hover:text-destructive" disabled={!isFirebaseReady || authLoading || isProcessingItem}>
                         {isProcessingItem && itemToDeleteId === item.id ? <Loader2 className="mr-1.5 h-3 w-3 animate-spin" /> : <Trash2 className="mr-1.5 h-3 w-3" />} Delete
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}


      <Dialog open={isAddDialogOpen || isEditDialogOpen} onOpenChange={handleDialogClose}>
        <DialogContent className="sm:max-w-lg bg-card border-primary/50">
          <DialogHeader>
            <DialogTitle className="text-primary font-title">{isEditDialogOpen ? "Edit Item Details" : "Add New Item to Emporium"}</DialogTitle>
            <DialogDescription>
              {isEditDialogOpen ? "Modify the details of this item." : "Fill in the information for the new item."}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[65vh] pr-4">
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1"> <Label htmlFor="name" className="text-card-foreground">Item Name</Label> <Input id="name" name="name" value={currentItemForm.name} onChange={handleItemFormInputChange} disabled={isProcessingItem} /> </div>
                  <div className="space-y-1"> <Label htmlFor="category" className="text-card-foreground">Category</Label> <Input id="category" name="category" value={currentItemForm.category} onChange={handleItemFormInputChange} placeholder="e.g., Weapon, Armor" disabled={isProcessingItem}/> </div>
              </div>
              <div className="space-y-1"> <Label htmlFor="description" className="text-card-foreground">Full Description / Rules Text</Label> <Textarea id="description" name="description" value={currentItemForm.description || ''} onChange={handleItemFormInputChange} rows={3} placeholder="Full item description or rules text." disabled={isProcessingItem}/> </div>
              <div className="space-y-1"> <Label htmlFor="warbandRestriction" className="text-card-foreground">Warband Restriction</Label> <Input id="warbandRestriction" name="warbandRestriction" value={currentItemForm.warbandRestriction} onChange={handleItemFormInputChange} placeholder="e.g., No warband restriction, Goblins only" disabled={isProcessingItem}/> </div>
              <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1"> <Label htmlFor="price" className="text-card-foreground">Base Price (Numeric, gc)</Label> <Input id="price" name="price" type="number" value={currentItemForm.price} onChange={handleItemFormInputChange} min="0" disabled={isProcessingItem}/> </div>
                  <div className="space-y-1"> <Label htmlFor="costRaw" className="text-card-foreground">Full Cost Text (e.g., 10+D6 gc)</Label> <Input id="costRaw" name="costRaw" value={currentItemForm.costRaw} onChange={handleItemFormInputChange} disabled={isProcessingItem}/> </div>
              </div>
              <div className="space-y-1"> <Label htmlFor="priceVariable" className="text-card-foreground">Price Variable (e.g. D6, 2D6)</Label> <Input id="priceVariable" name="priceVariable" value={currentItemForm.priceVariable || ''} onChange={handleItemFormInputChange} placeholder="e.g., D6, 2D6, D6x10" disabled={isProcessingItem}/> </div>
              <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1"> <Label htmlFor="availability" className="text-card-foreground">Availability</Label> <Input id="availability" name="availability" value={currentItemForm.availability} onChange={handleItemFormInputChange} placeholder="e.g., Common, Rare 9" disabled={isProcessingItem}/> </div>
                  <div className="space-y-1"> <Label htmlFor="grade" className="text-card-foreground">Grade</Label> <Input id="grade" name="grade" value={currentItemForm.grade} onChange={handleItemFormInputChange} placeholder="e.g., 1a, 1b, 1c" disabled={isProcessingItem}/> </div>
              </div>
              <div className="space-y-1"> <Label htmlFor="notes" className="text-card-foreground">Notes (Internal/Extra)</Label> <Textarea id="notes" name="notes" value={currentItemForm.notes || ''} onChange={handleItemFormInputChange} rows={2} placeholder="e.g., Always bought in pairs, rules clarifications" disabled={isProcessingItem}/> </div>
              <div className="space-y-1">
                  <Label htmlFor="imageUrl-dialog-trigger" className="text-card-foreground">Item Image</Label>
                  {renderDialogImageUploader()}
                  <Input id="dataAiHint" name="dataAiHint" value={currentItemForm.dataAiHint || ''} onChange={handleItemFormInputChange} placeholder="AI hint for image (e.g. magic sword)" className="mt-2 text-xs" disabled={isProcessingItem}/>
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="mt-4 pt-4 border-t border-border">
            <DialogClose asChild>
              <Button variant="outline" onClick={handleDialogClose} disabled={isProcessingItem}>Cancel</Button>
            </DialogClose>
            <Button type="button" onClick={isEditDialogOpen ? handleSaveEditedItem : handleAddItem} disabled={isProcessingItem || authLoading || !isFirebaseReady || isLoadingShopItems}>
              {isProcessingItem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (isEditDialogOpen ? "Save Changes" : "Add Item")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!itemToDeleteId} onOpenChange={(open) => { if (!open) setItemToDeleteId(null); }}>
        <AlertDialogContent className="bg-card border-destructive">
          <AlertDialogHeader>
            <AlertDialogTitleComponent className="text-destructive-foreground font-title">Confirm Deletion</AlertDialogTitleComponent>
            <AlertDialogDescription className="text-card-foreground">
              Are you sure you want to remove &quot;{items.find(item => item.id === itemToDeleteId)?.name || 'this item'}&quot; from the emporium? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setItemToDeleteId(null)} disabled={isProcessingItem || isLoadingShopItems || !isFirebaseReady || authLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteItem} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground" disabled={isProcessingItem || isLoadingShopItems || !isFirebaseReady || authLoading}>
              {(isProcessingItem && itemToDeleteId) ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Yes, Remove Item"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CartSheet isOpen={isCartSheetOpen} onOpenChange={setIsCartSheetOpen} />

      <footer className="mt-12 text-center text-sm text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} The Emporium. All sales are mostly final.</p>
        <p>Item data is managed in Firestore. Ensure your security rules allow access.</p>
      </footer>
    </div>
  );
}
