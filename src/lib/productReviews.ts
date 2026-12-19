import { supabase } from '../supabaseClient.js';
import type { Product, ProductReview } from '../types/marketplace';

const LOCAL_REVIEWS_KEY = 'zedcart_product_reviews_v1';

export interface SubmitReviewInput {
  productId: string;
  userId?: string | null;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
}

export interface SubmitReviewResult {
  review: ProductReview;
  savedToDatabase: boolean;
}

function formatReviewDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleDateString('en-ZM', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    (typeof err.message === 'string' &&
      err.message.toLowerCase().includes('product_reviews'))
  );
}

function readLocalReviews(): ProductReview[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProductReview[]) : [];
  } catch {
    return [];
  }
}

function writeLocalReviews(reviews: ProductReview[]): void {
  try {
    window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(reviews));
  } catch {
    // Ignore storage quota issues
  }
}

export function groupReviewsByProduct(
  reviews: ProductReview[]
): Record<string, ProductReview[]> {
  const map: Record<string, ProductReview[]> = {};
  for (const review of reviews) {
    if (!map[review.productId]) {
      map[review.productId] = [];
    }
    map[review.productId].push(review);
  }
  return map;
}

/**
 * Computes a product's combined star rating and total review count from
 * its baseline catalog values plus any submitted customer reviews.
 */
export function computeProductRating(
  product: Pick<Product, 'rating' | 'reviewCount'>,
  reviews: ProductReview[] = []
): { rating: number; reviewCount: number } {
  if (reviews.length === 0) {
    return {
      rating: product.rating,
      reviewCount: product.reviewCount,
    };
  }
  const baseCount = Math.max(0, product.reviewCount);
  const baseSum = product.rating * baseCount;
  const extraSum = reviews.reduce((sum, r) => sum + Math.min(5, Math.max(1, r.rating)), 0);
  const totalCount = baseCount + reviews.length;
  return {
    rating: Number(((baseSum + extraSum) / totalCount).toFixed(1)),
    reviewCount: totalCount,
  };
}

/**
 * Loads all customer product reviews from Supabase, falling back to localStorage
 * only if the product_reviews table has not been created yet.
 */
export async function loadAllProductReviews(): Promise<ProductReview[]> {
  const { data, error } = await supabase
    .from('product_reviews')
    .select('id, product_id, user_id, author_name, rating, title, comment, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingTableError(error)) {
      return readLocalReviews();
    }
    throw error;
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    productId: row.product_id,
    userId: row.user_id ?? null,
    authorName: row.author_name,
    rating: Math.min(5, Math.max(1, Number(row.rating))),
    title: typeof row.title === 'string' && row.title.trim() ? row.title.trim() : undefined,
    comment: row.comment,
    createdAt: formatReviewDate(row.created_at),
    createdAtIso: row.created_at,
  }));
}

/**
 * Validates and submits a new customer review for a product.
 * Saves to Supabase when public.product_reviews exists, or falls back to localStorage
 * if the SQL migration hasn't been executed yet.
 */
export async function submitProductReview(
  input: SubmitReviewInput
): Promise<SubmitReviewResult> {
  const productId = input.productId.trim();
  const authorName = input.authorName.trim();
  const title = (input.title ?? '').trim().slice(0, 100);
  const comment = input.comment.trim();
  const rating = Math.round(Number(input.rating));

  if (!productId || productId.length > 120) {
    throw new Error('Invalid product reference.');
  }
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new Error('Please choose a star rating between 1 and 5.');
  }
  if (authorName.length < 2 || authorName.length > 80) {
    throw new Error('Please enter your name (2–80 characters).');
  }
  if (comment.length < 5 || comment.length > 1000) {
    throw new Error('Please write a review between 5 and 1,000 characters.');
  }

  const { data, error } = await supabase
    .from('product_reviews')
    .insert({
      product_id: productId,
      user_id: input.userId ?? null,
      author_name: authorName,
      rating,
      title,
      comment,
    })
    .select('id, product_id, user_id, author_name, rating, title, comment, created_at')
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      const nowIso = new Date().toISOString();
      const localReview: ProductReview = {
        id: `local-${crypto.randomUUID()}`,
        productId,
        userId: input.userId ?? null,
        authorName,
        rating,
        title: title || undefined,
        comment,
        createdAt: formatReviewDate(nowIso),
        createdAtIso: nowIso,
      };
      const existing = readLocalReviews();
      writeLocalReviews([localReview, ...existing]);
      return { review: localReview, savedToDatabase: false };
    }
    throw error;
  }

  return {
    review: {
      id: data.id,
      productId: data.product_id,
      userId: data.user_id ?? null,
      authorName: data.author_name,
      rating: Math.min(5, Math.max(1, Number(data.rating))),
      title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : undefined,
      comment: data.comment,
      createdAt: formatReviewDate(data.created_at),
      createdAtIso: data.created_at,
    },
    savedToDatabase: true,
  };
}

/**
 * Deletes a review (local fallback reviews immediately, Supabase reviews via RLS owner/admin policies).
 */
export async function deleteProductReview(reviewId: string): Promise<void> {
  if (reviewId.startsWith('local-')) {
    const existing = readLocalReviews();
    writeLocalReviews(existing.filter((r) => r.id !== reviewId));
    return;
  }

  const { error } = await supabase
    .from('product_reviews')
    .delete()
    .eq('id', reviewId);

  if (error) throw error;
}
