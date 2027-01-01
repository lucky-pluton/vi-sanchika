import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, LogOut, Trash2, X } from 'lucide-react';
import {
  ApiError,
  deleteAdminEntry,
  fetchAdminEntries,
  toggleEntryVisibility,
} from '../lib/api';
import { formatEntryDate } from '../lib/date';
import type { AdminMemoryEntry } from '../types/memory';
import { closeDialogGracefully, isPointerOutsideDialog } from './dialogUtils';

interface CuratorDialogProps {
  open: boolean;
  onClose: () => void;
  onEntriesChanged: () => void;
}

export function CuratorDialog({ open, onClose, onEntriesChanged }: CuratorDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [token, setToken] = useState('');
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [entries, setEntries] = useState<AdminMemoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      void closeDialogGracefully(dialog);
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      void closeDialogGracefully(dialog);
    };
    const handleClose = () => {
      dialog.returnValue = '';
      setConfirmDeleteId(null);
      onClose();
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);

    let pressedOutside = false;
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isPointerOutsideDialog(e, dialog);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isPointerOutsideDialog(e, dialog)) {
        void closeDialogGracefully(dialog);
      }
      pressedOutside = false;
    };
    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
    }

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      }
    };
  }, [onClose]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) {
      setError('Enter your curator token to continue.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const list = await fetchAdminEntries(token.trim());
      setActiveToken(token.trim());
      setEntries(list);
      setToken('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to verify curator access.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = () => {
    setActiveToken(null);
    setEntries([]);
    setConfirmDeleteId(null);
    setError(null);
  };

  const handleToggleVisibility = async (entry: AdminMemoryEntry) => {
    if (!activeToken) return;
    setBusyId(entry.id);
    setError(null);
    try {
      const updated = await toggleEntryVisibility(activeToken, entry.id, !entry.isHidden);
      setEntries((prev) => prev.map((e) => (e.id === entry.id ? updated : e)));
      onEntriesChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update entry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!activeToken) return;
    setBusyId(id);
    setError(null);
    try {
      await deleteAdminEntry(activeToken, id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
      setConfirmDeleteId(null);
      onEntriesChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete entry.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="curator-title"
      className="journal-dialog"
    >
      <div className="flex max-h-[calc(100dvh-32px)] flex-col overflow-hidden rounded-3xl border border-rule bg-paper shadow-sheet">
        <div className="flex items-start justify-between gap-4 border-b border-rule/80 bg-cream/70 px-6 py-5 sm:px-8">
          <div>
            <p className="text-[11px] font-medium tracking-[0.18em] text-teal uppercase">
              Moderation
            </p>
            <h1 id="curator-title" className="mt-1 font-serif text-2xl font-normal text-ink">
              VI-Sanchika Curator Desk
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {activeToken && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-rule bg-paper px-3 text-xs font-medium text-sepia hover:text-ink"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lock</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void closeDialogGracefully(dialogRef.current)}
              aria-label="Close curator desk"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-rule bg-paper text-sepia hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-6 sm:px-8">
          {error && (
            <p
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          {!activeToken ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <p className="text-sm leading-relaxed text-sepia">
                Only project administrators with the server&rsquo;s{' '}
                <code className="rounded bg-parchment px-1.5 py-0.5 text-xs">ADMIN_TOKEN</code>{' '}
                can hide or remove entries. Visitors never need to sign in.
              </p>
              <div>
                <label
                  htmlFor="curator-token"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Curator token
                </label>
                <input
                  id="curator-token"
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter ADMIN_TOKEN..."
                  className="min-h-11 w-full rounded-xl border border-rule-strong bg-cream/60 px-4 py-2 text-sm text-ink focus:border-teal focus:bg-paper focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-teal px-6 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-teal-deep disabled:opacity-60"
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Open Curator Desk</span>
              </button>
            </form>
          ) : entries.length === 0 ? (
            <p className="py-10 text-center text-sm text-sepia">
              No memory entries have been submitted yet.
            </p>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-sepia-light">
                {entries.length} total {entries.length === 1 ? 'entry' : 'entries'}
              </p>
              {entries.map((entry) => {
                const isBusy = busyId === entry.id;
                const confirming = confirmDeleteId === entry.id;

                return (
                  <div
                    key={entry.id}
                    className={`rounded-2xl border p-4 sm:p-5 ${
                      entry.isHidden
                        ? 'border-rule bg-parchment/60 opacity-80'
                        : 'border-rule bg-cream/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-serif text-lg text-ink">{entry.name}</h2>
                          {entry.isHidden && (
                            <span className="rounded-full bg-rule px-2 py-0.5 text-[11px] font-medium text-sepia">
                              Hidden
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-sepia-light">
                          {formatEntryDate(entry.createdAt)} &middot; {entry.photos.length}{' '}
                          {entry.photos.length === 1 ? 'photo' : 'photos'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleVisibility(entry)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rule-strong bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-teal hover:text-teal-deep disabled:opacity-50"
                        >
                          {entry.isHidden ? (
                            <>
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Show</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Hide</span>
                            </>
                          )}
                        </button>

                        {confirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(entry.id)}
                              className="cursor-pointer rounded-full bg-danger px-3 py-1.5 text-xs font-medium text-paper hover:opacity-90 disabled:opacity-50"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer rounded-full border border-rule bg-paper px-3 py-1.5 text-xs font-medium text-sepia hover:text-ink"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(entry.id)}
                            aria-label={`Delete entry by ${entry.name}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-rule bg-paper text-sepia transition-colors hover:border-danger/40 hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-2 font-serif text-sm text-sepia">
                      {entry.memory2026}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
