
"use client";

import React, { useState, useEffect, FormEvent, ChangeEvent } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { UserCircle2, Edit3, Save, Loader2, UploadCloud } from 'lucide-react';
import NextImage from 'next/image';
import { uploadImage } from '@/services/storageService'; // Import the upload service
import type { User as AppUser } from '@/types/data';

export default function ProfilePage() {
  const { currentUser, loading: authLoading, updateUserInContext, isFirebaseReady } = useAuth();
  const { toast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPhotoURL, setCurrentPhotoURL] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setDisplayName(currentUser.displayName || '');
      setEmail(currentUser.email || '');
      setCurrentPhotoURL(currentUser.photoURL || null);
      setImagePreview(currentUser.photoURL || null);
    }
  }, [currentUser]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setSelectedFile(null);
      setImagePreview(currentPhotoURL); // Revert to current photo if selection is invalid/cancelled
      if (file) { // only toast if a file was selected but was invalid
          toast({ variant: "destructive", title: "Invalid File", description: "Please select an image file." });
      }
    }
  };

  const handleSaveChanges = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isFirebaseReady) {
      toast({ variant: "destructive", title: "Error", description: "User not logged in or Firebase not ready." });
      return;
    }
    setIsSaving(true);

    let newPhotoURL = currentPhotoURL;

    if (selectedFile) {
      setIsUploading(true);
      const filePath = `user_avatars/${currentUser.id}/profile_${Date.now()}_${selectedFile.name}`;
      const uploadResult = await uploadImage(selectedFile, filePath);
      setIsUploading(false);

      if (uploadResult.error || !uploadResult.downloadURL) {
        toast({ variant: "destructive", title: "Image Upload Failed", description: uploadResult.error?.message || "Could not upload new profile picture." });
        setIsSaving(false);
        return;
      }
      newPhotoURL = uploadResult.downloadURL;
      setCurrentPhotoURL(newPhotoURL); // Update state to reflect new stored URL
      setSelectedFile(null); // Clear selected file after successful upload
    }

    const updates: Partial<Pick<AppUser, 'displayName' | 'photoURL' | 'email'>> = {};
    if (displayName.trim() !== (currentUser.displayName || '')) {
      updates.displayName = displayName.trim();
    }
    if (newPhotoURL !== currentUser.photoURL) {
      updates.photoURL = newPhotoURL;
    }
    // For this example, we'll only update displayName and photoURL via AuthContext.
    // Real email change is complex and photoURL needs upload logic.
    // Email updates here are conceptual for Firestore record
    if (email !== (currentUser.email || '')) {
        updates.email = email; 
    }
    
    try {
      if (Object.keys(updates).length > 0 && (updates.displayName || updates.photoURL)) { // Only call if there are changes to displayName or photoURL
        await updateUserInContext({ 
            displayName: updates.displayName, 
            photoURL: updates.photoURL,
            // email: updates.email // Email update is complex, handle carefully
        });
        // AuthContext should show its own success toast
      } else if (Object.keys(updates).length === 1 && updates.email && email !== (currentUser.email || '')) {
        // If only email changed (which only updates Firestore locally for now via AuthContext)
        await updateUserInContext({ email: updates.email });
      }
      else {
        toast({ title: "No Changes", description: "No information was modified that requires saving to Firebase Auth." });
      }
      setIsEditing(false);
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast({ variant: "destructive", title: "Update Failed", description: error.message || "Could not save changes." });
    } finally {
      setIsSaving(false);
    }
  };

  if (authLoading && !currentUser) { // Show loading only if auth is checking and no user yet
    return <div className="container mx-auto p-8 text-center"><Loader2 className="animate-spin h-8 w-8 mx-auto" /> Loading profile...</div>;
  }

  if (!isFirebaseReady && !authLoading) { // If Firebase isn't ready after auth has settled
      return (
        <div className="container mx-auto p-8 text-center">
            <p className="text-xl text-muted-foreground">Firebase services are not available. Profile cannot be loaded or updated.</p>
        </div>
    );
  }
  
  if (!currentUser) {
    return (
      <div className="container mx-auto p-8 text-center">
        <p className="text-xl text-muted-foreground">Please log in to view your profile.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 py-8 md:p-8">
      <header className="mb-8 md:mb-12">
        <h1 className="text-4xl lg:text-5xl font-bold text-primary tracking-tight font-title flex items-center">
          <UserCircle2 className="mr-3 h-10 w-10" /> Your Profile
        </h1>
        <p className="text-lg text-muted-foreground mt-1 sm:mt-2">
          Manage your account details and preferences.
        </p>
      </header>

      <Card className="max-w-2xl mx-auto bg-card border-border">
        <form onSubmit={handleSaveChanges}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl font-title text-card-foreground">Account Information</CardTitle>
              {!isEditing && (
                <Button variant="outline" size="sm" onClick={() => setIsEditing(true)} disabled={isSaving || isUploading}>
                  <Edit3 className="mr-2 h-4 w-4" /> Edit Profile
                </Button>
              )}
            </div>
            <CardDescription>View and update your personal information.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col items-center space-y-4">
              <NextImage
                src={imagePreview || 'https://placehold.co/128x128.png?text=User'}
                alt={displayName || 'User Avatar'}
                width={128}
                height={128}
                className="rounded-full border-2 border-primary p-1 object-cover"
                data-ai-hint="user avatar profile"
                priority
              />
              {isEditing && (
                <div className="relative">
                  <Button type="button" variant="outline" size="sm" onClick={() => document.getElementById('profilePictureUpload')?.click()} disabled={isSaving || isUploading}>
                    <UploadCloud className="mr-2 h-4 w-4" /> 
                    {isUploading ? "Uploading..." : (selectedFile ? "Change Picture" : "Upload Picture")}
                  </Button>
                  <Input 
                    id="profilePictureUpload" 
                    type="file" 
                    accept="image/*" 
                    onChange={handleFileChange} 
                    className="sr-only"
                    disabled={isSaving || isUploading}
                  />
                   {isUploading && <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin" />}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="displayName" className="text-card-foreground">Display Name</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={!isEditing || isSaving || isUploading}
                className={!isEditing ? "bg-muted/50" : ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-card-foreground">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled // Email changes are complex and require re-authentication with Firebase Auth.
                className="bg-muted/50"
              />
               <p className="text-xs text-muted-foreground">Email address cannot be changed here. This requires re-authentication.</p>
            </div>
            <div className="space-y-2">
              <Label className="text-card-foreground">Role</Label>
              <Input
                value={currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1)}
                disabled
                className="bg-muted/50"
              />
            </div>
             {isEditing && (
                <div className="space-y-2">
                    <Label htmlFor="password">New Password</Label>
                    <Input id="password" type="password" placeholder="Leave blank to keep current" disabled />
                     <p className="text-xs text-muted-foreground">Password changes require a separate secure flow and are not functional in this demo.</p>
                </div>
            )}
          </CardContent>
          {isEditing && (
            <CardFooter className="flex justify-end space-x-2">
              <Button variant="outline" type="button" onClick={() => {
                setIsEditing(false);
                setSelectedFile(null);
                if (currentUser) { // Reset fields to original values if edit is cancelled
                  setDisplayName(currentUser.displayName || '');
                  setEmail(currentUser.email || '');
                  setImagePreview(currentUser.photoURL || null);
                  setCurrentPhotoURL(currentUser.photoURL || null);
                }
              }}
              disabled={isSaving || isUploading}
              >Cancel</Button>
              <Button type="submit" disabled={isSaving || isUploading || !displayName.trim()}>
                {(isSaving || isUploading) ? <Loader2 className="animate-spin mr-2" /> : <Save className="mr-2 h-4 w-4" />}
                 Save Changes
              </Button>
            </CardFooter>
          )}
        </form>
      </Card>
    </div>
  );
}

// AppUser type is now globally defined in src/types/data.ts
