"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function WikiResourcesCard() {
  return (
    <Card
      role="complementary"
      aria-label="Wiki and resources"
      className="shadow-xl rounded-xl bg-card border-border card-fantasy-border w-full"
    >
      <CardHeader>
        <CardTitle className="text-2xl text-card-foreground font-title">
          Wiki & Resources
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p>
          <a
            href="https://mordheim.fandom.com/wiki/Mordheim_Wiki"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Mordheim Wiki (Fandom)
          </a>
        </p>
        <p>
          <a
            href="https://broheim.net/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Broheim.net (Rules, Warbands, Resources)
          </a>
        </p>
        <p>
          <a
            href="http://www.mordheimer.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Mordheimer.com (Community Site)
          </a>
        </p>
      </CardContent>
    </Card>
  );
}
