import { ArrowUpRight, BookOpen, Images, Search, X } from 'lucide-react';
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
}: MemoryGalleryProps) {
  const hasSearch = searchQuery.trim().length > 0;

  return (
    <section
      id="our-memories"
      aria-labelledby="memories-heading"
      className="border-b border-rule/70 bg-parchment/45 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Section header + search */}
        <div className="flex flex-col justify-between gap-6 border-b border-rule pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-teal uppercase">
              Shared Gallery &middot; VI-Sanchika
            </p>
            <h2
              id="memories-heading"
              className="mt-2 font-serif text-3xl leading-tight font-normal text-ink sm:text-4xl lg:text-[2.75rem]"
            >
              One year. Many stories.
            </h2>
            <p className="mt-2.5 max-w-[46ch] text-[15px] leading-relaxed text-sepia sm:text-base">
              Every person has a different story. Together, they make ours.
            </p>
          </div>

          {totalEntries > 0 && (
            <search className="w-full md:w-80">
              <form
                onSubmit={(e) => e.preventDefault()}
                className="relative flex items-center"
              >
                <label htmlFor="gallery-search" className="visually-hidden">
                  Search memories by contributor name
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-sepia-light"
                  aria-hidden="true"
                />
                <input
                  id="gallery-search"
                  type="search"
                  name="q"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search by name..."
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="min-h-11 w-full rounded-full border border-rule-strong bg-paper py-2 pr-9 pl-10 text-sm text-ink placeholder:text-sepia-light/70 focus:border-teal focus:outline-none"
                />
                {hasSearch && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sepia-light hover:bg-parchment hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </form>
            </search>
          )}
        </div>

        {/* Loading skeleton */}
        {isLoading && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading memories">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-2xl border border-rule bg-paper/80 p-6"
              >
                <div className="h-3 w-24 rounded bg-parchment" />
                <div className="mt-3 h-6 w-40 rounded bg-parchment" />
                <div className="mt-6 space-y-2.5">
                  <div className="h-3 w-full rounded bg-parchment" />
                  <div className="h-3 w-5/6 rounded bg-parchment" />
                  <div className="h-3 w-2/3 rounded bg-parchment" />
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
            <p className="font-serif text-xl text-ink">We couldn&rsquo;t open the memory pages right now.</p>
            <p className="mt-2 text-sm text-sepia">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-rule-strong bg-paper px-5 py-2 text-sm font-medium text-ink transition-colors hover:border-teal hover:text-teal-deep"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state — no entries submitted yet */}
        {!isLoading && !error && totalEntries === 0 && (
          <div className="mx-auto mt-12 max-w-xl rounded-3xl border border-dashed border-rule-strong bg-paper/90 px-7 py-14 text-center shadow-card sm:px-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-saffron-soft text-saffron">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-5 font-serif text-2xl font-normal text-ink sm:text-[1.75rem]">
              The first page is waiting for you.
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-sepia">
              No stories have been added yet. Pause for a moment, reflect on your 2026, and be the
              first voice in Vicharanashala&rsquo;s 2027 memory book.
            </p>
            <button
              type="button"
              onClick={onStartWriting}
              className="mt-7 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-saffron px-7 py-3 text-[15px] font-medium text-paper shadow-sm transition-colors hover:bg-saffron-deep"
            >
              <span>Write the first page</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Search returned no matches */}
        {!isLoading && !error && totalEntries > 0 && entries.length === 0 && (
          <div className="mx-auto mt-12 max-w-md rounded-2xl border border-rule bg-paper px-6 py-12 text-center shadow-card">
            <p className="font-serif text-xl text-ink">
              No pages found for &ldquo;{searchQuery.trim()}&rdquo;.
            </p>
            <p className="mt-2 text-sm text-sepia">
              Try another spelling, or browse everyone&rsquo;s stories.
            </p>
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="mt-5 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-rule-strong bg-cream px-5 py-2 text-sm font-medium text-ink transition-colors hover:border-teal"
            >
              Show all memories
            </button>
          </div>
        )}

        {/* Scrapbook gallery grid */}
        {!isLoading && !error && entries.length > 0 && (
          <>
            <p className="mt-6 text-xs text-sepia-light">
              Showing {entries.length}{' '}
              {entries.length === 1 ? 'memory page' : 'memory pages'}
              {hasSearch ? ` matching “${searchQuery.trim()}”` : ' · Newest first'}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry, idx) => {
                const hasPhotos = entry.photos.length > 0;
                const coverPhoto = entry.photos[0];
                const isTealTape = idx % 2 === 1;

                return (
                  <article
                    key={entry.id}
                    className={`group relative flex flex-col rounded-2xl border border-rule bg-paper shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-rule-strong hover:shadow-sheet ${
                      hasPhotos ? 'p-4 sm:p-5' : 'p-6 sm:p-7'
                    }`}
                  >
                    <span
                      className={`washi-tape ${
                        isTealTape ? 'washi-tape-teal rotate-2' : '-rotate-2'
                      } -top-2.5 left-1/2 -translate-x-1/2`}
                      aria-hidden="true"
                    />

                    {/* Photograph-focused cover when images are attached */}
                    {hasPhotos && coverPhoto && (
                      <button
                        type="button"
                        onClick={() => onOpenEntry(entry)}
                        className="relative mb-4 block w-full cursor-pointer overflow-hidden rounded-xl border border-rule/80 bg-parchment p-1.5 text-left"
                        aria-label={`Open ${entry.name}'s memory page`}
                      >
                        <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
                          <img
                            src={coverPhoto.url}
                            alt={`Memory photograph shared by ${entry.name}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                          {entry.photos.length > 1 && (
                            <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 text-[11px] font-medium text-paper backdrop-blur-xs">
                              <Images className="h-3 w-3" aria-hidden="true" />
                              <span>{entry.photos.length}</span>
                            </span>
                          )}
                        </div>
                      </button>
                    )}

                    {/* Header */}
                    <div className="flex items-baseline justify-between gap-3 px-1">
                      <h3 className="font-serif text-[1.45rem] leading-snug font-normal text-ink">
                        {entry.name}
                      </h3>
                      <time
                        dateTime={entry.createdAt}
                        className="shrink-0 text-xs text-sepia-light"
                      >
                        {formatShortDate(entry.createdAt)}
                      </time>
                    </div>

                    {/* 2026 memory excerpt */}
                    <div className="mt-4 flex-1 px-1">
                      <p className="text-[10px] font-semibold tracking-[0.18em] text-saffron-deep uppercase">
                        2026 Memory
                      </p>
                      <p className="mt-1.5 line-clamp-4 font-serif text-[16.5px] leading-[1.68] text-ink/90">
                        {entry.memory2026}
                      </p>
                    </div>

                    {/* 2027 intention snippet */}
                    <div className="mt-5 rounded-xl border border-teal/15 bg-teal-soft/45 px-3.5 py-3">
                      <p className="text-[10px] font-semibold tracking-[0.18em] text-teal-deep uppercase">
                        2027 Intention
                      </p>
                      <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-sepia">
                        {entry.resolution2027}
                      </p>
                    </div>

                    {/* Footer CTA */}
                    <button
                      type="button"
                      onClick={() => onOpenEntry(entry)}
                      className="mt-4 inline-flex cursor-pointer items-center justify-between border-t border-rule/70 px-1 pt-3.5 text-sm font-medium text-teal-deep transition-colors hover:text-saffron-deep"
                    >
                      <span>Read full page</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                    </button>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
