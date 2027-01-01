import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Feather,
  Heart,
  Mail,
  MailOpen,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { formatShortDate } from '../lib/date';
import { hasOpenedLetter, markLetterOpened } from '../lib/draft';
import type { LetterRecipientType, UnsaidLetter } from '../types/memory';

function getCategoryBadge(type: LetterRecipientType) {
  if (type === 'team') {
    return { label: 'To a team', Icon: Users, className: 'bg-teal-soft text-teal-deep' };
  }
  if (type === 'community') {
    return {
      label: 'To Vicharanashala',
      Icon: Sparkles,
      className: 'bg-saffron-soft text-saffron-deep',
    };
  }
  return { label: 'To someone special', Icon: Heart, className: 'bg-saffron-soft/80 text-saffron-deep' };
}

interface UnsaidLettersSectionProps {
  letters: UnsaidLetter[];
  totalLetters: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onWriteLetter: () => void;
  onOpenLetter: (letter: UnsaidLetter, isFirstOpen: boolean) => void;
}

export function UnsaidLettersSection({
  letters,
  totalLetters,
  searchQuery,
  onSearchChange,
  isLoading,
  error,
  onRetry,
  onWriteLetter,
  onOpenLetter,
}: UnsaidLettersSectionProps) {
  const [openedIds, setOpenedIds] = useState<Set<string>>(() => new Set());
  const trimmedSearch = searchQuery.trim();
  const hasSearch = trimmedSearch.length > 0;

  useEffect(() => {
    const next = new Set<string>();
    for (const letter of letters) {
      if (hasOpenedLetter(letter.id)) {
        next.add(letter.id);
      }
    }
    setOpenedIds(next);
  }, [letters]);

  const handleCardOpen = (letter: UnsaidLetter) => {
    const isFirst = !hasOpenedLetter(letter.id);
    if (isFirst) {
      markLetterOpened(letter.id);
      setOpenedIds((prev) => {
        const next = new Set(prev);
        next.add(letter.id);
        return next;
      });
    }
    onOpenLetter(letter, isFirst);
  };

  return (
    <section
      id="unsaid-letters"
      aria-labelledby="unsaid-letters-heading"
      className="relative overflow-hidden border-b border-rule/70 bg-cream py-16 sm:py-24"
    >
      {/* Gentle ambient washes matching VI-Sanchika palette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-0 h-80 w-80 rounded-full bg-saffron-soft/65 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-20 h-80 w-80 rounded-full bg-teal-soft/60 blur-3xl"
      />

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        {/* Introduction spread */}
        <div className="grid items-center gap-12 border-b border-rule/80 pb-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-rule bg-paper px-3.5 py-1 shadow-2xs">
              <Mail className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
              <span className="text-[11px] font-medium tracking-[0.18em] text-sepia uppercase">
                Optional Anonymous Feature
              </span>
            </div>

            <h2
              id="unsaid-letters-heading"
              className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-ink"
            >
              <span lang="hi" className="font-deva text-3xl font-medium tracking-tight sm:text-4xl">
                अनकहे ख़त
              </span>
              <span className="font-serif text-2xl font-normal text-sepia italic sm:text-3xl">
                The Unsaid Letters
              </span>
            </h2>

            <p className="mt-3 font-serif text-lg text-saffron-deep italic sm:text-xl">
              &ldquo;Some words deserve to find their way to someone.&rdquo;
            </p>

            <div className="mt-6 max-w-[56ch] space-y-3 text-[15px] leading-[1.8] text-sepia sm:text-base">
              <p>Sometimes, the most meaningful things are the ones we never say aloud.</p>
              <p>
                Maybe someone helped you when you needed it. Maybe someone inspired you. Maybe you
                simply want to thank someone for being part of your journey.
              </p>
              <p className="font-medium text-ink">Here&rsquo;s your little space to say it.</p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onWriteLetter}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-teal px-7 py-3 text-[15px] font-medium text-paper shadow-sm transition-colors hover:bg-teal-deep"
              >
                <span>Write a letter</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="text-xs text-sepia-light">
                Completely optional &middot; No sender name asked
              </span>
            </div>
          </div>

          {/* Minimal handcrafted envelope editorial visual */}
          <div className="relative mx-auto w-full max-w-[360px] lg:col-span-5" aria-hidden="true">
            <div className="relative mx-auto pt-6 pb-4">
              {/* Slipped-out letter card */}
              <div className="relative mx-6 -mb-12 rounded-t-2xl border border-rule bg-paper px-6 pt-5 pb-16 shadow-card -rotate-1">
                <div className="flex items-center justify-between text-[10px] tracking-[0.18em] text-teal uppercase">
                  <span>Dear someone</span>
                  <Feather className="h-3.5 w-3.5 text-saffron" />
                </div>
                <p className="mt-3 font-serif text-[15px] leading-relaxed text-ink italic">
                  &ldquo;Thank you for showing up with kindness when it mattered most.&rdquo;
                </p>
              </div>

              {/* Envelope pocket */}
              <div className="relative overflow-hidden rounded-2xl border border-rule-strong bg-parchment px-6 pt-12 pb-7 shadow-sheet">
                <div className="letter-paper-edge absolute inset-x-0 top-0 h-1" />
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-cream/65"
                  style={{ clipPath: 'polygon(0 0, 50% 92%, 100% 0)' }}
                />
                {/* Saffron wax seal */}
                <div className="relative mx-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-paper bg-saffron text-paper shadow-sm">
                  <Heart className="h-4 w-4 fill-current" />
                </div>
                <p className="mt-3 text-center font-note text-xl text-sepia">
                  sealed without a name
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Recipient Discovery + Letter Wall header */}
        <div className="mt-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-saffron uppercase">
              Letter Wall
            </p>
            <h3 className="mt-2 font-serif text-3xl leading-tight font-normal text-ink sm:text-4xl">
              A few words, from one heart to another.
            </h3>
            <p className="mt-2 text-sm text-sepia sm:text-[15px]">
              Search your name, your team, or &ldquo;Vicharanashala&rdquo; to see if someone left a
              letter waiting for you.
            </p>
          </div>

          <search className="w-full md:w-80">
            <form onSubmit={(e) => e.preventDefault()} className="relative flex items-center">
              <label htmlFor="recipient-search" className="visually-hidden">
                Search letters by recipient name, team, or Vicharanashala
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-sepia-light"
                aria-hidden="true"
              />
              <input
                id="recipient-search"
                type="search"
                name="recipient"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search your name or team..."
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="min-h-11 w-full rounded-full border border-rule-strong bg-paper py-2 pr-9 pl-10 text-sm text-ink placeholder:text-sepia-light/70 focus:border-teal focus:outline-none"
              />
              {hasSearch && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear recipient search"
                  className="absolute right-2.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sepia-light hover:bg-parchment hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </form>
          </search>
        </div>

        {/* Section 11: Recipient's little surprise banner */}
        {!isLoading && !error && hasSearch && letters.length > 0 && (
          <div className="page-turn mt-8 overflow-hidden rounded-3xl border border-saffron/30 bg-gradient-to-br from-saffron-soft/85 via-paper to-teal-soft/50 p-6 shadow-card sm:p-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-serif text-lg text-saffron-deep italic sm:text-xl">
                  Someone has something to tell you...
                </p>
                <h4 className="mt-1 font-serif text-2xl font-normal text-ink sm:text-3xl">
                  {letters.length === 1
                    ? '1 letter is waiting for you.'
                    : `${letters.length} letters are waiting for you.`}
                </h4>
                <p className="mt-1.5 text-sm text-sepia">
                  Someone has written{' '}
                  <strong className="font-medium text-ink">
                    {letters.length} {letters.length === 1 ? 'letter' : 'letters'}
                  </strong>{' '}
                  for <strong className="font-medium text-ink">{trimmedSearch}</strong>. Open each
                  envelope whenever you&rsquo;re ready.
                </p>
              </div>
              <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-paper text-saffron shadow-xs">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div
            className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            aria-busy="true"
            aria-label="Loading letters"
          >
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-2xl border border-rule bg-paper/80 p-6"
              >
                <div className="h-3 w-24 rounded bg-parchment" />
                <div className="mt-4 h-6 w-36 rounded bg-parchment" />
                <div className="mt-5 space-y-2.5">
                  <div className="h-3 w-full rounded bg-parchment" />
                  <div className="h-3 w-4/5 rounded bg-parchment" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error state */}
        {!isLoading && error && (
          <div
            role="alert"
            className="mt-10 rounded-2xl border border-danger/25 bg-danger-soft/70 p-8 text-center"
          >
            <p className="font-serif text-xl text-ink">We couldn&rsquo;t open the letter wall right now.</p>
            <p className="mt-2 text-sm text-sepia">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full border border-rule-strong bg-paper px-5 py-2 text-sm font-medium text-ink hover:border-teal"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state — no approved letters yet */}
        {!isLoading && !error && totalLetters === 0 && (
          <div className="mx-auto mt-12 max-w-xl rounded-3xl border border-dashed border-rule-strong bg-paper/85 px-7 py-12 text-center shadow-card sm:px-12">
            <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-full bg-teal-soft text-teal-deep">
              <Mail className="h-6 w-6" aria-hidden="true" />
            </div>
            <h4 className="mt-4 font-serif text-2xl font-normal text-ink">
              The letter box is quiet for now.
            </h4>
            <p className="mt-2.5 text-sm leading-relaxed text-sepia sm:text-[15px]">
              No letters have been published yet. If someone comes to mind — a friend, a team, or
              the whole community — leave the first unsaid letter here.
            </p>
            <button
              type="button"
              onClick={onWriteLetter}
              className="mt-6 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-teal px-6 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-teal-deep"
            >
              <span>Write the first letter</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Search returned no letters */}
        {!isLoading && !error && totalLetters > 0 && letters.length === 0 && (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-rule bg-paper px-6 py-11 text-center shadow-card">
            <p className="font-serif text-xl text-ink">
              No published letters found for &ldquo;{trimmedSearch}&rdquo; yet.
            </p>
            <p className="mt-2 text-sm text-sepia">
              Try another spelling, or check for letters addressed to &ldquo;Vicharanashala&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full border border-rule-strong bg-cream px-5 py-2 text-sm font-medium text-ink hover:border-teal"
            >
              Show all letters
            </button>
          </div>
        )}

        {/* Envelope-inspired Letter Wall grid */}
        {!isLoading && !error && letters.length > 0 && (
          <div className="mt-9 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {letters.map((letter) => {
              const badge = getCategoryBadge(letter.recipientType);
              const isOpened = openedIds.has(letter.id);

              return (
                <button
                  key={letter.id}
                  type="button"
                  onClick={() => handleCardOpen(letter)}
                  className="envelope-card group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-rule bg-parchment/75 p-0 text-left shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-rule-strong hover:shadow-sheet"
                >
                  {/* Envelope flap top */}
                  <div className="relative h-14 w-full overflow-hidden bg-parchment">
                    <div className="letter-paper-edge absolute inset-x-0 top-0 h-1" aria-hidden="true" />
                    <div
                      aria-hidden="true"
                      className="envelope-flap absolute inset-x-0 top-0 h-20 bg-cream/95 shadow-2xs"
                    />
                    <div className="relative z-10 flex items-center justify-between px-5 pt-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${badge.className}`}
                      >
                        <badge.Icon className="h-3 w-3" aria-hidden="true" />
                        <span>{badge.label}</span>
                      </span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-rule bg-paper text-saffron shadow-2xs">
                        {isOpened ? (
                          <MailOpen className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                        ) : (
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Inner paper sheet that nudges upward on hover */}
                  <div className="envelope-letter-sheet mx-3 mb-3 flex flex-1 flex-col rounded-xl border border-rule/80 bg-paper p-5">
                    <p className="text-[10px] font-semibold tracking-[0.18em] text-sepia-light uppercase">
                      For
                    </p>
                    <h4 className="mt-0.5 font-serif text-[1.45rem] leading-snug font-normal text-ink">
                      {letter.recipientName}
                    </h4>

                    <p className="mt-3 line-clamp-3 flex-1 font-serif text-[15.5px] leading-[1.68] text-sepia">
                      {letter.content}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-dashed border-rule pt-3 text-xs">
                      <span className="font-note text-lg leading-none text-saffron">
                        Anonymous
                      </span>
                      <span className="flex items-center gap-2 text-sepia-light">
                        <time dateTime={letter.createdAt}>{formatShortDate(letter.createdAt)}</time>
                        <span className="font-medium text-teal-deep group-hover:text-saffron-deep">
                          {isOpened ? 'Read again' : 'Open letter'} &rarr;
                        </span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Section 12: Special closing message with minimal envelope visual */}
        <div className="mx-auto mt-20 max-w-2xl border-t border-rule/80 pt-14 text-center">
          <div
            aria-hidden="true"
            className="mx-auto mb-6 flex h-14 w-20 items-center justify-center rounded-xl border border-rule-strong bg-paper shadow-card"
          >
            <div className="relative h-full w-full overflow-hidden rounded-xl">
              <div className="letter-paper-edge absolute inset-x-0 top-0 h-0.5" />
              <div
                className="h-9 w-full bg-saffron-soft/75"
                style={{ clipPath: 'polygon(0 0, 50% 100%, 100% 0)' }}
              />
              <span className="absolute top-1/2 left-1/2 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-saffron text-paper shadow-2xs">
                <Heart className="h-2.5 w-2.5 fill-current" />
              </span>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-sepia sm:text-base">
            Not every feeling needs an explanation. Sometimes, it just needs a letter.
          </p>

          <p className="mt-4 font-serif text-2xl leading-[1.4] font-normal text-ink italic sm:text-3xl">
            &ldquo;Maybe you won&rsquo;t know who wrote it. But you&rsquo;ll know that someone
            thought of you.&rdquo;
          </p>

          <p className="mt-5 font-note text-2xl text-teal-deep">
            Some words were waiting for 2027.
          </p>
        </div>
      </div>
    </section>
  );
}
