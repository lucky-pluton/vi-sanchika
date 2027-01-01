import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Mail,
  MailOpen,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { formatShortDate } from '../lib/date';
import { hasOpenedLetter, markLetterOpened } from '../lib/draft';
import type { UnsaidLetter } from '../types/memory';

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
  onNextChapter: () => void;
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
  onNextChapter,
}: UnsaidLettersSectionProps) {
  const [openedIds, setOpenedIds] = useState<Set<string>>(() => new Set());
  const trimmedSearch = searchQuery.trim();
  const hasSearch = trimmedSearch.length > 0;

  useEffect(() => {
    const next = new Set<string>();
    for (const letter of letters) {
      if (hasOpenedLetter(letter.id)) next.add(letter.id);
    }
    setOpenedIds(next);
  }, [letters]);

  const handleCardOpen = (letter: UnsaidLetter) => {
    const isFirst = !hasOpenedLetter(letter.id);
    if (isFirst) {
      markLetterOpened(letter.id);
      setOpenedIds((prev) => new Set(prev).add(letter.id));
    }
    onOpenLetter(letter, isFirst);
  };

  return (
    <section
      aria-labelledby="unsaid-letters-heading"
      className="flex min-h-[calc(100dvh-73px)] flex-col justify-between bg-cream px-5 py-10 sm:px-8 sm:py-12"
    >
      <div className="page-turn mx-auto w-full max-w-6xl">
        {/* Compact chapter header */}
        <div className="flex flex-col justify-between gap-4 border-b border-rule/80 pb-5 md:flex-row md:items-end">
          <div>
            <h1
              id="unsaid-letters-heading"
              className="flex flex-wrap items-baseline gap-x-3 text-ink"
            >
              <span lang="hi" className="font-deva text-3xl font-medium sm:text-4xl">
                अनकहे ख़त
              </span>
              <span className="font-serif text-xl font-normal text-sepia italic sm:text-2xl">
                Unsaid letters
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <search className="min-w-0 flex-1 sm:w-64 sm:flex-none">
              <form onSubmit={(e) => e.preventDefault()} className="relative flex items-center">
                <label htmlFor="recipient-search" className="visually-hidden">
                  Search your name or team
                </label>
                <Search
                  className="pointer-events-none absolute left-3 h-4 w-4 text-sepia-light"
                  aria-hidden="true"
                />
                <input
                  id="recipient-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search your name..."
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="min-h-10 w-full rounded-full border border-rule-strong bg-paper py-1.5 pr-8 pl-9 text-sm text-ink placeholder:text-sepia-light/70 focus:border-teal focus:outline-none"
                />
                {hasSearch && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-2 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-sepia-light hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </form>
            </search>

            <button
              type="button"
              onClick={onWriteLetter}
              className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-teal px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-teal-deep"
            >
              <span>Write a letter</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Surprise banner when searching a name */}
        {!isLoading && !error && hasSearch && letters.length > 0 && (
          <div className="page-turn mt-6 rounded-2xl border border-saffron/30 bg-saffron-soft/75 px-5 py-4 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="font-serif text-base text-saffron-deep italic">
                Someone has something to tell you...
              </p>
              <p className="font-serif text-xl text-ink">
                {letters.length === 1
                  ? '1 letter is waiting for you.'
                  : `${letters.length} letters are waiting for you.`}
              </p>
            </div>
            <Mail className="mt-2 h-5 w-5 text-saffron sm:mt-0" aria-hidden="true" />
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl border border-rule bg-paper/80" />
            ))}
          </div>
        )}

        {/* Error */}
        {!isLoading && error && (
          <div
            role="alert"
            className="mx-auto mt-14 max-w-md rounded-2xl border border-danger/25 bg-danger-soft/70 p-7 text-center"
          >
            <p className="font-serif text-lg text-ink">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 cursor-pointer rounded-full border border-rule-strong bg-paper px-5 py-2 text-sm font-medium text-ink"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !error && totalLetters === 0 && (
          <div className="mx-auto my-14 max-w-md rounded-3xl border border-dashed border-rule-strong bg-paper/90 px-8 py-12 text-center shadow-card">
            <Mail className="mx-auto h-7 w-7 text-teal" aria-hidden="true" />
            <h2 className="mt-4 font-serif text-2xl font-normal text-ink">
              Quiet for now.
            </h2>
            <p className="mt-2 text-sm text-sepia-light">
              Anonymous. No name needed.
            </p>
            <button
              type="button"
              onClick={onWriteLetter}
              className="mt-6 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-teal px-6 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-teal-deep"
            >
              <span>Write a letter</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Search no match */}
        {!isLoading && !error && totalLetters > 0 && letters.length === 0 && (
          <div className="mx-auto my-14 max-w-sm rounded-2xl border border-rule bg-paper px-6 py-10 text-center">
            <p className="font-serif text-lg text-ink">
              No letters for &ldquo;{trimmedSearch}&rdquo; yet.
            </p>
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="mt-4 cursor-pointer rounded-full border border-rule-strong bg-cream px-5 py-1.5 text-sm font-medium text-ink"
            >
              Show all
            </button>
          </div>
        )}

        {/* Compact envelope cards */}
        {!isLoading && !error && letters.length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {letters.map((letter) => {
              const isOpened = openedIds.has(letter.id);
              return (
                <button
                  key={letter.id}
                  type="button"
                  onClick={() => handleCardOpen(letter)}
                  className="envelope-card group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-rule bg-parchment/75 p-0 text-left shadow-card transition-all hover:-translate-y-1 hover:border-rule-strong hover:shadow-sheet"
                >
                  <div className="relative h-11 w-full overflow-hidden bg-parchment">
                    <div className="letter-paper-edge absolute inset-x-0 top-0 h-1" aria-hidden="true" />
                    <div
                      aria-hidden="true"
                      className="envelope-flap absolute inset-x-0 top-0 h-16 bg-cream/95"
                    />
                    <div className="relative z-10 flex justify-end px-4 pt-2.5">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-rule bg-paper text-saffron">
                        {isOpened ? (
                          <MailOpen className="h-3 w-3 text-teal" aria-hidden="true" />
                        ) : (
                          <Mail className="h-3 w-3" aria-hidden="true" />
                        )}
                      </span>
                    </div>
                  </div>
                  <div className="envelope-letter-sheet mx-3 mb-3 flex flex-1 flex-col rounded-xl border border-rule/80 bg-paper p-5">
                    <p className="text-[10px] tracking-[0.18em] text-sepia-light uppercase">For</p>
                    <h2 className="font-serif text-xl font-normal text-ink">
                      {letter.recipientName}
                    </h2>
                    <div className="mt-4 flex items-center justify-between text-xs text-sepia-light">
                      <span className="font-note text-lg leading-none text-saffron">Anonymous</span>
                      <span className="flex items-center gap-2">
                        <time dateTime={letter.createdAt}>{formatShortDate(letter.createdAt)}</time>
                        <span className="font-medium text-teal-deep">
                          {isOpened ? 'Read' : 'Open'} &rarr;
                        </span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Quiet closing line + next chapter */}
      <div className="mx-auto mt-10 flex w-full max-w-6xl flex-col items-center justify-between gap-4 border-t border-rule/70 pt-5 sm:flex-row">
        <p className="font-serif text-sm text-sepia italic">
          &ldquo;Maybe you won&rsquo;t know who wrote it. But someone thought of you.&rdquo;
        </p>
        <button
          type="button"
          onClick={onNextChapter}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-rule-strong bg-paper px-5 py-2 text-sm font-medium text-ink transition-colors hover:border-teal hover:text-teal-deep"
        >
          <Sparkles className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
          <span>2027</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
