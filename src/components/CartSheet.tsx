
"use client";

import React, { useCallback } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, SheetClose } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { useCart } from '@/contexts/CartContext';
import { usePrincipalWarband } from '@/contexts/PrincipalWarbandContext';
import { useWarbandData } from '@/contexts/WarbandDataContext';
import { useToast } from '@/hooks/use-toast';
import { MinusCircle, PlusCircle, Trash2, Coins, ShoppingCart } from 'lucide-react';
import type { CartItem, ShopItem } from '@/types/data';

interface CartSheetProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

const CartSheet: React.FC<CartSheetProps> = ({ isOpen, onOpenChange }) => {
  const { cartItems, removeItemFromCart, updateItemQuantity, getCartTotal, clearCart } = useCart();
  const { principalWarbandId } = usePrincipalWarband();
  const { warbands, updateWarbandTreasure, addItemsToWarbandInventory } = useWarbandData();
  const { toast } = useToast();

  const handleCheckout = useCallback(() => {
    if (!principalWarbandId) {
      toast({ variant: "destructive", title: "Checkout Failed", description: "No principal warband selected." });
      return;
    }

    const principalWarband = warbands.find(wb => wb.id === principalWarbandId);
    if (!principalWarband) {
      toast({ variant: "destructive", title: "Checkout Failed", description: "Principal warband not found." });
      return;
    }

    const totalCost = getCartTotal();
    if (principalWarband.treasure < totalCost) {
      toast({ variant: "destructive", title: "Checkout Failed", description: "Not enough treasure in your warband." });
      return;
    }

    const purchasedItems: ShopItem[] = cartItems.flatMap(cartItem => 
      Array(cartItem.quantity).fill(null).map(() => {
        const { quantity, ...shopItem } = cartItem; // Remove quantity for inventory
        return shopItem as ShopItem; // Ensure type compatibility
      })
    );

    updateWarbandTreasure(principalWarbandId, principalWarband.treasure - totalCost);
    addItemsToWarbandInventory(principalWarbandId, purchasedItems);
    
    toast({ title: "Purchase Successful!", description: `${totalCost}gc deducted. Items added to ${principalWarband.name}'s inventory.` });
    clearCart();
    onOpenChange(false); // Close sheet after successful checkout
  }, [principalWarbandId, warbands, getCartTotal, cartItems, updateWarbandTreasure, addItemsToWarbandInventory, toast, clearCart, onOpenChange]);

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="w-[400px] sm:w-[540px] flex flex-col bg-card border-primary/50">
        <SheetHeader className="border-b border-primary/30 pb-4">
          <SheetTitle className="text-2xl font-title text-primary flex items-center">
            <ShoppingCart className="mr-3 h-7 w-7" /> Your Shopping Cart
          </SheetTitle>
        </SheetHeader>
        {cartItems.length === 0 ? (
          <div className="flex-grow flex flex-col items-center justify-center text-center p-6">
            <ShoppingCart className="h-24 w-24 text-muted-foreground/50 mb-4" />
            <p className="text-xl text-muted-foreground">Your cart is empty.</p>
            <p className="text-sm text-muted-foreground">Browse the Emporium to find treasures!</p>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-grow my-4 pr-3">
              <div className="space-y-4">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex items-center space-x-4 p-3 border border-border rounded-lg bg-background/50">
                    <Image
                      src={item.imageUrl || `https://placehold.co/64x64.png?text=${item.name.charAt(0)}`}
                      alt={item.name}
                      width={50}
                      height={50}
                      className="rounded object-cover border border-border"
                      data-ai-hint={item.dataAiHint || "shop item image"}
                    />
                    <div className="flex-grow">
                      <p className="font-semibold text-card-foreground">{item.name}</p>
                      <p className="text-sm text-muted-foreground">{item.costRaw} (Unit Price: {item.price} gc)</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button variant="ghost" size="icon" onClick={() => updateItemQuantity(item.id, item.quantity - 1)} className="h-7 w-7 hover:text-destructive">
                        <MinusCircle className="h-4 w-4" />
                      </Button>
                      <Input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateItemQuantity(item.id, parseInt(e.target.value) || 0)}
                        className="w-12 h-8 text-center p-1"
                        min="0"
                      />
                      <Button variant="ghost" size="icon" onClick={() => updateItemQuantity(item.id, item.quantity + 1)} className="h-7 w-7 hover:text-primary">
                        <PlusCircle className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => removeItemFromCart(item.id)} className="h-7 w-7 hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="w-20 text-right font-semibold text-card-foreground">
                      {item.price * item.quantity} gc
                    </p>
                  </div>
                ))}
              </div>
            </ScrollArea>
            <SheetFooter className="border-t border-primary/30 pt-4 mt-auto">
              <div className="w-full space-y-3">
                <div className="flex justify-between items-center text-xl font-semibold text-card-foreground">
                  <span>Total:</span>
                  <span className="flex items-center">
                    <Coins className="mr-2 h-6 w-6 text-accent" /> {getCartTotal()} gc
                  </span>
                </div>
                <Button 
                  onClick={handleCheckout} 
                  className="w-full bg-accent hover:bg-accent/90 text-accent-foreground py-3"
                  disabled={cartItems.length === 0 || !principalWarbandId}
                >
                  Checkout with Principal Warband
                </Button>
                 {!principalWarbandId && cartItems.length > 0 && (
                    <p className="text-xs text-destructive text-center">Select a principal warband to checkout.</p>
                )}
                <SheetClose asChild>
                  <Button variant="outline" className="w-full">Continue Shopping</Button>
                </SheetClose>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

export default React.memo(CartSheet);

    