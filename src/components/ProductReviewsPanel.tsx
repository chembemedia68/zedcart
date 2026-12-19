import { useMemo, useState, type FormEvent } from 'react';
import { Loader2, MessageSquarePlus, Star, Trash2 } from 'lucide-react';
import {
  deleteProductReview,
  submitProductReview,
} from '../lib/productReviews';
import type { Product, ProductReview } from '../types/marketplace';

interface ProductReviewsPanelProps {
  product: Product;
  reviews: ProductReview[];
  defaultAuthorName?: string;
  currentUserId?: string | null;
  isAdmin?: boolean;
  initialFormOpen?: boolean;
  onReviewAdded: (review: ProductReview, savedToDatabase: boolean) => void;
  onReviewDeleted: (reviewId: string) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very good',
  5: 'Excellent',
};

function StarRow({
  rating,
  size = 'sm',
}: {
  rating: number;
  size?: 'xs' | 'sm';
}) {
  const cls = size === 'xs' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const rounded = Math.round(rating);
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${cls} ${
            star <= rounded
              ? 'fill-tertiary text-tertiary'
              : 'text-outline-variant'
          }`}
        />
      ))}
    </span>
  );
}

export function ProductReviewsPanel({
  product,
  reviews,
  defaultAuthorName = '',
  currentUserId,
  isAdmin = false,
  initialFormOpen = false,
  onReviewAdded,
  onReviewDeleted,
}: ProductReviewsPanelProps) {
  const [formOpen, setFormOpen] = useState(initialFormOpen);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const displayStarValue = hoverRating || rating;

  const breakdown = useMemo(() => {
    if (reviews.length === 0) return null;
    return [5, 4, 3, 2, 1].map((stars) => {
      const count = reviews.filter((r) => Math.round(r.rating) === stars).length;
      const pct = Math.round((count / reviews.length) * 100);
      return { stars, count, pct };
    });
  }, [reviews]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await submitProductReview({
        productId: product.id,
        userId: currentUserId ?? null,
        authorName,
        rating,
        title,
        comment,
      });
      onReviewAdded(result.review, result.savedToDatabase);
      setTitle('');
      setComment('');
      setRating(5);
      setFormOpen(false);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not submit your review. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    setDeletingId(reviewId);
    setError('');
    try {
      await deleteProductReview(reviewId);
      onReviewDeleted(reviewId);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete review.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const canDeleteReview = (review: ProductReview) => {
    if (isAdmin) return true;
    if (review.id.startsWith('local-')) return true;
    return Boolean(currentUserId && review.userId && review.userId === currentUserId);
  };

  return (
    <section
      id="product-reviews-section"
      className="border-t border-outline-variant/45 p-6 sm:p-8 space-y-6 bg-surface/40"
    >
      {/* Header & Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="text-center pr-4 border-r border-outline-variant/50 tabular-nums">
            <p className="font-display text-3xl font-bold text-on-background leading-none">
              {product.rating.toFixed(1)}
            </p>
            <div className="mt-1.5">
              <StarRow rating={product.rating} size="xs" />
            </div>
          </div>
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-on-background">
              Customer Reviews
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant tabular-nums">
              {product.reviewCount}{' '}
              {product.reviewCount === 1 ? 'review' : 'reviews'}
              {reviews.length > 0 && ` · ${reviews.length} customer ${reviews.length === 1 ? 'submission' : 'submissions'}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setError('');
            setFormOpen((open) => !open);
          }}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0 ${
            formOpen
              ? 'border border-outline-variant/80 text-on-surface hover:bg-surface-low bg-surface-lowest'
              : 'bg-primary text-white hover:bg-primary-container'
          }`}
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>{formOpen ? 'Cancel' : 'Write a Review'}</span>
        </button>
      </div>

      {/* Breakdown from real submitted reviews */}
      {breakdown && (
        <div className="grid gap-1.5 max-w-sm bg-surface-lowest border border-outline-variant/45 rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-outline mb-1">
            Rating breakdown ({reviews.length} submitted)
          </p>
          {breakdown.map((row) => (
            <div
              key={row.stars}
              className="flex items-center gap-2.5 text-xs tabular-nums text-on-surface-variant"
            >
              <span className="w-6 shrink-0 font-semibold">{row.stars}★</span>
              <progress
                value={row.pct}
                max={100}
                aria-label={`${row.stars} star reviews: ${row.pct}%`}
                className="flex-1 h-2 rounded-full overflow-hidden appearance-none bg-surface-container [&::-webkit-progress-bar]:bg-surface-container [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-value]:bg-tertiary [&::-webkit-progress-value]:rounded-full [&::-moz-progress-bar]:bg-tertiary [&::-moz-progress-bar]:rounded-full"
              />
              <span className="w-6 text-right text-outline">{row.count}</span>
            </div>
          ))}
        </div>
      )}

      {/* Write a Review Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-surface-lowest border border-primary/25 rounded-2xl p-5 space-y-4"
        >
          <div>
            <p className="text-xs font-semibold text-on-surface-variant mb-2">
              Your Rating
            </p>
            <div className="flex items-center gap-3">
              <div
                className="inline-flex items-center gap-1"
                role="radiogroup"
                aria-label="Star rating"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= displayStarValue;
                  return (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      aria-label={`Rate ${star} out of 5 stars`}
                      onMouseEnter={() => setHoverRating(star)}
                      onClick={() => setRating(star)}
                      className="p-0.5 rounded-md focus-visible:outline-2 focus-visible:outline-primary cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          active
                            ? 'fill-tertiary text-tertiary'
                            : 'text-outline-variant'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-semibold text-tertiary">
                {displayStarValue}/5 · {RATING_LABELS[displayStarValue]}
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="review-author"
                className="block text-xs font-semibold text-on-surface-variant mb-1"
              >
                Your Name
              </label>
              <input
                id="review-author"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Chanda Mwale"
                className="w-full px-3.5 py-2 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label
                htmlFor="review-title"
                className="block text-xs font-semibold text-on-surface-variant mb-1"
              >
                Headline (optional)
              </label>
              <input
                id="review-title"
                type="text"
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fast delivery & great quality"
                className="w-full px-3.5 py-2 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="review-comment"
                className="text-xs font-semibold text-on-surface-variant"
              >
                Your Review
              </label>
              <span className="text-[11px] text-outline tabular-nums">
                {comment.length}/1000
              </span>
            </div>
            <textarea
              id="review-comment"
              rows={3}
              required
              minLength={5}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share what you liked or what other shoppers should know..."
              className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary resize-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-momo-airtel bg-red-50 border border-red-200 rounded-xl px-3.5 py-2"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-tertiary text-white text-xs sm:text-sm font-semibold hover:bg-tertiary-container transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Submitting...' : 'Submit Review'}</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setFormOpen(false);
                setError('');
              }}
              className="px-4 py-2.5 rounded-xl border border-outline-variant/80 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-low cursor-pointer disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Non-form error feedback */}
      {!formOpen && error && (
        <p
          role="alert"
          className="text-xs font-medium text-momo-airtel bg-red-50 border border-red-200 rounded-xl px-3.5 py-2"
        >
          {error}
        </p>
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="bg-surface-lowest border border-outline-variant/45 rounded-2xl p-6 text-center">
          <p className="text-sm font-semibold text-on-background mb-1">
            No customer reviews submitted yet
          </p>
          <p className="text-xs text-on-surface-variant">
            Be the first to rate {product.name} and help other Zambian shoppers.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => {
            const initial = review.authorName.trim().charAt(0).toUpperCase() || 'Z';
            const isDeleting = deletingId === review.id;
            return (
              <article
                key={review.id}
                className="bg-surface-lowest border border-outline-variant/45 rounded-2xl p-4 sm:p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-9 h-9 rounded-full bg-primary/10 text-primary font-display font-bold text-sm flex items-center justify-center shrink-0"
                    >
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-on-background truncate">
                        {review.authorName}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-outline">
                        <StarRow rating={review.rating} size="xs" />
                        <span aria-hidden="true">·</span>
                        <span>{review.createdAt}</span>
                      </div>
                    </div>
                  </div>

                  {canDeleteReview(review) && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {confirmDeleteId === review.id ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDelete(review.id)}
                            className="px-2.5 py-1 rounded-lg bg-momo-airtel text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                          >
                            {isDeleting ? 'Removing...' : 'Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-lg border border-outline-variant/80 text-[11px] font-semibold cursor-pointer"
                          >
                            No
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(review.id)}
                          aria-label={`Delete review by ${review.authorName}`}
                          className="w-8 h-8 rounded-lg border border-outline-variant/60 text-outline hover:text-momo-airtel hover:bg-red-50 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {review.title && (
                  <p className="text-sm font-semibold text-on-background">
                    {review.title}
                  </p>
                )}
                <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed whitespace-pre-line">
                  {review.comment}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
