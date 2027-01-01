import { formatEntryDate } from '../lib/date';

interface PreviewPhoto {
  url: string;
  alt: string;
}

interface JournalEntryPreviewProps {
  name: string;
  memory2026: string;
  resolution2027: string;
  photos: PreviewPhoto[];
  createdAt?: string;
  compact?: boolean;
}

export function JournalEntryPreview({
  name,
  memory2026,
  resolution2027,
  photos,
  createdAt,
  compact = false,
}: JournalEntryPreviewProps) {
  const dateLabel = createdAt ? formatEntryDate(createdAt) : 'Draft page · Ready to preserve';

  return (
    <article
      className={`relative rounded-2xl border border-rule bg-paper ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-9'
      } shadow-sheet`}
    >
      <span className="washi-tape -top-2.5 left-8 -rotate-2" aria-hidden="true" />

      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule/80 pb-4">
        <div>
          <p className="text-[11px] font-medium tracking-[0.18em] text-sepia-light uppercase">
            A page by
          </p>
          <h3 className="mt-0.5 font-serif text-2xl font-normal text-ink sm:text-[1.75rem]">
            {name || 'Unnamed contributor'}
          </h3>
        </div>
        <span className="text-xs text-sepia-light">{dateLabel}</span>
      </header>

      <div className="mt-6 space-y-6">
        <section>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-saffron" aria-hidden="true" />
            <h4 className="text-[11px] font-semibold tracking-[0.16em] text-saffron-deep uppercase">
              Best memory of 2026
            </h4>
          </div>
          <p className="font-serif text-[17px] leading-[1.78] whitespace-pre-wrap text-ink sm:text-[18px]">
            {memory2026}
          </p>
        </section>

        <div className="border-t border-dashed border-rule" aria-hidden="true" />

        <section>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-teal" aria-hidden="true" />
            <h4 className="text-[11px] font-semibold tracking-[0.16em] text-teal-deep uppercase">
              Resolution for 2027
            </h4>
          </div>
          <p className="font-serif text-[17px] leading-[1.78] whitespace-pre-wrap text-ink sm:text-[18px]">
            {resolution2027}
          </p>
        </section>

        {photos.length > 0 && (
          <section className="pt-2">
            <h4 className="mb-3 text-[11px] font-semibold tracking-[0.16em] text-sepia-light uppercase">
              Keepsake {photos.length === 1 ? 'photograph' : 'photographs'}
            </h4>
            <div
              className={`grid gap-3 ${
                photos.length === 1
                  ? 'grid-cols-1'
                  : photos.length === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {photos.map((photo, idx) => (
                <figure
                  key={photo.url}
                  className={`overflow-hidden rounded-lg border border-rule bg-parchment p-1.5 pb-2.5 shadow-xs ${
                    photos.length === 3 && idx === 0 ? 'col-span-2 sm:col-span-1' : ''
                  }`}
                >
                  <img
                    src={photo.url}
                    alt={photo.alt}
                    className={`w-full rounded object-cover ${
                      photos.length === 1 ? 'max-h-72' : 'aspect-[4/3]'
                    }`}
                  />
                </figure>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
