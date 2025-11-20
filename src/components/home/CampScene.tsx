"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import WarbandRosterContainer from "@/components/WarbandRosterContainer";
import { useWarbandData } from "@/contexts/WarbandDataContext";
import { usePrincipalWarband } from "@/contexts/PrincipalWarbandContext";
import { FactionReputation } from "@/components/faction-reputation";
import WarbandEquipmentGrid from "@/components/home/WarbandEquipmentGrid";
import { uploadImage } from "@/services/storageService";

export type CampWarband = {
  id: string;
  name?: string;
  race?: string;              // e.g. "Dwarf", "Enanos", "Beastmen", "Hombres Bestia"
  treasure?: number;          // gold
  wyrdstoneShards?: number;   // wyrdstone
  experience?: number;        // rating/XP
  miniatures?: any[];
};

function normRace(r?: string) {
  const s = (r || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim();

  if (/(^|[\s-])(dwarf|dwarfs|enano|enanos)([\s-]|$)/.test(s)) return "dwarf";
  if (/(^|[\s-])(beastmen|beast men|hombres? ?bestia|hombre ?bestia)([\s-]|$)/.test(s)) return "beastmen";
  return "default";
}

const STICKER: Record<string, string> = {
  dwarf: "/assets/img/camps/stickers/dwarf-sticker.png",
  beastmen: "/assets/img/camps/stickers/beastmen-sticker.png",
  default: "/assets/img/camps/stickers/generic-sticker.png",
};

const SCENE_BG: Record<string, string> = {
  dwarf: "/assets/img/camps/backgrounds/dwarf-camp.png",
  beastmen: "/assets/img/camps/backgrounds/beastmen-camp.png",
  default: "/assets/img/camps/backgrounds/generic-camp.png",
};

const ICONS = {
  gold: "/assets/img/icons/coin.png",
  wyrd: "/assets/img/icons/stone.png",
  xp: "/assets/img/icons/xp.png",
  members: "/assets/img/icons/user.png",
};

export default function CampScene({
  warband,
  className = "",
}: {
  warband: CampWarband | null;
  className?: string;
}) {
  const { warbands, addWarband, isLoading: isWarbandLoading, updateWarband } = useWarbandData();
  const { principalWarbandId, setPrincipalWarbandId } = usePrincipalWarband();

  const [isRosterOpen, setIsRosterOpen] = React.useState(false);
  const [isWarbandSelectionOpen, setIsWarbandSelectionOpen] = React.useState(false);
  const [rosterWarbandId, setRosterWarbandId] = React.useState<string | null>(null);
  const [isCreating, setIsCreating] = React.useState(false);

  const onOpenRoster = (id?: string) => {
    const targetId = id || warband?.id;
    if (!targetId) return;
    setRosterWarbandId(targetId);
    setIsRosterOpen(true);
  };

  const cyclePrincipalWarband = React.useCallback(() => {
    if (!warbands?.length) return;
    const idx = Math.max(0, warbands.findIndex(w => w.id === principalWarbandId));
    const next = warbands[(idx + 1) % warbands.length];
    if (next?.id) setPrincipalWarbandId(next.id);
  }, [warbands, principalWarbandId, setPrincipalWarbandId]);

  const onSelectWarband = (warbandId: string) => {
    setPrincipalWarbandId(warbandId);
    setIsWarbandSelectionOpen(false);
  };

  const onCreateNewWarband = async () => {
    if (isCreating) return;
    setIsCreating(true);
    const defaultName = `New Warband ${warbands.length + 1}`;
    const newId = await addWarband({
      name: defaultName,
      race: "Human",
      description: "Freshly mustered warband",
      imageUrl: "",
      treasure: 500,
      experience: 0,
    });
    setIsCreating(false);
    if (newId) {
      setPrincipalWarbandId(newId);
      setRosterWarbandId(newId);
      // Open roster immediately after create and then close selector
      requestAnimationFrame(() => setIsRosterOpen(true));
      setIsWarbandSelectionOpen(false);
    }
  };

  const key = normRace(warband?.race);
  const bg = SCENE_BG[key] || SCENE_BG.default;
  const sticker = STICKER[key] || STICKER.default;

  const gold = warband?.treasure ?? 0;
  const wyrd = warband?.wyrdstoneShards ?? 0;
  const xp = warband?.experience ?? 0;
  const members = Array.isArray(warband?.miniatures) ? warband!.miniatures.length : 0;

  return (
    <section className={`relative w-full min-h-[420px] md:min-h-[560px] rounded-xl overflow-hidden ring-1 ring-zinc-700 ${className}`}>
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <Image src={bg} alt={`${warband?.race || "Warband"} camp`} fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/30 to-black/25" />
        <div className="absolute inset-0 backdrop-blur-[1px]" />
      </div>

      {/* Content */}
      <div className="p-4 md:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-center gap-8 lg:gap-12">
          {/* Sticker + HUD strip */}
          <div className="relative w-full max-w-[560px] flex flex-col items-center justify-center">
            <Image
              src={sticker}
              alt={`${warband?.name || "Warband"} sticker`}
              width={900}
              height={600}
              priority
              className="w-full h-auto object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
            />

            {/* Always-visible HUD strip (mobile + desktop) */}
            <div className="mt-3 flex flex-wrap gap-3">
              <IconStat icon={ICONS.gold} label="Gold" value={gold} />
              <IconStat icon={ICONS.wyrd} label="Wyrdstone" value={wyrd} />
              <IconStat icon={ICONS.xp} label="Experience" value={xp} />
              <IconStat icon={ICONS.members} label="Members" value={members} />
            </div>
          </div>

          {/* Title + CTAs */}
          <div className="flex-1 flex flex-col justify-between lg:pl-8 xl:pl-12">
            <div>
              <h1 className="font-old text-4xl text-amber-300 drop-shadow">
                {warband?.name || "Choose your Warband"}
              </h1>
              <p className="font-book text-zinc-200/90">
                {warband?.race ? `${warband.race} camp` : "Select a warband to begin"}
              </p>

              {/* NEW: Equipment grids (equipped + stowed), shown only if we have a warband */}
              {warband && (
                <div className="mt-4">
                  <WarbandEquipmentGrid warband={warband as any} title="Equipment" />
                </div>
              )}
            </div>
            <div>
              <div className="mt-4 flex flex-col gap-3">
                <button
                  onClick={() => onOpenRoster()}
                  disabled={!warband?.id}
                  className="px-6 py-3 bg-amber-500 text-black font-old text-xl rounded-md ring-1 ring-amber-700/60 hover:bg-amber-400 disabled:opacity-50 transition-colors"
                >
                  View Roster
                </button>
                <button
                  onClick={() => setIsWarbandSelectionOpen(true)}
                  className="px-6 py-3 bg-amber-500 text-black font-old text-xl rounded-md ring-1 ring-amber-700/60 hover:bg-amber-400 transition-colors"
                >
                  View Warbands
                </button>
              </div>
              {Array.isArray((warband as any)?.factionReputation) && (warband as any).factionReputation.length > 0 && (
                <div className="mt-6">
                  <FactionReputation
                    reputation={(warband as any).factionReputation}
                    className="rounded-xl bg-black/45 ring-1 ring-zinc-700 p-3"
                    hideTitle
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Dialog open={isRosterOpen} onOpenChange={(open) => { setIsRosterOpen(open); if (!open) setRosterWarbandId(null); }}>
        <DialogContent className="max-w-5xl w-[95vw] md:w-[90vw] lg:w-[80vw] xl:max-w-6xl h-[90vh] p-0 border-0 shadow-none bg-black/80 backdrop-blur-sm overflow-hidden">
          <VisuallyHidden>
            <DialogHeader>
              <DialogTitle>Warband Roster</DialogTitle>
              <DialogDescription>View and edit your warband's heroes, henchmen, and campaign info.</DialogDescription>
            </DialogHeader>
          </VisuallyHidden>
          {(rosterWarbandId || warband?.id) && <WarbandRosterContainer warbandId={(rosterWarbandId || warband?.id)!} />}
        </DialogContent>
      </Dialog>

      {/* Warband Selection Dialog */}
      <Dialog open={isWarbandSelectionOpen} onOpenChange={setIsWarbandSelectionOpen}>
        <DialogContent className="max-w-5xl w-[95vw] md:w-[90vw] h-[80vh] p-6 border border-white/10 shadow-2xl bg-black/80 backdrop-blur-md">
          <DialogHeader className="text-center">
            <DialogTitle className="font-old text-3xl text-amber-100">Select Warband</DialogTitle>
            <DialogDescription className="text-sm text-amber-50/70">
              Choose your warband to continue your campaign
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto mt-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              <button
                onClick={onCreateNewWarband}
                disabled={isCreating || isWarbandLoading}
                className="relative cursor-pointer transition-all duration-200 hover:scale-[1.01] rounded-xl overflow-hidden bg-black/60 border border-white/15 shadow-lg focus:outline-none focus:ring-2 focus:ring-amber-300"
              >
                <div className="p-6 flex flex-col items-center justify-center h-64 text-amber-100">
                  <div className="text-6xl font-bold mb-4">{isCreating ? "…" : "+"}</div>
                  <h3 className="font-old text-lg text-center">Create New Warband</h3>
                  <p className="text-xs text-amber-50/80 mt-2 text-center">Opens roster to customize right away.</p>
                </div>
              </button>

              {warbands && warbands.map((wb, idx) => {
                const warbandKey = normRace(wb.race);
                const warbandSticker = STICKER[warbandKey] || STICKER.default;
                const isSelected = wb.id === principalWarbandId;
                
                return (
                  <div
                    key={`${wb.id}-${idx}`}
                    onClick={() => onSelectWarband(wb.id)}
                    className={`relative cursor-pointer transition-all duration-200 hover:scale-[1.01] rounded-xl overflow-hidden bg-transparent border border-white/10 shadow-lg ${
                      isSelected ? "ring-2 ring-amber-300" : ""
                    }`}
                  >
                    <div className="p-4">
                      <div className="relative w-full h-40 mb-3">
                        <Image
                          src={warbandSticker}
                          alt={`${wb.name || 'Warband'} sticker`}
                          fill
                          className="object-contain"
                          priority
                        />
                      </div>
                      <div className="text-center text-amber-50">
                        <h3 className="font-old text-lg">{wb.name || 'Unnamed Warband'}</h3>
                      </div>
                    </div>
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 bg-black/70 text-amber-100 text-xs font-semibold px-2 py-1 rounded-full shadow">
                        {isSelected ? (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-amber-200">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        ) : (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-200">
                            <circle cx="12" cy="12" r="9" />
                          </svg>
                        )}
                        {isSelected ? "Selected" : "Tap to select"}
                      </span>
                      <button
                        className="h-8 w-8 rounded-full bg-black/70 border border-white/20 flex items-center justify-center hover:border-amber-300 transition"
                        onClick={(e) => { e.stopPropagation(); onOpenRoster(wb.id); }}
                        title="Edit warband"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-200">
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
                        </svg>
                      </button>
                      <ImageUploadButton warbandId={wb.id} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function IconStat({ icon, label, value }: { icon: string; label: string; value: number | string }) {
  return (
    <div className="flex flex-col items-center min-w-[64px]" role="group" aria-label={label}>
      <Image src={icon} alt={label} width={52} height={52} className="opacity-90" />
      <div className="mt-1 font-book text-zinc-100 text-lg leading-none">{value}</div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

function ImageUploadButton({ warbandId }: { warbandId: string }) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const { updateWarband } = useWarbandData();

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    const result = await uploadImage(file, `warband_images/${warbandId}/${Date.now()}-${file.name}`);
    if (result.downloadURL) {
      await updateWarband({ id: warbandId, imageUrl: result.downloadURL });
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <button
        className="h-8 w-8 rounded-full bg-black/70 border border-white/20 flex items-center justify-center hover:border-amber-300 transition"
        onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
        title="Upload image"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-amber-200">
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
      </button>
    </>
  );
}
