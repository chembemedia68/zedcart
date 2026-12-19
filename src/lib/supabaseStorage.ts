import { supabase } from '../supabaseClient.js';

export const STORAGE_BUCKET = 'app-files';
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  ...IMAGE_MIME_TO_EXT,
  'application/pdf': 'pdf',
};

export const PROFILE_AVATAR_ACCEPT = 'image/jpeg,image/png,image/webp';
export const PROFILE_AVATAR_FEATURE = 'profile-avatar';

const DEFAULT_SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 hour

function sanitizeSegment(value: string, fallback: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  return cleaned || fallback;
}

function assertOwnedPath(filePath: string, userId: string): string {
  const cleanUserId = userId.trim();
  const cleanPath = filePath.trim();
  if (!cleanUserId || !cleanPath) {
    throw new Error('Missing user ID or file path.');
  }
  if (cleanPath.includes('..') || cleanPath.includes('\\')) {
    throw new Error('Invalid file path.');
  }
  if (!cleanPath.startsWith(`${cleanUserId}/`)) {
    throw new Error('Access denied: file path does not belong to the signed-in user.');
  }
  return cleanPath;
}

export interface UploadAppFileOptions {
  userId: string;
  featureName: string;
  itemId: string;
  imagesOnly?: boolean;
}

/**
 * Validates and uploads a file to the private "app-files" bucket using:
 *   ${userId}/${featureName}/${itemId}/${uuid}.${extension}
 * Returns the saved storage path to store in your database table.
 */
export async function uploadAppFile(
  file: File,
  { userId, featureName, itemId, imagesOnly = false }: UploadAppFileOptions
): Promise<string> {
  const cleanUserId = userId.trim();
  if (!cleanUserId || cleanUserId.includes('/') || cleanUserId.includes('..')) {
    throw new Error('Valid authenticated user ID is required to upload files.');
  }

  const allowMap = imagesOnly ? IMAGE_MIME_TO_EXT : ALLOWED_MIME_TO_EXT;
  const extension = allowMap[file.type];
  if (!extension) {
    throw new Error(
      imagesOnly
        ? 'Please choose a JPG, PNG, or WEBP image.'
        : 'Unsupported file type. Allowed: JPG, PNG, WEBP, PDF.'
    );
  }

  if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      imagesOnly
        ? 'Image must be between 1 byte and 5 MB.'
        : 'File must be between 1 byte and 5 MB.'
    );
  }

  const safeFeature = sanitizeSegment(featureName, 'uploads');
  const safeItemId = sanitizeSegment(itemId, 'general');
  const fileId = crypto.randomUUID();
  const filePath = `${cleanUserId}/${safeFeature}/${safeItemId}/${fileId}.${extension}`;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    });

  if (error) throw error;
  return data.path;
}

/**
 * Creates a temporary signed URL for displaying a file from the private "app-files" bucket.
 */
export async function getSignedFileUrl(
  filePath: string,
  userId: string,
  expiresInSeconds = DEFAULT_SIGNED_URL_TTL_SECONDS
): Promise<string> {
  const safePath = assertOwnedPath(filePath, userId);

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(safePath, expiresInSeconds);

  if (error) throw error;
  if (!data?.signedUrl) {
    throw new Error('Could not create signed URL for file.');
  }

  const parsed = new URL(data.signedUrl);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Invalid signed URL protocol.');
  }

  return data.signedUrl;
}

/**
 * Deletes a user-owned file from the private "app-files" bucket.
 */
export async function deleteAppFile(filePath: string, userId: string): Promise<void> {
  const safePath = assertOwnedPath(filePath, userId);

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([safePath]);

  if (error) throw error;
}
