import { ArrowRight, ArrowUpRight, BookOpen, Search, X } from 'lucide-react';
import { formatShortDate } from '../lib/date';
import type { MemoryEntry } from '../types/memory';

interface MemoryGalleryProps {
  entries: MemoryEntry[];
  totalEntries: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenEntry: (entry: MemoryEntry) => void;
  onStartWriting: () => void;
  onNextChapter: () => void;
}

export function MemoryGallery({
  entries,
  totalEntries,
  searchQuery,
  onSearchChange,
  isLoading,
  error,
  onRetry,
  onOpenEntry,
  onStartWriting,
  onNextChapter,
}: MemoryGalleryProps) {
  const hasSearch = searchQuery.trim().length > 0;

  return (
    <section
      aria-labelledby="memories-heading"
      className="flex min-h-[calc(100dvh-73px)] flex-col justify-between bg-parchment/35 px-5 py-10 sm:px-8 sm:py-12"
    >
      <div className="page-turn mx-auto w-full max-w-6xl">
        {/* Compact chapter header */}
        <div className="flex flex-col justify-between gap-4 border-b border-rule/80 pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-medium tracking-[0.2em] text-teal uppercase">
              Our memories
            </p>
            <h1
              id="memories-heading"
              className="mt-1 font-serif text-3xl font-normal text-ink sm:text-4xl"
            >
              One year. Many stories.
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {totalEntries > 0 && (
              <search className="w-full sm:w-64">
                <form onSubmit={(e) => e.preventDefault()} className="relative flex items-center">
                  <label htmlFor="gallery-search" className="visually-hidden">
                    Search by name
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3 h-4 w-4 text-sepia-light"
                    aria-hidden="true"
                  />
                  <input
                    id="gallery-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search name..."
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
            )}
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-2xl border border-rule bg-paper/80" />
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
              className="mt-4 inline-flex cursor-pointer items-center rounded-full border border-rule-strong bg-paper px-5 py-2 text-sm font-medium text-ink"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !error && totalEntries === 0 && (
          <div className="mx-auto my-14 max-w-md rounded-3xl border border-dashed border-rule-strong bg-paper/90 px-8 py-12 text-center shadow-card">
            <BookOpen className="mx-auto h-7 w-7 text-saffron" aria-hidden="true" />
            <h2 className="mt-4 font-serif text-2xl font-normal text-ink">
              The first page awaits.
            </h2>
            <button
              type="button"
              onClick={onStartWriting}
              className="mt-6 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-saffron px-6 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-saffron-deep"
            >
              <span>Add your note</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* No search matches */}
        {!isLoading && !error && totalEntries > 0 && entries.length === 0 && (
          <div className="mx-auto my-14 max-w-sm rounded-2xl border border-rule bg-paper px-6 py-10 text-center">
            <p className="font-serif text-lg text-ink">
              Nothing found for &ldquo;{searchQuery.trim()}&rdquo;.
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

        {/* Scrapbook cards */}
        {!isLoading && !error && entries.length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {entries.map((entry, idx) => {
              const coverPhoto = entry.photos[0];
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onOpenEntry(entry)}
                  className="group relative flex cursor-pointer flex-col rounded-2xl border border-rule bg-paper p-5 text-left shadow-card transition-all hover:-translate-y-1 hover:border-rule-strong hover:shadow-sheet"
                >
                  <span
                    aria-hidden="true"
                    className={`washi-tape ${
                      idx % 2 === 1 ? 'washi-tape-teal rotate-2' : '-rotate-2'
                    } -top-2.5 left-1/2 -translate-x-1/2`}
                  />
                  {coverPhoto && (
                    <div className="mb-4 aspect-[4/3] w-full overflow-hidden rounded-xl bg-parchment">
                      <img
                        src={coverPhoto.url}
                        alt={entry.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                  )}
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-serif text-xl font-normal text-ink">{entry.name}</h2>
                    <time dateTime={entry.createdAt} className="shrink-0 text-[11px] text-sepia-light">
                      {formatShortDate(entry.createdAt)}
                    </time>
                  </div>
                  <p className="mt-2 line-clamp-3 font-serif text-[15.5px] leading-relaxed text-sepia">
                    {entry.memory2026}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-teal-deep group-hover:text-saffron-deep">
                    <span>Open page</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom next-chapter turn */}
      <div className="mx-auto mt-10 flex w-full max-w-6xl items-center justify-end border-t border-rule/70 pt-5">
        <button
          type="button"
          onClick={onNextChapter}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-rule-strong bg-paper px-5 py-2 text-sm font-medium text-ink transition-colors hover:border-teal hover:text-teal-deep"
        >
          <span>Next: <span lang="hi" className="font-deva">अनकहे ख़त</span></span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
