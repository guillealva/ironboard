import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  FirestoreDataConverter,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from "firebase/firestore";
import type { ShopItem } from "@/types/data";
import { db } from "@/lib/firebase";
import { uploadImage } from "./storageService";

export type ShopItemInput = Omit<ShopItem, "id">;

const placeholderForName = (name?: string) =>
  `https://placehold.co/150x150.png?text=${encodeURIComponent(name || "Item")}`;

const shopItemConverter: FirestoreDataConverter<ShopItem> = {
  toFirestore(item: ShopItemInput) {
    return {
      name: item.name,
      description: item.description || "",
      price: Number(item.price) || 0,
      costRaw: item.costRaw || `${item.price} gc`,
      priceVariable: item.priceVariable || null,
      category: item.category || "Misc",
      availability: item.availability || "Common",
      grade: item.grade || "1a",
      warbandRestriction: item.warbandRestriction || "No warband restriction",
      notes: item.notes || "",
      imageUrl: item.imageUrl || placeholderForName(item.name),
      dataAiHint: item.dataAiHint || `${item.category || "shop"} item`,
    };
  },
  fromFirestore(snapshot) {
    const data = snapshot.data();
    return {
      id: snapshot.id,
      name: data.name || "Unnamed Item",
      description: data.description || "",
      price: Number(data.price) || 0,
      costRaw: data.costRaw || `${data.price} gc`,
      priceVariable: data.priceVariable || undefined,
      category: data.category || "Misc",
      availability: data.availability || "Common",
      grade: data.grade || "1a",
      warbandRestriction: data.warbandRestriction || "No warband restriction",
      notes: data.notes || undefined,
      imageUrl: data.imageUrl || placeholderForName(data.name),
      dataAiHint: data.dataAiHint || `${data.category || "shop"} item`,
    };
  },
};

const getShopItemsCollection = () => {
  if (!db) throw new Error("Firestore is not initialized.");
  return collection(db, "shopItems").withConverter(shopItemConverter);
};

export async function fetchShopItems(): Promise<ShopItem[]> {
  const colRef = getShopItemsCollection();
  const q = query(colRef, orderBy("name"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) => docSnap.data());
}

export async function createShopItem(item: ShopItemInput): Promise<string> {
  const colRef = getShopItemsCollection();
  const docRef = await addDoc(colRef, item);
  return docRef.id;
}

export async function updateShopItem(id: string, partial: Partial<ShopItemInput>) {
  const colRef = getShopItemsCollection();
  const docRef = doc(colRef, id);

  const payload: Record<string, unknown> = {};

  Object.entries(partial).forEach(([key, value]) => {
    if (value !== undefined) {
      payload[key] = value;
    }
  });

  if (partial.price !== undefined) payload.price = Number(partial.price) || 0;
  if (partial.costRaw !== undefined) payload.costRaw = partial.costRaw || `${partial.price ?? 0} gc`;
  if (partial.imageUrl !== undefined && !partial.imageUrl) {
    payload.imageUrl = placeholderForName(partial.name);
  }

  await updateDoc(docRef, payload);
}

export async function deleteShopItem(id: string) {
  const colRef = getShopItemsCollection();
  const docRef = doc(colRef, id);
  await deleteDoc(docRef);
}

export async function uploadShopItemImage(file: File, name: string) {
  const timestamp = Date.now();
  const safeName = encodeURIComponent(name || "item");
  const path = `shop-items/${timestamp}-${safeName}`;
  return uploadImage(file, path);
}
