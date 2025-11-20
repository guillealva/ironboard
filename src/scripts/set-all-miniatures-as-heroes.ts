import { db } from '../lib/firebase';
import { collection, getDocs, writeBatch } from 'firebase/firestore';
import type { Warband } from '../types/data';

async function setAllMiniaturesAsHeroes() {
  console.log("Starting script to set all miniatures as Heroes...");

  const warbandsCollectionRef = collection(db, 'warbands');
  const batch = writeBatch(db);
  let updatedWarbands = 0;

  try {
    const querySnapshot = await getDocs(warbandsCollectionRef);
    console.log(`Found ${querySnapshot.size} warbands to process.`);

    querySnapshot.forEach(doc => {
      const warband = doc.data() as Warband;
      let needsUpdate = false;

      const updatedMiniatures = warband.miniatures.map(miniature => {
        if (miniature.category !== 'Hero') {
          needsUpdate = true;
          return { ...miniature, category: 'Hero' };
        }
        return miniature;
      });

      if (needsUpdate) {
        const warbandDocRef = doc.ref;
        batch.update(warbandDocRef, { miniatures: updatedMiniatures });
        updatedWarbands++;
        console.log(`Warband "${warband.name}" (${doc.id}) will be updated.`);
      }
    });

    if (updatedWarbands > 0) {
      await batch.commit();
      console.log(`Successfully updated ${updatedWarbands} warbands. All miniatures are now set to 'Hero'.`);
    } else {
      console.log("No warbands needed an update. All miniatures were already categorized correctly or no miniatures found.");
    }

  } catch (error) {
    console.error("Error updating miniatures:", error);
  }
}

setAllMiniaturesAsHeroes();
