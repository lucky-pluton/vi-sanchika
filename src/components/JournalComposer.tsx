import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ImagePlus,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { ApiError, createEntry } from '../lib/api';
import { formatBytes } from '../lib/date';
import { clearDraft, createSubmissionToken, loadDraft, saveDraft } from '../lib/draft';
import { optimizePhotoForUpload } from '../lib/imageResize';
import type { LocalPhoto, MemoryEntry } from '../types/memory';
import { JournalEntryPreview } from './JournalEntryPreview';

const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const STEP_LABELS = [
  'Introduction',
  '2026 Memory',
  '2027 Intention',
  'Photographs',
  'Preview',
] as const;

interface JournalComposerProps {
  onSuccess: (entry: MemoryEntry) => void;
  onExploreMemories: () => void;
  onBackHome: () => void;
}

export function JournalComposer({
  onSuccess,
  onExploreMemories,
  onBackHome,
}: JournalComposerProps) {
  const initialDraft = useRef(loadDraft());
  const [step, setStep] = useState(1);
  const [name, setName] = useState(initialDraft.current.name);
  const [memory2026, setMemory2026] = useState(initialDraft.current.memory2026);
  const [resolution2027, setResolution2027] = useState(initialDraft.current.resolution2027);
  const [submissionToken, setSubmissionToken] = useState(initialDraft.current.submissionToken);
  const [website, setWebsite] = useState(''); // Honeypot anti-spam field

  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submittedEntry, setSubmittedEntry] = useState<MemoryEntry | null>(null);

  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const memoryInputRef = useRef<HTMLTextAreaElement>(null);
  const resolutionInputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replacingIdRef = useRef<string | null>(null);
  const photosRef = useRef<LocalPhoto[]>([]);
  photosRef.current = photos;

  const headingId = useId();
  const errorAnnouncerId = useId();

  // Save draft text fields as the visitor writes (without storing raw File blobs)
  useEffect(() => {
    if (submittedEntry) return;
    saveDraft({ name, memory2026, resolution2027, submissionToken });
  }, [name, memory2026, resolution2027, submissionToken, submittedEntry]);

  // Revoke object URLs on unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      for (const photo of photosRef.current) {
        URL.revokeObjectURL(photo.previewUrl);
      }
    };
  }, []);

  // Move focus to step heading when switching steps (accessibility for multi-step flow)
  const didMount = useRef(false);
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    stepHeadingRef.current?.focus({ preventScroll: false });
  }, [step, submittedEntry]);

  const validateSingleStep = useCallback(
    (targetStep: number): Record<string, string> => {
      const errs: Record<string, string> = {};
      if (targetStep === 1) {
        const trimmed = name.trim();
        if (trimmed.length < 2) {
          errs.name = 'Please share your name so we can sign your page (at least 2 characters).';
        } else if (trimmed.length > 80) {
          errs.name = 'Please keep your name under 80 characters.';
        }
      }
      if (targetStep === 2) {
        const trimmed = memory2026.trim();
        if (trimmed.length < 10) {
          errs.memory2026 = 'Write a sentence or two about your 2026 memory (at least 10 characters).';
        } else if (trimmed.length > 2500) {
          errs.memory2026 = 'Please keep your memory within 2,500 characters.';
        }
      }
      if (targetStep === 3) {
        const trimmed = resolution2027.trim();
        if (trimmed.length < 10) {
          errs.resolution2027 = 'Share a little about your 2027 intention (at least 10 characters).';
        } else if (trimmed.length > 1500) {
          errs.resolution2027 = 'Please keep your resolution within 1,500 characters.';
        }
      }
      return errs;
    },
    [name, memory2026, resolution2027]
  );

  const handleNext = () => {
    setSubmitError(null);
    const errs = validateSingleStep(step);
    if (Object.keys(errs).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...errs }));
      if (step === 1) nameInputRef.current?.focus();
      if (step === 2) memoryInputRef.current?.focus();
      if (step === 3) resolutionInputRef.current?.focus();
      return;
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (step === 1) delete next.name;
      if (step === 2) delete next.memory2026;
      if (step === 3) delete next.resolution2027;
      return next;
    });
    setStep((s) => Math.min(5, s + 1));
  };

  const handleBack = () => {
    setSubmitError(null);
    setStep((s) => Math.max(1, s - 1));
  };

  const jumpToStep = (target: number) => {
    if (target < step || target <= 5) {
      setSubmitError(null);
      setStep(target);
    }
  };

  const validatePhotoFile = (file: File): string | null => {
    if (!ALLOWED_TYPES.has(file.type)) {
      return `"${file.name}" isn't a supported format. Please choose a JPG, PNG, or WEBP image.`;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return `"${file.name}" is larger than 5 MB (${formatBytes(file.size)}). Please pick a smaller image.`;
    }
    return null;
  };

  const addFiles = (incoming: FileList | File[]) => {
    setPhotoError(null);
    const files = Array.from(incoming);
    if (files.length === 0) return;

    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setPhotoError(`You can include up to ${MAX_PHOTOS} photographs per page. Remove or replace one to add another.`);
      return;
    }

    const errors: string[] = [];
    const additions: LocalPhoto[] = [];

    for (const file of files) {
      if (additions.length >= remainingSlots) {
        errors.push(`Only the first ${remainingSlots} photo${remainingSlots === 1 ? ' was' : 's were'} added (maximum ${MAX_PHOTOS} per entry).`);
        break;
      }
      const err = validatePhotoFile(file);
      if (err) {
        errors.push(err);
        continue;
      }
      additions.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        name: file.name,
        size: file.size,
      });
    }

    if (additions.length > 0) {
      setPhotos((prev) => [...prev, ...additions]);
    }
    if (errors.length > 0) {
      setPhotoError(errors[0]);
    }
  };

  const removePhoto = (id: string) => {
    setPhotoError(null);
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const startReplacePhoto = (id: string) => {
    replacingIdRef.current = id;
    replaceInputRef.current?.click();
  };

  const handleReplaceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replacingIdRef.current;
    e.target.value = '';
    replacingIdRef.current = null;
    if (!file || !targetId) return;

    const err = validatePhotoFile(file);
    if (err) {
      setPhotoError(err);
      return;
    }
    setPhotoError(null);
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== targetId) return p;
        URL.revokeObjectURL(p.previewUrl);
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          file,
          previewUrl: URL.createObjectURL(file),
          name: file.name,
          size: file.size,
        };
      })
    );
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || submittedEntry) return;

    // Validate all required steps before sending
    const allErrors = {
      ...validateSingleStep(1),
      ...validateSingleStep(2),
      ...validateSingleStep(3),
    };
    if (Object.keys(allErrors).length > 0) {
      setFieldErrors(allErrors);
      if (allErrors.name) setStep(1);
      else if (allErrors.memory2026) setStep(2);
      else if (allErrors.resolution2027) setStep(3);
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);
    setUploadProgress(photos.length > 0 ? 5 : 40);

    try {
      const optimizedPhotos = await Promise.all(
        photos.map((p) => optimizePhotoForUpload(p.file))
      );

      const result = await createEntry(
        {
          name: name.trim(),
          memory2026: memory2026.trim(),
          resolution2027: resolution2027.trim(),
          submissionToken,
          website,
          photos: optimizedPhotos,
        },
        (percent) => setUploadProgress(percent)
      );

      clearDraft();
      setSubmittedEntry(result.entry);
      onSuccess(result.entry);
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
          if (err.fieldErrors.name) setStep(1);
          else if (err.fieldErrors.memory2026) setStep(2);
          else if (err.fieldErrors.resolution2027) setStep(3);
        }
      } else {
        setSubmitError('Something went wrong while preserving your memory. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWriteAnother = () => {
    for (const p of photos) {
      URL.revokeObjectURL(p.previewUrl);
    }
    setPhotos([]);
    setName('');
    setMemory2026('');
    setResolution2027('');
    setSubmissionToken(createSubmissionToken());
    setFieldErrors({});
    setPhotoError(null);
    setSubmitError(null);
    setUploadProgress(0);
    setSubmittedEntry(null);
    setStep(1);
  };

  // Success state
  if (submittedEntry) {
    return (
      <section className="mx-auto max-w-2xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="page-turn relative rounded-3xl border border-rule bg-paper p-8 text-center shadow-sheet sm:p-12">
          <span className="washi-tape washi-tape-teal -top-2.5 left-1/2 -translate-x-1/2 rotate-1" aria-hidden="true" />

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-soft text-teal-deep">
            <Check className="h-7 w-7" aria-hidden="true" />
          </div>

          <p className="mt-6 text-[11px] font-medium tracking-[0.2em] text-teal uppercase">
            Page Preserved
          </p>

          <h2
            ref={stepHeadingRef}
            tabIndex={-1}
            className="mt-3 font-serif text-3xl leading-[1.2] font-normal text-ink outline-none sm:text-4xl"
          >
            Your little piece of 2026 is now part of our story.
          </h2>

          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-sepia">
            Thank you for adding a page to VI-Sanchika.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onExploreMemories}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-saffron px-7 py-3 text-[15px] font-medium text-paper shadow-sm transition-colors hover:bg-saffron-deep"
            >
              <span>Explore our memories</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleWriteAnother}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-rule-strong bg-cream px-6 py-3 text-[15px] font-medium text-ink transition-colors hover:border-teal hover:bg-teal-soft/40"
            >
              Add another page
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="add-your-note"
      aria-labelledby={headingId}
      className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-16"
    >
      {/* Top return bar & step tracker */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md py-1 text-sm font-medium text-sepia transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to journal</span>
        </button>

        <span className="font-note text-xl text-saffron">
          Page {step} of {STEP_LABELS.length}
        </span>
      </div>

      {/* Accessible progress navigation */}
      <nav aria-label="Journal writing progress" className="mb-8">
        <ol className="flex items-center gap-2">
          {STEP_LABELS.map((label, index) => {
            const num = index + 1;
            const isCompleted = num < step;
            const isCurrent = num === step;
            const canJump = num < step || (num <= 4 && step === 5);

            return (
              <li key={label} className="flex flex-1 flex-col gap-2">
                <button
                  type="button"
                  onClick={() => canJump && jumpToStep(num)}
                  disabled={!canJump && !isCurrent}
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={`Step ${num}: ${label}${isCompleted ? ' (completed)' : ''}`}
                  className={`h-1.5 w-full rounded-full transition-colors ${
                    isCurrent
                      ? 'bg-saffron'
                      : isCompleted
                        ? 'cursor-pointer bg-teal hover:bg-teal-deep'
                        : 'bg-rule'
                  }`}
                />
                <span
                  className={`hidden text-[11px] sm:block ${
                    isCurrent
                      ? 'font-medium text-saffron-deep'
                      : isCompleted
                        ? 'text-teal-deep'
                        : 'text-sepia-light'
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Main journal page container */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative rounded-3xl border border-rule bg-paper p-6 shadow-sheet sm:p-10 md:p-12"
      >
        <span className="washi-tape -top-2.5 left-10 -rotate-2" aria-hidden="true" />

        {/* Subtle journal folio header */}
        <div className="mb-7 flex items-center justify-between border-b border-rule/75 pb-3.5 text-xs text-sepia-light">
          <span>VI-Sanchika &middot; Open Diary</span>
          <span className="tracking-widest uppercase">
            {String(step).padStart(2, '0')} / 05
          </span>
        </div>

        {/* Honeypot field hidden from real users & assistive tech */}
        <div className="visually-hidden" aria-hidden="true">
          <label htmlFor="website-field">Leave this blank</label>
          <input
            id="website-field"
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        {/* Live error announcer */}
        <div id={errorAnnouncerId} aria-live="polite" className="visually-hidden">
          {submitError || fieldErrors.name || fieldErrors.memory2026 || fieldErrors.resolution2027 || photoError || ''}
        </div>

        {/* STEP 1: Your introduction */}
        {step === 1 && (
          <div className="page-turn space-y-6">
            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-saffron uppercase">
                Your introduction
              </p>
              <h2
                id={headingId}
                ref={stepHeadingRef}
                tabIndex={-1}
                className="mt-2 font-serif text-3xl leading-tight font-normal text-ink outline-none sm:text-[2.25rem]"
              >
                First things first...
              </h2>
            </div>

            <div className="space-y-2.5 pt-2">
              <label
                htmlFor="contributor-name"
                className="block font-serif text-xl text-ink"
              >
                What should we call you?
              </label>
              <input
                ref={nameInputRef}
                id="contributor-name"
                name="name"
                type="text"
                required
                maxLength={80}
                autoComplete="name"
                enterKeyHint="next"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name && e.target.value.trim().length >= 2) {
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.name;
                      return next;
                    });
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleNext();
                  }
                }}
                placeholder="Your name here..."
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                className={`journal-input min-h-14 w-full rounded-none border-0 border-b-2 bg-transparent px-1 py-3 font-serif text-2xl text-ink placeholder:text-sepia-light/60 focus:border-teal focus:outline-none ${
                  fieldErrors.name ? 'border-danger' : 'border-rule-strong'
                }`}
              />
              {fieldErrors.name && (
                <p id="name-error" className="flex items-start gap-2 pt-1 text-sm text-danger">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{fieldErrors.name}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Favourite memory of 2026 */}
        {step === 2 && (
          <div className="page-turn space-y-6">
            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-saffron uppercase">
                Looking back &middot; 2026
              </p>
              <h2
                id={headingId}
                ref={stepHeadingRef}
                tabIndex={-1}
                className="mt-2 font-serif text-3xl leading-tight font-normal text-ink outline-none sm:text-[2.25rem]"
              >
                A moment worth keeping.
              </h2>
            </div>

            <div className="space-y-3">
              <label
                htmlFor="memory-2026"
                className="block font-serif text-xl text-ink"
              >
                What is your best memory of 2026?
              </label>
              <p id="memory-hint" className="text-[15px] leading-relaxed text-sepia">
                It could be an achievement, a conversation, a small happy moment, a new friendship,
                something you learned, or simply a day you wish you could relive.
              </p>
              <textarea
                ref={memoryInputRef}
                id="memory-2026"
                name="memory2026"
                required
                rows={7}
                maxLength={2500}
                value={memory2026}
                onChange={(e) => {
                  setMemory2026(e.target.value);
                  if (fieldErrors.memory2026 && e.target.value.trim().length >= 10) {
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.memory2026;
                      return next;
                    });
                  }
                }}
                placeholder="One moment from 2026 that I'll always remember is..."
                aria-invalid={Boolean(fieldErrors.memory2026)}
                aria-describedby={`memory-hint${fieldErrors.memory2026 ? ' memory-error' : ''}`}
                className={`journal-input journal-ruled min-h-[220px] w-full resize-y rounded-xl border bg-cream/45 px-5 py-3.5 font-serif text-[18px] text-ink placeholder:text-sepia-light/60 focus:border-teal focus:bg-paper focus:outline-none ${
                  fieldErrors.memory2026 ? 'border-danger' : 'border-rule'
                }`}
              />
              <div className="flex items-start justify-between gap-4 text-xs">
                {fieldErrors.memory2026 ? (
                  <p id="memory-error" className="flex items-start gap-1.5 text-sm text-danger">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.memory2026}</span>
                  </p>
                ) : (
                  <span className="text-sepia-light">Take your time. Write as much as you like.</span>
                )}
                <span className="shrink-0 tabular-nums text-sepia-light">
                  {memory2026.length} / 2500
                </span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Resolution for 2027 */}
        {step === 3 && (
          <div className="page-turn space-y-6">
            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-teal uppercase">
                Looking ahead &middot; 2027
              </p>
              <h2
                id={headingId}
                ref={stepHeadingRef}
                tabIndex={-1}
                className="mt-2 font-serif text-3xl leading-tight font-normal text-ink outline-none sm:text-[2.25rem]"
              >
                A new chapter begins.
              </h2>
            </div>

            <div className="space-y-3">
              <label
                htmlFor="resolution-2027"
                className="block font-serif text-xl text-ink"
              >
                What is one thing you want to achieve, experience or change in 2027?
              </label>
              <p id="resolution-hint" className="text-[15px] leading-relaxed text-sepia">
                It doesn&rsquo;t have to be a big resolution. Sometimes the smallest intentions make
                the biggest difference.
              </p>
              <textarea
                ref={resolutionInputRef}
                id="resolution-2027"
                name="resolution2027"
                required
                rows={6}
                maxLength={1500}
                value={resolution2027}
                onChange={(e) => {
                  setResolution2027(e.target.value);
                  if (fieldErrors.resolution2027 && e.target.value.trim().length >= 10) {
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.resolution2027;
                      return next;
                    });
                  }
                }}
                placeholder="In 2027, I want to..."
                aria-invalid={Boolean(fieldErrors.resolution2027)}
                aria-describedby={`resolution-hint${fieldErrors.resolution2027 ? ' resolution-error' : ''}`}
                className={`journal-input journal-ruled min-h-[190px] w-full resize-y rounded-xl border bg-cream/45 px-5 py-3.5 font-serif text-[18px] text-ink placeholder:text-sepia-light/60 focus:border-teal focus:bg-paper focus:outline-none ${
                  fieldErrors.resolution2027 ? 'border-danger' : 'border-rule'
                }`}
              />
              <div className="flex items-start justify-between gap-4 text-xs">
                {fieldErrors.resolution2027 ? (
                  <p id="resolution-error" className="flex items-start gap-1.5 text-sm text-danger">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.resolution2027}</span>
                  </p>
                ) : (
                  <span className="text-sepia-light">A quiet promise to your future self.</span>
                )}
                <span className="shrink-0 tabular-nums text-sepia-light">
                  {resolution2027.length} / 1500
                </span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Photographs */}
        {step === 4 && (
          <div className="page-turn space-y-6">
            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-teal uppercase">
                Optional keepsakes
              </p>
              <h2
                id={headingId}
                ref={stepHeadingRef}
                tabIndex={-1}
                className="mt-2 font-serif text-3xl leading-tight font-normal text-ink outline-none sm:text-[2.25rem]"
              >
                A picture holds a thousand memories.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-sepia">
                Add photographs that remind you of your 2026. They could be from events,
                celebrations, work, friends, campus or even an ordinary day that became special.
              </p>
            </div>

            {/* Hidden inputs */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="visually-hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={replaceInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="visually-hidden"
              onChange={handleReplaceChange}
            />

            {/* Drop zone */}
            {photos.length < MAX_PHOTOS && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-2xl border-2 border-dashed p-7 text-center transition-colors sm:p-9 ${
                  isDragging
                    ? 'border-teal bg-teal-soft/55'
                    : 'border-rule-strong bg-cream/55 hover:border-saffron/60 hover:bg-saffron-soft/35'
                }`}
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-paper text-saffron shadow-xs">
                  <ImagePlus className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="mt-4 font-serif text-lg text-ink">
                  Drag and drop your photographs here
                </p>
                <p className="mt-1 text-sm text-sepia-light">
                  Up to {MAX_PHOTOS} photos &middot; JPG, PNG, or WEBP &middot; Max 5 MB each
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-rule-strong bg-paper px-5 py-2 text-sm font-medium text-ink shadow-2xs transition-colors hover:border-teal hover:text-teal-deep"
                >
                  Choose photographs
                </button>
              </div>
            )}

            {photoError && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{photoError}</span>
              </p>
            )}

            {/* Selected photo previews */}
            {photos.length > 0 && (
              <div>
                <p className="mb-3 text-xs font-medium tracking-[0.16em] text-sepia-light uppercase">
                  Selected ({photos.length} / {MAX_PHOTOS})
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {photos.map((photo, index) => (
                    <figure
                      key={photo.id}
                      className="flex flex-col overflow-hidden rounded-xl border border-rule bg-parchment/60 p-2 shadow-xs"
                    >
                      <div className="aspect-[4/3] overflow-hidden rounded-lg bg-cream">
                        <img
                          src={photo.previewUrl}
                          alt={`Selected photograph ${index + 1}: ${photo.name}`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <figcaption className="mt-2.5 flex items-center justify-between gap-2 px-1">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-ink" title={photo.name}>
                            {photo.name}
                          </p>
                          <p className="text-[11px] text-sepia-light">{formatBytes(photo.size)}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startReplacePhoto(photo.id)}
                            aria-label={`Replace photograph ${index + 1}`}
                            title="Replace photo"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-rule bg-paper text-sepia transition-colors hover:border-teal hover:text-teal-deep"
                          >
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePhoto(photo.id)}
                            aria-label={`Remove photograph ${index + 1}`}
                            title="Remove photo"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-rule bg-paper text-sepia transition-colors hover:border-danger/50 hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}

            {photos.length === 0 && (
              <p className="text-center text-sm text-sepia-light">
                You can skip this step if you&rsquo;d prefer to share only your words.
              </p>
            )}
          </div>
        )}

        {/* STEP 5: Preview and submit */}
        {step === 5 && (
          <div className="page-turn space-y-6">
            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-saffron uppercase">
                Final review
              </p>
              <h2
                id={headingId}
                ref={stepHeadingRef}
                tabIndex={-1}
                className="mt-2 font-serif text-3xl leading-tight font-normal text-ink outline-none sm:text-[2.25rem]"
              >
                Here is your page in VI-Sanchika.
              </h2>
              <p className="mt-2 text-sm text-sepia">
                Read it over once. You can edit any part before preserving it in our collective memory book.
              </p>
            </div>

            {/* Quick edit shortcuts */}
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Edit name', target: 1 },
                { label: 'Edit 2026 memory', target: 2 },
                { label: 'Edit 2027 resolution', target: 3 },
                { label: `Edit photos (${photos.length})`, target: 4 },
              ].map((item) => (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => jumpToStep(item.target)}
                  disabled={isSubmitting}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rule bg-cream px-3.5 py-1.5 text-xs font-medium text-sepia transition-colors hover:border-teal hover:text-teal-deep disabled:opacity-50"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <JournalEntryPreview
              name={name.trim()}
              memory2026={memory2026.trim()}
              resolution2027={resolution2027.trim()}
              photos={photos.map((p, i) => ({
                url: p.previewUrl,
                alt: `Preview photograph ${i + 1}`,
              }))}
              compact
            />

            {isSubmitting && (
              <div className="space-y-2 pt-1" role="status" aria-live="polite">
                <div className="flex items-center justify-between text-xs font-medium text-teal-deep">
                  <span>
                    {photos.length > 0 && uploadProgress < 100
                      ? 'Uploading photographs and preserving your page...'
                      : 'Binding your page into VI-Sanchika...'}
                  </span>
                  <span className="tabular-nums">{uploadProgress}%</span>
                </div>
                <progress
                  value={uploadProgress}
                  max={100}
                  className="h-2 w-full overflow-hidden rounded-full accent-teal"
                />
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3.5 text-sm text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}
          </div>
        )}

        {/* Navigation footer */}
        <div className="mt-10 flex items-center justify-between gap-4 border-t border-rule/80 pt-6">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={isSubmitting}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-rule-strong bg-transparent px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/40 hover:bg-parchment/70 disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-saffron px-7 py-2.5 text-[15px] font-medium text-paper shadow-sm transition-colors hover:bg-saffron-deep"
            >
              <span>{step === 4 && photos.length === 0 ? 'Skip & preview' : 'Continue'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-saffron px-7 py-2.5 text-[15px] font-medium text-paper shadow-sm transition-colors hover:bg-saffron-deep disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Preserving...</span>
                </>
              ) : (
                <>
                  <span>Preserve my memories</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
