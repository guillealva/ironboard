
"use client";

import React from 'react';
import WarriorRunGame from '@/components/warrior-run-game';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function WarriorRunPage() {
  return (
    <div className="container mx-auto p-4 py-8 md:p-8 flex flex-col items-center warrior-run-page-bg">
      <header className="text-center mb-8">
        <h1 className="text-4xl font-bold text-primary tracking-tight font-title">Warrior Run!</h1>
        <p className="text-lg text-muted-foreground mt-2">Jump over orcs and dodge flying axes!</p>
      </header>
      
      <WarriorRunGame />

      <div className="mt-8 text-center">
        <p className="text-sm text-muted-foreground mb-2">Controls: Press Spacebar or Tap Screen to Jump.</p>
        <Link href="/" passHref>
          <Button variant="outline">Back to Main App</Button>
        </Link>
      </div>
    </div>
  );
}
