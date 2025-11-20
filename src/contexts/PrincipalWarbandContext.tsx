"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type PrincipalWarbandContextValue = {
  principalWarbandId: string | null;
  setPrincipalWarbandId: (id: string | null) => void;
};

const PrincipalWarbandContext = createContext<PrincipalWarbandContextValue | undefined>(undefined);

export const PrincipalWarbandProvider = ({ children }: { children: ReactNode }) => {
  const [principalWarbandId, setPrincipalWarbandIdState] = useState<string | null>(null);

  useEffect(() => {
    // This effect runs only on the client, after mount
    const storedId = localStorage.getItem("lastWarbandId");
    setPrincipalWarbandIdState(storedId);
  }, []);

  const setPrincipalWarbandId = (id: string | null) => {
    setPrincipalWarbandIdState(id);
    if (id) {
      localStorage.setItem("lastWarbandId", id);
    } else {
      localStorage.removeItem("lastWarbandId");
    }
  };

  const value = { principalWarbandId, setPrincipalWarbandId };

  return (
    <PrincipalWarbandContext.Provider value={value}>
      {children}
    </PrincipalWarbandContext.Provider>
  );
};

export const usePrincipalWarband = (): PrincipalWarbandContextValue => {
  const context = useContext(PrincipalWarbandContext);
  if (context === undefined) {
    throw new Error('usePrincipalWarband must be used within a PrincipalWarbandProvider');
  }
  return context;
};
