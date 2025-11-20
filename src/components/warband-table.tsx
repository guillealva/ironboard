
"use client";

import React from 'react';
import Image from 'next/image';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Miniature, ShopItem } from '@/types/data';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { isMiniatureInjured, getStatModifierString } from '@/lib/utils'; // Added imports
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, ShieldPlus } from 'lucide-react';

interface WarbandTableProps {
  miniatures: Miniature[];
  onEditMiniature: (miniature: Miniature) => void;
  onDeleteMiniature: (miniatureId: string) => void;
  isDialogView?: boolean; // Optional prop to indicate if table is in a non-editable dialog
  onDropOnMiniature?: (event: React.DragEvent<HTMLTableRowElement>, targetMiniature: Miniature) => void; // Updated type
  onDragOverMiniature?: (event: React.DragEvent<HTMLTableRowElement>) => void; // Updated type
}

const createRowKey = (miniature: Miniature, index: number) => `${miniature.id}-${index}`;

const WarbandTable: React.FC<WarbandTableProps> = ({ 
  miniatures, 
  onEditMiniature,
  onDeleteMiniature,
  isDialogView = false,
  onDropOnMiniature,
  onDragOverMiniature
}) => {
  if (!miniatures || miniatures.length === 0) {
    return <p className="text-center text-muted-foreground py-10 p-4">This warband has no miniatures yet. Recruit some!</p>;
  }

  return (
    <div className="w-full">
        <ScrollArea className="w-full whitespace-nowrap">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow className="hover:bg-muted/10">
                <TableHead className="w-[70px] sm:w-[80px] p-1 sm:p-2 text-center">Image</TableHead>
                <TableHead className="min-w-[120px] p-1 sm:p-2">Name</TableHead>
                <TableHead className="w-[40px] sm:w-[50px] p-1 sm:p-2 text-center">M</TableHead>
                <TableHead className="w-[40px] sm:w-[50px] p-1 sm:p-2 text-center">WS</TableHead>
                <TableHead className="w-[40px] sm:w-[50px] p-1 sm:p-2 text-center">BS</TableHead>
                <TableHead className="w-[40px] sm:w-[50px] p-1 sm:p-2 text-center">S</TableHead>
                <TableHead className="w-[40px] sm:w-[50px] p-1 sm:p-2 text-center">T</TableHead>
                <TableHead className="w-[40px] sm:w-[50px] p-1 sm:p-2 text-center">W</TableHead>
                <TableHead className="w-[40px] sm:w-[50px] p-1 sm:p-2 text-center">I</TableHead>
                <TableHead className="w-[40px] sm:w-[50px] p-1 sm:p-2 text-center">A</TableHead>
                <TableHead className="w-[40px] sm:w-[50px] p-1 sm:p-2 text-center">Ld</TableHead>
                <TableHead className="w-[70px] sm:w-[80px] p-1 sm:p-2 text-center">Cost (gc)</TableHead>
                <TableHead className="min-w-[150px] p-1 sm:p-2">Injuries</TableHead> {/* New Column */}
                <TableHead className="min-w-[200px] p-1 sm:p-2">Status</TableHead>
                <TableHead className="min-w-[120px] p-1 sm:p-2">Equipped</TableHead>
                {!isDialogView && <TableHead className="w-[120px] p-2 sm:p-3 text-center">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {miniatures.map((mini, index) => {
                const isInjured = isMiniatureInjured(mini);
                const woundsText = mini.currentWounds !== undefined ? `${mini.currentWounds}/${mini.W}` : `${mini.W}`;
                const woundsClass = (mini.currentWounds !== undefined && mini.W !== undefined && mini.currentWounds < mini.W) ? "text-red-500 font-semibold" : "";

                const mMod = getStatModifierString(mini.notes, 'M');
                const wsMod = getStatModifierString(mini.notes, 'WS');
                const bsMod = getStatModifierString(mini.notes, 'BS');
                const sMod = getStatModifierString(mini.notes, 'S');
                const tMod = getStatModifierString(mini.notes, 'T');
                const iMod = getStatModifierString(mini.notes, 'I');
                const aMod = getStatModifierString(mini.notes, 'A');
                const ldMod = getStatModifierString(mini.notes, 'Ld');

                const getDynamicClass = (mod: string | null) => mod && mod.startsWith("-") ? "text-red-500 font-semibold" : (mod && mod.startsWith("+") ? "text-green-500 font-semibold" : "");

                return (
                <TableRow
                    key={createRowKey(mini, index)}
                    className="hover:bg-muted/20"
                    onDragOver={onDragOverMiniature}
                    onDrop={(e) => onDropOnMiniature && onDropOnMiniature(e, mini)}
                >
                  <TableCell className="p-2 sm:p-3 align-middle">
                    <div className="flex justify-center items-center">
                        <Image
                        src={mini.imageUrl || `https://placehold.co/60x60.png?text=${encodeURIComponent(mini.name.charAt(0))}`}
                        alt={mini.name}
                        width={50}
                        height={50}
                        className="rounded-md object-cover border border-border"
                        data-ai-hint={`${mini.race} miniature ${mini.name}`}
                        />
                    </div>
                  </TableCell>
                  <TableCell className="p-1 sm:p-2 font-medium align-middle text-card-foreground">
                    {isInjured && (
                      <span className="text-red-500 inline-block mr-1" title="Injured">●</span>
                    )}
                    {mini.name}
                  </TableCell>
                  <TableCell className="p-1 sm:p-2 text-center align-middle text-card-foreground"><span className={getDynamicClass(mMod)}>{mini.M}</span></TableCell>
                  <TableCell className="p-1 sm:p-2 text-center align-middle text-card-foreground"><span className={getDynamicClass(wsMod)}>{mini.WS}</span></TableCell>
                  <TableCell className="p-1 sm:p-2 text-center align-middle text-card-foreground"><span className={getDynamicClass(bsMod)}>{mini.BS}</span></TableCell>
                  <TableCell className="p-1 sm:p-2 text-center align-middle text-card-foreground"><span className={getDynamicClass(sMod)}>{mini.S}</span></TableCell>
                  <TableCell className="p-1 sm:p-2 text-center align-middle text-card-foreground"><span className={getDynamicClass(tMod)}>{mini.T}</span></TableCell>
                  <TableCell className="p-1 sm:p-2 text-center align-middle text-card-foreground">
                    <span className={woundsClass}>
                      {woundsText}
                    </span>
                  </TableCell>
                  <TableCell className="p-1 sm:p-2 text-center align-middle text-card-foreground"><span className={getDynamicClass(iMod)}>{mini.I}</span></TableCell>
                  <TableCell className="p-1 sm:p-2 text-center align-middle text-card-foreground"><span className={getDynamicClass(aMod)}>{mini.A}</span></TableCell>
                  <TableCell className="p-1 sm:p-2 text-center align-middle text-card-foreground"><span className={getDynamicClass(ldMod)}>{mini.Ld}</span></TableCell>
                  <TableCell className="p-1 sm:p-2 text-center align-middle text-card-foreground">{mini.cost}</TableCell>
                  {/* New Cell for Injuries */}
                  <TableCell className="p-1 sm:p-2 text-sm text-card-foreground align-middle whitespace-normal">
                    {mini.injuries && mini.injuries.trim() !== '' ? (
                      mini.injuries.split('\n').map((line, idx) => <div key={idx}>{line}</div>)
                    ) : (
                      <span className="text-xs text-muted-foreground">N/A</span>
                    )}
                  </TableCell>
                  <TableCell className="p-1 sm:p-2 text-sm text-card-foreground align-middle whitespace-normal">
                    {mini.abilities && (
                      <div className="mb-1">
                        <strong className="text-xs text-muted-foreground tracking-wider">SPECIAL RULES:</strong>
                        <div className="pl-2 text-xs whitespace-pre-wrap">
                          {mini.abilities.split('\n').map((line, idx) => <div key={idx}>{line}</div>)}
                        </div>
                      </div>
                    )}
                    {mini.notes && (
                      <div className={mini.abilities ? "mt-2" : ""}>
                        <strong className="text-xs text-muted-foreground tracking-wider">NOTES:</strong>
                        <div className="pl-2 text-xs whitespace-pre-wrap">
                          {mini.notes.split('\n').map((line, idx) => <div key={idx}>{line}</div>)}
                        </div>
                      </div>
                    )}
                    {!mini.abilities && !mini.notes && <span className="text-xs text-muted-foreground">N/A</span>}
                  </TableCell>
                  <TableCell className="p-1 sm:p-2 text-sm text-muted-foreground align-middle whitespace-normal">
                    {mini.equippedItems.length > 0
                      ? mini.equippedItems.map(item => item.name).join(', ')
                      : 'None'}
                  </TableCell>
                  {!isDialogView && (
                    <TableCell className="p-2 sm:p-3 text-center align-middle">
                      <div className="flex justify-center items-center space-x-1">
                        <Button variant="ghost" size="icon" onClick={() => onEditMiniature(mini)} className="hover:text-primary">
                          <Pencil className="h-4 w-4" />
                          <span className="sr-only">Edit {mini.name}</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onDeleteMiniature(mini.id)} className="hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Delete {mini.name}</span>
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
    </div>
  );
};

export default React.memo(WarbandTable);

    