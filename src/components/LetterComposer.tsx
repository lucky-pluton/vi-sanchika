import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Feather,
  Heart,
  Loader2,
  MailCheck,
  ShieldCheck,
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
  subtitle: string;
  description: string;
  icon: typeof Heart;
  accent: 'saffron' | 'teal';
}> = [
  {
    type: 'person',
    title: 'To Someone Special',
    subtitle: 'For a particular individual',
    description: 'Enter the person’s name and write a personal note meant just for them.',
    icon: Heart,
    accent: 'saffron',
  },
  {
    type: 'team',
    title: 'To a Team',
    subtitle: 'Group, department or colleagues',
    description: 'Share appreciation, encouragement or a memory with a whole team.',
    icon: Users,
    accent: 'teal',
  },
  {
    type: 'community',
    title: 'To Vicharanashala',
    subtitle: 'For the entire community',
    description: 'No individual recipient needed. Write something for everyone to carry into 2027.',
    icon: Sparkles,
    accent: 'saffron',
  },
];

interface LetterComposerProps {
  onBackToLetters: () => void;
}

export function LetterComposer({ onBackToLetters }: LetterComposerProps) {
  const initialDraft = useRef(loadLetterDraft());
  const [recipientType, setRecipientType] = useState<LetterRecipientType>(
    initialDraft.current.recipientType
  );
  const [recipientName, setRecipientName] = useState(initialDraft.current.recipientName);
  const [content, setContent] = useState(initialDraft.current.content);
  const [submissionToken, setSubmissionToken] = useState(initialDraft.current.submissionToken);
  const [website, setWebsite] = useState(''); // Honeypot anti-spam field

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<LetterReceipt | null>(null);

  const recipientInputRef = useRef<HTMLInputElement>(null);
  const contentInputRef = useRef<HTMLTextAreaElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const headingId = useId();

  useEffect(() => {
    if (receipt) return;
    saveLetterDraft({ recipientType, recipientName, content, submissionToken });
  }, [recipientType, recipientName, content, submissionToken, receipt]);

  useEffect(() => {
    if (receipt) {
      successHeadingRef.current?.focus({ preventScroll: false });
    }
  }, [receipt]);

  const effectiveRecipientName =
    recipientType === 'community' ? 'Vicharanashala' : recipientName.trim();

  const validate = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (recipientType !== 'community') {
      if (effectiveRecipientName.length < 2) {
        errs.recipientName =
          recipientType === 'team'
            ? 'Please enter the team or group name (at least 2 characters).'
            : 'Please write who this letter is for (at least 2 characters).';
      } else if (effectiveRecipientName.length > 80) {
        errs.recipientName = 'Please keep the recipient name under 80 characters.';
      }
    }
    const trimmedContent = content.trim();
    if (trimmedContent.length < 15) {
      errs.content = 'Write a few more words so your letter feels complete (at least 15 characters).';
    } else if (trimmedContent.length > 3000) {
      errs.content = 'Please keep your letter within 3,000 characters.';
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || receipt) return;

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      if (errs.recipientName) recipientInputRef.current?.focus();
      else if (errs.content) contentInputRef.current?.focus();
      return;
    }

    setSubmitError(null);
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
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setSubmitError('We could not send your letter right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWriteAnother = () => {
    setRecipientType('person');
    setRecipientName('');
    setContent('');
    setSubmissionToken(createSubmissionToken());
    setFieldErrors({});
    setSubmitError(null);
    setReceipt(null);
  };

  if (receipt) {
    return (
      <section className="mx-auto max-w-2xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="page-turn relative overflow-hidden rounded-3xl border border-rule bg-paper p-8 text-center shadow-sheet sm:p-12">
          <div className="letter-paper-edge absolute inset-x-0 top-0 h-1" aria-hidden="true" />

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-soft text-teal-deep">
            <MailCheck className="h-7 w-7" aria-hidden="true" />
          </div>

          <p className="mt-6 text-[11px] font-medium tracking-[0.2em] text-teal uppercase">
            Letter Sealed &middot; For {receipt.recipientName}
          </p>

          <h2
            ref={successHeadingRef}
            tabIndex={-1}
            className="mt-3 font-serif text-3xl leading-[1.22] font-normal text-ink outline-none sm:text-4xl"
          >
            Your words have found a place in our little collection.
          </h2>

          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-sepia">
            Some messages are special simply because they were finally said.
          </p>

          <p className="mx-auto mt-4 max-w-md rounded-xl border border-rule bg-cream/75 px-4 py-3 text-xs leading-relaxed text-sepia-light">
            To keep this space kind and safe, letters are briefly reviewed by a curator before
            appearing on the letter wall. Your name was never asked and will never be shown.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onBackToLetters}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-saffron px-7 py-3 text-[15px] font-medium text-paper shadow-sm transition-colors hover:bg-saffron-deep"
            >
              <span>Return to Unsaid Letters</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleWriteAnother}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-rule-strong bg-cream px-6 py-3 text-[15px] font-medium text-ink transition-colors hover:border-teal hover:bg-teal-soft/45"
            >
              Write another letter
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-16"
    >
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToLetters}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md py-1 text-sm font-medium text-sepia transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Unsaid Letters</span>
        </button>

        <span className="font-deva text-sm text-saffron">अनकहे ख़त</span>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative overflow-hidden rounded-3xl border border-rule bg-paper p-6 shadow-sheet sm:p-10 md:p-12"
      >
        <div className="letter-paper-edge absolute inset-x-0 top-0 h-1" aria-hidden="true" />

        <div className="mb-8 border-b border-rule/80 pb-5">
          <p className="text-[11px] font-medium tracking-[0.2em] text-teal uppercase">
            Anonymous Letter &middot; <span lang="hi" className="font-deva">अनकहे ख़त</span>
          </p>
          <h1
            id={headingId}
            className="mt-2 font-serif text-3xl leading-tight font-normal text-ink sm:text-[2.25rem]"
          >
            Put your thoughts into words.
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-sepia">
            There&rsquo;s no perfect way to write a letter. Just write what you feel.
          </p>
        </div>

        {/* Honeypot anti-spam field */}
        <div className="visually-hidden" aria-hidden="true">
          <label htmlFor="letter-website-hp">Leave this empty</label>
          <input
            id="letter-website-hp"
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        {/* Section 10: Three types of letters */}
        <fieldset className="space-y-3.5">
          <legend className="font-serif text-xl text-ink">
            Who is this letter for?
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {LETTER_TYPES.map((option) => {
              const Icon = option.icon;
              const isSelected = recipientType === option.type;
              const isTeal = option.accent === 'teal';

              return (
                <label
                  key={option.type}
                  className={`relative flex cursor-pointer flex-col rounded-2xl border p-4 transition-all ${
                    isSelected
                      ? isTeal
                        ? 'border-teal bg-teal-soft/55 shadow-xs'
                        : 'border-saffron bg-saffron-soft/65 shadow-xs'
                      : 'border-rule bg-cream/45 hover:border-rule-strong hover:bg-cream'
                  }`}
                >
                  <input
                    type="radio"
                    name="recipientType"
                    value={option.type}
                    checked={isSelected}
                    onChange={() => {
                      setRecipientType(option.type);
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.recipientName;
                        return next;
                      });
                    }}
                    className="visually-hidden"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${
                        isSelected
                          ? isTeal
                            ? 'bg-teal text-paper'
                            : 'bg-saffron text-paper'
                          : 'bg-paper text-sepia'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span
                      className={`h-3.5 w-3.5 rounded-full border-2 ${
                        isSelected
                          ? isTeal
                            ? 'border-teal bg-teal'
                            : 'border-saffron bg-saffron'
                          : 'border-rule-strong bg-transparent'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <span className="mt-3 font-serif text-[17px] leading-snug text-ink">
                    {option.title}
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium text-teal-deep">
                    {option.subtitle}
                  </span>
                  <span className="mt-2 text-xs leading-relaxed text-sepia">
                    {option.description}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Recipient Name input (hidden/auto-filled for "To Vicharanashala") */}
        {recipientType !== 'community' ? (
          <div className="mt-7 space-y-2">
            <label htmlFor="letter-recipient" className="block text-sm font-medium text-ink">
              {recipientType === 'team' ? 'Team or group name' : 'Recipient’s name'}{' '}
              <span className="text-saffron" aria-hidden="true">*</span>
            </label>
            <input
              ref={recipientInputRef}
              id="letter-recipient"
              name="recipientName"
              type="text"
              required
              maxLength={80}
              value={recipientName}
              onChange={(e) => {
                setRecipientName(e.target.value);
                if (fieldErrors.recipientName && e.target.value.trim().length >= 2) {
                  setFieldErrors((prev) => {
                    const next = { ...prev };
                    delete next.recipientName;
                    return next;
                  });
                }
              }}
              placeholder={
                recipientType === 'team'
                  ? 'e.g., Design Team, Volunteer Crew...'
                  : 'Write their name here...'
              }
              aria-invalid={Boolean(fieldErrors.recipientName)}
              aria-describedby={fieldErrors.recipientName ? 'recipient-error' : undefined}
              className={`journal-input min-h-13 w-full rounded-none border-0 border-b-2 bg-transparent px-1 py-2.5 font-serif text-2xl text-ink placeholder:text-sepia-light/60 focus:border-teal focus:outline-none ${
                fieldErrors.recipientName ? 'border-danger' : 'border-rule-strong'
              }`}
            />
            {fieldErrors.recipientName && (
              <p id="recipient-error" className="flex items-start gap-1.5 pt-1 text-sm text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.recipientName}</span>
              </p>
            )}
          </div>
        ) : (
          <div className="mt-7 flex items-center gap-3 rounded-2xl border border-saffron/25 bg-saffron-soft/55 px-4 py-3.5 text-sm text-ink">
            <Feather className="h-4 w-4 shrink-0 text-saffron" aria-hidden="true" />
            <span>
              Addressed to <strong className="font-medium">Vicharanashala</strong> — a letter for
              the entire community.
            </span>
          </div>
        )}

        {/* Letter content */}
        <div className="mt-8 space-y-2.5">
          <label htmlFor="letter-content" className="block text-sm font-medium text-ink">
            Your letter <span className="text-saffron" aria-hidden="true">*</span>
          </label>
          <textarea
            ref={contentInputRef}
            id="letter-content"
            name="content"
            required
            rows={9}
            maxLength={3000}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (fieldErrors.content && e.target.value.trim().length >= 15) {
                setFieldErrors((prev) => {
                  const next = { ...prev };
                  delete next.content;
                  return next;
                });
              }
            }}
            placeholder={`Dear ${effectiveRecipientName || '...'},\n\nThere's something I've wanted to tell you...`}
            aria-invalid={Boolean(fieldErrors.content)}
            aria-describedby={fieldErrors.content ? 'letter-content-error' : undefined}
            className={`journal-input journal-ruled min-h-[260px] w-full resize-y rounded-2xl border bg-cream/45 px-5 py-4 font-serif text-[18px] text-ink placeholder:text-sepia-light/60 focus:border-teal focus:bg-paper focus:outline-none ${
              fieldErrors.content ? 'border-danger' : 'border-rule'
            }`}
          />
          <div className="flex items-start justify-between gap-4 text-xs">
            {fieldErrors.content ? (
              <p id="letter-content-error" className="flex items-start gap-1.5 text-sm text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{fieldErrors.content}</span>
              </p>
            ) : (
              <span className="text-sepia-light">
                Thank-you notes, appreciation, encouragement, apologies or wishes — anything unspoken.
              </span>
            )}
            <span className="shrink-0 tabular-nums text-sepia-light">{content.length} / 3000</span>
          </div>
        </div>

        {/* Anonymous identity reassurance (honest, clear, no overclaiming) */}
        <div className="mt-7 flex items-start gap-3 rounded-2xl border border-teal/20 bg-teal-soft/45 px-4 py-3.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-deep" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-sepia">
            <strong className="font-medium text-ink">
              Your identity will remain anonymous. Your name will not appear anywhere on the
              published letter.
            </strong>{' '}
            We do not ask for your name, email, or phone number, and letters are never linked to
            diary entries. Each letter is briefly reviewed before appearing publicly.
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-rule/80 pt-6">
          <span className="font-note text-lg text-sepia-light">Signed, an anonymous heart</span>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-saffron px-7 py-3 text-[15px] font-medium text-paper shadow-sm transition-colors hover:bg-saffron-deep disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Sealing letter...</span>
              </>
            ) : (
              <>
                <span>Send this letter into the world</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
