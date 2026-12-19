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

export const PRODUCT_IMAGES_BUCKET = 'product-images';
export type ProductImageBucket = 'product-images' | 'app-files';

export interface UploadedProductImage {
  path: string;
  bucket: ProductImageBucket;
  url: string;
}

async function uploadPublicOrPrivateImage(
  file: File,
  userId: string,
  featureFolder: string,
  itemSlug: string,
  label: string
): Promise<UploadedProductImage> {
  const cleanUserId = userId.trim();
  if (!cleanUserId || cleanUserId.includes('/') || cleanUserId.includes('..')) {
    throw new Error(`Valid authenticated admin ID is required to upload ${label}.`);
  }

  const extension = IMAGE_MIME_TO_EXT[file.type];
  if (!extension) {
    throw new Error('Please choose a JPG, PNG, or WEBP image.');
  }

  if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('Image must be between 1 byte and 5 MB.');
  }

  const safeFeature = sanitizeSegment(featureFolder, 'uploads');
  const safeSlug = sanitizeSegment(itemSlug, 'item');
  const filePath = `${cleanUserId}/${safeFeature}/${safeSlug}/${crypto.randomUUID()}.${extension}`;

  const publicUpload = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    });

  if (!publicUpload.error && publicUpload.data?.path) {
    const { data: pub } = supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .getPublicUrl(publicUpload.data.path);
    return {
      path: publicUpload.data.path,
      bucket: PRODUCT_IMAGES_BUCKET,
      url: pub.publicUrl,
    };
  }

  // Fallback to private app-files bucket
  const privateUpload = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    });

  if (privateUpload.error || !privateUpload.data?.path) {
    throw privateUpload.error ?? publicUpload.error ?? new Error('Image upload failed.');
  }

  const signedUrl = await getSignedFileUrl(privateUpload.data.path, cleanUserId);
  return {
    path: privateUpload.data.path,
    bucket: STORAGE_BUCKET,
    url: signedUrl,
  };
}

/**
 * Validates and uploads a product photo.
 * Tries the public "product-images" bucket first so all shoppers can view the photo.
 * Falls back automatically to the private "app-files" bucket if "product-images" is not created yet.
 */
export async function uploadProductImage(
  file: File,
  userId: string,
  productSlug: string
): Promise<UploadedProductImage> {
  return uploadPublicOrPrivateImage(file, userId, 'products', productSlug, 'product images');
}

/**
 * Validates and uploads a category tile picture.
 * Tries the public "product-images" bucket first so all shoppers can view it.
 * Falls back automatically to the private "app-files" bucket if "product-images" is not created yet.
 */
export async function uploadCategoryImage(
  file: File,
  userId: string,
  categoryId: string
): Promise<UploadedProductImage> {
  return uploadPublicOrPrivateImage(file, userId, 'categories', categoryId, 'category images');
}

/**
 * Resolves a display URL for a product image stored in Supabase Storage.
 */
export async function resolveProductImageUrl(
  imagePath: string,
  imageBucket: ProductImageBucket,
  viewerUserId?: string | null
): Promise<string | null> {
  const cleanPath = imagePath.trim();
  if (!cleanPath || cleanPath.includes('..') || cleanPath.includes('\\')) {
    return null;
  }

  if (imageBucket === PRODUCT_IMAGES_BUCKET) {
    const { data } = supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .getPublicUrl(cleanPath);
    try {
      const parsed = new URL(data.publicUrl);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:'
        ? data.publicUrl
        : null;
    } catch {
      return null;
    }
  }

  if (!viewerUserId || !cleanPath.startsWith(`${viewerUserId}/`)) {
    return null;
  }

  try {
    return await getSignedFileUrl(cleanPath, viewerUserId);
  } catch {
    return null;
  }
}

/**
 * Deletes a product image from whichever Supabase Storage bucket holds it.
 */
export async function deleteProductImage(
  imagePath: string,
  imageBucket: ProductImageBucket,
  userId: string
): Promise<void> {
  const safePath = assertOwnedPath(imagePath, userId);
  const { error } = await supabase.storage.from(imageBucket).remove([safePath]);
  if (error) throw error;
}
