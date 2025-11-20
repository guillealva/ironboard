"use client";

import Link from "next/link";
import NextImage from "next/image";
import React, { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import WarbandRosterContainer from "@/components/WarbandRosterContainer";
import { Minimize2, UserCircle, BookOpen } from "lucide-react";
import { PrincipalWarbandProvider, usePrincipalWarband } from "@/contexts/PrincipalWarbandContext";
import { WarbandDataProvider, useWarbandData } from "@/contexts/WarbandDataContext";
import { CartProvider } from "@/contexts/CartContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import "./globals.css";
import WikiResourcesCard from "@/components/home/WikiResourcesCard";

const navItems = [
  { href: "/", label: "Dashboard", authRequired: false },
  { href: "/shop", label: "Emporium", authRequired: false },
  { href: "/videogames", label: "Videogames", authRequired: false },
];

const TopBar = ({ onOpenWiki }: { onOpenWiki: () => void }) => {
  const pathname = usePathname();
  const { currentUser, logout } = useAuth();
  const { principalWarbandId } = usePrincipalWarband();

  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur border-b border-border">
      <div className="container mx-auto px-4 flex items-center justify-between py-3 gap-4">
        <Link href="/" className="flex items-center gap-3">
          <NextImage src="/assets/img/tot_logo.png" alt="Ironboard" width={160} height={40} />
          <span className="text-xs uppercase tracking-wide text-muted-foreground hidden sm:inline">Campaign Command</span>
        </Link>

        {currentUser && (
          <>
            <nav className="flex items-center gap-3">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                    pathname === item.href ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              {principalWarbandId && <span className="text-xs text-muted-foreground hidden sm:inline">Active roster ready</span>}
              <Button variant="ghost" size="icon" onClick={onOpenWiki} title="Wiki & Resources" className="hidden sm:inline-flex">
                <BookOpen className="h-5 w-5" />
              </Button>
              <Link href="/profile" className="rounded-full border border-border bg-muted/50 p-2 hover:border-primary">
                <UserCircle className="h-5 w-5" />
              </Link>
              <Button variant="ghost" size="sm" onClick={logout}>
                Logout
              </Button>
            </div>
          </>
        )}
      </div>
    </header>
  );
};

const CheatPageDialogContent = React.memo(function CheatPageDialogContent() {
  const { warbands, isLoading: warbandsLoading } = useWarbandData();
  const { principalWarbandId } = usePrincipalWarband();

  const principalWarband = useMemo(() => {
    if (warbandsLoading || !principalWarbandId) return null;
    return warbands.find((wb) => wb.id === principalWarbandId);
  }, [warbands, principalWarbandId, warbandsLoading]);

  if (warbandsLoading) {
    return <div className="p-4 text-center text-muted-foreground">Loading warband data...</div>;
  }

  if (!principalWarbandId) {
    return <div className="p-4 text-center text-muted-foreground">Please select a principal warband to view the roster.</div>;
  }

  return <WarbandRosterContainer warbandId={principalWarbandId} />;
});
CheatPageDialogContent.displayName = "CheatPageDialogContent";

function AppLayout({ children }: { children: React.ReactNode }) {
  const [isWarbandTableDialogOpen, setIsWarbandTableDialogOpen] = useState(false);
  const [isWikiOpen, setIsWikiOpen] = useState(false);

  return (
    <html lang="en" className="font-body">
      <head>
        <title>Ironboard</title>
        <meta name="description" content="Ironboard: manage warbands, generate stories, and track your campaigns." />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link href="https://fonts.googleapis.com/css2?family=UnifrakturCook:wght@700&family=EB+Garamond:wght@400;600&display=swap" rel="stylesheet" />
        <style>
          {`
            .font-old { font-family: 'UnifrakturCook', serif; }
            .font-book { font-family: 'EB Garamond', serif; }
          `}
        </style>
      </head>
      <body className="antialiased bg-background text-foreground body-main-background">
        <WarbandDataProvider>
          <PrincipalWarbandProvider>
            <CartProvider>
              <TopBar onOpenWiki={() => setIsWikiOpen(true)} />
              <main className="min-h-screen">{children}</main>
              <Toaster />

              <Dialog open={isWikiOpen} onOpenChange={setIsWikiOpen}>
                <DialogContent className="max-w-4xl w-[95vw] md:w-[90vw] p-6 bg-background border border-border">
                  <DialogHeader>
                    <DialogTitle className="font-old text-2xl">Wiki & Resources</DialogTitle>
                  </DialogHeader>
                  <div className="max-h-[70vh] overflow-y-auto">
                    <WikiResourcesCard />
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={isWarbandTableDialogOpen} onOpenChange={setIsWarbandTableDialogOpen}>
                <DialogContent
                  className="max-w-5xl w-[95vw] md:w-[90vw] lg:w-[80vw] xl:max-w-6xl h-[90vh] p-0 border-0 shadow-none overflow-hidden"
                  showCloseButton={false}
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsWarbandTableDialogOpen(false)}
                    aria-label="Close Warband Table"
                    title="Close Table"
                    className="absolute top-4 right-4 z-[60] text-white hover:text-gray-300 bg-black/30 hover:bg-black/50 rounded-full"
                  >
                    <Minimize2 className="h-6 w-6" />
                  </Button>
                  <VisuallyHidden>
                    <DialogTitle>Warband Roster</DialogTitle>
                    <DialogDescription>View and edit your warband’s heroes, henchmen, and campaign info.</DialogDescription>
                  </VisuallyHidden>
                  <CheatPageDialogContent />
                </DialogContent>
              </Dialog>
            </CartProvider>
          </PrincipalWarbandProvider>
        </WarbandDataProvider>
      </body>
    </html>
  );
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
        <AppLayout>{children}</AppLayout>
      </QueryClientProvider>
    </AuthProvider>
  );
}
