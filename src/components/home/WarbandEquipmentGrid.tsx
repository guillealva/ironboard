"use client";

import React from "react";
import Image from "next/image";
import { db } from "@/lib/firebase"; // ensure db is exported there
import { doc, getDoc } from "firebase/firestore";
import { cn } from "@/lib/utils";

type ShopItemLite = {
  id: string;
  name?: string;
  imageUrl?: string;
};

type Miniature = {
  id: string;
  name?: string;
  equippedItems?: Array<ShopItemLite | string>;
};

type WarbandForEquip = {
  id: string;
  miniatures?: Miniature[];
  inventory?: Array<ShopItemLite | string>; // non-equipped / stowed
};

type MetaMap = Record<string, { id: string; name?: string; imageUrl?: string }>;

async function fetchItemMeta(id: string): Promise<{ id: string; name?: string; imageUrl?: string }> {
  try {
    const snap = await getDoc(doc(db, "shopItems", id));
    if (snap.exists()) {
      const d = snap.data() as any;
      return { id, name: d?.name, imageUrl: d?.imageUrl };
    }
  } catch (e) {
    // swallow; we'll just show id
  }
  return { id };
}

function normalizeItem(it: ShopItemLite | string): ShopItemLite {
  return typeof it === "string" ? { id: it } : it;
}

export default function WarbandEquipmentGrid({
  warband,
  className = "",
  title = "Equipment",
}: {
  warband: WarbandForEquip | null | undefined;
  className?: string;
  title?: string;
}) {
  const [meta, setMeta] = React.useState<MetaMap>({});

  const equipped = React.useMemo(() => {
    const out: Array<{ id: string; name?: string; imageUrl?: string; holder?: string }> = [];
    if (!warband?.miniatures) return out;
    for (const m of warband.miniatures) {
      const eq = m.equippedItems ?? [];
      for (const raw of eq) {
        const n = normalizeItem(raw);
        out.push({ id: n.id, name: n.name, imageUrl: n.imageUrl, holder: m.name || "—" });
      }
    }
    return out;
  }, [warband?.miniatures]);

  const stowed = React.useMemo(() => {
    const inv = (warband?.inventory ?? []).map(normalizeItem);
    return inv;
  }, [warband?.inventory]);

  // Resolve missing meta from Firestore
  React.useEffect(() => {
    const need = new Set<string>();
    const consider = (arr: Array<{ id: string; name?: string; imageUrl?: string }>) => {
      for (const it of arr) {
        if (!it?.id) continue;
        const known = meta[it.id];
        const hasLocal = it.name || it.imageUrl;
        if (!known && !hasLocal) need.add(it.id);
      }
    };
    consider(equipped);
    consider(stowed as any);

    if (need.size === 0) return;
    let cancelled = false;
    (async () => {
      const results = await Promise.all(Array.from(need).map(fetchItemMeta));
      if (cancelled) return;
      setMeta((prev) => {
        const next = { ...prev };
        for (const r of results) next[r.id] = r;
        return next;
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [equipped, stowed, meta]);

  const resolve = (it: { id: string; name?: string; imageUrl?: string }) => {
    const m = meta[it.id];
    return {
      id: it.id,
      name: it.name ?? m?.name ?? it.id,
      imageUrl: it.imageUrl ?? m?.imageUrl,
    };
  };

  return (
    <div className={cn("rounded-xl bg-black/45 ring-1 ring-zinc-700 p-4", className)}>
      <h3 className="font-title text-primary text-lg mb-3">{title}</h3>

      {/* Equipped */}
      <section className="mb-4">
        <h4 className="font-book text-amber-300/90 text-sm mb-2">Equipped</h4>
        <div className="grid grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
          {equipped.length === 0 ? (
            <p className="text-sm text-zinc-300/80 col-span-full">No equipped items.</p>
          ) : (
            equipped.map((raw, idx) => {
              const it = resolve(raw);
              return (
                <figure key={`${raw.id}-${idx}`} className="flex flex-col items-center gap-1">
                  <div className="relative w-14 h-14 md:w-16 md:h-16">
                    <Image
                      src={it.imageUrl || "/assets/img/placeholders/item.png"}
                      alt={it.name || it.id}
                      fill
                      className="object-cover rounded-md ring-2 ring-amber-300/80"
                    />
                  </div>
                  <figcaption className="text-center">
                    <div className="text-xs font-semibold text-card-foreground truncate max-w-[8rem]">{it.name}</div>
                    <div className="text-[10px] italic text-amber-200/90 mt-0.5 truncate max-w-[8rem]">— {raw.holder || "Unknown"}</div>
                  </figcaption>
                </figure>
              );
            })
          )}
        </div>
      </section>

      {/* Stowed / Non-equipped */}
      <section>
        <h4 className="font-book text-amber-300/90 text-sm mb-2">Stowed</h4>
        <div className="grid grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
          {!stowed.length ? (
            <p className="text-sm text-zinc-300/80 col-span-full">No stowed items.</p>
          ) : (
            stowed.map((raw, idx) => {
              const it = resolve(raw as any);
              return (
                <figure key={`${(raw as any).id}-${idx}`} className="flex flex-col items-center gap-1">
                  <div className="relative w-12 h-12 md:w-14 md:h-14">
                    <Image
                      src={it.imageUrl || "/assets/img/placeholders/item.png"}
                      alt={it.name || (raw as any).id}
                      fill
                      className="object-cover rounded-md"
                    />
                  </div>
                  <figcaption className="text-center">
                    <div className="text-xs text-zinc-200/90 truncate max-w-[7rem]">{it.name}</div>
                  </figcaption>
                </figure>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
