import { z } from "zod";

const firebaseEnvSchema = z.object({
  apiKey: z.string().min(1),
  authDomain: z.string().min(1),
  projectId: z.string().min(1),
  storageBucket: z.string().min(1),
  messagingSenderId: z.string().min(1),
  appId: z.string().min(1),
});

export type FirebaseEnvConfig = z.infer<typeof firebaseEnvSchema>;

export const firebaseEnvKeys = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
] as const;

export function loadFirebaseEnv() {
  const rawConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  const valuesByKey: Record<typeof firebaseEnvKeys[number], string | undefined> = {
    NEXT_PUBLIC_FIREBASE_API_KEY: rawConfig.apiKey,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: rawConfig.authDomain,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: rawConfig.projectId,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: rawConfig.storageBucket,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: rawConfig.messagingSenderId,
    NEXT_PUBLIC_FIREBASE_APP_ID: rawConfig.appId,
  };

  const missingKeys = firebaseEnvKeys.filter((key) => {
    const value = valuesByKey[key];
    return !value || value.trim() === "" || value === "undefined";
  });

  const parsed = firebaseEnvSchema.safeParse(rawConfig);

  return {
    config: parsed.success ? parsed.data : null,
    missingKeys,
    issues: parsed.success ? [] : parsed.error.issues,
    valuesByKey,
  };
}
