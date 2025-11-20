"use client";

import React from "react";
import Image from "next/image";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FactionReputation as FactionReputationType } from "@/types/data";

interface FactionReputationProps {
  reputation: FactionReputationType[];
  className?: string;
  hideTitle?: boolean;
}

export function FactionReputation({ reputation = [], className, hideTitle = false }: FactionReputationProps) {
  const maxPoints = 5;

  if (!reputation.length) {
    // No change needed for the empty state, but let's keep it clean.
    // The parent component will likely not render this at all if reputation is empty.
    return null;
  }

  return (
    <div className={cn("p-4 rounded-lg", className)}>
      {!hideTitle && (
        <h3 className="text-center text-xl font-title text-primary mb-4">Faction Reputation</h3>
      )}
      <div className="flex justify-around gap-4 flex-wrap">
        {reputation.map((faction) => (
          <div key={faction.id} className="flex flex-col items-center gap-2">
            <Image
              src={faction.imageUrl || `https://placehold.co/64x64.png?text=${faction.name.charAt(0)}`}
              alt={faction.name}
              width={64}
              height={64}
              className="rounded object-cover aspect-square"
            />
            <div className="flex">
              {[...Array(maxPoints)].map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    "w-4 h-4",
                    i < faction.points ? "text-yellow-400 fill-yellow-400" : "text-gray-600 fill-gray-600"
                  )}
                  aria-label={`${faction.name} ${i < faction.points ? "reputation" : "no reputation"}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
