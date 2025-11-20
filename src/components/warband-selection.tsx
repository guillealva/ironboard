"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { useWarbandData } from '@/contexts/WarbandDataContext';
import { usePrincipalWarband } from '@/contexts/PrincipalWarbandContext';
import { Warband } from '@/types/data';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import WarbandRosterContainer from '@/components/WarbandRosterContainer';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function WarbandSelection() {
  const { warbands, isLoading } = useWarbandData();
  const { principalWarbandId } = usePrincipalWarband();
  const [selectedWarbandId, setSelectedWarbandId] = useState<string | null>(null);

  const handleWarbandClick = (warbandId: string) => {
    setSelectedWarbandId(warbandId);
  };

  const selectedWarband = selectedWarbandId ? warbands.find(wb => wb.id === selectedWarbandId) : null;

  if (isLoading) {
    return <div className="text-center p-4"><Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" /> <p>Loading warbands...</p></div>;
  }

  return (
    <>
      <div className="flex justify-center gap-4 flex-wrap">
        {warbands.map((warband) => (
          <button
            key={warband.id}
            className={cn(
              "p-2 border-2 rounded-lg text-center transition-all",
              principalWarbandId === warband.id
                ? "border-green-500"
                : "border-transparent hover:border-primary"
            )}
            onClick={() => handleWarbandClick(warband.id)}
          >
            <Image
              src={warband.imageUrl || `https://placehold.co/100x100.png?text=${encodeURIComponent(warband.name.charAt(0))}`}
              alt={warband.name}
              width={100}
              height={100}
              className="rounded-full object-cover aspect-square"
            />
            <p className="mt-2 text-sm font-semibold text-card-foreground truncate w-24">{warband.name}</p>
          </button>
        ))}
      </div>

      <Sheet open={!!selectedWarband} onOpenChange={(isOpen) => { if (!isOpen) setSelectedWarbandId(null); }}>
        <SheetContent side="bottom" className="h-4/5">
          {selectedWarband && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedWarband.name} Roster</SheetTitle>
              </SheetHeader>
              <WarbandRosterContainer
                key={selectedWarband.id}
                warband={selectedWarband}
              />
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
