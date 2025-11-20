
"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import type { User as AppUser } from '@/types/data';
import { auth as firebaseAuthInstance, db as firestoreInstance } from '@/lib/firebase'; // Renamed for clarity
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  User as FirebaseUser,
  updateProfile as updateFirebaseAuthProfile,
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

interface AuthContextType {
  currentUser: AppUser | null;
  firebaseUser: FirebaseUser | null;
  login: (email: string, pass: string) => Promise<AppUser | null>;
  signup: (email: string, pass: string, displayName: string) => Promise<AppUser | null>;
  logout: () => Promise<void>;
  loading: boolean;
  updateUserInContext: (updatedUserDetails: Partial<Pick<AppUser, 'displayName' | 'photoURL' | 'email'>>) => Promise<void>;
  isFirebaseReady: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const [isFirebaseReady, setIsFirebaseReady] = useState(false);

  useEffect(() => {
    console.log("AuthContext: Initializing. Checking Firebase service availability from lib/firebase...");
    if (firebaseAuthInstance && firestoreInstance) {
      setIsFirebaseReady(true);
      console.log("AuthContext: Firebase services (auth, db) appear available from lib/firebase.");
    } else {
      setIsFirebaseReady(false);
      console.error("AuthContext Critical Error: Firebase Auth or Firestore (db) instance is NOT available from lib/firebase.ts. Firebase dependent features will not work.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseReady) {
      console.log("AuthContext: onAuthStateChanged listener deferred: Firebase services not ready.");
      // setLoading(false); // Already handled if isFirebaseReady remains false
      return;
    }

    console.log("AuthContext: Firebase services ready, setting up onAuthStateChanged listener.");
    setLoading(true);
    const unsubscribe = onAuthStateChanged(firebaseAuthInstance!, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        console.log("AuthContext: onAuthStateChanged - User is signed in (Auth):", fbUser.uid, "Email:", fbUser.email);
        
        if (!firestoreInstance) {
            console.error("AuthContext: onAuthStateChanged - Firestore instance is NOT available for profile fetch.");
            setCurrentUser({
              id: fbUser.uid,
              email: fbUser.email,
              displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User (DB Error)',
              photoURL: fbUser.photoURL || `https://placehold.co/100x100.png?text=${(fbUser.displayName?.charAt(0) || fbUser.email?.charAt(0) || 'U').toUpperCase()}`,
              role: 'user',
            });
            toast({ variant: "destructive", title: "Profile Load Error", description: "Database service connection issue. Profile may be incomplete." });
            setLoading(false);
            return;
        }

        const userDocRef = doc(firestoreInstance, "users", fbUser.uid);
        console.log("AuthContext: onAuthStateChanged - Attempting to fetch user document from Firestore path:", userDocRef.path);
        try {
          const userDocSnap = await getDoc(userDocRef);
          if (userDocSnap.exists()) {
            const userDataFromFirestore = userDocSnap.data();
            console.log("AuthContext: onAuthStateChanged - User document found in Firestore:", JSON.stringify(userDataFromFirestore));
            setCurrentUser({
              id: fbUser.uid,
              email: fbUser.email,
              displayName: userDataFromFirestore.displayName || fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
              photoURL: userDataFromFirestore.photoURL || fbUser.photoURL || `https://placehold.co/100x100.png?text=${(userDataFromFirestore.displayName?.charAt(0) || fbUser.displayName?.charAt(0) || fbUser.email?.charAt(0) || 'U').toUpperCase()}`,
              role: userDataFromFirestore.role || 'user',
            });
          } else {
            console.warn("AuthContext: onAuthStateChanged - User document NOT found in Firestore for UID:", fbUser.uid, ". This may happen if profile creation failed during signup. Setting basic profile.");
            // This might happen if signup succeeded for Auth but failed to write to Firestore
            setCurrentUser({
              id: fbUser.uid,
              email: fbUser.email,
              displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User (No DB Profile)',
              photoURL: fbUser.photoURL || `https://placehold.co/100x100.png?text=${(fbUser.displayName?.charAt(0) || fbUser.email?.charAt(0) || 'U').toUpperCase()}`,
              role: 'user',
            });
            toast({ variant: "destructive", title: "Profile Incomplete", description: "User profile data not found in database. Some features may be limited." });
          }
        } catch (error: any) {
          console.error("AuthContext: onAuthStateChanged - Error fetching user profile from Firestore:", error.message, error.code, error);
          let errorDescription = "Could not load full user profile.";
           if (error.code === 'permission-denied') {
            errorDescription = "Permission denied fetching user profile. Check Firestore rules.";
          } else if (error.code === 'unavailable' || (typeof error.message === 'string' && error.message.toLowerCase().includes('offline'))) {
            errorDescription = "Database is currently unavailable or you are offline. Full profile data could not be loaded. Please check your connection and try again later.";
          }
          toast({ variant: "destructive", title: "Profile Data Error", description: errorDescription });
          setCurrentUser({
            id: fbUser.uid,
            email: fbUser.email,
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User (Profile Error)',
            photoURL: fbUser.photoURL || `https://placehold.co/100x100.png?text=${(fbUser.displayName?.charAt(0) || fbUser.email?.charAt(0) || 'U').toUpperCase()}`,
            role: 'user',
          });
        }
      } else {
        console.log("AuthContext: onAuthStateChanged - User is signed out.");
        setCurrentUser(null);
      }
      setLoading(false);
    });

    return () => {
      console.log("AuthContext: Unsubscribing from onAuthStateChanged listener.");
      unsubscribe();
    };
  }, [isFirebaseReady, toast]);

  const login = useCallback(async (email: string, pass: string): Promise<AppUser | null> => {
    if (!isFirebaseReady || !firebaseAuthInstance) {
      toast({ variant: "destructive", title: "Service Unavailable", description: "Authentication service not ready." });
      console.error("AuthContext: Login attempt failed - Firebase Auth not ready.");
      return null;
    }
    setLoading(true);
    try {
      console.log("AuthContext: Attempting Firebase Auth login for email:", email);
      const userCredential = await signInWithEmailAndPassword(firebaseAuthInstance, email, pass);
      console.log("AuthContext: Firebase Auth login successful for UID:", userCredential.user.uid);
      // onAuthStateChanged will handle fetching Firestore profile and setting currentUser.
      // No need to fetch profile here directly, as onAuthStateChanged will trigger.
      // Toast for successful login can be shown here or rely on profile load success.
      toast({ title: "Login Successful", description: `Welcome back!` });
      return null; 
    } catch (error: any) {
      console.error("AuthContext: Login error:", error.code, error.message, error);
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        toast({ variant: "destructive", title: "Login Failed", description: "Invalid email or password." });
      } else if (error.code === 'unavailable' || (typeof error.message === 'string' && error.message.toLowerCase().includes('offline'))) {
         toast({ variant: "destructive", title: "Login Failed", description: "Cannot connect to authentication service. Please check your internet connection." });
      } else {
        toast({ variant: "destructive", title: "Login Failed", description: error.message || "An unknown error occurred." });
      }
      setLoading(false);
      return null;
    }
    // setLoading(false) is usually handled by onAuthStateChanged after login completes.
  }, [toast, isFirebaseReady]);

  const signup = useCallback(async (email: string, pass: string, displayName: string): Promise<AppUser | null> => {
    if (!isFirebaseReady || !firebaseAuthInstance || !firestoreInstance) {
      toast({ variant: "destructive", title: "Service Unavailable", description: "Authentication or Database service not ready for signup." });
      console.error("AuthContext: Signup attempt failed - Firebase services not ready.");
      return null;
    }
     if (pass.length < 6) {
        toast({ variant: "destructive", title: "Signup Failed", description: "Password must be at least 6 characters." });
        return null;
    }
    setLoading(true);
    let fbUser: FirebaseUser | null = null;
    try {
      console.log("AuthContext: Attempting Firebase Auth user creation for email:", email);
      const userCredential = await createUserWithEmailAndPassword(firebaseAuthInstance, email, pass);
      fbUser = userCredential.user;
      console.log("AuthContext: Firebase Auth user created successfully:", fbUser.uid);

      const finalDisplayName = displayName.trim() || fbUser.email?.split('@')[0] || 'New User';
      const photoURL = `https://placehold.co/100x100.png?text=${(finalDisplayName.charAt(0) || 'U').toUpperCase()}`;

      console.log("AuthContext: Attempting to update Firebase Auth profile for new user:", fbUser.uid);
      await updateFirebaseAuthProfile(fbUser, { displayName: finalDisplayName, photoURL });
      console.log("AuthContext: Firebase Auth profile updated successfully for UID:", fbUser.uid);

      const appUser: AppUser = {
        id: fbUser.uid,
        email: fbUser.email,
        displayName: finalDisplayName,
        photoURL,
        role: 'user', // Default role
      };
      
      if (!firestoreInstance) {
        console.error("AuthContext Critical Error: Firestore instance (db) is null during signup, cannot create user profile in DB.");
        toast({ variant: "destructive", title: "Profile Creation Issue", description: "Account created, but profile couldn't be saved (DB service error). Please contact support." });
        // User is created in Auth. onAuthStateChanged will set basic profile.
        return appUser; // Return what we have
      }

      const userDocRef = doc(firestoreInstance, "users", fbUser.uid);
      console.log("AuthContext: Attempting to CREATE Firestore user document at path:", userDocRef.path, "with data:", JSON.stringify(appUser));
      
      try {
        await setDoc(userDocRef, { ...appUser, createdAt: serverTimestamp() });
        console.log("AuthContext: Firestore user document CREATED successfully for new user:", JSON.stringify(appUser));
        toast({ title: "Signup Successful!", description: `Welcome, ${appUser.displayName}! Your profile has been created.` });
        // onAuthStateChanged will pick up the new user and their (now existing) Firestore profile.
        return appUser; 
      } catch (firestoreError: any) {
        console.error("AuthContext: Error CREATING Firestore user document:", firestoreError.message, `(Code: ${firestoreError.code})`, firestoreError);
        let errorDesc = `Account created, but profile couldn't be saved to database. (Details: ${firestoreError.message || 'Unknown database error'})`;
        if (firestoreError.code === 'permission-denied') {
            errorDesc = "Account created, but profile couldn't be saved due to database permissions. Please check Firestore security rules and contact support.";
        } else if (firestoreError.code === 'unavailable' || (typeof firestoreError.message === 'string' && firestoreError.message.toLowerCase().includes('offline'))) {
            errorDesc = "Account created, but profile couldn't be saved as the database is currently unavailable or you are offline. Please try logging in again later; your account exists.";
        }
        toast({ variant: "destructive", title: "Profile Creation Issue", description: errorDesc });
        // User is created in Auth, but not DB. onAuthStateChanged will handle setting a basic currentUser.
        return { ...appUser, role: 'user' }; // Return basic app user as fallback
      }
    } catch (error: any) { // This catches errors from createUserWithEmailAndPassword or updateFirebaseAuthProfile
      console.error("AuthContext: Auth Signup error (createUser or Auth updateProfile):", error.code, error.message);
      if (error.code === 'auth/weak-password') {
        toast({ variant: "destructive", title: "Signup Failed", description: "Password should be at least 6 characters." });
      } else if (error.code === 'auth/email-already-in-use') {
        toast({ variant: "destructive", title: "Signup Failed", description: "This email address is already in use." });
      } else if (error.code === 'unavailable' || (typeof error.message === 'string' && error.message.toLowerCase().includes('offline'))) {
         toast({ variant: "destructive", title: "Signup Failed", description: "Cannot connect to authentication service. Please check your internet connection." });
      } else {
        toast({ variant: "destructive", title: "Signup Failed", description: error.message || "An unknown error occurred." });
      }
      setLoading(false); 
      return null;
    }
    // setLoading(false) is generally handled by onAuthStateChanged after signup completes or errors out.
  }, [toast, isFirebaseReady]);

  const logout = useCallback(async () => {
    if (!isFirebaseReady || !firebaseAuthInstance) {
      toast({ variant: "destructive", title: "Service Unavailable", description: "Firebase Auth not available for logout." });
      console.error("AuthContext: Logout attempt failed - Firebase Auth not ready.");
      return;
    }
    try {
      console.log("AuthContext: Attempting Firebase Auth logout.");
      await signOut(firebaseAuthInstance);
      // currentUser and firebaseUser will be set to null by onAuthStateChanged
      toast({ title: "Logged Out", description: "You have been successfully logged out." });
    } catch (error: any) {
      console.error("AuthContext: Logout error:", error.code, error.message, error);
      toast({ variant: "destructive", title: "Logout Failed", description: error.message || "An unknown error occurred." });
    }
  }, [toast, isFirebaseReady]);

  const updateUserInContext = useCallback(async (updatedUserDetails: Partial<Pick<AppUser, 'displayName' | 'photoURL' | 'email'>>) => {
    if (!currentUser || !firebaseUser || !isFirebaseReady || !firebaseAuthInstance || !firestoreInstance) {
      toast({ variant: "destructive", title: "Update Failed", description: "User not logged in or Firebase services unavailable." });
      console.error("AuthContext: Update profile failed - user not logged in or Firebase not ready.");
      return;
    }
    setLoading(true);
    try {
      const authProfileUpdates: { displayName?: string | null; photoURL?: string | null } = {};
      if (updatedUserDetails.displayName !== undefined && updatedUserDetails.displayName !== currentUser.displayName) {
        authProfileUpdates.displayName = updatedUserDetails.displayName;
      }
      if (updatedUserDetails.photoURL !== undefined && updatedUserDetails.photoURL !== currentUser.photoURL) {
        authProfileUpdates.photoURL = updatedUserDetails.photoURL;
      }

      if (Object.keys(authProfileUpdates).length > 0 && firebaseAuthInstance.currentUser) {
        console.log("AuthContext: Attempting to update Firebase Auth profile for user:", firebaseUser.uid, "with data:", authProfileUpdates);
        await updateFirebaseAuthProfile(firebaseAuthInstance.currentUser, authProfileUpdates);
        console.log("AuthContext: Firebase Auth profile updated successfully for user:", firebaseUser.uid);
      }
      
      const firestoreUpdates: Partial<AppUser & {updatedAt: Timestamp}> = { updatedAt: serverTimestamp() };
      if (updatedUserDetails.displayName !== undefined && updatedUserDetails.displayName !== currentUser.displayName) {
        firestoreUpdates.displayName = updatedUserDetails.displayName;
      }
      if (updatedUserDetails.photoURL !== undefined && updatedUserDetails.photoURL !== currentUser.photoURL) {
        firestoreUpdates.photoURL = updatedUserDetails.photoURL;
      }
      if (updatedUserDetails.email !== undefined && updatedUserDetails.email !== currentUser.email) {
        firestoreUpdates.email = updatedUserDetails.email;
        console.warn("AuthContext: Email updated in Firestore profile for display. Actual Firebase Auth email change requires separate verification flow and is not fully implemented here.");
        toast({title: "Email Update Note", description: "Email in profile display updated. Actual login email change requires separate verification flow."})
      }

      if (Object.keys(firestoreUpdates).length > 1 && firestoreInstance) { // Check firestoreInstance again
        const userDocRef = doc(firestoreInstance, "users", firebaseUser.uid);
        console.log("AuthContext: Attempting to update Firestore user document at path:", userDocRef.path, "with data:", JSON.stringify(firestoreUpdates));
        await updateDoc(userDocRef, firestoreUpdates);
        console.log("AuthContext: Firestore user document updated successfully for user:", firebaseUser.uid);
      }

      setCurrentUser(prev => {
        if (!prev) return null;
        const updatedUser: AppUser = {
            ...prev,
            ...(firestoreUpdates.displayName !== undefined && { displayName: firestoreUpdates.displayName }),
            ...(firestoreUpdates.photoURL !== undefined && { photoURL: firestoreUpdates.photoURL }),
            ...(firestoreUpdates.email !== undefined && { email: firestoreUpdates.email }),
        };
        console.log("AuthContext: Optimistically updated local currentUser state:", JSON.stringify(updatedUser));
        return updatedUser;
      });
      
      if (firebaseAuthInstance.currentUser && Object.keys(authProfileUpdates).length > 0) {
         setFirebaseUser(firebaseAuthInstance.currentUser); 
      }

      toast({ title: "Profile Updated", description: "Your details have been saved successfully." });
    } catch (error: any) {
      console.error("AuthContext: Error updating profile:", error.code, error.message, error);
      let errorDesc = "Could not save changes.";
      if (error.code === 'permission-denied') {
        errorDesc = "Permission denied updating profile. Check Firestore rules.";
      } else if (error.code === 'unavailable' || (typeof error.message === 'string' && error.message.toLowerCase().includes('offline'))) {
        errorDesc = "Database is currently unavailable or you are offline. Profile changes could not be saved.";
      }
      toast({ variant: "destructive", title: "Profile Update Failed", description: errorDesc });
    } finally {
      setLoading(false);
    }
  }, [currentUser, firebaseUser, toast, isFirebaseReady]);

  return (
    <AuthContext.Provider value={{ currentUser, firebaseUser, login, signup, logout, loading, updateUserInContext, isFirebaseReady }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

