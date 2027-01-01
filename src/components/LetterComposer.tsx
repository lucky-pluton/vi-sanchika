import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Heart,
  Loader2,
  MailCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { ApiError, createLetter } from '../lib/api';
import {
  clearLetterDraft,
  createSubmissionToken,
  loadLetterDraft,
  saveLetterDraft,
} from '../lib/draft';
import type { LetterReceipt, LetterRecipientType } from '../types/memory';

const LETTER_TYPES: Array<{
  type: LetterRecipientType;
  title: string;
  hint: string;
  icon: typeof Heart;
  accent: 'saffron' | 'teal';
}> = [
  { type: 'person', title: 'Someone special', hint: 'One person', icon: Heart, accent: 'saffron' },
  { type: 'team', title: 'A team', hint: 'A group', icon: Users, accent: 'teal' },
  {
    type: 'community',
    title: 'Vicharanashala',
    hint: 'Everyone',
    icon: Sparkles,
    accent: 'saffron',
  },
];

interface LetterComposerProps {
  onBackToLetters: () => void;
  onLetterSent?: () => void;
}

export function LetterComposer({ onBackToLetters, onLetterSent }: LetterComposerProps) {
  const initialDraft = useRef(loadLetterDraft());
  const [step, setStep] = useState<1 | 2>(1);
  const [recipientType, setRecipientType] = useState<LetterRecipientType>(
    initialDraft.current.recipientType
  );
  const [recipientName, setRecipientName] = useState(initialDraft.current.recipientName);
  const [content, setContent] = useState(initialDraft.current.content);
  const [submissionToken, setSubmissionToken] = useState(initialDraft.current.submissionToken);
  const [website, setWebsite] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<LetterReceipt | null>(null);

  const recipientInputRef = useRef<HTMLInputElement>(null);
  const contentInputRef = useRef<HTMLTextAreaElement>(null);
  const headingId = useId();

  useEffect(() => {
    if (receipt) return;
    saveLetterDraft({ recipientType, recipientName, content, submissionToken });
  }, [recipientType, recipientName, content, submissionToken, receipt]);

  const effectiveRecipientName =
    recipientType === 'community' ? 'Vicharanashala' : recipientName.trim();

  const handleNext = () => {
    setError(null);
    if (recipientType !== 'community' && effectiveRecipientName.length < 2) {
      setError('Enter a name first.');
      recipientInputRef.current?.focus();
      return;
    }
    setStep(2);
    window.setTimeout(() => contentInputRef.current?.focus(), 60);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || receipt) return;
    if (content.trim().length < 15) {
      setError('Write a few more words (15+ characters).');
      contentInputRef.current?.focus();
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const result = await createLetter({
        recipientType,
        recipientName: effectiveRecipientName,
        content: content.trim(),
        submissionToken,
        website,
      });
      clearLetterDraft();
      setReceipt(result.receipt);
      onLetterSent?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const reset = () => {
    setRecipientType('person');
    setRecipientName('');
    setContent('');
    setSubmissionToken(createSubmissionToken());
    setError(null);
    setReceipt(null);
    setStep(1);
  };

  if (receipt) {
    return (
      <section className="flex min-h-[calc(100dvh-73px)] items-center justify-center px-5 py-10">
        <div className="page-turn relative w-full max-w-md overflow-hidden rounded-3xl border border-rule bg-paper p-9 text-center shadow-sheet">
          <div className="letter-paper-edge absolute inset-x-0 top-0 h-1" aria-hidden="true" />
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-full bg-teal-soft text-teal-deep">
            <MailCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-serif text-3xl font-normal text-ink">
            Sent for {receipt.recipientName}.
          </h1>
          <p className="mt-2 text-sm text-sepia-light">
            Now live for everyone to read. Always anonymous.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onBackToLetters}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-saffron px-6 py-2.5 text-sm font-medium text-paper hover:bg-saffron-deep"
            >
              <span>Back to <span lang="hi" className="font-deva">अनकहे ख़त</span></span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-rule-strong bg-cream px-5 py-2.5 text-sm font-medium text-ink"
            >
              Write another
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      className="flex min-h-[calc(100dvh-73px)] items-center justify-center px-5 py-10"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-rule bg-paper p-7 shadow-sheet sm:p-10"
      >
        <div className="letter-paper-edge absolute inset-x-0 top-0 h-1" aria-hidden="true" />

        {/* Honeypot */}
        <div className="visually-hidden" aria-hidden="true">
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="mb-6 flex items-center justify-between text-xs text-sepia-light">
          <button
            type="button"
            onClick={step === 2 ? () => { setError(null); setStep(1); } : onBackToLetters}
            className="inline-flex cursor-pointer items-center gap-1 hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <span>{step} / 2</span>
        </div>

        {step === 1 ? (
          <div className="page-turn space-y-6">
            <h1 id={headingId} className="font-serif text-3xl font-normal text-ink sm:text-4xl">
              Who is this letter for?
            </h1>

            <div className="grid gap-3 sm:grid-cols-3">
              {LETTER_TYPES.map((option) => {
                const Icon = option.icon;
                const isSelected = recipientType === option.type;
                const isTeal = option.accent === 'teal';
                return (
                  <label
                    key={option.type}
                    className={`flex cursor-pointer flex-col items-center rounded-2xl border px-4 py-5 text-center transition-all ${
                      isSelected
                        ? isTeal
                          ? 'border-teal bg-teal-soft/55'
                          : 'border-saffron bg-saffron-soft/65'
                        : 'border-rule bg-cream/45 hover:border-rule-strong'
                    }`}
                  >
                    <input
                      type="radio"
                      name="recipientType"
                      value={option.type}
                      checked={isSelected}
                      onChange={() => {
                        setRecipientType(option.type);
                        setError(null);
                      }}
                      className="visually-hidden"
                    />
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full ${
                        isSelected
                          ? isTeal
                            ? 'bg-teal text-paper'
                            : 'bg-saffron text-paper'
                          : 'bg-paper text-sepia'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="mt-3 font-serif text-lg text-ink">{option.title}</span>
                    <span className="mt-0.5 text-xs text-sepia-light">{option.hint}</span>
                  </label>
                );
              })}
            </div>

            {recipientType !== 'community' && (
              <div>
                <label htmlFor="letter-recipient" className="visually-hidden">
                  Recipient name
                </label>
                <input
                  ref={recipientInputRef}
                  id="letter-recipient"
                  type="text"
                  maxLength={80}
                  value={recipientName}
                  onChange={(e) => {
                    setRecipientName(e.target.value);
                    if (error) setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      handleNext();
                    }
                  }}
                  placeholder={
                    recipientType === 'team' ? 'Team name...' : 'Write their name...'
                  }
                  className="min-h-13 w-full border-0 border-b-2 border-rule-strong bg-transparent px-1 py-2.5 font-serif text-2xl text-ink placeholder:text-sepia-light/60 focus:border-teal focus:outline-none"
                />
              </div>
            )}

            {error && (
              <p role="alert" className="flex items-center gap-1.5 text-sm text-danger">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-teal px-7 py-2.5 text-[15px] font-medium text-paper hover:bg-teal-deep"
              >
                <span>Write</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="page-turn space-y-5">
            <h1 id={headingId} className="font-serif text-3xl font-normal text-ink sm:text-4xl">
              Dear {effectiveRecipientName},
            </h1>

            <textarea
              ref={contentInputRef}
              id="letter-content"
              rows={7}
              maxLength={3000}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (error && e.target.value.trim().length >= 15) setError(null);
              }}
              placeholder="There's something I've wanted to tell you..."
              className="journal-ruled min-h-[210px] w-full resize-y rounded-2xl border border-rule bg-cream/45 px-5 py-3.5 font-serif text-[18px] text-ink placeholder:text-sepia-light/60 focus:border-teal focus:bg-paper focus:outline-none"
            />

            {error && (
              <p role="alert" className="flex items-center gap-1.5 text-sm text-danger">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <span className="text-xs text-sepia-light">
                Anonymous &middot; {content.length}/3000
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-saffron px-7 py-2.5 text-[15px] font-medium text-paper hover:bg-saffron-deep disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <span>Send letter</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
