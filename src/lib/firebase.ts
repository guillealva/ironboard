
// src/lib/firebase.ts
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import { firebaseEnvKeys, loadFirebaseEnv } from '@/config/env';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

console.log("Firebase Lib: Attempting to initialize Firebase. Verifying environment variables...");

const { config: firebaseConfig, missingKeys, issues, valuesByKey } = loadFirebaseEnv();
const envSnapshot = firebaseEnvKeys.reduce<Record<string, string>>((acc, key) => {
  const value = valuesByKey[key];
  acc[key] = value ? `${value.slice(0, 5)}...` : "undefined";
  return acc;
}, {});
console.log("Firebase Lib: Env snapshot (first 5 chars shown):", JSON.stringify(envSnapshot, null, 2));

if (missingKeys.length > 0 || !firebaseConfig) {
  if (missingKeys.length > 0) {
    console.error(
      `Firebase Lib: Initialization FAILED due to missing or invalid Firebase configuration for: ${missingKeys.join(', ')}. ` +
      `Please ensure all NEXT_PUBLIC_FIREBASE_... environment variables are correctly set (e.g., in your .env.local file or cloud environment settings) and that your application has been RESTARTED/REBUILT.`
    );
  }
  if (issues.length > 0) {
    console.error("Firebase Lib: Config validation issues:", issues);
  }
} else {
  if (!getApps().length) {
    try {
      console.log("Firebase Lib: Config Check - All required environment variables appear valid. Attempting to initialize Firebase app...");
      app = initializeApp(firebaseConfig);
      console.log("Firebase Lib: Firebase app initialized successfully!");
    } catch (error) {
      console.error("Firebase Lib: Firebase app initialization error during initializeApp():", error);
      app = null; // Ensure app is null if initialization fails
    }
  } else {
    app = getApp();
    console.log("Firebase Lib: Firebase app already initialized. Using existing app.");
  }

  if (app) {
    try {
      auth = getAuth(app);
      db = getFirestore(app);
      storage = getStorage(app);
      console.log("Firebase Lib: Firebase Auth, Firestore, and Storage services obtained successfully.");
    } catch (error) {
      console.error("Firebase Lib: Error obtaining Firebase Auth, Firestore, or Storage instance:", error);
      auth = null;
      db = null;
      storage = null;
    }
  } else {
    console.error("Firebase Lib: Firebase app object is null, cannot obtain Auth, Firestore, or Storage services. This usually means initialization failed due to config issues or runtime errors during initialization.");
  }
}

export { app, auth, db, storage };
