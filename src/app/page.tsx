"use client";

import React, { useMemo } from "react";
import { Loader2 } from "lucide-react";
import { usePrincipalWarband } from "@/contexts/PrincipalWarbandContext";
import { useWarbandData } from "@/contexts/WarbandDataContext";
import CampScene from "@/components/home/CampScene";
import UnauthedLanding from "@/components/auth/UnauthedLanding";
import { useAuth } from "@/contexts/AuthContext";

export default function TaleOfTheTapePage() {
  const { currentUser } = useAuth();
  const { warbands, isLoading: warbandsLoading } = useWarbandData();
  const { principalWarbandId } = usePrincipalWarband();

  const principalWarband = useMemo(() => {
    if (!principalWarbandId || warbandsLoading) return null;
    return warbands.find((wb) => wb.id === principalWarbandId) || null;
  }, [principalWarbandId, warbands, warbandsLoading]);

  if (!currentUser) {
    return <UnauthedLanding />;
  }

  return (
    <div className="min-h-screen bg-transparent text-foreground">
      <div className="container mx-auto p-4 py-8 md:p-8">
        
        <header className="text-center mb-6">
          <p className="text-lg text-muted-foreground mt-2">
            Upload your battle, witness the saga, and resolve crucial duels.
          </p>
        </header>

        {/* Camp Scene (always render once data is available; shows generic if no principal warband) */}
        {warbandsLoading ? (
          <div className="text-center p-6">
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
            <p>Loading warband data...</p>
          </div>
        ) : (
          <div className="my-6">
            <CampScene warband={principalWarband} />
          </div>
        )}

        {/* Secondary panel: right-aligned Wiki & Resources */}
      </div>
    </div>
  );
}
