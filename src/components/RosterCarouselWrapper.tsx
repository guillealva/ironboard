import React, { useEffect, useMemo, useRef, useState } from "react";
import { getApp } from "firebase/app";
import { doc, getFirestore, onSnapshot, updateDoc } from "firebase/firestore";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import WarbandEquipmentGrid from "@/components/home/WarbandEquipmentGrid";

type WarbandDoc = {
  userId: string;
  name?: string;
  treasure?: number;          // Gold
  wyrdstoneShards?: number;   // Wyrdstone
  experience?: number;        // Rating
  notes?: string;
  miniatures?: any[];         // array with category "Hero"/"Henchman"
  [k: string]: any;
};

type MiniCategoryNorm = "hero" | "henchmen";

type MiniatureNorm = {
  id: string;
  name?: string;
  imageUrl?: string;
  equipment?: string;
  notes?: string;
  category: MiniCategoryNorm; // normalized
  __raw?: any;
  [k: string]: any;
};

type CampaignGoal = { id: string; text: string; done: boolean };
type FactionProgress = { guards: boolean[]; children: boolean[]; guild: boolean[] };
type CampaignNorm = {
  gold?: number;
  wyrdstone?: number;
  rating?: number;
  notes?: string;
  matchProgress?: boolean[]; // 30 slots
  factionProgress?: FactionProgress; // 30 slots per faction
  goals?: CampaignGoal[];
};

type Props = {
  warbandId: string;
  backgroundUrls?: string[];
  slideDurationMs?: number;
  className?: string;
};

const cx = (...p: Array<string | false | null | undefined>) => p.filter(Boolean).join(" ");

const resolvePublicUrl = (u: string) => (u?.startsWith("public/") ? u.replace(/^public\//, "/") : u);

const PER_PAGE = 4;
const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

const chunk = <T,>(arr: T[], size = PER_PAGE) => {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
};

function normalizeCategory(raw?: string): "hero" | "henchmen" {
  const s = (raw || "").toLowerCase().trim();
  if (!s) return "hero";
  if (s.includes("hench")) return "henchmen";
  const heroHints = ["hero","héroe","leader","champion","youngblood","mage","wizard","priest","shaman","vampire","assassin","matriarch","sorcerer","thane","captain"];
  if (heroHints.some(h => s.includes(h))) return "hero";
  return "hero";
}
function denormalizeCategory(norm: MiniCategoryNorm): "Hero" | "Henchman" {
  return norm === "hero" ? "Hero" : "Henchman";
}

const RosterCarouselWrapper: React.FC<Props> = ({
  warbandId,
  backgroundUrls = ["public/assets/img/backgrounds/old-book-page.png"],
  slideDurationMs = 6000,
  className,
}) => {
  const db = useMemo(() => getFirestore(getApp()), []);

  const [wb, setWb] = useState<WarbandDoc | null>(null);
  const [minis, setMinis] = useState<MiniatureNorm[]>([]);
  const [campaign, setCampaign] = useState<CampaignNorm>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"hero" | "henchmen" | "campaign">("hero");
  const [pageByTab, setPageByTab] = useState<Record<string, number>>({ hero: 0, henchmen: 0, campaign: 0 });

  const [drafts, setDrafts] = useState<Record<string, Partial<MiniatureNorm>>>({});
  const [campaignDraft, setCampaignDraft] = useState<Partial<CampaignNorm>>({});
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isEquipmentDialogOpen, setIsEquipmentDialogOpen] = useState(false);

  const [slideIndex, setSlideIndex] = useState(0);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    const ref = doc(db, "warbands", warbandId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setError("Warband not found or not accessible.");
          setLoading(false);
          return;
        }
        const data = snap.data() as WarbandDoc;
        setWb({ ...data });

        const minisRaw = Array.isArray(data.miniatures) ? data.miniatures : [];
        const minisNorm: MiniatureNorm[] = minisRaw.map((m: any) => ({
          ...m,
          id: m.id,
          category: normalizeCategory(m.category),
          __raw: m,
        }));
        setMinis(minisNorm);

        const normalizeN = (arr?: any[], len: number = 30): boolean[] => {
          const a = Array.isArray(arr) ? arr.map(Boolean) : [];
          const out = new Array(len).fill(false);
          for (let i = 0; i < Math.min(len, a.length); i++) out[i] = !!a[i];
          return out;
        };
        const faction = (data.factionProgress || {}) as Partial<FactionProgress>;
        const mergedFaction: FactionProgress = {
          guards: normalizeN(faction.guards, 5),
          children: normalizeN(faction.children, 5),
          guild: normalizeN(faction.guild, 5),
        };
        const goals: CampaignGoal[] = Array.isArray(data.campaignGoals)
          ? data.campaignGoals.map((g: any) => ({ id: String(g.id || `${Date.now()}_${Math.random()}`), text: String(g.text || ''), done: !!g.done }))
          : [];

        setCampaign({
          gold: data.treasure,
          wyrdstone: data.wyrdstoneShards,
          rating: data.experience,
          notes: data.notes,
          matchProgress: normalizeN(data.campaignProgress, 30),
          factionProgress: mergedFaction,
          goals,
        });

        setLoading(false);
      },
      (e) => {
        setError(e.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [db, warbandId]);

  const heroes = minis.filter((m) => m.category === "hero");
  const henchmen = minis.filter((m) => m.category === "henchmen");
  // Create campaign cards for pagination
  const campaignCards = [
    { id: "campaign-stats", type: "stats", campaign, draft: campaignDraft },
    { id: "campaign-progress", type: "progress", campaign, draft: campaignDraft },
    { id: "campaign-factions", type: "factions", campaign, draft: campaignDraft },
    { id: "campaign-goals", type: "goals", campaign, draft: campaignDraft },
  ];

  const pagesByTab = {
    hero: chunk(heroes),
    henchmen: chunk(henchmen),
    campaign: chunk(campaignCards),
  };

  const currentPages = pagesByTab[activeTab];
  const totalPages = currentPages.length;
  const rawIndex = pageByTab[activeTab] ?? 0;
  const safeIndex = clamp(rawIndex, 0, Math.max(totalPages - 1, 0));
  const currentPage = totalPages ? currentPages[safeIndex] : [];

  useEffect(() => {
    setPageByTab(prev => {
      const next = { ...prev };
      (["hero","henchmen","campaign"] as const).forEach(tab => {
        const len = pagesByTab[tab].length;
        const cur = prev[tab] ?? 0;
        next[tab] = clamp(cur, 0, Math.max(len - 1, 0));
      });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagesByTab.hero.length, pagesByTab.henchmen.length, pagesByTab.campaign.length, activeTab]);

  useEffect(() => {
    if (!backgroundUrls.length) return;
    if (intervalRef.current) window.clearInterval(intervalRef.current);
    intervalRef.current = window.setInterval(() => {
      setSlideIndex((p) => (p + 1) % backgroundUrls.length);
    }, slideDurationMs) as any;
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [backgroundUrls, slideDurationMs]);

  useEffect(() => {
    setHasUnsaved(Object.keys(drafts).length > 0 || Object.keys(campaignDraft).length > 0);
  }, [drafts, campaignDraft]);

  const handleMiniChange = (id: string, patch: Partial<MiniatureNorm>) => {
    setDrafts((prev) => ({ ...prev, [id]: { ...(prev[id] || {}), ...patch } }));
  };
  const handleCampaignChange = (patch: Partial<CampaignNorm>) => {
    setCampaignDraft((prev) => ({ ...prev, ...patch }));
  };

  const saveAll = async () => {
    if (!wb) return;
    setSaving(true);
    try {
      const byId = drafts;
      const nextMinis = minis.map((m) => {
        const patch = byId[m.id];
        if (!patch) return m.__raw ?? m;
        const merged = { ...(m.__raw ?? m), ...patch };
        if (patch.category) (merged as any).category = denormalizeCategory(patch.category as MiniCategoryNorm);
        return merged;
      });

      const cpatch: Record<string, any> = {};
      if ("gold" in campaignDraft) cpatch.treasure = campaignDraft.gold;
      if ("wyrdstone" in campaignDraft) cpatch.wyrdstoneShards = campaignDraft.wyrdstone;
      if ("rating" in campaignDraft) cpatch.experience = campaignDraft.rating;
      if ("notes" in campaignDraft) cpatch.notes = campaignDraft.notes;
      if ("matchProgress" in campaignDraft) cpatch.campaignProgress = (campaignDraft.matchProgress || []).slice(0,30);
      if ("factionProgress" in campaignDraft && campaignDraft.factionProgress) {
        cpatch.factionProgress = {
          guards: (campaignDraft.factionProgress.guards || []).slice(0,5),
          children: (campaignDraft.factionProgress.children || []).slice(0,5),
          guild: (campaignDraft.factionProgress.guild || []).slice(0,5),
        };
      }
      if ("goals" in campaignDraft) cpatch.campaignGoals = (campaignDraft.goals || []).map(g => ({ id: g.id, text: g.text, done: g.done }));

      const ref = doc(db, "warbands", warbandId);
      await updateDoc(ref, {
        ...(Object.keys(drafts).length ? { miniatures: nextMinis } : {}),
        ...cpatch,
      });

      setDrafts({});
      setCampaignDraft({});
    } catch (e: any) {
      setError(e.message || "Error while saving");
    } finally {
      setSaving(false);
    }
  };

  const discardAll = () => {
    setDrafts({});
    setCampaignDraft({});
  };

  if (loading) return <div className="p-6 text-sm opacity-70">Loading roster…</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const tabs: Array<"hero"|"henchmen"|"campaign"> = ["hero","henchmen","campaign"];
  const tabLabel = (t: typeof tabs[number]) => t === "hero" ? "Heroes" : t === "henchmen" ? "Henchmen" : "Campaign";
  const gotoPrevTab = () => setActiveTab(tabs[(tabs.indexOf(activeTab)+tabs.length-1)%tabs.length]);
  const gotoNextTab = () => setActiveTab(tabs[(tabs.indexOf(activeTab)+1)%tabs.length]);

  const goPrevPage = () =>
    setPageByTab(prev => ({
      ...prev,
      [activeTab]: clamp((prev[activeTab] ?? 0) - 1, 0, Math.max(currentPages.length - 1, 0)),
    }));

  const goNextPage = () =>
    setPageByTab(prev => ({
      ...prev,
      [activeTab]: clamp((prev[activeTab] ?? 0) + 1, 0, Math.max(currentPages.length - 1, 0)),
    }));

  return (
    <div
      className={cx(
        "relative w-full max-w-4xl mx-auto aspect-[3/4] sm:aspect-[210/297]",
        className
      )}
      onKeyDown={(e) => { if (e.key==='ArrowLeft') gotoPrevTab(); if (e.key==='ArrowRight') gotoNextTab(); }}
      tabIndex={0}
    >
      {backgroundUrls.length > 0 && (
        <div className="absolute inset-0 -z-10 flex items-center justify-center">
          {backgroundUrls.map((raw, i) => {
            const url = resolvePublicUrl(raw);
            return (
              <img
                key={`${url}-${i}`}
                src={url}
                alt="roster background"
                className={cx(
                  "absolute inset-0 h-full w-full object-contain transition-opacity duration-700",
                  i === slideIndex ? "opacity-100" : "opacity-0"
                )}
                draggable={false}
              />
            );
          })}
          <div className="absolute inset-0 bg-black/5" />
        </div>
      )}

      <div className="absolute inset-6 sm:inset-12 md:inset-14 lg:inset-16 xl:inset-20 flex flex-col text-black">
        <div className="flex items-center justify-between pb-3">
          <button
            onClick={gotoPrevTab}
            aria-label="Previous section"
            className="bg-transparent hover:bg-black/10 transition-colors p-2"
          >
            <img
              src="/assets/img/ui/arrow.png"
              alt="Previous section"
              className="h-12 w-12 transform scale-x-[-1]"
            />
          </button>
          <div className="relative">
            <img
              src={`/assets/img/titles/${activeTab === 'hero' ? 'hero' : activeTab}Title.png`}
              alt={tabLabel(activeTab)}
              className="h-12 w-auto object-contain drop-shadow-[0_1px_0_rgba(0,0,0,0.25)]"
            />
          </div>
          <button
            onClick={gotoNextTab}
            aria-label="Next section"
            className="bg-transparent hover:bg-black/10 transition-colors p-2"
          >
            <img
              src="/assets/img/ui/arrow.png"
              alt="Next section"
              className="h-12 w-12"
            />
          </button>
        </div>
        <div className="flex justify-end gap-2 pb-2">
          {hasUnsaved && (
            <>
              <button onClick={saveAll} disabled={saving} className="px-3 py-1 rounded-none bg-emerald-600/80 border border-emerald-900/30 text-black text-sm shadow">
                {saving ? "Saving…" : "Save changes"}
              </button>
              <button onClick={discardAll} className="px-3 py-1 rounded-none bg-neutral-900/60 border border-black/40 text-white text-sm shadow">
                Undo
              </button>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
          <div className="bg-transparent border-2 border-black/70 rounded-none p-3">
            <div className="text-lg uppercase tracking-wide text-neutral-700 font-old">Treasury</div>
            <div className="text-base font-book">Gold crowns: {campaign.gold ?? 0}</div>
            <div className="text-base font-book">Wyrdstone shards: {campaign.wyrdstone ?? 0}</div>
          </div>
          <div className="bg-transparent border-2 border-black/70 rounded-none p-3">
            <div className="text-lg uppercase tracking-wide text-neutral-700 font-old">Warband Rating</div>
            <div className="text-base font-book">Total experience: {campaign.rating ?? 0}</div>
          </div>
          <div className="bg-transparent border-2 border-black/70 rounded-none p-3">
            <div className="text-lg uppercase tracking-wide text-neutral-700 font-old">Stored Equipment</div>
            <button 
              onClick={() => setIsEquipmentDialogOpen(true)}
              className="w-full bg-transparent border-2 border-black/60 rounded-none p-2 min-h-[60px] font-book text-sm text-left hover:bg-black/10 transition-colors"
            >
              {campaign.notes || "Click to view equipment"}
            </button>
          </div>
        </div>
        <SectionPager
          activeTab={activeTab}
          currentPageIndex={safeIndex}
          totalPages={totalPages}
          onPrev={goPrevPage}
          onNext={goNextPage}
        />
        <div className="relative z-10 flex flex-col gap-3 p-4">
          {activeTab === 'campaign' ? (
            currentPage.map((card: any) => (
              <CampaignCard key={card.id} card={card} onChange={handleCampaignChange} />
            ))
          ) : (
            currentPage.map((mini: MiniatureNorm) => (
              <MiniCard key={mini.id} mini={mini} draft={drafts[mini.id]} onChange={handleMiniChange} />
            ))
          )}
        </div>
      </div>

      {/* Equipment Dialog */}
      <Dialog open={isEquipmentDialogOpen} onOpenChange={setIsEquipmentDialogOpen}>
        <DialogContent className="max-w-4xl w-[95vw] md:w-[90vw] h-[80vh] p-0 border-0 shadow-none bg-transparent">
          <VisuallyHidden>
            <DialogHeader>
              <DialogTitle>Warband Equipment</DialogTitle>
              <DialogDescription>View and manage your warband's equipment and inventory.</DialogDescription>
            </DialogHeader>
          </VisuallyHidden>
          <div className="p-4 h-full overflow-y-auto">
            <WarbandEquipmentGrid 
              warband={wb ? {
                id: wb.id || warbandId,
                miniatures: wb.miniatures || [],
                inventory: (wb as any).inventory || []
              } : null} 
              title="Warband Equipment" 
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RosterCarouselWrapper;

function SectionPager({
  activeTab,
  currentPageIndex,
  totalPages,
  onPrev,
  onNext,
}: {
  activeTab: "hero" | "henchmen" | "campaign";
  currentPageIndex: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="relative z-10 flex items-center justify-center gap-3 py-2">
      <button onClick={onPrev} className="bg-transparent hover:bg-black/10 transition-colors p-2 disabled:opacity-50" disabled={currentPageIndex === 0}>
        <img
          src="/assets/img/ui/arrow.png"
          alt="Previous page"
          className="h-8 w-8 transform scale-x-[-1]"
        />
      </button>
      <span className="text-black text-sm">
        {activeTab === "hero" && "Heroes"}
        {activeTab === "henchmen" && "Henchmen"}
        {activeTab === "campaign" && "Campaign"} — Page {totalPages === 0 ? 0 : currentPageIndex + 1} / {totalPages || 1}
      </span>
      <button
        onClick={onNext}
        className="bg-transparent hover:bg-black/10 transition-colors p-2 disabled:opacity-50"
        disabled={currentPageIndex >= totalPages - 1 || totalPages <= 1}
      >
        <img
          src="/assets/img/ui/arrow.png"
          alt="Next page"
          className="h-8 w-8"
        />
      </button>
    </div>
  );
}


function MiniCard({
  mini,
  draft,
  onChange,
}: {
  mini: any; // MiniatureNorm
  draft?: Partial<MiniatureNorm>;
  onChange: (id: string, patch: Partial<MiniatureNorm>) => void;
}) {
  const effective = { ...mini, ...(draft || {}) };
  const eqChips: Array<{ id?: string; name?: string }> = Array.isArray(effective.equippedItems)
    ? effective.equippedItems
    : [];

  return (
    <div className="relative border-2 border-black/70 bg-transparent rounded-none shadow-none p-3 max-h-[170px] overflow-hidden">
      {/* TOP ROW: portrait + name/type */}
      <div className="flex items-start gap-3">
        <img
          src={effective.imageUrl || "https://placehold.co/80x80/png"}
          alt={effective.name || "miniature"}
          className="w-20 h-20 object-cover border-2 border-black/70 rounded-none"
          draggable={false}
        />

        <div className="flex-1">
          <label className="block font-book text-sm uppercase tracking-wide text-neutral-700">Name</label>
          <input
            className="w-full bg-transparent border-b-2 border-black/70 rounded-none outline-none font-book text-xl"
            value={effective.name || ""}
            onChange={(e) => onChange(mini.id, { name: e.target.value })}
            placeholder="Miniature name"
          />

          <div className="mt-1 flex items-center gap-3">
            <span className="font-book text-sm uppercase tracking-wide text-neutral-700">Type</span>
            <select
              className="bg-transparent border-2 border-black/70 rounded-none px-2 py-1 text-base font-book"
              value={effective.category}
              onChange={(e) => onChange(mini.id, { category: e.target.value as MiniCategoryNorm })}
            >
              <option value="hero">Hero</option>
              <option value="henchmen">Henchmen</option>
            </select>
          </div>
        </div>
      </div>

      {/* STATS: M WS BS S T W I A Ld */}
      <div className="mt-2">
        <div className="grid grid-cols-9 gap-1 text-sm text-center text-neutral-800">
          {["M","WS","BS","S","T","W","I","A","Ld"].map(k => (
            <input
              key={k}
              placeholder={k}
              className="bg-transparent border-2 border-black/60 rounded-none px-1 py-2 font-book text-base"
              value={(effective[k] ?? "")}
              onChange={(e)=>onChange(mini.id,{ [k]: e.target.value })}
            />
          ))}
        </div>
      </div>

      {/* EQUIPMENT chips from equippedItems (read-only) */}
      <div className="mt-2">
        <div className="text-sm uppercase tracking-wide text-neutral-700 font-book mb-1">Equipped Items</div>
        <div className="flex flex-wrap gap-1">
          {eqChips.length ? (
            eqChips.map((it, idx) => (
              <span key={it.id || idx} className="px-2 py-0.5 text-base font-book border-2 border-black/60 rounded-none bg-transparent">
                {it?.name || "Item"}
              </span>
            ))
          ) : (
            <span className="text-sm text-neutral-600 font-book">No equipped items</span>
          )}
        </div>
      </div>

      {/* FREE TEXT: Equipment + Injuries + Notes (editable) */}
      <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-2">
        <label className="flex flex-col">
          <span className="text-sm uppercase tracking-wide text-neutral-700 font-book">Equipment</span>
          <textarea
            className="bg-transparent border-2 border-black/60 rounded-none px-2 py-1 min-h-[40px] font-book text-sm"
            value={effective.equipment || ""}
            onChange={(e) => onChange(mini.id, { equipment: e.target.value })}
          />
        </label>
        <label className="flex flex-col">
          <span className="text-sm uppercase tracking-wide text-neutral-700 font-book">Injuries</span>
          <textarea
            className="bg-transparent border-2 border-black/60 rounded-none px-2 py-1 min-h-[40px] font-book text-sm"
            value={effective.injuries || ""}
            onChange={(e) => onChange(mini.id, { injuries: e.target.value })}
          />
        </label>
        <label className="flex flex-col">
          <span className="text-sm uppercase tracking-wide text-neutral-700 font-book">Notes</span>
          <textarea
            className="bg-transparent border-2 border-black/60 rounded-none px-2 py-1 min-h-[40px] font-book text-sm"
            value={effective.notes || ""}
            onChange={(e) => onChange(mini.id, { notes: e.target.value })}
          />
        </label>
      </div>
    </div>
  );
}

function CampaignCard({
  card,
  onChange,
}: {
  card: any;
  onChange: (patch: Partial<CampaignNorm>) => void;
}) {
  const { campaign, draft } = card;
  const effective = { ...(campaign || {}), ...(draft || {}) };

  const setContiguousUpTo = (arr: boolean[] | undefined, idx: number): boolean[] => {
    const base = Array.isArray(arr) ? arr.slice() : new Array(30).fill(false);
    let leading = 0;
    for (let i = 0; i < base.length; i++) { if (base[i]) leading++; else break; }
    const target = idx + 1;
    const next = new Array(30).fill(false);
    const fill = target === leading ? idx : target;
    for (let i = 0; i < Math.max(0, fill); i++) next[i] = true;
    return next;
  };

  const toggleFaction = (key: keyof FactionProgress, idx: number) => {
    const fp: FactionProgress = {
      guards: Array.isArray(effective.factionProgress?.guards) ? effective.factionProgress!.guards : new Array(5).fill(false),
      children: Array.isArray(effective.factionProgress?.children) ? effective.factionProgress!.children : new Array(5).fill(false),
      guild: Array.isArray(effective.factionProgress?.guild) ? effective.factionProgress!.guild : new Array(5).fill(false),
    };
    const next = setContiguousUpTo(fp[key], idx);
    fp[key] = next;
    onChange({ factionProgress: fp });
  };

  const addGoal = () => {
    const next: CampaignGoal[] = Array.isArray(effective.goals) ? effective.goals.slice() : [];
    next.push({ id: `${Date.now()}_${Math.random()}`, text: "", done: false });
    onChange({ goals: next });
  };
  const updateGoal = (id: string, patch: Partial<CampaignGoal>) => {
    const next: CampaignGoal[] = (effective.goals || []).map(g => g.id === id ? { ...g, ...patch } : g);
    onChange({ goals: next });
  };
  const removeGoal = (id: string) => {
    const next: CampaignGoal[] = (effective.goals || []).filter(g => g.id !== id);
    onChange({ goals: next });
  };

  const specialIdx = new Set([4,9,14,19,29]);

  if (card.type === "stats") {
    return (
      <div className="relative border-2 border-black/70 bg-transparent rounded-none shadow-none p-3 max-h-[170px] overflow-hidden">
        <div className="text-sm uppercase tracking-wide text-neutral-700 font-book mb-2">Campaign Statistics</div>
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Gold" value={effective.gold} onChange={(v) => onChange({ gold: v })} />
          <NumberField label="Wyrdstone" value={effective.wyrdstone} onChange={(v) => onChange({ wyrdstone: v })} />
          <NumberField label="Rating" value={effective.rating} onChange={(v) => onChange({ rating: v })} />
          <label className="flex flex-col">
            <span className="text-sm uppercase tracking-wide text-neutral-700 font-book">Notes</span>
            <textarea
              className="bg-transparent border-2 border-black/60 rounded-none px-2 py-1 min-h-[80px] font-book text-sm"
              value={effective.notes || ""}
              onChange={(e) => onChange({ notes: e.target.value })}
            />
          </label>
        </div>
      </div>
    );
  }

  if (card.type === "progress") {
    return (
      <div className="relative border-2 border-black/70 bg-transparent rounded-none shadow-none p-3 max-h-[170px] overflow-hidden">
        <div className="text-sm uppercase tracking-wide text-neutral-700 font-book mb-2">Campaign Progress</div>
        <div className="grid grid-cols-6 gap-1">
          {Array.from({ length: 30 }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onChange({ matchProgress: setContiguousUpTo(effective.matchProgress, i) })}
              className={
                `h-6 w-6 border text-xs ${effective.matchProgress?.[i] ? 'bg-emerald-500 border-emerald-700 text-white' : 'bg-white border-neutral-400'} ` +
                `${specialIdx.has(i) ? 'ring-1 ring-amber-500' : ''}`
              }
              aria-label={`Progress ${i+1}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (card.type === "factions") {
    return (
      <div className="relative border-2 border-black/70 bg-transparent rounded-none shadow-none p-3 max-h-[170px] overflow-hidden">
        <div className="text-sm uppercase tracking-wide text-neutral-700 font-book mb-2">Faction Progress</div>
        <div className="space-y-2">
          {([
            ['guards','City Guards'] as const,
            ['children','The Remaining Children'] as const,
            ['guild','Fighters Guild'] as const,
          ]).map(([key, label]) => (
            <div key={key} className="flex items-center gap-2">
              <span className="text-xs font-book w-20">{label}</span>
              <div className="flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleFaction(key as keyof FactionProgress, i)}
                    className={
                      `h-5 w-5 border ${(effective.factionProgress?.[key as keyof FactionProgress] as boolean[] | undefined)?.[i] ? 'bg-blue-500 border-blue-700' : 'bg-white border-neutral-400'}`
                    }
                    aria-label={`${label} ${i+1}`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (card.type === "goals") {
    return (
      <div className="relative border-2 border-black/70 bg-transparent rounded-none shadow-none p-3 max-h-[170px] overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm uppercase tracking-wide text-neutral-700 font-book">Goals</div>
          <button type="button" onClick={addGoal} className="px-2 py-1 text-xs rounded border bg-white hover:bg-neutral-50">Add</button>
        </div>
        <div className="space-y-1 max-h-[120px] overflow-y-auto">
          {(effective.goals || []).map(g => (
            <div key={g.id} className="flex items-center gap-2">
              <input type="checkbox" checked={g.done} onChange={(e)=>updateGoal(g.id,{ done: e.target.checked })} className="w-4 h-4" />
              <input
                type="text"
                value={g.text}
                onChange={(e)=>updateGoal(g.id,{ text: e.target.value })}
                placeholder="Goal description"
                className="flex-1 bg-transparent border-b border-black/60 px-1 py-1 text-sm font-book"
              />
              <button type="button" onClick={()=>removeGoal(g.id)} className="px-1 py-1 text-xs rounded border bg-white hover:bg-neutral-50">×</button>
            </div>
          ))}
          {!(effective.goals && effective.goals.length) && (
            <div className="text-xs text-neutral-600 font-book">No goals yet. Add your first goal.</div>
          )}
        </div>
      </div>
    );
  }

  return null;
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: number;
  onChange: (v: number | undefined) => void;
}) {
  return (
    <label className="flex flex-col">
      <span className="text-sm uppercase tracking-wide text-neutral-700 font-book">{label}</span>
      <input
        type="number"
        className="bg-transparent border-2 border-black/60 rounded-none px-2 py-1 font-book text-sm"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
      />
    </label>
  );
}
