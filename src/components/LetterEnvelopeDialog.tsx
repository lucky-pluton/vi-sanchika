import { useEffect, useRef } from 'react';
import { Heart, MailOpen, Sparkles, Users, X } from 'lucide-react';
import { formatEntryDate } from '../lib/date';
import type { LetterRecipientType, UnsaidLetter } from '../types/memory';
import { closeDialogGracefully, isPointerOutsideDialog } from './dialogUtils';

const SPARKLES = [
  { bx: '-70px', by: '-52px', br: '120deg', color: '#C96A1B', size: 7, delay: '40ms' },
  { bx: '74px', by: '-48px', br: '-140deg', color: '#2E797C', size: 6, delay: '60ms' },
  { bx: '-42px', by: '-78px', br: '90deg', color: '#D4AE6A', size: 6, delay: '90ms' },
  { bx: '48px', by: '-72px', br: '-110deg', color: '#DF822C', size: 7, delay: '50ms' },
  { bx: '-92px', by: '-16px', br: '160deg', color: '#499A9D', size: 5, delay: '80ms' },
  { bx: '90px', by: '-12px', br: '-150deg', color: '#D4AE6A', size: 5, delay: '70ms' },
  { bx: '-22px', by: '-62px', br: '70deg', color: '#2E797C', size: 5, delay: '120ms' },
  { bx: '24px', by: '-64px', br: '-80deg', color: '#C96A1B', size: 5, delay: '100ms' },
];

function getTypeLabel(type: LetterRecipientType) {
  if (type === 'team') return { label: 'To a team', Icon: Users };
  if (type === 'community') return { label: 'To Vicharanashala', Icon: Sparkles };
  return { label: 'Personal letter', Icon: Heart };
}

interface LetterEnvelopeDialogProps {
  letter: UnsaidLetter | null;
  isFirstOpen: boolean;
  onClose: () => void;
}

export function LetterEnvelopeDialog({
  letter,
  isFirstOpen,
  onClose,
}: LetterEnvelopeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (letter && !dialog.open) {
      dialog.showModal();
    } else if (!letter && dialog.open) {
      void closeDialogGracefully(dialog);
    }
  }, [letter]);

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

  const meta = letter ? getTypeLabel(letter.recipientType) : null;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="letter-dialog-title"
      className="journal-dialog"
    >
      {letter && meta && (
        <div
          key={letter.id}
          className="relative max-h-[calc(100dvh-32px)] overflow-y-auto rounded-3xl border border-rule bg-parchment/95 p-4 shadow-sheet sm:p-7"
        >
          {/* Envelope top flap accent */}
          <div
            aria-hidden="true"
            className="flap-open-reveal pointer-events-none mx-auto -mt-4 mb-2 h-10 w-3/4 rounded-b-full bg-gradient-to-b from-saffron-soft to-transparent opacity-60 sm:-mt-7"
          />

          {/* First-time open celebration sparkle burst (subtle & respectful of reduced motion) */}
          {isFirstOpen && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-14 left-1/2 z-20 -translate-x-1/2"
            >
              {SPARKLES.map((s, idx) => (
                <span
                  key={idx}
                  className="sparkle-burst-dot absolute rounded-full"
                  style={
                    {
                      width: `${s.size}px`,
                      height: `${s.size}px`,
                      backgroundColor: s.color,
                      animationDelay: s.delay,
                      '--bx': s.bx,
                      '--by': s.by,
                      '--br': s.br,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          {/* Sliding letter paper sheet */}
          <article className="letter-slide-out relative overflow-hidden rounded-2xl border border-rule bg-paper shadow-sheet">
            <div className="letter-paper-edge absolute inset-x-0 top-0 h-1" aria-hidden="true" />

            <div className="flex items-start justify-between gap-4 border-b border-rule/80 px-6 pt-6 pb-4 sm:px-9">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-soft px-2.5 py-0.5 text-[11px] font-medium text-teal-deep">
                    <meta.Icon className="h-3 w-3" aria-hidden="true" />
                    <span>{meta.label}</span>
                  </span>
                  {isFirstOpen && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-saffron-soft px-2.5 py-0.5 text-[11px] font-medium text-saffron-deep">
                      <MailOpen className="h-3 w-3" aria-hidden="true" />
                      <span>Opened for the first time</span>
                    </span>
                  )}
                </div>

                <h1
                  id="letter-dialog-title"
                  className="mt-2.5 font-serif text-2xl font-normal text-ink sm:text-3xl"
                >
                  Dear {letter.recipientName},
                </h1>
              </div>

              <button
                type="button"
                onClick={() => void closeDialogGracefully(dialogRef.current)}
                aria-label="Close letter"
                autoFocus
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-rule bg-cream text-sepia transition-colors hover:border-ink/40 hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="px-6 py-7 sm:px-9 sm:py-8">
              <p className="font-serif text-[18px] leading-[1.9] whitespace-pre-wrap text-ink sm:text-[19px]">
                {letter.content}
              </p>

              <footer className="mt-8 flex flex-wrap items-end justify-between gap-3 border-t border-dashed border-rule pt-5">
                <div>
                  <p className="font-note text-2xl leading-none text-saffron">
                    From someone who thought of you
                  </p>
                  <p className="mt-1.5 text-xs text-sepia-light">
                    Anonymous author &middot; अनकहे ख़त
                  </p>
                </div>
                <time dateTime={letter.createdAt} className="text-xs text-sepia-light">
                  {formatEntryDate(letter.createdAt)}
                </time>
              </footer>
            </div>
          </article>
        </div>
      )}
    </dialog>
  );
}
