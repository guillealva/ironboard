// src/scripts/update-firestore.ts
import { db } from '../lib/firebase'; // Corrected path
import { collection, doc, setDoc, writeBatch } from 'firebase/firestore';
import shopItemsData from '../data/shop-items.json'; // Corrected path

interface ShopItem {
  id: string;
  name: string;
  category: string;
  costRaw: string;
  price: number;
  availability: string;
  grade: string;
  warbandRestriction: string;
  notes: string;
  imageUrl: string;
  dataAiHint: string;
  priceVariable?: string; // Optional field
}

const updateFirestore = async () => {
  if (!db) {
    console.error('Firestore database instance is not available. Ensure Firebase is initialized correctly.');
    return;
  }

  if (!shopItemsData || shopItemsData.length === 0) {
    console.error('No shop items data found in shop-items.json.');
    return;
  }

  console.log(`Starting to update Firestore with ${shopItemsData.length} shop items...`);

  // Use a batch for more efficient writes and to ensure atomicity for a chunk of operations.
  // Firestore batch has a limit of 500 operations.
  const batchSize = 400; // Keep it below 500 to be safe
  let batch = writeBatch(db);
  let operationsInBatch = 0;

  for (let i = 0; i < shopItemsData.length; i++) {
    const item = shopItemsData[i] as ShopItem; // Type assertion

    if (!item.id) {
      console.warn(`Skipping item without id: ${JSON.stringify(item)}`);
      continue;
    }

    // Sanitize item data: Firestore doesn't allow undefined values.
    // Convert any undefined values to null or a default value.
    const sanitizedItem: { [key: string]: any } = {};
    for (const key in item) {
      if (item.hasOwnProperty(key)) {
        const value = (item as any)[key];
        sanitizedItem[key] = value === undefined ? null : value;
      }
    }

    const itemRef = doc(db, 'shop-items', item.id);
    batch.set(itemRef, sanitizedItem);
    operationsInBatch++;

    if (operationsInBatch >= batchSize || i === shopItemsData.length - 1) {
      try {
        await batch.commit();
        console.log(`Batch of ${operationsInBatch} items committed successfully.`);
        if (i < shopItemsData.length - 1) { // Don't create a new batch if it's the last item
          batch = writeBatch(db); // Start a new batch
          operationsInBatch = 0;
        }
      } catch (error) {
        console.error('Error committing batch to Firestore:', error);
        // Decide if you want to stop or continue with the next batch
        // For now, we'll log the error and continue with a new batch if not the end.
        if (i < shopItemsData.length - 1) {
           batch = writeBatch(db); // Start a new batch for remaining items
           operationsInBatch = 0;
        } else {
            return; // Stop if error on the last batch
        }
      }
    }
  }

  console.log('Firestore update process completed.');
};

updateFirestore().catch(error => {
  console.error('Unhandled error in updateFirestore:', error);
});
