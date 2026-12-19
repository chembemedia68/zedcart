import { useMemo, useState } from 'react';
import {
  Check,
  Loader2,
  MessageCircle,
  Search,
  Store,
  Trash2,
} from 'lucide-react';
import { safeWhatsappHref } from '../lib/storefrontSettings';
import {
  MERCHANT_STATUS_LABELS,
  adminDeleteMerchantRequest,
  adminUpdateMerchantRequest,
  type MerchantRequest,
  type MerchantRequestStatus,
} from '../lib/supabaseAdmin';

interface AdminMerchantRequestsProps {
  requests: MerchantRequest[];
  onRequestsChanged: (next: MerchantRequest[]) => void;
  onError: (msg: string) => void;
  onNotice: (msg: string) => void;
}

const STATUS_OPTIONS: MerchantRequestStatus[] = [
  'pending',
  'reviewing',
  'approved',
  'declined',
];

function statusColorClass(status: MerchantRequestStatus): string {
  if (status === 'approved') return 'text-secondary';
  if (status === 'declined') return 'text-momo-airtel';
  if (status === 'reviewing') return 'text-primary';
  return 'text-tertiary';
}

export function AdminMerchantRequests({
  requests,
  onRequestsChanged,
  onError,
  onNotice,
}: AdminMerchantRequestsProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MerchantRequestStatus>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((req) => {
      const statusOk = statusFilter === 'all' || req.status === statusFilter;
      const qOk =
        !q ||
        req.businessName.toLowerCase().includes(q) ||
        req.category.toLowerCase().includes(q) ||
        req.phone.toLowerCase().includes(q);
      return statusOk && qOk;
    });
  }, [requests, search, statusFilter]);

  const handleStatusChange = async (
    req: MerchantRequest,
    nextStatus: MerchantRequestStatus
  ) => {
    setBusyId(req.id);
    onError('');
    try {
      await adminUpdateMerchantRequest(req.id, { status: nextStatus });
      onRequestsChanged(
        requests.map((item) =>
          item.id === req.id ? { ...item, status: nextStatus } : item
        )
      );
      onNotice(
        `${req.businessName} marked "${MERCHANT_STATUS_LABELS[nextStatus]}".`
      );
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Unable to update merchant request status.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNotes = async (req: MerchantRequest) => {
    const nextNotes = (noteDrafts[req.id] ?? req.adminNotes).trim().slice(0, 500);
    setBusyId(req.id);
    onError('');
    try {
      await adminUpdateMerchantRequest(req.id, { adminNotes: nextNotes });
      onRequestsChanged(
        requests.map((item) =>
          item.id === req.id ? { ...item, adminNotes: nextNotes } : item
        )
      );
      setNoteDrafts((curr) => {
        const copy = { ...curr };
        delete copy[req.id];
        return copy;
      });
      onNotice(`Saved notes for ${req.businessName}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save notes.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (req: MerchantRequest) => {
    setBusyId(req.id);
    onError('');
    try {
      await adminDeleteMerchantRequest(req.id);
      onRequestsChanged(requests.filter((item) => item.id !== req.id));
      setConfirmDeleteId(null);
      onNotice(`Removed request from ${req.businessName}.`);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to delete merchant request.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search business, category, or phone..."
            className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-surface-lowest border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-primary text-white border-primary'
                : 'border-outline-variant/70 text-on-surface-variant hover:border-primary'
            }`}
          >
            All ({requests.length})
          </button>
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-primary text-white border-primary'
                  : 'border-outline-variant/70 text-on-surface-variant hover:border-primary'
              }`}
            >
              {MERCHANT_STATUS_LABELS[status]}
            </button>
          ))}
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-10 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-surface-low text-outline flex items-center justify-center mx-auto">
            <Store className="w-6 h-6" />
          </div>
          <p className="font-display text-lg font-semibold text-on-background">
            No merchant onboarding requests yet
          </p>
          <p className="text-sm text-on-surface-variant">
            Applications submitted through &ldquo;Sell on ZedCart&rdquo; will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => {
            const isBusy = busyId === req.id;
            const draftNote = noteDrafts[req.id];
            const notesValue = draftNote ?? req.adminNotes;
            const notesDirty =
              draftNote !== undefined && draftNote.trim() !== req.adminNotes;

            return (
              <article
                key={req.id}
                className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                      <span className="font-display font-bold text-on-background">
                        {req.businessName}
                      </span>
                      <span className="text-outline" aria-hidden="true">·</span>
                      <span className={`font-semibold ${statusColorClass(req.status)}`}>
                        {MERCHANT_STATUS_LABELS[req.status]}
                      </span>
                      <span className="text-outline" aria-hidden="true">·</span>
                      <span className="text-xs text-outline">{req.createdAt}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-on-surface-variant">
                      Category: <strong>{req.category}</strong> · WhatsApp:{' '}
                      <span className="tabular-nums font-medium">{req.phone}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={safeWhatsappHref(req.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-whatsapp text-white text-xs font-semibold hover:opacity-90 whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>

                    <select
                      aria-label={`Update status for ${req.businessName}`}
                      value={req.status}
                      disabled={isBusy}
                      onChange={(e) =>
                        handleStatusChange(req, e.target.value as MerchantRequestStatus)
                      }
                      className="px-3 py-2 text-xs font-semibold bg-surface-low border border-outline-variant/80 rounded-xl focus:outline-none focus:border-primary disabled:opacity-60 cursor-pointer"
                    >
                      {STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {MERCHANT_STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>

                    {confirmDeleteId === req.id ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(req)}
                          className="px-3 py-2 rounded-xl bg-momo-airtel text-white text-xs font-semibold cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-2 rounded-xl border border-outline-variant/80 text-xs font-semibold cursor-pointer"
                        >
                          No
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(req.id)}
                        aria-label={`Delete request from ${req.businessName}`}
                        className="w-9 h-9 rounded-xl border border-outline-variant/80 text-outline hover:text-momo-airtel hover:bg-red-50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Internal Admin Notes */}
                <div className="pt-3 border-t border-outline-variant/40 flex flex-col sm:flex-row sm:items-center gap-2">
                  <input
                    type="text"
                    value={notesValue}
                    maxLength={500}
                    placeholder="Add follow-up note (internal admin only)..."
                    aria-label={`Admin notes for ${req.businessName}`}
                    onChange={(e) =>
                      setNoteDrafts((curr) => ({ ...curr, [req.id]: e.target.value }))
                    }
                    className="flex-1 px-3.5 py-2 text-xs bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                  />
                  {notesDirty && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSaveNotes(req)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-container disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>Save Note</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
