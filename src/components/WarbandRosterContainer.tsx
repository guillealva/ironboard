"use client";

import React from 'react';
import { RosterCarouselWrapper } from '@/components';
import './WarbandRosterContainer.css';

interface WarbandRosterContainerProps {
  warbandId: string;
}

const WarbandRosterContainer: React.FC<WarbandRosterContainerProps> = ({ warbandId }) => {
  return (
    <div className="relative w-full min-h-screen overflow-y-auto">
      <div className="flex flex-col gap-4 p-4">
        <RosterCarouselWrapper
          warbandId={warbandId}
          backgroundUrls={["public/assets/img/backgrounds/old-book-page.png"]} // exact path
        />
      </div>
    </div>
  );
};

export default WarbandRosterContainer;
