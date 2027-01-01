import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatEntryDate } from '../lib/date';
import type { MemoryEntry } from '../types/memory';
import { closeDialogGracefully, isPointerOutsideDialog } from './dialogUtils';

interface MemoryDetailDialogProps {
  entry: MemoryEntry | null;
  onClose: () => void;
}

export function MemoryDetailDialog({ entry, onClose }: MemoryDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  useEffect(() => {
    setActivePhotoIdx(0);
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (entry && !dialog.open) {
      dialog.showModal();
    } else if (!entry && dialog.open) {
      void closeDialogGracefully(dialog);
    }
  }, [entry]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      void closeDialogGracefully(dialog);
    };

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);

    // Fallback light-dismiss for browsers without native closedby support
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

  const photos = entry?.photos || [];
  const activePhoto = photos[activePhotoIdx];

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="detail-dialog-title"
      className="journal-dialog"
    >
      {entry && (
        <div className="relative flex max-h-[calc(100dvh-32px)] flex-col overflow-hidden rounded-3xl border border-rule bg-paper shadow-sheet">
          {/* Top sticky header */}
          <div className="flex items-start justify-between gap-4 border-b border-rule/80 bg-cream/70 px-6 py-5 sm:px-8">
            <div>
              <p className="text-[11px] font-medium tracking-[0.18em] text-teal uppercase">
                VI-Sanchika &middot; Memory Page
              </p>
              <h1
                id="detail-dialog-title"
                className="mt-1 font-serif text-2xl font-normal text-ink sm:text-3xl"
              >
                {entry.name}
              </h1>
              <p className="mt-0.5 text-xs text-sepia-light">
                Preserved on {formatEntryDate(entry.createdAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void closeDialogGracefully(dialogRef.current)}
              aria-label="Close memory page"
              autoFocus
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-rule bg-paper text-sepia transition-colors hover:border-ink/40 hover:text-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable journal body */}
          <div className="overflow-y-auto px-6 py-7 sm:px-8 sm:py-8">
            {photos.length > 0 && activePhoto && (
              <div className="mb-8">
                <div className="relative overflow-hidden rounded-2xl border border-rule bg-parchment p-2">
                  <img
                    src={activePhoto.url}
                    alt={`Photograph ${activePhotoIdx + 1} of ${photos.length} shared by ${entry.name}`}
                    className="max-h-[420px] w-full rounded-xl object-contain bg-cream"
                  />

                  {photos.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActivePhotoIdx((i) => (i - 1 + photos.length) % photos.length)
                        }
                        aria-label="Previous photograph"
                        className="absolute top-1/2 left-4 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-paper/90 text-ink shadow-sm transition-colors hover:bg-paper"
                      >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActivePhotoIdx((i) => (i + 1) % photos.length)}
                        aria-label="Next photograph"
                        className="absolute top-1/2 right-4 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-paper/90 text-ink shadow-sm transition-colors hover:bg-paper"
                      >
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>

                {photos.length > 1 && (
                  <div className="mt-3 flex items-center justify-center gap-2">
                    {photos.map((photo, idx) => (
                      <button
                        key={photo.key}
                        type="button"
                        onClick={() => setActivePhotoIdx(idx)}
                        aria-label={`View photograph ${idx + 1}`}
                        aria-pressed={idx === activePhotoIdx}
                        className={`h-14 w-16 cursor-pointer overflow-hidden rounded-lg border-2 p-0.5 transition-all ${
                          idx === activePhotoIdx
                            ? 'border-saffron'
                            : 'border-transparent opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={photo.url}
                          alt=""
                          className="h-full w-full rounded object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-7">
              <section>
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-saffron" aria-hidden="true" />
                  <h2 className="text-[11px] font-semibold tracking-[0.18em] text-saffron-deep uppercase">
                    Best memory of 2026
                  </h2>
                </div>
                <p className="font-serif text-[18px] leading-[1.82] whitespace-pre-wrap text-ink sm:text-[19px]">
                  {entry.memory2026}
                </p>
              </section>

              <div className="border-t border-dashed border-rule" aria-hidden="true" />

              <section className="rounded-2xl border border-teal/15 bg-teal-soft/45 p-5 sm:p-6">
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-teal" aria-hidden="true" />
                  <h2 className="text-[11px] font-semibold tracking-[0.18em] text-teal-deep uppercase">
                    Resolution for 2027
                  </h2>
                </div>
                <p className="font-serif text-[18px] leading-[1.82] whitespace-pre-wrap text-ink sm:text-[19px]">
                  {entry.resolution2027}
                </p>
              </section>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
