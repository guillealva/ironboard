
// src/services/storageService.ts
import { storage as firebaseStorage } from '@/lib/firebase'; // Use 'as' to avoid naming conflict if needed
import { ref, uploadBytes, getDownloadURL, listAll } from 'firebase/storage';

interface UploadResult {
  downloadURL: string | null;
  error: Error | null;
}

/**
 * Uploads a file to Firebase Storage and returns its download URL.
 * @param file The file to upload.
 * @param path The desired path in Firebase Storage (e.g., 'user_avatars/userId/profile.jpg').
 * @returns A promise that resolves with an object containing the downloadURL or an error.
 */
export const uploadImage = async (file: File, path: string): Promise<UploadResult> => {
  if (!firebaseStorage) {
    console.error("Firebase Storage is not initialized.");
    return { downloadURL: null, error: new Error("Firebase Storage not initialized.") };
  }
  if (!file) {
    return { downloadURL: null, error: new Error("No file provided for upload.") };
  }

  const storageRef = ref(firebaseStorage, path);

  try {
    console.log(`Attempting to upload image to Firebase Storage at path: ${path}`);
    const snapshot = await uploadBytes(storageRef, file);
    console.log('Uploaded a blob or file!', snapshot);
    const downloadURL = await getDownloadURL(snapshot.ref);
    console.log('File available at', downloadURL);
    return { downloadURL, error: null };
  } catch (error: any) {
    console.error("Error uploading image to Firebase Storage:", error.code, error.message, error);
    let userFriendlyError = new Error("Image upload failed. Please try again.");
    if (error.code === 'storage/unauthorized') {
      userFriendlyError = new Error("Permission denied. You might not have access to upload to this location.");
    } else if (error.code === 'storage/canceled') {
      userFriendlyError = new Error("Upload canceled.");
    }
    // You can add more specific error handling based on Firebase Storage error codes
    return { downloadURL: null, error: userFriendlyError };
  }
};

/**
 * Triggers a browser download for a file from a given URL.
 * @param url The direct URL to the file (e.g., a Firebase Storage download URL).
 * @param filename The desired filename for the downloaded file.
 */
export const downloadFileFromUrl = async (url: string, filename: string): Promise<{ success: boolean; error?: Error }> => {
  if (!url) {
    console.error('Download_File: No URL provided.');
    return { success: false, error: new Error('No URL provided.') };
  }
  // It's good practice to ensure filename is somewhat sanitized or has a default
  const effectiveFilename = filename || url.substring(url.lastIndexOf('/') + 1).split('?')[0] || 'download';

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Network response was not ok: ${response.statusText} for URL: ${url}`);
    }
    const blob = await response.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', effectiveFilename);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    URL.revokeObjectURL(link.href);
    console.log(`Download_File: Successfully initiated download for ${effectiveFilename} from ${url}`);
    return { success: true };
  } catch (error: any) {
    console.error('Download_File: Error downloading file:', error.message, error);
    return { success: false, error };
  }
};

/**
 * Lists all image URLs from a given path in Firebase Storage.
 * @param path The path in Firebase Storage (e.g., 'backgrounds/').
 * @returns A promise that resolves with an array of image URLs.
 */
export const listImageUrlsFromPath = async (path: string): Promise<string[]> => {
  if (!firebaseStorage) {
    console.error("Firebase Storage is not initialized.");
    // Consider throwing an error or returning a rejected promise
    // depending on how you want to handle this case in your application.
    throw new Error("Firebase Storage not initialized.");
  }
  if (!path || path.trim() === "") {
    console.error("Path is not provided or is empty.");
    throw new Error("Path is required to list images.");
  }

  const listRef = ref(firebaseStorage, path);
  const urls: string[] = [];

  try {
    console.log(`Listing files from Firebase Storage at path: ${path}`);
    const res = await listAll(listRef);
    // res.items are the files
    // res.prefixes are the sub-folders, we are ignoring them for now as per requirements

    for (const itemRef of res.items) {
      try {
        const downloadURL = await getDownloadURL(itemRef);
        urls.push(downloadURL);
      } catch (urlError: any) {
        console.error(`Error getting download URL for item ${itemRef.name}:`, urlError.code, urlError.message, urlError);
        // Depending on requirements, you might want to:
        // 1. Skip this file and continue (current approach)
        // 2. Add a placeholder or error marker to the urls array
        // 3. Stop and re-throw the error, failing the whole operation
      }
    }
    console.log(`Found ${urls.length} image URLs in path: ${path}`);
    return urls;
  } catch (error: any) {
    console.error("Error listing images from Firebase Storage:", error.code, error.message, error);
    // More specific error handling based on error codes
    if (error.code === 'storage/object-not-found') {
      // This means the path itself doesn't exist or is empty.
      // Depending on requirements, this might not be an "error" but an empty result.
      console.warn(`Path ${path} not found or is empty in Firebase Storage.`);
      return []; // Return empty array if path not found
    } else if (error.code === 'storage/unauthorized') {
      console.error(`Permission denied for path ${path}.`);
      throw new Error(`Permission denied. You might not have access to list files from this location: ${path}`);
    }
    // For other errors, re-throw a generic error or the original error
    throw new Error(`Failed to list images from ${path}. Reason: ${error.message}`);
  }
};
